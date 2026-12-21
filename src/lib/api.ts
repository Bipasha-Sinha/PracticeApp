import { create, isAxiosError, type InternalAxiosRequestConfig } from 'axios';

import { getApiUrl } from '@/config';
import { clearTokens, loadTokens, saveTokens } from '@/lib/token-storage';

export const REQUEST_TIMEOUT_MS = 12_000;

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';
const UNREACHABLE_MESSAGE = "Can't reach the server. Check your connection and try again.";

export type UserRole = 'customer' | 'admin' | 'moderator' | 'support';

export type User = {
  id: number;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  role: UserRole;
};

export type Product = {
  id: number;
  name: string;
  description: string | null;
  price: number;
  sale_price: number | null;
  stock_quantity: number;
  brand: string | null;
  category: string | null;
  sku: string | null;
  thumbnail: string | null;
};

/** A cart line. The backend embeds the product, or null if it was deleted. */
export type CartItem = {
  id: number;
  product_id: number;
  quantity: number;
  selected_options?: Record<string, unknown> | null;
  product: Product | null;
};

export type Cart = {
  items: CartItem[];
  total_items: number;
  total_amount: number;
  item_count: number;
};

/** The order body, built as the web app's Checkout page builds it. */
export type OrderInput = {
  items: { product_id: number; quantity: number; selected_options: Record<string, unknown> }[];
  payment_method: 'credit_card' | 'cash_on_delivery';
  shipping_method: 'standard';
  shipping_address: { street: string; city: string; state: string; postal_code: string; country: string };
  customer_notes: string;
  coupon_code?: string;
};

export type LoginResponse = {
  access_token: string;
  refresh_token: string;
  user: User;
};

/** A failed request. `message` is always safe to show to the user. */
export class ApiError extends Error {
  /** HTTP status, or null when no response arrived. */
  readonly status: number | null;

  constructor(message: string, status: number | null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export const api = create({
  timeout: REQUEST_TIMEOUT_MS,
  headers: { 'Content-Type': 'application/json' },
});

type RetryableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

const sessionExpiredListeners = new Set<() => void>();

/** Called when a refresh fails and the stored tokens have been deleted. */
export function onSessionExpired(listener: () => void) {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

api.interceptors.request.use(async (config) => {
  config.baseURL = getApiUrl();
  const tokens = await loadTokens();
  if (tokens && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${tokens.access}`;
  }
  return config;
});

// Copied from the web app's api.js: on a 401, refresh once and retry the request.
api.interceptors.response.use(undefined, async (error: unknown) => {
  const config = isAxiosError(error) ? (error.config as RetryableConfig | undefined) : undefined;
  const isAuthCall = config?.url?.startsWith('/auth/');

  if (isAxiosError(error) && error.response?.status === 401 && config && !config._retried && !isAuthCall) {
    const tokens = await loadTokens();
    if (tokens?.refresh) {
      config._retried = true;
      let access: string;
      try {
        access = await refreshAccessToken(tokens.refresh);
      } catch {
        await clearTokens().catch(() => {});
        sessionExpiredListeners.forEach((listener) => listener());
        throw toApiError(error);
      }
      await saveTokens({ access, refresh: tokens.refresh });
      config.headers.Authorization = `Bearer ${access}`;
      return api.request(config);
    }
  }
  throw toApiError(error);
});

async function refreshAccessToken(refreshToken: string) {
  // The backend reads the token from the query string. The web app sends a
  // JSON body instead, which the backend rejects with a 422.
  const { data } = await api.post<LoginResponse>('/auth/refresh', undefined, {
    params: { refresh_token: refreshToken },
  });
  return data.access_token;
}

export async function login(email: string, password: string) {
  const { data } = await api.post<LoginResponse>('/auth/login', { email, password });
  return data;
}

export async function getCurrentUser() {
  const { data } = await api.get<User>('/users/me');
  return data;
}

/** The first page of products, with the web app's default paging. */
export async function getProducts() {
  const { data } = await api.get<{ products: Product[] }>('/products');
  return data.products;
}

export async function getProduct(id: number) {
  const { data } = await api.get<Product>(`/products/${id}`);
  return data;
}

export async function getCart() {
  const { data } = await api.get<Cart>('/cart');
  return data;
}

export async function addToCart(productId: number, quantity: number) {
  await api.post('/cart', { product_id: productId, quantity });
}

export async function updateCartItem(itemId: number, quantity: number) {
  await api.put(`/cart/${itemId}`, { quantity });
}

export async function removeCartItem(itemId: number) {
  await api.delete(`/cart/${itemId}`);
}

export async function clearCart() {
  await api.delete('/cart');
}

export async function createOrder(order: OrderInput) {
  const { data } = await api.post<{ id: number }>('/orders', order);
  return data;
}

/** Checks a coupon against the order and returns its discount in dollars. */
export async function validateCoupon(code: string, orderAmount: number, itemCount: number) {
  const { data } = await api.get<{ discount_amount: number }>(`/coupons/${encodeURIComponent(code)}`, {
    params: { order_amount: orderAmount, item_count: itemCount },
  });
  return data.discount_amount;
}

function toApiError(error: unknown) {
  if (error instanceof ApiError) return error;
  if (!isAxiosError(error)) return new ApiError(GENERIC_MESSAGE, null);
  if (!error.response) return new ApiError(UNREACHABLE_MESSAGE, null);

  const { status, data } = error.response;
  return new ApiError(getErrorMessage(status, data), status);
}

function getErrorMessage(status: number, body: unknown) {
  const detail = (body as { detail?: unknown } | null)?.detail;

  // Client errors carry a message meant for the user, such as "Insufficient stock".
  // Server errors may leak internals, so they get the generic message.
  if (status >= 400 && status < 500 && status !== 422 && typeof detail === 'string') {
    return detail;
  }
  if (status === 422 && Array.isArray(detail)) {
    const messages = detail.map((item) => item?.msg).filter((msg) => typeof msg === 'string');
    if (messages.length > 0) {
      return messages.join(', ');
    }
  }
  return GENERIC_MESSAGE;
}
