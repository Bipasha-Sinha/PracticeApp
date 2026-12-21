import { act, fireEvent, renderRouter, screen, testRouter } from 'expo-router/testing-library';

import {
  ApiError,
  clearCart,
  createOrder,
  getCart,
  getCurrentUser,
  getProducts,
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
  createOrder: jest.fn(),
  clearCart: jest.fn(),
}));
jest.mock('@/components/animated-icon', () => ({ AnimatedSplashOverlay: () => null }));

const secureStore = jest.requireActual('expo-secure-store');
const getCartMock = jest.mocked(getCart);
const createOrderMock = jest.mocked(createOrder);
const clearCartMock = jest.mocked(clearCart);

const iphoneLine: CartItem = { id: 51, product_id: iphone.id, quantity: 2, product: iphone };
const tvLine: CartItem = { id: 52, product_id: tv.id, quantity: 1, product: tv };
const cart: Cart = { items: [iphoneLine, tvLine], total_items: 2, total_amount: 2899.97, item_count: 2 };
const emptyCart: Cart = { items: [], total_items: 0, total_amount: 0, item_count: 0 };

const FIELDS = ['First Name', 'Last Name', 'Email', 'Address', 'City', 'State', 'ZIP'] as const;

beforeEach(async () => {
  secureStore.__reset();
  resetTokenCache();
  jest.mocked(getCurrentUser).mockResolvedValue(john);
  jest.mocked(getProducts).mockResolvedValue(products);
  getCartMock.mockReset().mockResolvedValue(cart);
  createOrderMock.mockReset().mockResolvedValue({ id: 77 });
  clearCartMock.mockReset().mockResolvedValue(undefined);
  await saveTokens({ access: 'access', refresh: 'refresh' });
  resetTokenCache();
});

async function openCheckout() {
  await renderRouter('./src/app', { initialUrl: '/checkout' });
  await screen.findByText('Shipping Information');
}

async function fillShipping() {
  const values: Record<(typeof FIELDS)[number], string> = {
    'First Name': 'John',
    'Last Name': 'Doe',
    Email: 'john@test.com',
    Address: '1 Main St',
    City: 'Austin',
    State: 'TX',
    ZIP: '73301',
  };
  for (const field of FIELDS) {
    await fireEvent.changeText(screen.getByTestId(field), values[field]);
  }
}

it('opens from Proceed to Checkout on the cart', async () => {
  await renderRouter('./src/app', { initialUrl: '/cart' });

  await fireEvent.press(await screen.findByTestId('Proceed to Checkout'));

  expect(await screen.findByText('Shipping Information')).toBeOnTheScreen();
  expect(screen).toHavePathname('/checkout');
});

it('shows the form, both payment options and the order summary', async () => {
  await openCheckout();

  expect(screen.getByText('Checkout')).toBeOnTheScreen();
  for (const field of FIELDS) {
    expect(screen.getByText(`${field} *`)).toBeOnTheScreen();
    expect(screen.getByTestId(field)).toBe(screen.getByLabelText(field));
  }

  expect(screen.getByText('Payment Method')).toBeOnTheScreen();
  expect(screen.getByTestId('Credit/Debit Card')).toBeChecked();
  expect(screen.getByTestId('Cash on Delivery')).not.toBeChecked();
  expect(screen.getByText('Pay securely with your card')).toBeOnTheScreen();
  expect(screen.getByText('Pay when you receive your order')).toBeOnTheScreen();

  expect(screen.getByText('Order Summary')).toBeOnTheScreen();
  expect(screen.getByText('iPhone 15 Pro Max x2')).toBeOnTheScreen();
  expect(screen.getByText('$2199.98')).toBeOnTheScreen();
  expect(screen.getByText('Samsung 4K Smart TV x1')).toBeOnTheScreen();
  expect(screen.getByTestId('Subtotal')).toHaveTextContent('$2899.97');
  expect(screen.getByTestId('Shipping')).toHaveTextContent('Free');
  expect(screen.getByTestId('Total')).toHaveTextContent('$2899.97');
  expect(screen.getByTestId('Place Order')).toBe(screen.getByLabelText('Place Order'));
});

it('blocks the order and marks every empty required field', async () => {
  await openCheckout();

  await fireEvent.press(screen.getByTestId('Place Order'));

  expect(screen.getAllByText('This field is required')).toHaveLength(FIELDS.length);
  expect(createOrderMock).not.toHaveBeenCalled();
});

it('treats a field of spaces as empty', async () => {
  await openCheckout();
  await fillShipping();
  await fireEvent.changeText(screen.getByTestId('City'), '   ');

  await fireEvent.press(screen.getByTestId('Place Order'));

  expect(screen.getAllByText('This field is required')).toHaveLength(1);
  expect(createOrderMock).not.toHaveBeenCalled();
});

it('places a Cash on Delivery order with the web body, clears the cart and shows success', async () => {
  await openCheckout();
  await fillShipping();
  await fireEvent.press(screen.getByTestId('Cash on Delivery'));
  expect(screen.getByTestId('Cash on Delivery')).toBeChecked();

  getCartMock.mockResolvedValue(emptyCart);
  await fireEvent.press(screen.getByTestId('Place Order'));

  expect(await screen.findByText('Order Placed Successfully!')).toBeOnTheScreen();
  expect(createOrderMock).toHaveBeenCalledWith({
    items: [
      { product_id: iphone.id, quantity: 2, selected_options: {} },
      { product_id: tv.id, quantity: 1, selected_options: {} },
    ],
    payment_method: 'cash_on_delivery',
    shipping_method: 'standard',
    shipping_address: { street: '1 Main St', city: 'Austin', state: 'TX', postal_code: '73301', country: 'US' },
    customer_notes: '',
  });
  expect(clearCartMock).toHaveBeenCalledTimes(1);
  expect(screen).toHavePathname('/order-success/77');
  expect(
    screen.getByText(
      'Thank you for your purchase. Your order has been received and is being processed. You will receive a confirmation email shortly.',
    ),
  ).toBeOnTheScreen();
});

it('sends credit_card when the card option stays selected, with trimmed values', async () => {
  await openCheckout();
  await fillShipping();
  await fireEvent.changeText(screen.getByTestId('City'), '  Austin  ');

  await fireEvent.press(screen.getByTestId('Place Order'));

  await screen.findByText('Order Placed Successfully!');
  expect(createOrderMock).toHaveBeenCalledWith(
    expect.objectContaining({
      payment_method: 'credit_card',
      shipping_address: expect.objectContaining({ city: 'Austin' }),
    }),
  );
});

it('reads Processing... and is disabled while placing the order', async () => {
  createOrderMock.mockReturnValue(new Promise(() => {}));
  await openCheckout();
  await fillShipping();

  await fireEvent.press(screen.getByTestId('Place Order'));

  expect(await screen.findByText('Processing...')).toBeOnTheScreen();
  expect(screen.getByTestId('Place Order')).toBeDisabled();
});

it("shows the backend's message when the order fails, and keeps the cart", async () => {
  createOrderMock.mockRejectedValue(new ApiError('Order maximum is $10000.0', 400));
  await openCheckout();
  await fillShipping();

  await fireEvent.press(screen.getByTestId('Place Order'));

  expect(await screen.findByText('Order maximum is $10000.0')).toBeOnTheScreen();
  expect(clearCartMock).not.toHaveBeenCalled();
  expect(screen.getByTestId('Place Order')).toBeEnabled();
});

it('still shows success when clearing the cart fails after the order was placed', async () => {
  clearCartMock.mockRejectedValue(new ApiError('Something went wrong. Please try again.', 500));
  await openCheckout();
  await fillShipping();

  await fireEvent.press(screen.getByTestId('Place Order'));

  expect(await screen.findByText('Order Placed Successfully!')).toBeOnTheScreen();
});

it('does not go back to Checkout from Order success', async () => {
  await renderRouter('./src/app', { initialUrl: '/cart' });
  await fireEvent.press(await screen.findByTestId('Proceed to Checkout'));
  await screen.findByText('Shipping Information');
  await fillShipping();
  getCartMock.mockResolvedValue(emptyCart);
  await fireEvent.press(screen.getByTestId('Place Order'));
  await screen.findByText('Order Placed Successfully!');

  await act(() => testRouter.back());

  // Back lands on the cart, now empty, never on the Checkout form.
  expect(await screen.findByText('Add some products to get started!')).toBeOnTheScreen();
  expect(screen).toHavePathname('/cart');
  expect(screen.queryByText('Shipping Information')).toBeNull();
});

it('returns to Products with Continue Shopping', async () => {
  await renderRouter('./src/app', { initialUrl: '/order-success/77' });

  await fireEvent.press(await screen.findByTestId('Continue Shopping'));

  expect(await screen.findByText('Our Products')).toBeOnTheScreen();
  expect(testRouter.canGoBack()).toBe(false);
});

it('shows the empty cart with Browse Products', async () => {
  getCartMock.mockResolvedValue(emptyCart);
  await renderRouter('./src/app', { initialUrl: '/checkout' });

  expect(await screen.findByText('Your cart is empty')).toBeOnTheScreen();
  expect(screen.getByText('Add some products to checkout!')).toBeOnTheScreen();

  await fireEvent.press(screen.getByTestId('Browse Products'));
  expect(await screen.findByText('Our Products')).toBeOnTheScreen();
});
