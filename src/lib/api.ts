export const REQUEST_TIMEOUT_MS = 12_000;

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';
const UNREACHABLE_MESSAGE = "Can't reach the server. Check your connection and try again.";
const MISSING_URL_MESSAGE =
  'EXPO_PUBLIC_API_URL is not set. Copy .env.example to .env.local, then restart Expo.';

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

export function login(email: string, password: string) {
  return request<LoginResponse>('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
}

export function getCurrentUser(token: string) {
  return request<User>('/users/me', { headers: { Authorization: `Bearer ${token}` } });
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  // Expo only inlines this variable when it is written out in full.
  const baseUrl = process.env.EXPO_PUBLIC_API_URL;
  if (!baseUrl) {
    throw new ApiError(MISSING_URL_MESSAGE, null);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    let response: Response;
    try {
      response = await fetch(`${baseUrl}${path}`, { ...init, signal: controller.signal });
    } catch {
      throw new ApiError(UNREACHABLE_MESSAGE, null);
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw controller.signal.aborted
        ? new ApiError(UNREACHABLE_MESSAGE, null)
        : new ApiError(GENERIC_MESSAGE, response.status);
    }

    if (!response.ok) {
      throw new ApiError(getErrorMessage(response.status, body), response.status);
    }
    return body as T;
  } finally {
    clearTimeout(timer);
  }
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
