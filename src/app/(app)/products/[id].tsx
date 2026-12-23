import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ErrorMessage } from '@/components/error-message';
import { QuantityStepper } from '@/components/quantity-stepper';
import { Brand, Spacing } from '@/constants/theme';
import { useCart } from '@/context/cart';
import { ApiError, getProduct, type Product } from '@/lib/api';
import { formatPrice } from '@/lib/format';

type Load =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'failed'; message: string }
  | { status: 'loaded'; product: Product };

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    void fetchProduct(Number(id)).then(setLoad);
  }, [id]);

  function retry() {
    setLoad({ status: 'loading' });
    void fetchProduct(Number(id)).then(setLoad);
  }

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <View style={styles.header}>
        <Button label="Back" onPress={goBack} variant="link" />
      </View>

      {load.status === 'loading' && <Text style={styles.message}>Loading...</Text>}
      {load.status === 'notFound' && <Text style={styles.message}>Product not found</Text>}
      {load.status === 'failed' && (
        <View style={styles.content}>
          <ErrorMessage banner message={load.message} />
          <Button label="Retry" onPress={retry} />
        </View>
      )}

      {load.status === 'loaded' && (
        <ProductDetails product={load.product} quantity={quantity} onQuantityChange={setQuantity} />
      )}
    </SafeAreaView>
  );
}

type ProductDetailsProps = {
  product: Product;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
};

type AddResult = { ok: true } | { ok: false };

function ProductDetails({ product, quantity, onQuantityChange }: ProductDetailsProps) {
  const inStock = product.stock_quantity > 0;
  const { addToCart } = useCart();
  const [adding, setAdding] = useState(false);
  const [result, setResult] = useState<AddResult | null>(null);

  // The web app shows these two messages in alerts; here they stay on screen.
  async function handleAddToCart() {
    setAdding(true);
    setResult(null);
    try {
      await addToCart(product.id, quantity);
      setResult({ ok: true });
    } catch {
      setResult({ ok: false });
    } finally {
      setAdding(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      {product.thumbnail && (
        <Image accessibilityIgnoresInvertColors source={product.thumbnail} style={styles.image} />
      )}
      <Text accessibilityRole="header" style={styles.name}>
        {product.name}
      </Text>

      <View style={styles.prices}>
        <Text style={styles.price}>{formatPrice(product.sale_price ?? product.price)}</Text>
        {product.sale_price != null && (
          <>
            <Text style={styles.oldPrice}>{formatPrice(product.price)}</Text>
            <Text style={styles.sale}>Sale!</Text>
          </>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>Description</Text>
        <Text style={styles.body}>{product.description}</Text>
      </View>

      <View style={styles.section}>
        {product.brand && <Detail label="Brand" value={product.brand} />}
        {product.category && <Detail label="Category" value={product.category} />}
        {product.sku && <Detail label="SKU" value={product.sku} />}
        <Text style={styles.body}>
          <Text style={styles.detailLabel}>Stock: </Text>
          <Text style={inStock ? styles.inStock : styles.outOfStock}>
            {inStock ? `${product.stock_quantity} available` : 'Out of Stock'}
          </Text>
        </Text>
      </View>

      {inStock ? (
        <>
          <QuantityStepper value={quantity} max={product.stock_quantity} onChange={onQuantityChange} />
          <Button
            disabled={adding}
            label="Add to Cart"
            onPress={() => void handleAddToCart()}
          />
          {result?.ok === true && (
            <Text accessibilityLiveRegion="polite" style={styles.added}>
              Product added to cart!
            </Text>
          )}
          {result?.ok === false && <ErrorMessage banner message="Failed to add product to cart" />}
        </>
      ) : (
        <Button disabled label="Out of Stock" onPress={() => {}} />
      )}
    </ScrollView>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <Text style={styles.body}>
      <Text style={styles.detailLabel}>{label}: </Text>
      {value}
    </Text>
  );
}

async function fetchProduct(id: number): Promise<Load> {
  try {
    return { status: 'loaded', product: await getProduct(id) };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { status: 'notFound' };
    }
    const message = error instanceof Error ? error.message : 'Something went wrong. Please try again.';
    return { status: 'failed', message };
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Brand.screen },
  header: { flexDirection: 'row', paddingHorizontal: Spacing.two },
  content: { gap: Spacing.three, padding: Spacing.three, paddingBottom: Spacing.five },
  message: { padding: Spacing.four, fontSize: 16, textAlign: 'center', color: Brand.muted },
  image: { width: '100%', aspectRatio: 1, borderRadius: Spacing.two },
  name: { fontSize: 26, fontWeight: 700, color: Brand.heading },
  prices: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.three },
  price: { fontSize: 26, fontWeight: 700, color: Brand.button },
  oldPrice: { fontSize: 18, color: Brand.muted, textDecorationLine: 'line-through' },
  sale: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: Spacing.three,
    overflow: 'hidden',
    fontSize: 14,
    fontWeight: 600,
    color: Brand.error,
    backgroundColor: Brand.errorBackground,
  },
  section: { gap: Spacing.one },
  heading: { fontSize: 18, fontWeight: 600, color: Brand.heading },
  body: { fontSize: 15, lineHeight: 22, color: Brand.label },
  detailLabel: { fontWeight: 600 },
  inStock: { color: '#15803d' },
  added: { fontSize: 16, fontWeight: 600, textAlign: 'center', color: '#15803d' },
  outOfStock: { color: Brand.error },
});
