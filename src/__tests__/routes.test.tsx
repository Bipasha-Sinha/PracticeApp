import { fireEvent, renderRouter, screen, testRouter } from 'expo-router/testing-library';

import { ApiError, getCurrentUser, login, type User } from '@/lib/api';
import { resetTokenCache, saveTokens } from '@/lib/token-storage';

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  login: jest.fn(),
  getCurrentUser: jest.fn(),
}));
// The splash animation covers the app and plays no part in routing.
jest.mock('@/components/animated-icon', () => ({ AnimatedSplashOverlay: () => null }));

const loginMock = jest.mocked(login);
const getCurrentUserMock = jest.mocked(getCurrentUser);
const secureStore = jest.requireActual('expo-secure-store');

const user: User = {
  id: 1,
  email: 'admin@ecommerce.com',
  username: 'admin',
  first_name: 'Admin',
  last_name: 'User',
  role: 'admin',
};

beforeEach(() => {
  secureStore.__reset();
  resetTokenCache();
  getCurrentUserMock.mockReset();
  getCurrentUserMock.mockResolvedValue(user);
  loginMock.mockReset();
  loginMock.mockResolvedValue({ access_token: 'access', refresh_token: 'refresh', user });
});

async function submitLogin() {
  await fireEvent.changeText(screen.getByLabelText('Email'), 'admin@ecommerce.com');
  await fireEvent.changeText(screen.getByLabelText('Password'), 'admin123');
  await fireEvent.press(screen.getByRole('button', { name: 'Login' }));
}

it('opens on login when signed out, even when home is requested', async () => {
  await renderRouter('./src/app', { initialUrl: '/' });

  expect(await screen.findByLabelText('Email')).toBeOnTheScreen();
  expect(screen).toHavePathname('/login');
  expect(screen.queryByText('Logout')).toBeNull();
});

it('shows name and role after login, with no way back to the form', async () => {
  await renderRouter('./src/app', { initialUrl: '/' });
  await screen.findByLabelText('Email');

  await submitLogin();

  expect(await screen.findByText('Admin User')).toBeOnTheScreen();
  expect(screen.getByText('Role: admin')).toBeOnTheScreen();
  expect(screen).toHavePathname('/');
  expect(testRouter.canGoBack()).toBe(false);
});

it('stays on login after a failed attempt', async () => {
  loginMock.mockRejectedValue(new ApiError('Incorrect email or password', 401));
  await renderRouter('./src/app', { initialUrl: '/' });
  await screen.findByLabelText('Email');

  await submitLogin();

  expect(await screen.findByText('Incorrect email or password')).toBeOnTheScreen();
  expect(screen).toHavePathname('/login');
});

it('returns to an empty login form after logout', async () => {
  await renderRouter('./src/app', { initialUrl: '/' });
  await screen.findByLabelText('Email');
  await submitLogin();

  await fireEvent.press(await screen.findByRole('button', { name: 'Logout' }));

  expect(await screen.findByLabelText('Email')).toHaveDisplayValue('');
  expect(screen).toHavePathname('/login');
  expect(testRouter.canGoBack()).toBe(false);
});

describe('launch with a saved login', () => {
  beforeEach(async () => {
    await saveTokens({ access: 'access', refresh: 'refresh' });
    resetTokenCache();
  });

  it('shows Loading..., never Login, then the signed-in screen', async () => {
    let finish = (_user: User) => {};
    getCurrentUserMock.mockReturnValue(new Promise<User>((resolve) => (finish = resolve)));
    await renderRouter('./src/app', { initialUrl: '/' });

    expect(screen.getByText('Loading...')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Email')).toBeNull();

    finish(user);
    expect(await screen.findByText('Admin User')).toBeOnTheScreen();
  });

  it('offers Retry and Logout when the server cannot be reached', async () => {
    getCurrentUserMock.mockRejectedValueOnce(
      new ApiError("Can't reach the server. Check your connection and try again.", null),
    );
    await renderRouter('./src/app', { initialUrl: '/' });

    expect(
      await screen.findByText("Can't reach the server. Check your connection and try again."),
    ).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Admin User')).toBeOnTheScreen();
  });

  it('goes to Login after Logout on the connection error screen', async () => {
    getCurrentUserMock.mockRejectedValueOnce(new ApiError('offline', null));
    await renderRouter('./src/app', { initialUrl: '/' });

    await fireEvent.press(await screen.findByRole('button', { name: 'Logout' }));

    expect(await screen.findByLabelText('Email')).toBeOnTheScreen();
  });
});
