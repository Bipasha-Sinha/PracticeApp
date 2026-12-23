import { fireEvent, renderRouter, screen, testRouter } from 'expo-router/testing-library';

import { ApiError, getCurrentUser, getProduct, getProducts } from '@/lib/api';
import { resetTokenCache, saveTokens } from '@/lib/token-storage';

import { gatsby, iphone, john, products, tv } from './fixtures/data';

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  getCurrentUser: jest.fn(),
  getProducts: jest.fn(),
  getProduct: jest.fn(),
}));
jest.mock('@/components/animated-icon', () => ({ AnimatedSplashOverlay: () => null }));

const secureStore = jest.requireActual('expo-secure-store');
const getProductMock = jest.mocked(getProduct);

beforeEach(async () => {
  secureStore.__reset();
  resetTokenCache();
  jest.mocked(getCurrentUser).mockResolvedValue(john);
  jest.mocked(getProducts).mockResolvedValue(products);
  getProductMock.mockReset();
  getProductMock.mockImplementation(async (id) => {
    const product = products.find((p) => p.id === id);
    if (!product) throw new ApiError('Something went wrong. Please try again.', 404);
    return product;
  });
  await saveTokens({ access: 'access', refresh: 'refresh' });
  resetTokenCache();
});

async function openProduct(id: number) {
  await renderRouter('./src/app', { initialUrl: `/products/${id}` });
}

it('opens from the products list and goes back', async () => {
  await renderRouter('./src/app', { initialUrl: '/' });

  await fireEvent.press(await screen.findByTestId('iPhone 15 Pro Max'));
  expect(await screen.findByText('Latest iPhone with titanium design')).toBeOnTheScreen();
  expect(screen).toHavePathname('/products/1');

  await fireEvent.press(screen.getByTestId('Back'));
  expect(screen).toHavePathname('/');
  expect(await screen.findByText('Our Products')).toBeOnTheScreen();
});

it('shows price, sale, details and stock', async () => {
  await openProduct(iphone.id);

  expect(await screen.findByText('$1099.99')).toBeOnTheScreen();
  expect(screen.getByText('$1199.99')).toBeOnTheScreen();
  expect(screen.getByText('Sale!')).toBeOnTheScreen();
  expect(screen.getByText('Description')).toBeOnTheScreen();
  expect(screen.getByText('Brand: Apple')).toBeOnTheScreen();
  expect(screen.getByText('Category: electronics')).toBeOnTheScreen();
  expect(screen.getByText('SKU: IPH-15PM')).toBeOnTheScreen();
  expect(screen.getByText('50 available')).toBeOnTheScreen();
});

it('leaves out sale, category and SKU when absent', async () => {
  await openProduct(tv.id);

  expect(await screen.findByText('$699.99')).toBeOnTheScreen();
  expect(screen.queryByText('Sale!')).toBeNull();
  expect(screen.queryByText(/Category/)).toBeNull();
  expect(screen.queryByText(/SKU/)).toBeNull();
});

it('keeps the quantity between 1 and the stock', async () => {
  await openProduct(iphone.id);
  const quantity = await screen.findByTestId('Quantity');

  await fireEvent.press(screen.getByTestId('-'));
  expect(quantity).toHaveDisplayValue('1');

  await fireEvent.press(screen.getByTestId('+'));
  expect(quantity).toHaveDisplayValue('2');

  await fireEvent.changeText(quantity, '999');
  expect(quantity).toHaveDisplayValue('50');

  await fireEvent.press(screen.getByTestId('+'));
  expect(quantity).toHaveDisplayValue('50');

  await fireEvent.changeText(quantity, '');
  expect(quantity).toHaveDisplayValue('1');
});

it('gives the quantity controls matching labels', async () => {
  await openProduct(iphone.id);

  expect(await screen.findByTestId('-')).toBe(screen.getByLabelText('-'));
  expect(screen.getByTestId('+')).toBe(screen.getByLabelText('+'));
  expect(screen.getByTestId('Quantity')).toBe(screen.getByLabelText('Quantity'));
});

it('shows a disabled Out of Stock button instead of the quantity', async () => {
  await openProduct(gatsby.id);

  expect(await screen.findByTestId('Out of Stock')).toBeDisabled();
  expect(screen.queryByTestId('Quantity')).toBeNull();
});

it('says when the product does not exist', async () => {
  await openProduct(999);

  expect(await screen.findByText('Product not found')).toBeOnTheScreen();
});

it('shows other failures with Retry', async () => {
  getProductMock.mockRejectedValueOnce(
    new ApiError("Can't reach the server. Check your connection and try again.", null),
  );
  await openProduct(iphone.id);

  expect(
    await screen.findByText("Can't reach the server. Check your connection and try again."),
  ).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('Retry'));
  expect(await screen.findByText('50 available')).toBeOnTheScreen();
});

it('returns to Products from Back when opened directly', async () => {
  await openProduct(iphone.id);
  await screen.findByText('50 available');

  await fireEvent.press(screen.getByTestId('Back'));

  expect(await screen.findByText('Our Products')).toBeOnTheScreen();
  expect(testRouter.canGoBack()).toBe(false);
});
