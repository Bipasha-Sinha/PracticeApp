import { ApiError, getCurrentUser, login, REQUEST_TIMEOUT_MS } from '@/lib/api';

const user = {
  id: 3,
  email: 'john@test.com',
  username: 'john_doe',
  first_name: 'John',
  last_name: 'Doe',
  role: 'customer',
};

const fetchMock = jest.fn();
const originalFetch = globalThis.fetch;
const originalUrl = process.env.EXPO_PUBLIC_API_URL;

function respond(status: number, body: unknown) {
  fetchMock.mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
}

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock;
  process.env.EXPO_PUBLIC_API_URL = 'http://api.test';
});

afterAll(() => {
  globalThis.fetch = originalFetch;
  process.env.EXPO_PUBLIC_API_URL = originalUrl;
});

describe('login', () => {
  it('posts the credentials as JSON and returns the token and user', async () => {
    respond(200, { access_token: 'abc', refresh_token: 'def', user });

    await expect(login('john@test.com', ' pass ')).resolves.toMatchObject({
      access_token: 'abc',
      user,
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('http://api.test/auth/login');
    expect(init.method).toBe('POST');
    expect(init.headers['Content-Type']).toBe('application/json');
    expect(JSON.parse(init.body)).toEqual({ email: 'john@test.com', password: ' pass ' });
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

  it('shows a generic message when the body is not JSON', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 502,
      json: async () => {
        throw new SyntaxError('Unexpected token <');
      },
    });

    await expect(login('a@b.co', 'x')).rejects.toMatchObject({
      status: 502,
      message: 'Something went wrong. Please try again.',
    });
  });

  it('reports an unreachable server', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));

    await expect(login('a@b.co', 'x')).rejects.toMatchObject({
      status: null,
      message: "Can't reach the server. Check your connection and try again.",
    });
  });

  it('gives up within 15 seconds when the server does not answer', async () => {
    jest.useFakeTimers();
    try {
      fetchMock.mockImplementation(
        (_url, init) =>
          new Promise((_resolve, reject) => {
            init.signal.addEventListener('abort', () => reject(new Error('Aborted')));
          }),
      );

      const result = expect(login('a@b.co', 'x')).rejects.toMatchObject({ status: null });
      expect(REQUEST_TIMEOUT_MS).toBeLessThanOrEqual(15_000);
      jest.advanceTimersByTime(REQUEST_TIMEOUT_MS);
      await result;
    } finally {
      jest.useRealTimers();
    }
  });

  it('explains a missing API URL without sending a request', async () => {
    delete process.env.EXPO_PUBLIC_API_URL;

    const error = await login('a@b.co', 'x').catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toContain('EXPO_PUBLIC_API_URL');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('getCurrentUser', () => {
  it('sends the token and returns the user', async () => {
    respond(200, user);

    await expect(getCurrentUser('abc')).resolves.toEqual(user);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('http://api.test/users/me');
    expect(init.headers.Authorization).toBe('Bearer abc');
  });

  it('rejects with status 401 for a bad token', async () => {
    respond(401, { detail: 'Could not validate credentials' });

    await expect(getCurrentUser('bad')).rejects.toMatchObject({ status: 401 });
  });
});
