# Tasks: TestNeo Ecom Customer App (Android)

Plan: `tasks/plan.md`. Specs: `specs/`.

**Every task**:
- Write the tests first.
- `npx expo lint`, `npx tsc --noEmit` and `npx jest` pass.
- Commit at the end.
- Each control has matching visible text, `testID` and `accessibilityLabel`.

## Done (first plan, 2026-12-16)

- [x] Login Tasks 1-5: Jest and ESLint, API client, session, login form, login and home routes

## Module: session (`SPEC-session.md`)

- [x] **S1: Switch the API client to axios**
  - Acceptance: the API URL comes only from `src/config.ts`; all existing API tests pass on axios; the error messages and 15-second timeout are unchanged.
  - Files: `package.json`, `src/config.ts`, `src/lib/api.ts`, `src/__tests__/api.test.ts`, `.env.example`

- [x] **S2: Store both tokens and refresh on 401**
  - Acceptance: a 401 triggers one `POST /auth/refresh?refresh_token=` and a single retry; a failed refresh deletes both tokens and signs out; the refresh call itself is never retried.
  - Files: `src/lib/api.ts`, `src/lib/token-storage.ts`, `src/context/session.tsx`, `src/__tests__/api.test.ts`, `src/__tests__/session.test.tsx`

- [x] **S3: Restore the session at launch** (committed with S2; they share the session code)
  - Acceptance: a valid token opens the app with no login flash; a rejected token shows Login; an unreachable server shows the message with "Retry" and "Logout".
  - Files: `src/context/session.tsx`, `src/app/_layout.tsx`, `src/components/connection-error.tsx`, `src/__tests__/session.test.tsx`, `src/__tests__/routes.test.tsx`

- [x] **S4: Add shared Button and TextField, and use them on Login**
  - Acceptance: the login controls match the spec's test ID table; the toggle reads "Show password" / "Hide password"; login tests pass.
  - Files: `src/components/button.tsx`, `src/components/text-field.tsx`, `src/components/login-form.tsx`, `src/__tests__/login-form.test.tsx`

### Checkpoint: session
- [x] All checks pass
- [x] Phone: log in as john, close and reopen the app, and he is still signed in (user, 2026-12-18)

## Module: catalog (`SPEC-catalog.md`)

- [x] **C1: Products screen, with Logout moved here**
  - Acceptance: list, search, "No products found", loading and error states with "Retry"; logout errors show as text; the placeholder home and its `Alert` are gone; the `(app)` group gets its own layout.
  - Files: `src/app/(app)/_layout.tsx`, `src/app/(app)/index.tsx`, `src/lib/api.ts`, `src/__tests__/products.test.tsx`, `src/__tests__/routes.test.tsx`

- [x] **C2: Product detail screen** (committed with C1; the row-tap test needs both)
  - Acceptance: price and sale, details, stock, a quantity between 1 and the stock, "Product not found", "Back". No Add to Cart yet.
  - Files: `src/app/(app)/products/[id].tsx`, `src/components/quantity-stepper.tsx`, `src/lib/api.ts`, `src/__tests__/product-detail.test.tsx`

### Checkpoint: catalog
- [x] All checks pass
- [ ] Phone: searching "iPhone", then tapping it, shows $1099.99, Sale! and "50 available"

## Module: cart (`SPEC-cart.md`)

- [x] **K1: Cart state and Add to Cart**
  - Acceptance: the cart loads after login and clears on logout; "Product added to cart!" and "Failed to add product to cart" show on screen.
  - Files: `src/context/cart.tsx`, `src/lib/api.ts`, `src/app/(app)/_layout.tsx`, `src/app/(app)/products/[id].tsx`, `src/__tests__/cart.test.tsx`

- [x] **K2: Cart screen and Cart button**
  - Acceptance: items show sale prices; "-", "+" and "Remove" work, with errors shown on screen; summary; empty state; "Proceed to Checkout" and "Continue Shopping".
  - Files: `src/app/(app)/cart.tsx`, `src/components/cart-item.tsx`, `src/app/(app)/index.tsx`, `src/__tests__/cart-screen.test.tsx`

### Checkpoint: cart
- [x] All checks pass
- [ ] Phone: add a product, see it in the cart, and remove it. "+" shows the expected backend error, and the new quantity appears after reopening the cart.

## Module: checkout (`SPEC-checkout.md`)

- [x] **H1: Checkout form, Place Order and Order success**
  - Acceptance: required fields are checked; both payment options are offered; the order body matches the web's; `DELETE /cart` follows; Order success can't go back to Checkout.
  - Files: `src/app/(app)/checkout.tsx`, `src/app/(app)/order-success/[id].tsx`, `src/lib/api.ts`, `src/__tests__/checkout.test.tsx`

- [x] **H2: Coupon**
  - Acceptance: SAVE10 on $150 shows "Coupon applied: -$15.00"; NOPE shows "Coupon not found"; an applied code is sent with the order.
  - Files: `src/app/(app)/checkout.tsx`, `src/lib/api.ts`, `src/__tests__/checkout.test.tsx`

- [x] **H3: Remove unused starter code and test the full journey**
  - Acceptance:
    - Unused starter components are deleted, checking imports before each deletion.
    - A route test runs login → search → detail → Add to Cart → Cart → Checkout with Cash on Delivery → "Order Placed Successfully!", against mocked APIs.
  - Files: deletions in `src/components/`, `src/__tests__/journey.test.tsx`

### Checkpoint: complete
- [x] All checks pass
- [x] Phone: run the full journey as john, after emptying his cart (done on the Android emulator with the debug APK; user, 2026-12-21)
- [ ] No changes in `testneo-ecommerce-demo`
- [x] User gives final approval (user, 2026-12-21)

## Delta: APK handover (`SPEC-apk-handover.md`)

- [x] **A1: Standalone release APK and README**
  - Acceptance: the release APK runs without Expo; the API address is `http://10.0.2.2:9000`; plain HTTP allowed; app ID `com.testneo.ecommerce.demo`; one-page README.
  - Verified 2026-12-21: release APK on the `pixel` emulator with no routes to Expo; full journey to "Order Placed Successfully!" driven by `resource-id`s; signed with the Android debug key.
  - Files: `app.json`, `package.json`, `package-lock.json`, `README.md`
