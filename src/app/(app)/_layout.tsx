import { Stack } from 'expo-router';

import { CartProvider } from '@/context/cart';

export default function SignedInLayout() {
  return (
    <CartProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </CartProvider>
  );
}
