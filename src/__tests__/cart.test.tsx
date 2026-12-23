import { act, render, screen as plainScreen } from '@testing-library/react-native';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { CartProvider, useCart } from '@/context/cart';
import { addToCart, ApiError, getCart, getCurrentUser, getProduct, getProducts, login, type Cart } from '@/lib/api';
import { resetTokenCache, saveTokens } from '@/lib/token-storage';

import { iphone, john, products } from './fixtures/data';

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  getCurrentUser: jest.fn(),
  getProducts: jest.fn(),
  getProduct: jest.fn(),
  getCart: jest.fn(),
  addToCart: jest.fn(),
  login: jest.fn(),
}));
jest.mock('@/components/animated-icon', () => ({ AnimatedSplashOverlay: () => null }));

const secureStore = jest.requireActual('expo-secure-store');
const getCartMock = jest.mocked(getCart);
const addToCartMock = jest.mocked(addToCart);

function cartWith(quantity: number): Cart {
  return {
    items: [{ id: 51, product_id: iphone.id, quantity, product: iphone }],
    total_items: 1,
    total_amount: iphone.price * quantity,
    item_count: 1,
  };
}

const emptyCart: Cart = { items: [], total_items: 0, total_amount: 0, item_count: 0 };

beforeEach(async () => {
  secureStore.__reset();
  resetTokenCache();
  jest.mocked(getCurrentUser).mockResolvedValue(john);
  jest.mocked(getProducts).mockResolvedValue(products);
  jest.mocked(getProduct).mockImplementation(async (id) => products.find((p) => p.id === id)!);
  getCartMock.mockReset().mockResolvedValue(emptyCart);
  addToCartMock.mockReset().mockResolvedValue(undefined);
  await saveTokens({ access: 'access', refresh: 'refresh' });
  resetTokenCache();
});

describe('cart state', () => {
  function Probe() {
    const { cart, loading } = useCart();
    if (loading) return <Text>loading</Text>;
    return <Text>{cart ? `items: ${cart.total_items}` : 'no cart'}</Text>;
  }

  it('loads the cart when signed in', async () => {
    getCartMock.mockResolvedValue(cartWith(1));

    await render(
      <CartProvider>
        <Probe />
      </CartProvider>,
    );

    expect(await plainScreen.findByText('items: 1')).toBeOnTheScreen();
    expect(getCartMock).toHaveBeenCalledTimes(1);
  });

  it('has no cart when loading it fails, as on the web', async () => {
    getCartMock.mockRejectedValue(new ApiError('Something went wrong. Please try again.', 500));

    await render(
      <CartProvider>
        <Probe />
      </CartProvider>,
    );

    expect(await plainScreen.findByText('no cart')).toBeOnTheScreen();
  });

  it('reloads after a successful add, and not after a failed one', async () => {
    let add!: (productId: number, quantity: number) => Promise<void>;
    function Adder() {
      add = useCart().addToCart;
      return <Probe />;
    }
    await render(
      <CartProvider>
        <Adder />
      </CartProvider>,
    );
    await plainScreen.findByText('items: 0');

    getCartMock.mockResolvedValue(cartWith(2));
    await act(() => add(iphone.id, 2));
    expect(addToCartMock).toHaveBeenCalledWith(iphone.id, 2);
    expect(await plainScreen.findByText('items: 1')).toBeOnTheScreen();
    expect(getCartMock).toHaveBeenCalledTimes(2);

    addToCartMock.mockRejectedValue(new ApiError('Something went wrong. Please try again.', 400));
    await expect(act(() => add(iphone.id, 1))).rejects.toThrow();
    expect(getCartMock).toHaveBeenCalledTimes(2);
  });
});

describe('Add to Cart', () => {
  it('loads the cart after login and drops it on logout', async () => {
    getCartMock.mockResolvedValue(cartWith(1));
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByText('Our Products');
    expect(getCartMock).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByTestId('Logout'));
    expect(await screen.findByTestId('Login')).toBeOnTheScreen();

    // The next login loads a fresh cart instead of reusing the old one.
    jest.mocked(login).mockResolvedValue({ access_token: 'a2', refresh_token: 'r2', user: john });
    getCartMock.mockClear().mockResolvedValue(emptyCart);
    await fireEvent.changeText(screen.getByTestId('Email'), 'john@test.com');
    await fireEvent.changeText(screen.getByTestId('Password'), 'john123');
    await fireEvent.press(screen.getByTestId('Login'));

    expect(await screen.findByText('Our Products')).toBeOnTheScreen();
    expect(getCartMock).toHaveBeenCalledTimes(1);
  });

  it('adds the chosen quantity and says so on screen', async () => {
    await renderRouter('./src/app', { initialUrl: `/products/${iphone.id}` });
    await screen.findByText('50 available');

    await fireEvent.press(screen.getByTestId('+'));
    await fireEvent.press(screen.getByTestId('Add to Cart'));

    expect(await screen.findByText('Product added to cart!')).toBeOnTheScreen();
    expect(addToCartMock).toHaveBeenCalledWith(iphone.id, 2);
  });

  it('shows the failure on screen', async () => {
    addToCartMock.mockRejectedValue(new ApiError('Something went wrong. Please try again.', 400));
    await renderRouter('./src/app', { initialUrl: `/products/${iphone.id}` });
    await screen.findByText('50 available');

    await fireEvent.press(screen.getByTestId('Add to Cart'));

    expect(await screen.findByText('Failed to add product to cart')).toBeOnTheScreen();
    expect(screen.queryByText('Product added to cart!')).toBeNull();
  });

  it('gives the button a matching label', async () => {
    await renderRouter('./src/app', { initialUrl: `/products/${iphone.id}` });

    expect(await screen.findByTestId('Add to Cart')).toBe(screen.getByLabelText('Add to Cart'));
  });
});
