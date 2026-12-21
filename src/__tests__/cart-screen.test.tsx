import { fireEvent, renderRouter, screen, testRouter, waitFor } from 'expo-router/testing-library';

import {
  ApiError,
  getCart,
  getCurrentUser,
  getProducts,
  removeCartItem,
  updateCartItem,
  type Cart,
  type CartItem,
} from '@/lib/api';
import { resetTokenCache, saveTokens } from '@/lib/token-storage';

import { iphone, john, products, tv } from './fixtures/data';

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  getCurrentUser: jest.fn(),
  getProducts: jest.fn(),
  getCart: jest.fn(),
  updateCartItem: jest.fn(),
  removeCartItem: jest.fn(),
}));
jest.mock('@/components/animated-icon', () => ({ AnimatedSplashOverlay: () => null }));

const secureStore = jest.requireActual('expo-secure-store');
const getCartMock = jest.mocked(getCart);
const updateMock = jest.mocked(updateCartItem);
const removeMock = jest.mocked(removeCartItem);

const iphoneLine: CartItem = { id: 51, product_id: iphone.id, quantity: 2, product: iphone };
const tvLine: CartItem = { id: 52, product_id: tv.id, quantity: 1, product: tv };

function cartOf(...items: CartItem[]): Cart {
  const total = items.reduce(
    (sum, item) => sum + (item.product!.sale_price ?? item.product!.price) * item.quantity,
    0,
  );
  return { items, total_items: items.length, total_amount: total, item_count: items.length };
}

beforeEach(async () => {
  secureStore.__reset();
  resetTokenCache();
  jest.mocked(getCurrentUser).mockResolvedValue(john);
  jest.mocked(getProducts).mockResolvedValue(products);
  getCartMock.mockReset().mockResolvedValue(cartOf(iphoneLine, tvLine));
  updateMock.mockReset().mockResolvedValue(undefined);
  removeMock.mockReset().mockResolvedValue(undefined);
  await saveTokens({ access: 'access', refresh: 'refresh' });
  resetTokenCache();
});

async function openCart() {
  await renderRouter('./src/app', { initialUrl: '/cart' });
  await screen.findByText('Shopping Cart');
}

it('opens from the Cart button on Products', async () => {
  await renderRouter('./src/app', { initialUrl: '/' });

  await fireEvent.press(await screen.findByTestId('Cart'));

  expect(await screen.findByText('Shopping Cart')).toBeOnTheScreen();
  expect(screen).toHavePathname('/cart');
});

it('shows each item at its current price, with line totals and the summary', async () => {
  await openCart();

  expect(screen.getByText('iPhone 15 Pro Max')).toBeOnTheScreen();
  expect(screen.getByText('$1099.99')).toBeOnTheScreen();
  expect(screen.getByText('$2199.98')).toBeOnTheScreen();
  expect(screen.getByText('Samsung 4K Smart TV')).toBeOnTheScreen();
  expect(screen.getByTestId('Quantity-51')).toHaveTextContent('2');

  expect(screen.getByText('Order Summary')).toBeOnTheScreen();
  expect(screen.getByTestId('Items')).toHaveTextContent('2');
  expect(screen.getByTestId('Subtotal')).toHaveTextContent('$2899.97');
  expect(screen.getByTestId('Shipping')).toHaveTextContent('Free');
  expect(screen.getByTestId('Total')).toHaveTextContent('$2899.97');
});

it('reloads the cart when opened', async () => {
  await renderRouter('./src/app', { initialUrl: '/' });
  await screen.findByText('Our Products');
  expect(getCartMock).toHaveBeenCalledTimes(1);

  getCartMock.mockResolvedValue(cartOf({ ...iphoneLine, quantity: 3 }));
  await fireEvent.press(screen.getByTestId('Cart'));

  await waitFor(() => expect(screen.getByTestId('Subtotal')).toHaveTextContent('$3299.97'));
  expect(getCartMock).toHaveBeenCalledTimes(2);
});

it('changes the quantity with + and -', async () => {
  await openCart();

  getCartMock.mockResolvedValue(cartOf({ ...iphoneLine, quantity: 3 }, tvLine));
  await fireEvent.press(screen.getByTestId('+-51'));
  expect(updateMock).toHaveBeenCalledWith(51, 3);
  expect(await screen.findByText('$3299.97')).toBeOnTheScreen();

  await fireEvent.press(screen.getByTestId('--51'));
  expect(updateMock).toHaveBeenLastCalledWith(51, 2);
});

it('does nothing for - at quantity 1, as on the web', async () => {
  await openCart();

  await fireEvent.press(screen.getByTestId('--52'));

  expect(updateMock).not.toHaveBeenCalled();
});

it('removes an item and updates the summary', async () => {
  await openCart();

  getCartMock.mockResolvedValue(cartOf(iphoneLine));
  await fireEvent.press(screen.getByTestId('Remove-52'));

  expect(removeMock).toHaveBeenCalledWith(52);
  await waitFor(() => expect(screen.queryByText('Samsung 4K Smart TV')).toBeNull());
  expect(screen.getByTestId('Items')).toHaveTextContent('1');
  expect(screen.getByTestId('Subtotal')).toHaveTextContent('$2199.98');
});

it('shows a failed + on screen without reloading', async () => {
  updateMock.mockRejectedValue(new ApiError('Something went wrong. Please try again.', 500));
  await openCart();
  const loads = getCartMock.mock.calls.length;

  await fireEvent.press(screen.getByTestId('+-51'));

  expect(await screen.findByText('Something went wrong. Please try again.')).toBeOnTheScreen();
  expect(getCartMock).toHaveBeenCalledTimes(loads);
});

it("shows the backend's message when Remove fails", async () => {
  removeMock.mockRejectedValue(new ApiError('Cart item not found', 404));
  await openCart();

  await fireEvent.press(screen.getByTestId('Remove-51'));

  expect(await screen.findByText('Cart item not found')).toBeOnTheScreen();
});

it('shows the empty cart with Browse Products', async () => {
  getCartMock.mockResolvedValue(cartOf());
  await renderRouter('./src/app', { initialUrl: '/cart' });

  expect(await screen.findByText('Your cart is empty')).toBeOnTheScreen();
  expect(screen.getByText('Add some products to get started!')).toBeOnTheScreen();
  expect(screen.queryByTestId('Proceed to Checkout')).toBeNull();

  await fireEvent.press(screen.getByTestId('Browse Products'));
  expect(await screen.findByText('Our Products')).toBeOnTheScreen();
});

it('treats a failed load as an empty cart, as on the web', async () => {
  getCartMock.mockRejectedValue(new ApiError('Something went wrong. Please try again.', 500));
  await renderRouter('./src/app', { initialUrl: '/cart' });

  expect(await screen.findByText('Your cart is empty')).toBeOnTheScreen();
});

it('says it is loading before the first load finishes', async () => {
  getCartMock.mockReturnValue(new Promise(() => {}));
  await renderRouter('./src/app', { initialUrl: '/cart' });

  expect(await screen.findByText('Loading cart...')).toBeOnTheScreen();
});

// Until H1 adds the checkout screen, the press lands on Expo Router's
// not-found page. H1 replaces this with a test that Checkout opens.
it('leaves for Checkout', async () => {
  await openCart();

  await fireEvent.press(screen.getByTestId('Proceed to Checkout'));

  expect(await screen.findByTestId('expo-router-unmatched')).toBeOnTheScreen();
  expect(screen.queryByText('Shopping Cart')).toBeNull();
});

it('returns to Products with Continue Shopping', async () => {
  await renderRouter('./src/app', { initialUrl: '/' });
  await fireEvent.press(await screen.findByTestId('Cart'));
  await screen.findByText('Shopping Cart');

  await fireEvent.press(screen.getByTestId('Continue Shopping'));

  expect(await screen.findByText('Our Products')).toBeOnTheScreen();
  expect(testRouter.canGoBack()).toBe(false);
});

it('returns to Products with Continue Shopping when opened directly', async () => {
  await openCart();

  await fireEvent.press(screen.getByTestId('Continue Shopping'));

  expect(await screen.findByText('Our Products')).toBeOnTheScreen();
});

it('gives every control a matching label', async () => {
  await openCart();

  for (const id of ['Proceed to Checkout', 'Continue Shopping']) {
    expect(screen.getByTestId(id)).toBe(screen.getByLabelText(id));
  }
  expect(screen.getByTestId('Remove-51')).toHaveAccessibleName('Remove');
  expect(screen.getByTestId('+-51')).toHaveAccessibleName('+');
  expect(screen.getByTestId('--51')).toHaveAccessibleName('-');
});
