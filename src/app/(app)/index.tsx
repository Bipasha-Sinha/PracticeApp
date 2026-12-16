import { StatusBar } from 'expo-status-bar';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Brand, Spacing } from '@/constants/theme';
import { useSession } from '@/context/session';

export default function HomeScreen() {
  const session = useSession();
  if (session.status !== 'signedIn') return null;

  const { user, signOut } = session;

  async function handleLogout() {
    try {
      await signOut();
    } catch {
      Alert.alert("Couldn't log out", 'Please try again.');
    }
  }

  return (
    <ThemedView style={styles.fill}>
      <StatusBar style="auto" />
      <SafeAreaView style={styles.content}>
        <ThemedText accessibilityRole="header" type="subtitle" style={styles.centered}>
          {user.first_name} {user.last_name}
        </ThemedText>
        <ThemedText themeColor="textSecondary">Role: {user.role}</ThemedText>
        <Pressable
          accessibilityRole="button"
          onPress={() => void handleLogout()}
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}>
          <Text style={styles.buttonText}>Logout</Text>
        </Pressable>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
  centered: { textAlign: 'center' },
  button: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: Spacing.five,
    borderRadius: Spacing.two,
    backgroundColor: Brand.button,
  },
  buttonPressed: { opacity: 0.6 },
  buttonText: { fontSize: 16, fontWeight: 500, color: '#ffffff' },
});
