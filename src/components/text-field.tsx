import type { ReactNode, Ref } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { ErrorMessage } from '@/components/error-message';
import { Brand, Spacing } from '@/constants/theme';

type TextFieldProps = Omit<TextInputProps, 'accessibilityLabel' | 'testID'> & {
  /** Visible label above the field. */
  label: string;
  /**
   * Accessibility label and testID. Defaults to `label`; set it when the label
   * carries extra marks, such as "City *" → "City".
   */
  name?: string;
  error?: string;
  /** A control shown inside the field, on the right, such as a show/hide button. */
  accessory?: ReactNode;
  inputRef?: Ref<TextInputInstance>;
};

export function TextField({ label, name, error, accessory, inputRef, style, ...inputProps }: TextFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.box}>
        <TextInput
          ref={inputRef}
          accessibilityLabel={name ?? label}
          placeholderTextColor={Brand.placeholder}
          testID={name ?? label}
          style={[styles.input, style]}
          {...inputProps}
        />
        {accessory}
      </View>
      {error && <ErrorMessage message={error} />}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.two },
  label: { fontSize: 14, fontWeight: 500, color: Brand.label },
  box: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: Spacing.two,
    backgroundColor: Brand.card,
  },
  input: { flex: 1, minHeight: 46, paddingHorizontal: Spacing.three, fontSize: 16, color: Brand.heading },
});
