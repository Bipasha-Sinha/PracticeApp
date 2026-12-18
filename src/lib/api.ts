import { create, isAxiosError } from 'axios';

import { getApiUrl } from '@/config';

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

api.interceptors.request.use((config) => {
  config.baseURL = getApiUrl();
  return config;
});

api.interceptors.response.use(undefined, (error: unknown) => {
  throw toApiError(error);
});

export async function login(email: string, password: string) {
  const { data } = await api.post<LoginResponse>('/auth/login', { email, password });
  return data;
}

export async function getCurrentUser(token: string) {
  const { data } = await api.get<User>('/users/me', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data;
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

  if (status === 401 && typeof detail === 'string') {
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
