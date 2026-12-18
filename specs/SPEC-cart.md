# Spec: Cart — V1

**Status**: Proposed 2026-12-18
**Module**: `cart` (see `capability-map.md`)
**Copies**: `frontend/src/context/CartContext.jsx`, `pages/Cart.jsx` and the "Add to Cart" part of `ProductDetail.jsx`

## Objective

Let a customer put products in the cart, adjust it, and go to checkout.

## Cart state

React Context, mirroring the web `CartContext`:
- Loads `GET /cart` after login, and clears on logout.
- After each successful add, update or remove, it reloads the cart.
- When a request fails, it does not reload. The web app does the same.

## Add to Cart (on product detail)

- **Request**: `POST /cart` with `{ product_id, quantity }`.
- **Success**: shows "Product added to cart!".
- **Failure**: shows "Failed to add product to cart".
- Both appear as text on the screen, where the web uses alerts.

## Cart screen (`/cart`)

- **Loading**: "Loading cart...".
- **Empty**: "Your cart is empty", "Add some products to get started!" and a "Browse Products" button.
- **Each item**: name, price, line total, quantity, and buttons "-", "+" and "Remove".
  - "-" does nothing at quantity 1, as on the web.
  - "+" and "-" call `PUT /cart/{item_id}`. "Remove" calls `DELETE /cart/{item_id}`.
- **Failed action**: the backend's message, or "Something went wrong. Please try again.", appears on the screen.
- **"Order Summary"**: "Items" (`total_items`), "Subtotal", "Shipping: Free" and "Total", copied from the web.
- **Buttons**: "Proceed to Checkout" and "Continue Shopping".
- **Prices**: the item price and line total use the product's current price, meaning the sale price when there is one. The web shows the regular price there, so its line totals disagree with its own subtotal.

## Test IDs

`Add to Cart`, `Proceed to Checkout`, `Continue Shopping`, `Browse Products`. Each item's controls are `-`, `+` and `Remove`, with `testID`s suffixed by the item id (for example `Remove-51`).

## Success Criteria

- Adding the same product twice increases its quantity.
- Remove takes the item off the list, and the summary updates.
- A failed + shows an error on screen. This is expected with the current backend (see Known Risks in the map).
- "Proceed to Checkout" opens Checkout.
- Each state above has a component test.

## Out of Scope

Clear Cart button, cart badge counts, saved-for-later.
