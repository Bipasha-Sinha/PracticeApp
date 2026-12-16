# Capability Map: TestNeo Ecom Customer App (Android)

**Status**: Proposed 2026-12-16, awaiting approval
**Source**: Intern brief, "ecom customer mobile app (Android) for TestNeo mobile automation demo"

**Goal**: a TestNeo plain-English test logs in as john, searches for a product, adds it to the cart, checks out with Cash on Delivery and sees "Order Placed Successfully!".

| Module id | Responsibility | Depends on |
|---|---|---|
| `test-harness` | Emulator and Appium running, proven on the Android Settings app. No app code. | — |
| `session` | Login, stay signed in, token refresh, logout, API client, API URL setting, shared labelled button/input components | — |
| `catalog` | Products list, search, product detail with quantity | `session` |
| `cart` | Cart state, "Add to Cart" on product detail, cart screen, "Proceed to Checkout" | `session`, `catalog` |
| `checkout` | Shipping form, payment method, coupon, "Place Order", order success screen | `session`, `cart` |
| `handover` | Debug APK, one-page README, full TestNeo run | all |

Build order: `test-harness` and `session` → `catalog` → **first TestNeo run** → `cart` → `checkout` → `handover`

Each module gets its own spec, reviewed before its plan and code. The testability rules in the brief apply to every module.

## Existing work

`specs/001-login-screen` (tasks 1-5 built) becomes the base of `session`. A delta spec will cover what the brief changes:

- axios replaces `fetch`
- token refresh is added
- every control gets a `testID` and an `accessibilityLabel` matching its visible text
- the native alert on a failed logout becomes on-screen text
- the Products screen replaces the placeholder home
- iOS support is dropped, and testing moves to an emulator

Unfinished login tasks 6-8 move into `session` and `handover`.

## Backend facts that affect the specs

Checked on 2026-12-16 by running a throwaway copy of the backend and database.

| Fact | Affects |
|---|---|
| `PUT /cart/{id}` saves the new quantity, then returns a 500 | `cart` |
| Each backend start adds up to 3 random products to every user's cart. John's holds 8, worth $10,535.86 | `cart`, `checkout` |
| Orders above $10,000 are rejected: "Order maximum is $10000.0" | `checkout` |
| `POST /orders` orders what is in the server cart and ignores the `items` sent | `checkout` |
| Orders add 10% tax, plus $5 shipping below $50. The web checkout shows neither | `checkout` |
| `GET /coupons/{code}` also needs `order_amount` and `item_count`; codes are case-sensitive | `checkout` |
| `POST /orders` silently ignores an invalid coupon | `checkout` |
| `POST /auth/refresh` needs the token in the query string; copying the web's JSON body fails with a 422 | `session` |
| A wrong password returns "Incorrect email or password", not "Invalid credentials" | `session` |
| `total_items` counts distinct products, not units | `cart` |

## Out of Scope

Register, wishlist, reviews, the admin portal, order history, iOS, the browser version, and any backend change.

The web success page has a "View Orders" link, but the web app has no such page. The mobile app omits it.

## Open Questions

1. Has the TestNeo team confirmed that mobile execution works on the current build?
2. Where are `MOBILE_POC_SETUP.md` and `TESTNEO_MOBILE.md`? No `testneo-api` repo was found on this Mac.
3. May the app include a "Clear Cart" button? It uses `DELETE /cart`, which the web app calls but the brief does not list. **Proposed**: yes, so a test can start from an empty cart.
4. May the app work around the quantity-change 500 by reloading the cart and checking whether the change was saved? **Proposed**: yes, since the backend must not change.
