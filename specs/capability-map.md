# Capability Map: TestNeo Ecom Customer App (Android)

**Status**: Approved 2026-12-18
**Source**: Intern brief, "ecom customer mobile app (Android) for TestNeo mobile automation demo"

**Goal now**: build the app's screens so that, on an Android phone, a user can log in as john, search for a product, add it to the cart, check out with Cash on Delivery and see "Order Placed Successfully!".

## Modules

| Module id | Responsibility | Spec | Depends on |
|---|---|---|---|
| `session` | Login, staying signed in, token refresh, logout, API client, API URL setting | `SPEC-session.md` (change to `001-login-screen`) | — |
| `catalog` | Products list, search, product detail with quantity | `SPEC-catalog.md` | `session` |
| `cart` | Cart state, "Add to Cart", cart screen, "Proceed to Checkout" | `SPEC-cart.md` | `session`, `catalog` |
| `checkout` | Shipping form, payment method, coupon, "Place Order", order success | `SPEC-checkout.md` | `session`, `cart` |

Build order: `session` → `catalog` → `cart` → `checkout`

## Rules for every module

**Behaviour comes from the web app.** Copy API calls, validation and wording from `testneo-ecommerce-demo/frontend/src` (branch `sprint3`). Add nothing the brief and the web app don't have.

**Testability (from the brief):**
- Every button, input and tappable row has visible text, plus a `testID` and an `accessibilityLabel` with the same words.
- Inputs have a visible label above them and the web's placeholder, where the web has one.
- Errors and results appear as text on the screen. No native alert popups.
- No gesture-only controls, swipe actions, long-press menus, or animations that hide controls.
- Main controls fit on screen without scrolling where possible.

**Stack**: the existing Expo SDK 58 / TypeScript project, Android only. Add `axios`. Use React Context for auth and cart, and `StyleSheet` only.

**Commands**:
```bash
npx expo start --clear     # then scan the QR code with Expo Go
npx expo lint
npx tsc --noEmit
npx jest
npx expo install <package> # the only way to add packages
```

**Testing**: Jest and React Native Testing Library, with the network mocked, in `src/__tests__/`. Manual checks happen on the user's Android phone with Expo Go against the local backend.

**Boundaries**:
- **Never**: change the backend or web repo; log tokens or passwords; hand-edit `android/` or `ios/`.
- **Ask first**: anything not in the brief, the web app or these specs; any dependency other than `axios`.
- **Always**: run lint, typecheck and tests, then commit, after each task.

## Out of Scope (Deferred)

- **Emulator, Appium and test harness**: deferred by the user on 2026-12-18.
- ~~**APK and README handover**~~: done in `SPEC-apk-handover.md` (2026-12-21), built locally with the Android command-line tools.
- **Running TestNeo against the app**: needs the harness, and confirmation from the TestNeo team that mobile execution works.
- Register, wishlist, reviews, the admin portal, order history, iOS and the browser version.
- **Clear Cart button and the quantity-error workaround**: declined; brief only.

## Known Risks

These follow from copying the brief and the web app as they are. Checked on 2026-12-16 on a throwaway copy of the backend.

| Risk | Effect on the demo |
|---|---|
| Each backend start adds up to 3 products to every user's cart; on 2026-12-16 John's held 8, worth $10,535.86. Orders above $10,000 are rejected | Remove items one by one before checkout, or "Order maximum is $10000.0" appears |
| `PUT /cart/{id}` saves the new quantity, then returns a 500 | Tapping + or - shows an error, though the change was saved; it appears once the cart reloads |
| The web checkout shows free shipping and no tax; the backend adds 10% tax, plus $5 shipping below $50 | The order total is higher than the checkout screen shows |
