import type { Product } from '@/lib/api';

/** Same rule as the web app: name or description contains the term, ignoring case. */
export function filterProducts(products: Product[], searchTerm: string) {
  const term = searchTerm.toLowerCase();
  return products.filter(
    (product) =>
      product.name.toLowerCase().includes(term) ||
      (product.description ?? '').toLowerCase().includes(term),
  );
}
