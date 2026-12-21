import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ErrorMessage } from '@/components/error-message';
import { TextField } from '@/components/text-field';
import { Brand, Spacing } from '@/constants/theme';
import { useCart } from '@/context/cart';
import { createOrder, validateCoupon, type OrderInput } from '@/lib/api';
import { formatAmount } from '@/lib/format';

const REQUIRED = 'This field is required';

/** The web form's fields, in its order. Each name is also the field's label, testID and accessibility label. */
const FIELDS = [
  { key: 'firstName', name: 'First Name' },
  { key: 'lastName', name: 'Last Name' },
  { key: 'email', name: 'Email' },
  { key: 'address', name: 'Address' },
  { key: 'city', name: 'City' },
  { key: 'state', name: 'State' },
  { key: 'zip', name: 'ZIP' },
] as const;

type FieldKey = (typeof FIELDS)[number]['key'];
type Shipping = Record<FieldKey, string>;

const EMPTY_SHIPPING: Shipping = {
  firstName: '',
  lastName: '',
  email: '',
  address: '',
  city: '',
  state: '',
  zip: '',
};

const PAYMENT_OPTIONS = [
  { value: 'credit_card', label: 'Credit/Debit Card', description: 'Pay securely with your card' },
  { value: 'cash_on_delivery', label: 'Cash on Delivery', description: 'Pay when you receive your order' },
] as const;

type PaymentMethod = OrderInput['payment_method'];

type CouponState =
  | { status: 'none' }
  | { status: 'applying' }
  | { status: 'applied'; code: string; discount: number }
  | { status: 'failed'; message: string };

export default function CheckoutScreen() {
  const { cart, loading, clearCart } = useCart();
  const [shipping, setShipping] = useState<Shipping>(EMPTY_SHIPPING);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('credit_card');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [coupon, setCoupon] = useState<CouponState>({ status: 'none' });

  // Editing the code drops an applied coupon, so the order only sends a code the backend accepted.
  function changeCouponCode(value: string) {
    setCouponCode(value);
    setCoupon({ status: 'none' });
  }

  async function applyCoupon() {
    if (!cart) return;
    const code = couponCode.trim();
    setCoupon({ status: 'applying' });
    try {
      const discount = await validateCoupon(code, cart.total_amount, cart.total_items);
      setCoupon({ status: 'applied', code, discount });
    } catch (failure) {
      setCoupon({
        status: 'failed',
        message: failure instanceof Error ? failure.message : 'Something went wrong. Please try again.',
      });
    }
  }

  function setField(key: FieldKey, value: string) {
    setShipping((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: undefined }));
  }

  function backToProducts() {
    if (router.canGoBack()) {
      router.dismissTo('/');
    } else {
      router.replace('/');
    }
  }

  async function placeOrder() {
    if (!cart) return;

    const missing: Partial<Record<FieldKey, string>> = {};
    for (const { key } of FIELDS) {
      if (shipping[key].trim() === '') missing[key] = REQUIRED;
    }
    setFieldErrors(missing);
    if (Object.keys(missing).length > 0) return;

    setPlacing(true);
    setError(null);
    // Built as the web Checkout page builds it. Name and email are collected but not sent, as on the web.
    const order: OrderInput = {
      items: cart.items.map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
        selected_options: item.selected_options ?? {},
      })),
      payment_method: paymentMethod,
      shipping_method: 'standard',
      shipping_address: {
        street: shipping.address.trim(),
        city: shipping.city.trim(),
        state: shipping.state.trim(),
        postal_code: shipping.zip.trim(),
        country: 'US',
      },
      customer_notes: '',
      ...(coupon.status === 'applied' && { coupon_code: coupon.code }),
    };

    let orderId: number;
    try {
      orderId = (await createOrder(order)).id;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Failed to create order. Please try again.');
      setPlacing(false);
      return;
    }

    // The order exists now, so a failure to empty the cart must not hide that.
    await clearCart().catch(() => {});
    router.replace(`/order-success/${orderId}`);
  }

  if (loading && !cart) {
    return (
      <SafeAreaView style={styles.screen}>
        <Text style={styles.message}>Loading cart...</Text>
      </SafeAreaView>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.empty}>
          <Text accessibilityRole="header" style={styles.title}>
            Your cart is empty
          </Text>
          <Text style={styles.centered}>Add some products to checkout!</Text>
          <Button label="Browse Products" onPress={backToProducts} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={styles.title}>
          Checkout
        </Text>

        <View style={styles.card}>
          <Text style={styles.heading}>Shipping Information</Text>
          {FIELDS.map(({ key, name }) => (
            <TextField
              autoCapitalize={key === 'email' ? 'none' : 'words'}
              autoComplete={key === 'email' ? 'email' : undefined}
              error={fieldErrors[key]}
              key={key}
              keyboardType={key === 'email' ? 'email-address' : 'default'}
              label={`${name} *`}
              name={name}
              onChangeText={(value) => setField(key, value)}
              value={shipping[key]}
            />
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.heading}>Payment Method</Text>
          {PAYMENT_OPTIONS.map((option) => (
            <PaymentOption
              description={option.description}
              key={option.value}
              label={option.label}
              onSelect={() => setPaymentMethod(option.value)}
              selected={paymentMethod === option.value}
            />
          ))}
        </View>

        <View style={styles.card}>
          <TextField
            autoCapitalize="characters"
            autoCorrect={false}
            label="Coupon Code"
            onChangeText={changeCouponCode}
            placeholder="Enter coupon code"
            value={couponCode}
          />
          <Button
            disabled={couponCode.trim() === '' || coupon.status === 'applying'}
            label="Apply Coupon"
            onPress={() => void applyCoupon()}
            variant="secondary"
          />
          {coupon.status === 'applied' && (
            <Text accessibilityLiveRegion="polite" style={styles.couponApplied}>
              {`Coupon applied: -${formatAmount(coupon.discount)}`}
            </Text>
          )}
          {coupon.status === 'failed' && <ErrorMessage message={coupon.message} />}
        </View>

        <View style={styles.card}>
          <Text style={styles.heading}>Order Summary</Text>
          {cart.items.map((item) => {
            const price = item.product ? (item.product.sale_price ?? item.product.price) : 0;
            return (
              <View key={item.id} style={styles.row}>
                <Text style={styles.itemName}>{`${item.product?.name ?? 'Product'} x${item.quantity}`}</Text>
                <Text style={styles.value}>{formatAmount(price * item.quantity)}</Text>
              </View>
            );
          })}
          <View style={styles.divider} />
          <SummaryRow label="Subtotal" value={formatAmount(cart.total_amount)} />
          <SummaryRow label="Shipping" value="Free" />
          <SummaryRow strong label="Total" value={formatAmount(cart.total_amount)} />
        </View>

        {error && <ErrorMessage banner message={error} />}
        <Button
          disabled={placing}
          label={placing ? 'Processing...' : 'Place Order'}
          onPress={() => void placeOrder()}
          testID="Place Order"
        />
      </ScrollView>
    </SafeAreaView>
  );
}

type PaymentOptionProps = {
  label: string;
  description: string;
  selected: boolean;
  onSelect: () => void;
};

/** A plain tappable row, the app's version of the web's radio button. */
function PaymentOption({ label, description, selected, onSelect }: PaymentOptionProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onSelect}
      style={[styles.option, selected && styles.optionSelected]}
      testID={label}>
      <View style={[styles.radio, selected && styles.radioSelected]} />
      <View style={styles.optionText}>
        <Text style={styles.optionLabel}>{label}</Text>
        <Text style={styles.muted}>{description}</Text>
      </View>
    </Pressable>
  );
}

function SummaryRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.row}>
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
  empty: { flex: 1, justifyContent: 'center', gap: Spacing.three, padding: Spacing.four },
  title: { fontSize: 24, fontWeight: 700, textAlign: 'center', color: Brand.heading },
  card: { gap: Spacing.three, padding: Spacing.three, borderRadius: Spacing.two, backgroundColor: '#ffffff' },
  heading: { fontSize: 18, fontWeight: 600, color: Brand.heading },
  centered: { fontSize: 15, textAlign: 'center', color: Brand.muted },
  muted: { fontSize: 14, color: Brand.muted },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.two },
  itemName: { flexShrink: 1, fontSize: 14, color: Brand.label },
  value: { fontSize: 15, fontWeight: 600, color: Brand.heading },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: Brand.muted },
  totalText: { fontSize: 18, fontWeight: 700, color: Brand.heading },
  option: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: Spacing.two,
  },
  optionSelected: { borderWidth: 2, borderColor: Brand.button },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: Brand.border },
  radioSelected: { borderWidth: 6, borderColor: Brand.button },
  optionText: { flex: 1, gap: Spacing.half },
  couponApplied: { fontSize: 15, fontWeight: 600, color: '#15803d' },
  optionLabel: { fontSize: 16, fontWeight: 600, color: Brand.heading },
});
