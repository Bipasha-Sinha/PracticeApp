import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ErrorMessage } from '@/components/error-message';
import { ProductRow } from '@/components/product-row';
import { TextField } from '@/components/text-field';
import { Brand, Spacing } from '@/constants/theme';
import { useSession } from '@/context/session';
import { getProducts, type Product } from '@/lib/api';
import { filterProducts } from '@/lib/filter-products';

type Load = { status: 'loading' } | { status: 'failed' } | { status: 'loaded'; products: Product[] };

export default function ProductsScreen() {
  const { signOut } = useSession();
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [searchTerm, setSearchTerm] = useState('');
  const [logoutError, setLogoutError] = useState<string | null>(null);

  useEffect(() => {
    void fetchProducts().then(setLoad);
  }, []);

  function retry() {
    setLoad({ status: 'loading' });
    void fetchProducts().then(setLoad);
  }

  async function handleLogout() {
    setLogoutError(null);
    try {
      await signOut();
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : "Couldn't log out. Please try again.");
    }
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          Our Products
        </Text>
        <View style={styles.headerButtons}>
          <Button label="Cart" onPress={() => router.push('/cart')} variant="secondary" />
          <Button label="Logout" onPress={() => void handleLogout()} variant="secondary" />
        </View>
      </View>
      {logoutError && <ErrorMessage banner message={logoutError} style={styles.spaced} />}

      <View style={styles.spaced}>
        <TextField
          autoCapitalize="none"
          autoCorrect={false}
          label="Search"
          onChangeText={setSearchTerm}
          placeholder="Search products..."
          returnKeyType="search"
          value={searchTerm}
        />
      </View>

      {load.status === 'loading' && <Text style={styles.message}>Loading products...</Text>}

      {load.status === 'failed' && (
        <View style={styles.spaced}>
          <ErrorMessage banner message="Failed to load products" />
          <Button label="Retry" onPress={retry} />
        </View>
      )}

      {load.status === 'loaded' && (
        <FlatList
          contentContainerStyle={styles.list}
          data={filterProducts(load.products, searchTerm)}
          keyboardShouldPersistTaps="handled"
          keyExtractor={(product) => String(product.id)}
          ListEmptyComponent={<Text style={styles.message}>No products found</Text>}
          renderItem={({ item }) => (
            <ProductRow product={item} onPress={() => router.push(`/products/${item.id}`)} />
          )}
        />
      )}
    </SafeAreaView>
  );
}

async function fetchProducts(): Promise<Load> {
  try {
    return { status: 'loaded', products: await getProducts() };
  } catch {
    return { status: 'failed' };
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Brand.screen },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  headerButtons: { flexDirection: 'row', gap: Spacing.two },
  title: { flexShrink: 1, fontSize: 24, fontWeight: 700, color: Brand.heading },
  spaced: { gap: Spacing.three, paddingHorizontal: Spacing.three, paddingBottom: Spacing.three },
  list: { gap: Spacing.two, paddingHorizontal: Spacing.three, paddingBottom: Spacing.four },
  message: { padding: Spacing.four, fontSize: 16, textAlign: 'center', color: Brand.muted },
});
