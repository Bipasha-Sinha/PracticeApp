import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'access_token';

export function saveToken(token: string) {
  return SecureStore.setItemAsync(ACCESS_TOKEN_KEY, token);
}

export function deleteToken() {
  return SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
}
