import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { CartItemRow } from '@/components/cart-item';
import { ErrorMessage } from '@/components/error-message';
import { Brand, Spacing } from '@/constants/theme';
import { useCart } from '@/context/cart';
import { formatAmount } from '@/lib/format';

// TODO(H1): drop the cast once the checkout route exists.
const CHECKOUT = '/checkout' as Href;

export default function CartScreen() {
  const { cart, loading, refresh, updateCartItem, removeFromCart } = useCart();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reload on open, so a quantity the backend saved despite an error shows up.
  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function backToProducts() {
    if (router.canGoBack()) {
      router.dismissTo('/');
    } else {
      router.replace('/');
    }
  }

  const items = cart?.items ?? [];

  if (loading && !cart) {
    return (
      <SafeAreaView style={styles.screen}>
        <Text style={styles.message}>Loading cart...</Text>
      </SafeAreaView>
    );
  }

  if (items.length === 0) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.empty}>
          <Text accessibilityRole="header" style={styles.title}>
            Your cart is empty
          </Text>
          <Text style={styles.muted}>Add some products to get started!</Text>
          <Button label="Browse Products" onPress={backToProducts} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>
          Shopping Cart
        </Text>
        {error && <ErrorMessage banner message={error} />}

        {items.map((item) => (
          <CartItemRow
            disabled={busy}
            item={item}
            key={item.id}
            onChangeQuantity={(quantity) => void run(() => updateCartItem(item.id, quantity))}
            onRemove={() => void run(() => removeFromCart(item.id))}
          />
        ))}

        <View style={styles.summary}>
          <Text style={styles.heading}>Order Summary</Text>
          <SummaryRow label="Items" value={String(cart?.total_items ?? 0)} />
          <SummaryRow label="Subtotal" value={formatAmount(cart?.total_amount ?? 0)} />
          <SummaryRow label="Shipping" value="Free" />
          <SummaryRow strong label="Total" value={formatAmount(cart?.total_amount ?? 0)} />
          <Button label="Proceed to Checkout" onPress={() => router.push(CHECKOUT)} />
          <Button label="Continue Shopping" onPress={backToProducts} variant="link" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SummaryRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={[styles.summaryRow, strong && styles.totalRow]}>
      <Text style={strong ? styles.totalText : styles.muted}>{label}</Text>
      <Text accessibilityLabel={`${label} ${value}`} style={strong ? styles.totalText : styles.value} testID={label}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Brand.screen },
  content: { gap: Spacing.three, padding: Spacing.three, paddingBottom: Spacing.five },
  message: { padding: Spacing.four, fontSize: 16, textAlign: 'center', color: Brand.muted },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'stretch', gap: Spacing.three, padding: Spacing.four },
  title: { fontSize: 24, fontWeight: 700, textAlign: 'center', color: Brand.heading },
  heading: { fontSize: 18, fontWeight: 600, color: Brand.heading },
  muted: { fontSize: 15, color: Brand.muted, textAlign: 'center' },
  summary: { gap: Spacing.two, padding: Spacing.three, borderRadius: Spacing.two, backgroundColor: '#ffffff' },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  value: { fontSize: 15, fontWeight: 600, color: Brand.heading },
  totalRow: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: Brand.muted, paddingTop: Spacing.two },
  totalText: { fontSize: 18, fontWeight: 700, color: Brand.heading },
});
