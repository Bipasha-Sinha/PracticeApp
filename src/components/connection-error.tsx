import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Brand, Spacing } from '@/constants/theme';

type ConnectionErrorProps = {
  message: string;
  onRetry: () => void;
  onLogout: () => void;
};

export function ConnectionError({ message, onRetry, onLogout }: ConnectionErrorProps) {
  return (
    <View style={styles.container}>
      <Text accessibilityLiveRegion="assertive" accessibilityRole="alert" style={styles.message}>
        {message}
      </Text>
      <Button label="Retry" onPress={onRetry} style={styles.button} />
      <Button label="Logout" onPress={onLogout} variant="secondary" style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
    backgroundColor: Brand.screen,
  },
  message: { fontSize: 16, textAlign: 'center', color: Brand.heading },
  button: { alignSelf: 'stretch' },
});
