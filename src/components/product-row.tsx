import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand, Spacing } from '@/constants/theme';
import type { Product } from '@/lib/api';
import { formatPrice } from '@/lib/format';

type ProductRowProps = {
  product: Product;
  onPress: () => void;
};

export function ProductRow({ product, onPress }: ProductRowProps) {
  return (
    <Pressable
      accessibilityLabel={product.name}
      accessibilityRole="button"
      onPress={onPress}
      testID={product.name}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {product.thumbnail && (
        <Image accessibilityIgnoresInvertColors source={product.thumbnail} style={styles.image} />
      )}
      <View style={styles.info}>
        <Text style={styles.name}>{product.name}</Text>
        <View style={styles.prices}>
          <Text style={styles.price}>{formatPrice(product.sale_price ?? product.price)}</Text>
          {product.sale_price != null && (
            <Text style={styles.oldPrice}>{formatPrice(product.price)}</Text>
          )}
        </View>
        {product.stock_quantity === 0 && <Text style={styles.outOfStock}>Out of Stock</Text>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.two,
    backgroundColor: Brand.card,
  },
  pressed: { opacity: 0.6 },
  image: { width: 56, height: 56, borderRadius: Spacing.one },
  info: { flex: 1, gap: Spacing.one },
  name: { fontSize: 16, fontWeight: 600, color: Brand.heading },
  prices: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  price: { fontSize: 16, fontWeight: 700, color: Brand.button },
  oldPrice: { fontSize: 14, color: Brand.muted, textDecorationLine: 'line-through' },
  outOfStock: { fontSize: 14, color: Brand.error },
});
