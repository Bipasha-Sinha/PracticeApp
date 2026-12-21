import { createContext, use, useCallback, useEffect, useState, type PropsWithChildren } from 'react';

import {
  addToCart as postCartItem,
  clearCart as deleteCart,
  getCart,
  removeCartItem,
  updateCartItem as putCartItem,
  type Cart,
} from '@/lib/api';

type CartState = {
  /** Null before the first load, and after a failed load, as on the web. */
  cart: Cart | null;
  loading: boolean;
  /** Reload the cart. Never rejects. */
  refresh: () => Promise<void>;
  /** Rejects with the API error; the cart is reloaded only on success. */
  addToCart: (productId: number, quantity: number) => Promise<void>;
  /** Rejects with the API error; the cart is reloaded only on success. */
  updateCartItem: (itemId: number, quantity: number) => Promise<void>;
  /** Rejects with the API error; the cart is reloaded only on success. */
  removeFromCart: (itemId: number) => Promise<void>;
  /** Rejects with the API error. Empties the cart without reloading, as on the web. */
  clearCart: () => Promise<void>;
};

/** Null when loading fails, as on the web. Never rejects. */
async function fetchCart(): Promise<Cart | null> {
  try {
    return await getCart();
  } catch {
    return null;
  }
}

const CartContext = createContext<CartState | null>(null);

export function useCart() {
  const cart = use(CartContext);
  if (!cart) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return cart;
}

/**
 * Mirrors the web app's CartContext. Mount it only for signed-in screens: it
 * loads the cart when it mounts, and logging out unmounts it, clearing the cart.
 */
export function CartProvider({ children }: PropsWithChildren) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);

  // Stable, so screens can reload the cart from an effect without looping.
  const refresh = useCallback(async () => {
    setLoading(true);
    const loaded = await fetchCart();
    setCart(loaded);
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchCart().then((loaded) => {
      setCart(loaded);
      setLoading(false);
    });
  }, []);

  async function addToCart(productId: number, quantity: number) {
    await postCartItem(productId, quantity);
    await refresh();
  }

  async function updateCartItem(itemId: number, quantity: number) {
    await putCartItem(itemId, quantity);
    await refresh();
  }

  async function removeFromCart(itemId: number) {
    await removeCartItem(itemId);
    await refresh();
  }

  async function clearCart() {
    await deleteCart();
    setCart(null);
  }

  return (
    <CartContext value={{ cart, loading, refresh, addToCart, updateCartItem, removeFromCart, clearCart }}>
      {children}
    </CartContext>
  );
}
