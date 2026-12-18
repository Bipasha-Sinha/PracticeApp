/**
 * The TestNeo backend address. This is the only place it is set.
 *
 * Set EXPO_PUBLIC_API_URL in .env.local (see .env.example) to override it.
 * The fallback is the Android emulator's name for the computer running it.
 */
export function getApiUrl() {
  // Expo only inlines this variable when it is written out in full.
  return process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:9000';
}
