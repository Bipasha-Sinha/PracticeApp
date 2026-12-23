import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { Brand, Spacing } from '@/constants/theme';

type ButtonProps = {
  /** Visible text. Also the accessibility label, and the testID unless one is given. */
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'link';
  /** Only for controls repeated on one screen, such as "Remove-51". */
  testID?: string;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, disabled, variant = 'primary', testID, style }: ButtonProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      testID={testID ?? label}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        (pressed || disabled) && styles.dimmed,
        style,
      ]}>
      <Text style={[styles.text, variant !== 'primary' && styles.darkText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.two,
  },
  primary: { backgroundColor: Brand.button },
  secondary: { backgroundColor: Brand.secondary },
  link: { backgroundColor: 'transparent' },
  dimmed: { opacity: 0.6 },
  text: { fontSize: 16, fontWeight: 600, color: '#ffffff' },
  darkText: { color: Brand.button },
});
