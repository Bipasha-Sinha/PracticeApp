import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StyleSheet, Text, useColorScheme, View } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { ConnectionError } from '@/components/connection-error';
import { Brand } from '@/constants/theme';
import { SessionProvider, useSession } from '@/context/session';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <SessionProvider>
        <RootNavigator />
      </SessionProvider>
      <AnimatedSplashOverlay />
    </ThemeProvider>
  );
}

function RootNavigator() {
  const session = useSession();

  // Checking a saved login: show neither screen, so Login never flashes.
  if (session.status === 'loading') {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }
  if (session.status === 'offline') {
    return (
      <ConnectionError
        message={session.message}
        onRetry={session.retry}
        onLogout={() => void session.signOut().catch(() => {})}
      />
    );
  }

  const signedIn = session.status === 'signedIn';

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(app)/index" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Brand.screen },
  loadingText: { fontSize: 16, color: Brand.muted },
});
