import { act, renderHook, waitFor } from '@testing-library/react-native';

import { SessionProvider, useSession } from '@/context/session';
import { ApiError, getCurrentUser, login, onSessionExpired, type User } from '@/lib/api';
import { loadTokens, resetTokenCache, saveTokens } from '@/lib/token-storage';

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  login: jest.fn(),
  getCurrentUser: jest.fn(),
  onSessionExpired: jest.fn(() => () => {}),
}));

const secureStore = jest.requireActual('expo-secure-store');
const loginMock = jest.mocked(login);
const getCurrentUserMock = jest.mocked(getCurrentUser);
const onSessionExpiredMock = jest.mocked(onSessionExpired);

const user: User = {
  id: 3,
  email: 'john@test.com',
  username: 'john_doe',
  first_name: 'John',
  last_name: 'Doe',
  role: 'customer',
};

beforeEach(() => {
  secureStore.__reset();
  resetTokenCache();
  loginMock.mockReset();
  loginMock.mockResolvedValue({ access_token: 'access', refresh_token: 'refresh', user });
  getCurrentUserMock.mockReset();
  getCurrentUserMock.mockResolvedValue(user);
});

async function renderSession() {
  const { result } = await renderHook(() => useSession(), { wrapper: SessionProvider });
  await waitFor(() => expect(result.current.status).not.toBe('loading'));
  return result;
}

describe('launch', () => {
  it('is signed out when no token is saved', async () => {
    const session = await renderSession();

    expect(session.current.status).toBe('signedOut');
    expect(getCurrentUserMock).not.toHaveBeenCalled();
  });

  it('restores a saved, valid session', async () => {
    await saveTokens({ access: 'access', refresh: 'refresh' });
    resetTokenCache();

    const session = await renderSession();

    expect(session.current).toMatchObject({ status: 'signedIn', user });
  });

  it('deletes a rejected token and signs out', async () => {
    await saveTokens({ access: 'access', refresh: 'refresh' });
    getCurrentUserMock.mockRejectedValue(new ApiError('Could not validate credentials', 401));

    const session = await renderSession();

    expect(session.current.status).toBe('signedOut');
    resetTokenCache();
    await expect(loadTokens()).resolves.toBeNull();
  });

  it('keeps the token and reports when the server is unreachable, then retries', async () => {
    await saveTokens({ access: 'access', refresh: 'refresh' });
    getCurrentUserMock.mockRejectedValueOnce(
      new ApiError("Can't reach the server. Check your connection and try again.", null),
    );

    const session = await renderSession();

    expect(session.current).toMatchObject({
      status: 'offline',
      message: "Can't reach the server. Check your connection and try again.",
    });
    await expect(loadTokens()).resolves.not.toBeNull();

    await act(async () => session.current.retry());
    await waitFor(() => expect(session.current.status).toBe('signedIn'));
  });

  it('is signed out when secure storage cannot be read', async () => {
    secureStore.getItemAsync.mockRejectedValue(new Error('KeyStoreException'));

    const session = await renderSession();

    expect(session.current.status).toBe('signedOut');
  });

  it('signs out when the API reports an expired session', async () => {
    await saveTokens({ access: 'access', refresh: 'refresh' });
    const session = await renderSession();
    const expire = onSessionExpiredMock.mock.calls.at(-1)![0];

    await act(async () => expire());

    expect(session.current.status).toBe('signedOut');
  });
});

describe('signIn', () => {
  it('trims the email but not the password, then signs the user in', async () => {
    const session = await renderSession();

    await act(() => session.current.signIn('  john@test.com ', ' pass '));

    expect(loginMock).toHaveBeenCalledWith('john@test.com', ' pass ');
    expect(session.current).toMatchObject({ status: 'signedIn', user });
  });

  it('stores both tokens', async () => {
    const session = await renderSession();

    await act(() => session.current.signIn('john@test.com', 'pass'));

    resetTokenCache();
    await expect(loadTokens()).resolves.toEqual({ access: 'access', refresh: 'refresh' });
  });

  it('stays signed out and passes on the error when login fails', async () => {
    loginMock.mockRejectedValue(new ApiError('Incorrect email or password', 401));
    const session = await renderSession();

    await act(async () => {
      await expect(session.current.signIn('john@test.com', 'no')).rejects.toThrow(
        'Incorrect email or password',
      );
    });

    expect(session.current.status).toBe('signedOut');
    expect(secureStore.setItemAsync).not.toHaveBeenCalled();
  });

  it('stays signed out with a readable error when the token cannot be saved', async () => {
    secureStore.setItemAsync.mockRejectedValue(new Error('KeyStoreException'));
    const session = await renderSession();

    await act(async () => {
      await expect(session.current.signIn('john@test.com', 'pass')).rejects.toThrow(
        "Couldn't save your login on this device. Please try again.",
      );
    });

    expect(session.current.status).toBe('signedOut');
  });
});

describe('signOut', () => {
  it('deletes both tokens and signs the user out', async () => {
    const session = await renderSession();
    await act(() => session.current.signIn('john@test.com', 'pass'));

    await act(() => session.current.signOut());

    expect(secureStore.__items.size).toBe(0);
    expect(session.current.status).toBe('signedOut');
  });

  it('stays signed in with a readable error when the tokens cannot be deleted', async () => {
    const session = await renderSession();
    await act(() => session.current.signIn('john@test.com', 'pass'));
    secureStore.deleteItemAsync.mockRejectedValue(new Error('KeyStoreException'));

    await act(async () => {
      await expect(session.current.signOut()).rejects.toThrow("Couldn't log out. Please try again.");
    });

    expect(session.current.status).toBe('signedIn');
  });
});
