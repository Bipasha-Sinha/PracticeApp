import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Brand, Spacing } from '@/constants/theme';
import type { CartItem } from '@/lib/api';
import { formatAmount } from '@/lib/format';

type CartItemRowProps = {
  item: CartItem;
  disabled: boolean;
  onChangeQuantity: (quantity: number) => void;
  onRemove: () => void;
};

/**
 * One cart line. Prices use the product's current price (the sale price when
 * there is one), so line totals add up to the backend's subtotal.
 */
export function CartItemRow({ item, disabled, onChangeQuantity, onRemove }: CartItemRowProps) {
  const { product } = item;
  const price = product ? (product.sale_price ?? product.price) : 0;

  return (
    <View style={styles.row}>
      {product?.thumbnail && (
        <Image accessibilityIgnoresInvertColors source={product.thumbnail} style={styles.image} />
      )}
      <View style={styles.info}>
        <View style={styles.top}>
          <Text style={styles.name}>{product?.name || 'Product'}</Text>
          <Text style={styles.lineTotal}>{formatAmount(price * item.quantity)}</Text>
        </View>
        <Text style={styles.price}>{formatAmount(price)}</Text>

        <View style={styles.controls}>
          <Button
            disabled={disabled}
            label="-"
            // As on the web, "-" does nothing at quantity 1; Remove deletes the item.
            onPress={() => item.quantity > 1 && onChangeQuantity(item.quantity - 1)}
            testID={`--${item.id}`}
            variant="secondary"
          />
          <Text accessibilityLabel={`Quantity ${item.quantity}`} style={styles.quantity} testID={`Quantity-${item.id}`}>
            {item.quantity}
          </Text>
          <Button
            disabled={disabled}
            label="+"
            onPress={() => onChangeQuantity(item.quantity + 1)}
            testID={`+-${item.id}`}
            variant="secondary"
          />
          <Button
            disabled={disabled}
            label="Remove"
            onPress={onRemove}
            style={styles.remove}
            testID={`Remove-${item.id}`}
            variant="secondary"
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.two,
    backgroundColor: '#ffffff',
  },
  image: { width: 64, height: 64, borderRadius: Spacing.one },
  info: { flex: 1, gap: Spacing.one },
  top: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.two },
  name: { flexShrink: 1, fontSize: 16, fontWeight: 600, color: Brand.heading },
  lineTotal: { fontSize: 16, fontWeight: 600, color: Brand.heading },
  price: { fontSize: 14, color: Brand.muted },
  controls: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginTop: Spacing.one },
  quantity: { minWidth: 32, fontSize: 16, fontWeight: 600, textAlign: 'center', color: Brand.heading },
  remove: { marginLeft: 'auto' },
});
