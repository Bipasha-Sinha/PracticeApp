# Spec: Checkout — V1

**Status**: Approved 2026-12-18
**Module**: `checkout` (see `capability-map.md`)
**Copies**: `frontend/src/pages/Checkout.jsx` and `OrderSuccess.jsx`. The coupon comes from the brief; the web checkout has none.

## Objective

Let a customer place an order and see that it worked.

## Checkout screen (`/checkout`)

- **Title**: "Checkout". **Empty cart**: "Your cart is empty" and a "Browse Products" button.
- **"Shipping Information"**: fields labelled "First Name *", "Last Name *", "Email *", "Address *", "City *", "State *" and "ZIP *". All are required; an empty field shows "This field is required" under it. The country is sent as "US", as on the web. The web has no placeholders, so neither does the app.
- **"Payment Method"**: two options, "Credit/Debit Card" (selected first, as on the web) and "Cash on Delivery", each with the web's description underneath.
- **"Coupon Code"**: input with placeholder "Enter coupon code" and an "Apply Coupon" button.
  - Calls `GET /coupons/{code}?order_amount={subtotal}&item_count={total_items}`.
  - Success: "Coupon applied: -${discount}". Failure: the backend's message, for example "Coupon not found".
  - An applied coupon is sent with the order.
- **"Order Summary"**: each item with its quantity and line total, then Subtotal, "Shipping: Free" and Total, as on the web.
- **"Place Order"**: while waiting, it reads "Processing..." and is disabled. A failure shows the backend's message on the screen.

## Placing the order (copied from the web)

1. `POST /orders` with `items` (from the cart), `payment_method` (`credit_card` or `cash_on_delivery`), `shipping_method: "standard"`, `shipping_address` (`street`, `city`, `state`, `postal_code`, `country`), `customer_notes: ""`, and `coupon_code` when one was applied.
2. Then `DELETE /cart`, and open Order success.

## Order success screen (`/order-success/[id]`)

- **Text**: "Order Placed Successfully!" and the web's thank-you text.
- **Button**: "Continue Shopping" returns to Products. Back does not return to Checkout.
- **Not copied**: "View Orders", because order history is out of scope and the web link has no page behind it.

## Test IDs

Each field's `testID` and label is its name without the asterisk (for example `First Name`). Also: `Credit/Debit Card`, `Cash on Delivery`, `Coupon Code`, `Apply Coupon`, `Place Order`, `Continue Shopping`.

## Success Criteria

- With a cart under $10,000, filling the form, choosing "Cash on Delivery" and tapping "Place Order" shows "Order Placed Successfully!".
- The order body matches the web's shape (component test with a mocked API).
- Coupon SAVE10 on a $150 subtotal shows "Coupon applied: -$15.00". NOPE shows "Coupon not found".
- An empty required field blocks the order and shows its message.

## Out of Scope

Card details (the web collects none), shipping speed choice, tax display, order history.
