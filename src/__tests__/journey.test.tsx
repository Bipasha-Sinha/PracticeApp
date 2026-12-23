import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import {
  addToCart,
  clearCart,
  createOrder,
  getCart,
  getCurrentUser,
  getProduct,
  getProducts,
  login,
  type Cart,
} from '@/lib/api';
import { resetTokenCache } from '@/lib/token-storage';

import { iphone, john, products } from './fixtures/data';

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  login: jest.fn(),
  getCurrentUser: jest.fn(),
  getProducts: jest.fn(),
  getProduct: jest.fn(),
  getCart: jest.fn(),
  addToCart: jest.fn(),
  createOrder: jest.fn(),
  clearCart: jest.fn(),
}));
jest.mock('@/components/animated-icon', () => ({ AnimatedSplashOverlay: () => null }));

const secureStore = jest.requireActual('expo-secure-store');

/** A small in-memory backend cart, so adding and clearing really change what loads. */
function fakeCartBackend() {
  let items: Cart['items'] = [];
  jest.mocked(getCart).mockImplementation(async () => ({
    items,
    total_items: items.length,
    total_amount: items.reduce((sum, item) => sum + (item.product!.sale_price ?? item.product!.price) * item.quantity, 0),
    item_count: items.length,
  }));
  jest.mocked(addToCart).mockImplementation(async (productId, quantity) => {
    const product = products.find((p) => p.id === productId)!;
    items = [...items, { id: 100 + items.length, product_id: productId, quantity, product }];
  });
  jest.mocked(clearCart).mockImplementation(async () => {
    items = [];
  });
}

beforeEach(() => {
  secureStore.__reset();
  resetTokenCache();
  jest.mocked(login).mockResolvedValue({ access_token: 'access', refresh_token: 'refresh', user: john });
  jest.mocked(getCurrentUser).mockResolvedValue(john);
  jest.mocked(getProducts).mockResolvedValue(products);
  jest.mocked(getProduct).mockImplementation(async (id) => products.find((p) => p.id === id)!);
  jest.mocked(createOrder).mockResolvedValue({ id: 77 });
  fakeCartBackend();
});

it('logs in, buys an iPhone with Cash on Delivery and sees Order Placed Successfully!', async () => {
  await renderRouter('./src/app', { initialUrl: '/' });

  // Login
  await fireEvent.changeText(await screen.findByTestId('Email'), 'john@test.com');
  await fireEvent.changeText(screen.getByTestId('Password'), 'john123');
  await fireEvent.press(screen.getByTestId('Login'));

  // Products: search, then open the product
  await fireEvent.changeText(await screen.findByTestId('Search'), 'iPhone');
  expect(screen.queryByText('Samsung 4K Smart TV')).toBeNull();
  await fireEvent.press(screen.getByTestId('iPhone 15 Pro Max'));

  // Product detail: Add to Cart
  expect(await screen.findByText('50 available')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('Add to Cart'));
  expect(await screen.findByText('Product added to cart!')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('Back'));

  // Cart
  await fireEvent.press(await screen.findByTestId('Cart'));
  expect(await screen.findByText('Shopping Cart')).toBeOnTheScreen();
  expect(screen.getByTestId('Total')).toHaveTextContent('$1099.99');
  await fireEvent.press(screen.getByTestId('Proceed to Checkout'));

  // Checkout with Cash on Delivery
  await screen.findByText('Shipping Information');
  const shipping = {
    'First Name': 'John',
    'Last Name': 'Doe',
    Email: 'john@test.com',
    Address: '1 Main St',
    City: 'Austin',
    State: 'TX',
    ZIP: '73301',
  };
  for (const [field, value] of Object.entries(shipping)) {
    await fireEvent.changeText(screen.getByTestId(field), value);
  }
  await fireEvent.press(screen.getByTestId('Cash on Delivery'));
  await fireEvent.press(screen.getByTestId('Place Order'));

  // Order success
  expect(await screen.findByText('Order Placed Successfully!')).toBeOnTheScreen();
  expect(jest.mocked(createOrder)).toHaveBeenCalledWith(
    expect.objectContaining({
      items: [{ product_id: iphone.id, quantity: 1, selected_options: {} }],
      payment_method: 'cash_on_delivery',
    }),
  );
  expect(jest.mocked(clearCart)).toHaveBeenCalledTimes(1);

  // The cart is empty afterwards
  await fireEvent.press(screen.getByTestId('Continue Shopping'));
  await fireEvent.press(await screen.findByTestId('Cart'));
  expect(await screen.findByText('Your cart is empty')).toBeOnTheScreen();
});
