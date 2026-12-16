import { act, renderHook } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';

import { SessionProvider, useSession } from '@/context/session';
import { ApiError, login, type User } from '@/lib/api';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  login: jest.fn(),
  getCurrentUser: jest.fn(),
}));

const store = jest.mocked(SecureStore);
const loginMock = jest.mocked(login);

const user: User = {
  id: 3,
  email: 'john@test.com',
  username: 'john_doe',
  first_name: 'John',
  last_name: 'Doe',
  role: 'customer',
};

beforeEach(() => {
  jest.resetAllMocks();
  store.getItemAsync.mockResolvedValue(null);
  loginMock.mockResolvedValue({
    access_token: 'access',
    refresh_token: 'refresh',
    user,
  } as Awaited<ReturnType<typeof login>>);
});

async function renderSession() {
  const { result } = await renderHook(() => useSession(), { wrapper: SessionProvider });
  return result;
}

describe('signIn', () => {
  it('trims the email but not the password, then signs the user in', async () => {
    const session = await renderSession();

    await act(() => session.current.signIn('  john@test.com ', ' pass '));

    expect(loginMock).toHaveBeenCalledWith('john@test.com', ' pass ');
    expect(session.current).toMatchObject({ status: 'signedIn', user });
  });

  it('stores only the access token', async () => {
    const session = await renderSession();

    await act(() => session.current.signIn('john@test.com', 'pass'));

    expect(store.setItemAsync).toHaveBeenCalledTimes(1);
    expect(store.setItemAsync).toHaveBeenCalledWith(expect.any(String), 'access');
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
    expect(store.setItemAsync).not.toHaveBeenCalled();
  });

  it('stays signed out with a readable error when the token cannot be saved', async () => {
    store.setItemAsync.mockRejectedValue(new Error('KeyStoreException'));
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
  it('deletes the token and signs the user out', async () => {
    const session = await renderSession();
    await act(() => session.current.signIn('john@test.com', 'pass'));

    await act(() => session.current.signOut());

    expect(store.deleteItemAsync).toHaveBeenCalledTimes(1);
    expect(session.current.status).toBe('signedOut');
  });

  it('stays signed in when the token cannot be deleted', async () => {
    store.deleteItemAsync.mockRejectedValue(new Error('KeyStoreException'));
    const session = await renderSession();
    await act(() => session.current.signIn('john@test.com', 'pass'));

    await act(async () => {
      await expect(session.current.signOut()).rejects.toThrow();
    });

    expect(session.current.status).toBe('signedIn');
  });
});
