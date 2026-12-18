import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import { Brand, Spacing } from '@/constants/theme';

type QuantityStepperProps = {
  value: number;
  max: number;
  onChange: (value: number) => void;
};

/** Label "Quantity", with "-", a number field and "+". Keeps the value between 1 and `max`. */
export function QuantityStepper({ value, max, onChange }: QuantityStepperProps) {
  const clamp = (next: number) => Math.max(1, Math.min(max, next));

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Quantity</Text>
      <View style={styles.row}>
        <Button label="-" onPress={() => onChange(clamp(value - 1))} variant="secondary" />
        <TextInput
          accessibilityLabel="Quantity"
          keyboardType="number-pad"
          onChangeText={(text) => onChange(clamp(parseInt(text, 10) || 1))}
          testID="Quantity"
          style={styles.input}
          value={String(value)}
        />
        <Button label="+" onPress={() => onChange(clamp(value + 1))} variant="secondary" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.two },
  label: { fontSize: 14, fontWeight: 500, color: Brand.label },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  input: {
    width: 72,
    minHeight: 48,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: Spacing.two,
    backgroundColor: Brand.card,
    fontSize: 16,
    textAlign: 'center',
    color: Brand.heading,
  },
});
