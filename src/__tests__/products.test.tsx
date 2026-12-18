import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { ApiError, getCurrentUser, getProducts } from '@/lib/api';
import { resetTokenCache, saveTokens } from '@/lib/token-storage';

import { john, products } from './fixtures/data';

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  getCurrentUser: jest.fn(),
  getProducts: jest.fn(),
  getProduct: jest.fn(),
}));
jest.mock('@/components/animated-icon', () => ({ AnimatedSplashOverlay: () => null }));

const secureStore = jest.requireActual('expo-secure-store');
const getProductsMock = jest.mocked(getProducts);

beforeEach(async () => {
  secureStore.__reset();
  resetTokenCache();
  jest.mocked(getCurrentUser).mockResolvedValue(john);
  getProductsMock.mockReset();
  getProductsMock.mockResolvedValue(products);
  await saveTokens({ access: 'access', refresh: 'refresh' });
  resetTokenCache();
});

async function openProducts() {
  await renderRouter('./src/app', { initialUrl: '/' });
  await screen.findByText('Our Products');
}

it('lists products with prices, sale prices and stock', async () => {
  await openProducts();

  expect(await screen.findByText('iPhone 15 Pro Max')).toBeOnTheScreen();
  expect(screen.getByText('$1099.99')).toBeOnTheScreen();
  expect(screen.getByText('$1199.99')).toBeOnTheScreen();
  expect(screen.getByText('$699.99')).toBeOnTheScreen();
  expect(screen.getByText('Out of Stock')).toBeOnTheScreen();
});

it('gives each product row its name as testID and label', async () => {
  await openProducts();

  const row = await screen.findByTestId('iPhone 15 Pro Max');
  expect(row).toBe(screen.getByRole('button', { name: 'iPhone 15 Pro Max' }));
});

it('searches by name or description, ignoring case', async () => {
  await openProducts();
  await screen.findByText('iPhone 15 Pro Max');

  await fireEvent.changeText(screen.getByTestId('Search'), 'iphone');
  expect(screen.getByText('iPhone 15 Pro Max')).toBeOnTheScreen();
  expect(screen.queryByText('Samsung 4K Smart TV')).toBeNull();

  await fireEvent.changeText(screen.getByTestId('Search'), 'NOVEL');
  expect(screen.getByText('The Great Gatsby')).toBeOnTheScreen();
  expect(screen.queryByText('iPhone 15 Pro Max')).toBeNull();
});

it('says when nothing matches', async () => {
  await openProducts();
  await screen.findByText('iPhone 15 Pro Max');

  await fireEvent.changeText(screen.getByTestId('Search'), 'zzz');

  expect(screen.getByText('No products found')).toBeOnTheScreen();
});

it('shows loading text, then a failure with Retry', async () => {
  getProductsMock.mockRejectedValueOnce(new ApiError('offline', null));
  await renderRouter('./src/app', { initialUrl: '/' });

  expect(await screen.findByText('Failed to load products')).toBeOnTheScreen();

  await fireEvent.press(screen.getByTestId('Retry'));
  expect(await screen.findByText('iPhone 15 Pro Max')).toBeOnTheScreen();
});

it('logs out to the login screen', async () => {
  await openProducts();

  await fireEvent.press(screen.getByTestId('Logout'));

  expect(await screen.findByTestId('Email')).toBeOnTheScreen();
});

it('shows a logout failure as text', async () => {
  await openProducts();
  secureStore.deleteItemAsync.mockRejectedValue(new Error('KeyStoreException'));

  await fireEvent.press(screen.getByTestId('Logout'));

  expect(await screen.findByText("Couldn't log out. Please try again.")).toBeOnTheScreen();
  expect(screen.getByText('Our Products')).toBeOnTheScreen();
});
