import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';

import { addToCart as postCartItem, getCart, type Cart } from '@/lib/api';

type CartState = {
  /** Null before the first load, and after a failed load, as on the web. */
  cart: Cart | null;
  loading: boolean;
  /** Reload the cart. Never rejects. */
  refresh: () => Promise<void>;
  /** Rejects with the API error; the cart is reloaded only on success. */
  addToCart: (productId: number, quantity: number) => Promise<void>;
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

  function show(loaded: Cart | null) {
    setCart(loaded);
    setLoading(false);
  }

  async function refresh() {
    setLoading(true);
    show(await fetchCart());
  }

  useEffect(() => {
    void fetchCart().then(show);
  }, []);

  async function addToCart(productId: number, quantity: number) {
    await postCartItem(productId, quantity);
    await refresh();
  }

  return <CartContext value={{ cart, loading, refresh, addToCart }}>{children}</CartContext>;
}
