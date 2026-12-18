import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';

export type Tokens = { access: string; refresh: string | null };

// Undefined until first read, so each launch reads secure storage once.
let cache: Tokens | null | undefined;

export async function loadTokens(): Promise<Tokens | null> {
  if (cache === undefined) {
    const access = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
    cache = access ? { access, refresh: await SecureStore.getItemAsync(REFRESH_TOKEN_KEY) } : null;
  }
  return cache;
}

export async function saveTokens(tokens: Tokens) {
  await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, tokens.access);
  if (tokens.refresh) {
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refresh);
  } else {
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  }
  cache = tokens;
}

export async function clearTokens() {
  cache = null;
  await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
  await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
}

/** Tests only: forget the in-memory copy so the next read hits storage. */
export function resetTokenCache() {
  cache = undefined;
}
