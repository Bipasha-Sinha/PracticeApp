import { AxiosError, type InternalAxiosRequestConfig } from 'axios';

import { getApiUrl } from '@/config';
import { api, getCurrentUser, login, REQUEST_TIMEOUT_MS } from '@/lib/api';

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
  it('sends the token and returns the user', async () => {
    respond(200, user);

    await expect(getCurrentUser('abc')).resolves.toEqual(user);

    expect(lastRequest().url).toBe('/users/me');
    expect(lastRequest().headers.Authorization).toBe('Bearer abc');
  });

  it('rejects with status 401 for a bad token', async () => {
    respond(401, { detail: 'Could not validate credentials' });

    await expect(getCurrentUser('bad')).rejects.toMatchObject({ status: 401 });
  });
});
