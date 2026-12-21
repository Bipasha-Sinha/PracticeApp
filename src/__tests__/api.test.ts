import { AxiosError, type InternalAxiosRequestConfig } from 'axios';

import { getApiUrl } from '@/config';
import {
  addToCart,
  api,
  clearCart,
  createOrder,
  getCart,
  getCurrentUser,
  removeCartItem,
  updateCartItem,
  validateCoupon,
  login,
  onSessionExpired,
  REQUEST_TIMEOUT_MS,
} from '@/lib/api';
import { loadTokens, resetTokenCache, saveTokens } from '@/lib/token-storage';

const secureStore = jest.requireActual('expo-secure-store');


const user = {
  id: 3,
  email: 'john@test.com',
  username: 'john_doe',
  first_name: 'John',
  last_name: 'Doe',
  role: 'customer',
};

const adapter = jest.fn();
const originalAdapter = api.defaults.adapter;
const originalUrl = process.env.EXPO_PUBLIC_API_URL;

function respond(status: number, data: unknown) {
  adapter.mockImplementation(async (config: InternalAxiosRequestConfig) => {
    const response = { data, status, statusText: '', headers: {}, config };
    if (status >= 200 && status < 300) return response;
    throw new AxiosError('Request failed', AxiosError.ERR_BAD_RESPONSE, config, null, response);
  });
}

function failWithoutResponse(code: string) {
  adapter.mockImplementation(async (config: InternalAxiosRequestConfig) => {
    throw new AxiosError('No response', code, config);
  });
}

function lastRequest(): InternalAxiosRequestConfig {
  return adapter.mock.calls.at(-1)[0];
}

beforeEach(() => {
  secureStore.__reset();
  resetTokenCache();
  adapter.mockReset();
  api.defaults.adapter = adapter;
  process.env.EXPO_PUBLIC_API_URL = 'http://api.test';
});

afterAll(() => {
  api.defaults.adapter = originalAdapter;
  process.env.EXPO_PUBLIC_API_URL = originalUrl;
});

describe('config', () => {
  it('uses EXPO_PUBLIC_API_URL when set', () => {
    expect(getApiUrl()).toBe('http://api.test');
  });

  it("falls back to the Android emulator's address", () => {
    delete process.env.EXPO_PUBLIC_API_URL;
    expect(getApiUrl()).toBe('http://10.0.2.2:9000');
  });
});

describe('login', () => {
  it('posts the credentials as JSON and returns the tokens and user', async () => {
    respond(200, { access_token: 'abc', refresh_token: 'def', user });

    await expect(login('john@test.com', ' pass ')).resolves.toEqual({
      access_token: 'abc',
      refresh_token: 'def',
      user,
    });

    const request = lastRequest();
    expect(request.baseURL).toBe('http://api.test');
    expect(request.url).toBe('/auth/login');
    expect(request.method).toBe('post');
    expect(JSON.parse(request.data)).toEqual({ email: 'john@test.com', password: ' pass ' });
  });

  it.each(['Incorrect email or password', 'Inactive user'])('shows the 401 detail "%s"', async (detail) => {
    respond(401, { detail });

    await expect(login('a@b.co', 'x')).rejects.toMatchObject({ status: 401, message: detail });
  });

  it('joins 422 validation messages', async () => {
    respond(422, { detail: [{ msg: 'Bad email' }, { msg: 'Bad password' }] });

    await expect(login('a', 'x')).rejects.toMatchObject({
      status: 422,
      message: 'Bad email, Bad password',
    });
  });

  it('hides internal details from a 500', async () => {
    respond(500, { detail: 'Login failed: sqlite3.OperationalError' });

    await expect(login('a@b.co', 'x')).rejects.toMatchObject({
      status: 500,
      message: 'Something went wrong. Please try again.',
    });
  });

  it('shows a generic message when the error body is not JSON', async () => {
    respond(502, '<html>Bad Gateway</html>');

    await expect(login('a@b.co', 'x')).rejects.toMatchObject({
      status: 502,
      message: 'Something went wrong. Please try again.',
    });
  });

  it.each([AxiosError.ERR_NETWORK, AxiosError.ECONNABORTED, AxiosError.ETIMEDOUT])(
    'reports an unreachable server (%s)',
    async (code) => {
      failWithoutResponse(code);

      await expect(login('a@b.co', 'x')).rejects.toMatchObject({
        status: null,
        message: "Can't reach the server. Check your connection and try again.",
      });
    },
  );

  it('gives up within 15 seconds', () => {
    expect(api.defaults.timeout).toBe(REQUEST_TIMEOUT_MS);
    expect(REQUEST_TIMEOUT_MS).toBeLessThanOrEqual(15_000);
  });
});

describe('getCurrentUser', () => {
  it('sends the stored token and returns the user', async () => {
    await saveTokens({ access: 'abc', refresh: 'def' });
    respond(200, user);

    await expect(getCurrentUser()).resolves.toEqual(user);

    expect(lastRequest().url).toBe('/users/me');
    expect(lastRequest().headers.Authorization).toBe('Bearer abc');
  });
});

describe('cart', () => {
  it('gets the cart', async () => {
    const cart = { items: [], total_items: 0, total_amount: 0, item_count: 0 };
    respond(200, cart);

    await expect(getCart()).resolves.toEqual(cart);

    expect(lastRequest().method).toBe('get');
    expect(lastRequest().url).toBe('/cart');
  });

  it('adds a product with the web app\'s body', async () => {
    respond(201, {});

    await addToCart(1, 2);

    expect(lastRequest().method).toBe('post');
    expect(lastRequest().url).toBe('/cart');
    expect(JSON.parse(lastRequest().data)).toEqual({ product_id: 1, quantity: 2 });
  });

  it('updates a quantity', async () => {
    respond(200, {});

    await updateCartItem(51, 3);

    expect(lastRequest().method).toBe('put');
    expect(lastRequest().url).toBe('/cart/51');
    expect(JSON.parse(lastRequest().data)).toEqual({ quantity: 3 });
  });

  it('removes an item', async () => {
    respond(200, {});

    await removeCartItem(51);

    expect(lastRequest().method).toBe('delete');
    expect(lastRequest().url).toBe('/cart/51');
  });

  it('clears the cart', async () => {
    respond(200, {});

    await clearCart();

    expect(lastRequest().method).toBe('delete');
    expect(lastRequest().url).toBe('/cart');
  });

  it("shows the backend's message for a rejected request", async () => {
    respond(400, { detail: 'Insufficient stock' });

    await expect(addToCart(1, 99)).rejects.toMatchObject({ status: 400, message: 'Insufficient stock' });
  });
});

describe('createOrder', () => {
  it('posts the order and returns its id', async () => {
    respond(201, { id: 77, order_number: 'ORD-77' });
    const order = {
      items: [{ product_id: 1, quantity: 2, selected_options: {} }],
      payment_method: 'cash_on_delivery' as const,
      shipping_method: 'standard' as const,
      shipping_address: { street: '1 Main St', city: 'Austin', state: 'TX', postal_code: '73301', country: 'US' },
      customer_notes: '',
    };

    await expect(createOrder(order)).resolves.toMatchObject({ id: 77 });

    expect(lastRequest().method).toBe('post');
    expect(lastRequest().url).toBe('/orders');
    expect(JSON.parse(lastRequest().data)).toEqual(order);
  });
});

describe('validateCoupon', () => {
  it('sends the order amount and item count, and returns the discount', async () => {
    respond(200, { coupon: { code: 'SAVE10' }, discount_amount: 15, is_valid: true });

    await expect(validateCoupon('SAVE10', 150, 2)).resolves.toBe(15);

    expect(lastRequest().method).toBe('get');
    expect(lastRequest().url).toBe('/coupons/SAVE10');
    expect(lastRequest().params).toEqual({ order_amount: 150, item_count: 2 });
  });

  it('escapes the code in the path', async () => {
    respond(200, { discount_amount: 0, is_valid: true });

    await validateCoupon('A/B C', 10, 1);

    expect(lastRequest().url).toBe('/coupons/A%2FB%20C');
  });

  it("shows the backend's message for an unknown code", async () => {
    respond(404, { detail: 'Coupon not found' });

    await expect(validateCoupon('NOPE', 150, 2)).rejects.toMatchObject({ status: 404, message: 'Coupon not found' });
  });
});

describe('token refresh', () => {
  type Reply = [number, unknown];

  /** Answers each request from `routes`, keyed by URL, in order. */
  function route(routes: Record<string, Reply[]>) {
    adapter.mockImplementation(async (config: InternalAxiosRequestConfig) => {
      const [status, data] = routes[config.url!].shift()!;
      const response = { data, status, statusText: '', headers: {}, config };
      if (status < 300) return response;
      throw new AxiosError('Request failed', AxiosError.ERR_BAD_RESPONSE, config, null, response);
    });
  }

  const unauthorized: Reply = [401, { detail: 'Could not validate credentials' }];

  it('refreshes once with the token in the query string, then retries', async () => {
    await saveTokens({ access: 'old', refresh: 'def' });
    route({
      '/users/me': [unauthorized, [200, user]],
      '/auth/refresh': [[200, { access_token: 'new', refresh_token: 'def', user }]],
    });

    await expect(getCurrentUser()).resolves.toEqual(user);

    const refresh = adapter.mock.calls[1][0];
    expect(refresh.method).toBe('post');
    expect(refresh.params).toEqual({ refresh_token: 'def' });
    expect(refresh.data).toBeUndefined();
    expect(lastRequest().headers.Authorization).toBe('Bearer new');
    resetTokenCache();
    await expect(loadTokens()).resolves.toEqual({ access: 'new', refresh: 'def' });
  });

  it('signs out and deletes both tokens when the refresh fails', async () => {
    await saveTokens({ access: 'old', refresh: 'def' });
    route({
      '/users/me': [unauthorized],
      '/auth/refresh': [[401, { detail: 'Invalid refresh token' }]],
    });
    const expired = jest.fn();
    const unsubscribe = onSessionExpired(expired);

    await expect(getCurrentUser()).rejects.toMatchObject({ status: 401 });

    unsubscribe();
    expect(expired).toHaveBeenCalledTimes(1);
    expect(secureStore.__items.size).toBe(0);
    await expect(loadTokens()).resolves.toBeNull();
  });

  it('retries only once when the new token is also rejected', async () => {
    await saveTokens({ access: 'old', refresh: 'def' });
    route({
      '/users/me': [unauthorized, unauthorized],
      '/auth/refresh': [[200, { access_token: 'new', refresh_token: 'def', user }]],
    });

    await expect(getCurrentUser()).rejects.toMatchObject({ status: 401 });

    expect(adapter).toHaveBeenCalledTimes(3);
  });

  it('does not refresh after a wrong password', async () => {
    await saveTokens({ access: 'old', refresh: 'def' });
    route({ '/auth/login': [[401, { detail: 'Incorrect email or password' }]] });

    await expect(login('john@test.com', 'no')).rejects.toMatchObject({
      message: 'Incorrect email or password',
    });

    expect(adapter).toHaveBeenCalledTimes(1);
  });

  it('does not refresh without a refresh token', async () => {
    await saveTokens({ access: 'old', refresh: null });
    route({ '/users/me': [unauthorized] });

    await expect(getCurrentUser()).rejects.toMatchObject({ status: 401 });

    expect(adapter).toHaveBeenCalledTimes(1);
  });
});
