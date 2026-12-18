import { fireEvent, renderRouter, screen, testRouter } from 'expo-router/testing-library';

import { ApiError, login, type User } from '@/lib/api';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => {}),
  deleteItemAsync: jest.fn(async () => {}),
}));
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  login: jest.fn(),
  getCurrentUser: jest.fn(),
}));
// The splash animation covers the app and plays no part in routing.
jest.mock('@/components/animated-icon', () => ({ AnimatedSplashOverlay: () => null }));

const loginMock = jest.mocked(login);

const user: User = {
  id: 1,
  email: 'admin@ecommerce.com',
  username: 'admin',
  first_name: 'Admin',
  last_name: 'User',
  role: 'admin',
};

beforeEach(() => {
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
