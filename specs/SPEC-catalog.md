# Spec: Catalog — V1

**Status**: Approved 2026-12-18
**Module**: `catalog` (see `capability-map.md`). Shared rules, stack, commands and boundaries are in the map.
**Copies**: `frontend/src/pages/Products.jsx` and `ProductDetail.jsx`

## Objective

Let a signed-in customer find a product and open its details.

## Products screen (`/`)

- **Header**: title "Our Products", plus "Cart" and "Logout" buttons.
- **Data**: `GET /products` with the web's default parameters, returning 20 per page. The store has 15 products.
- **Loading**: "Loading products...". **Failure**: "Failed to load products" with a "Retry" button. (The web app only logs this failure, but the brief requires visible errors.)
- **Search**: input labelled "Search", placeholder "Search products...". Filters the loaded products as you type, by name or description, ignoring case, as the web app does.
- **Product rows**: each shows the name, the price, and "Out of Stock" when the stock is 0. A sale shows the sale price, with the original price struck through. Tapping a row opens the product; its label and `testID` are the product name.
- **No matches**: "No products found".
- **Images**: shown only when the product has a thumbnail. None of the seeded products has one.
- **Not copied**: the web's icon-only add-to-cart button on each card, which has no visible text. Products are added from the detail screen.

## Product detail screen (`/products/[id]`)

- **Data**: `GET /products/{id}`. **Loading**: "Loading...". **Not found**: "Product not found".
- **Content**: name, price (with sale price and "Sale!" when on sale), "Description", and Brand, Category and SKU when present.
- **Stock**: "{n} available", or "Out of Stock".
- **Quantity**: label "Quantity", with buttons "-" and "+" and a numeric input. The value stays between 1 and the stock, as on the web.
- **Add to Cart**: the button and its result belong to `cart`. When the product is out of stock, a disabled "Out of Stock" button replaces it.
- **Back**: a "Back" button returns to Products.

## Test IDs

`Search`, `Cart`, `Logout`, `Retry`, `Back`, `-`, `+`, `Quantity`, and each product's name. Each matches its visible text.

## Success Criteria

- Typing "iPhone" in Search leaves only "iPhone 15 Pro Max".
- Tapping it shows "$1099.99", "$1199.99", "Sale!" and "50 available".
- Quantity cannot go below 1 or above the stock.
- Each state above has a component test.

## Out of Scope

Categories, filters, sorting, paging beyond the first 20 products, image galleries.
