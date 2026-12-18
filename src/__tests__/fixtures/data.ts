import type { Product, User } from '@/lib/api';

export const john: User = {
  id: 3,
  email: 'john@test.com',
  username: 'john_doe',
  first_name: 'John',
  last_name: 'Doe',
  role: 'customer',
};

function product(fields: Partial<Product> & Pick<Product, 'id' | 'name' | 'price'>): Product {
  return {
    description: null,
    sale_price: null,
    stock_quantity: 10,
    brand: null,
    category: null,
    sku: null,
    thumbnail: null,
    ...fields,
  };
}

export const iphone = product({
  id: 1,
  name: 'iPhone 15 Pro Max',
  description: 'Latest iPhone with titanium design',
  price: 1199.99,
  sale_price: 1099.99,
  stock_quantity: 50,
  brand: 'Apple',
  category: 'electronics',
  sku: 'IPH-15PM',
});

export const tv = product({
  id: 7,
  name: 'Samsung 4K Smart TV',
  description: '55-inch 4K Ultra HD Smart TV',
  price: 699.99,
  stock_quantity: 25,
  brand: 'Samsung',
});

export const gatsby = product({
  id: 8,
  name: 'The Great Gatsby',
  description: 'Classic American novel',
  price: 12.99,
  stock_quantity: 0,
});

export const products = [iphone, tv, gatsby];
