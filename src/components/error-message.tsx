import { useEffect } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import { Brand, Spacing } from '@/constants/theme';

type ErrorMessageProps = {
  message: string;
  /** A boxed banner, for errors about a whole form or screen. */
  banner?: boolean;
  style?: StyleProp<TextStyle>;
};

/** Visible error text, announced by screen readers when it appears. */
export function ErrorMessage({ message, banner, style }: ErrorMessageProps) {
  useEffect(() => {
    // Android announces live regions by itself; iOS has no equivalent.
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(message);
    }
  }, [message]);

  return (
    <Text
      accessibilityLiveRegion="assertive"
      accessibilityRole="alert"
      style={[styles.error, banner && styles.banner, style]}>
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  error: { fontSize: 14, color: Brand.error },
  banner: {
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.errorBorder,
    borderRadius: Spacing.one,
    backgroundColor: Brand.errorBackground,
  },
});
