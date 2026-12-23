# Implementation Plan: TestNeo Ecom Customer App (Android)

**Specs**:
- `specs/capability-map.md`
- `specs/SPEC-session.md` (change to `specs/001-login-screen/spec.md`)
- `specs/SPEC-catalog.md`
- `specs/SPEC-cart.md`
- `specs/SPEC-checkout.md`

**Task list**: `tasks/todo.md`

## Overview

Extend the existing login app into the six-screen customer app, one module at a time: session → catalog → cart → checkout. Each task leaves the app working and committed. After each module, the user checks it on an Android phone with Expo Go.

## History

The first plan (login screen, 2026-12-16) finished Tasks 1-5. Its open tasks are covered here:

| Old task | Now |
|---|---|
| 6, restore the session | S3 |
| 7, remove unused starter components | H3 |
| 8, verify on a device | Each module's checkpoint |

## Dependency Graph

```
S1 axios client ── S2 refresh ── S3 launch restore
      │
      └── S4 shared Button/TextField, login test IDs
                │
                C1 Products ── C2 Product detail
                                   │
                                   K1 cart state + Add to Cart ── K2 Cart screen
                                                                     │
                                                                     H1 Checkout + Order success ── H2 Coupon ── H3 cleanup and full flow
```

S2-S3 and S4 can run in either order. Everything after S4 is sequential.

## Architecture Decisions

- **One labelled `Button` and one `TextField` component.** They take a single `label` and set the visible text, `testID` and `accessibilityLabel` from it, so the brief's "same words" rule cannot drift. Every screen uses them.
- **Routes**: everything except Login sits in an `(app)` group with its own Stack. The root layout guards the whole group, so new screens need no guard of their own.

  | Screen | Route |
  |---|---|
  | Products | `(app)/index` |
  | Product detail | `(app)/products/[id]` |
  | Cart | `(app)/cart` |
  | Checkout | `(app)/checkout` |
  | Order success | `(app)/order-success/[id]` |

- **One axios instance** in `src/lib/api.ts`:
  - A request interceptor adds the token.
  - A response interceptor refreshes once on a 401.
  - Errors convert to the existing `ApiError` with a safe message. Screens show `error.message`.
- **Cart context mirrors the web `CartContext`**: the same functions, reloading after each success. Screens show the result or error text themselves.
- **The API URL lives only in `src/config.ts`**: `EXPO_PUBLIC_API_URL`, falling back to `http://10.0.2.2:9000`.
- **Order success uses `router.replace`, so Back cannot reach Checkout.** "Continue Shopping" calls `dismissTo('/')`.

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| John's seeded cart is over the $10,000 order limit | High (checkout fails) | Before the phone check, remove items with Remove; the spec records this |
| `PUT /cart/{id}` returns a 500 | Medium | As specified, show the error; the checkpoint confirms the saved quantity appears on reload |
| A refresh-and-retry interceptor can loop | Medium | Mark retried requests; never refresh a call to `/auth/refresh` itself; test this |
| Restarting the backend adds items to John's cart | Low | Expected; noted in the checkpoint steps |
| The phone's Wi-Fi address changes | Low | Update `.env.local` and restart Expo |
