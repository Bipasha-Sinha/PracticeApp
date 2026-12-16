# Tasks: TestNeo Mobile Login Screen — V1

Plan: `tasks/plan.md`. Spec: `specs/001-login-screen/spec.md`.

Every task also needs `npx expo lint`, `npx tsc --noEmit` and `npx jest` to pass, followed by a commit.

## Phase 1: Foundation

- [x] **Task 1: Set up tests and linting**
  - Acceptance: lint, typecheck and Jest each run and pass; `@/` imports resolve in tests.
  - Verify: run all three commands; one small test of an existing component passes.
  - Depends on: none
  - Files: `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.js`, `src/__tests__/themed-text.test.tsx`

- [x] **Task 2: Build the API client**
  - Acceptance: `login` and `getCurrentUser` handle every row of the spec's API table; requests time out within 15 seconds; a missing `EXPO_PUBLIC_API_URL` gives a clear error.
  - Verify: unit tests with mocked `fetch` for 200, 401, 422, 500, no response and timeout.
  - Depends on: 1
  - Files: `src/lib/api.ts`, `src/__tests__/api.test.ts`, `.env.example`

### Checkpoint A
- [x] All checks pass

## Phase 2: Sign in

- [x] **Task 3: Add session sign-in and logout**
  - Acceptance: signing in trims the email and saves only the access token; logging out deletes it; a storage failure during sign-in shows an error.
  - Verify: tests with mocked secure storage and API.
  - Depends on: 2
  - Files: `package.json`, `package-lock.json`, `src/lib/token-storage.ts`, `src/context/session.tsx`, `src/__tests__/session.test.tsx`

- [x] **Task 4: Build the login form**
  - Acceptance: text, colours, keyboard and autofill behaviour match FR-001 to FR-007; invalid input shows a message by the field and sends nothing; while submitting, the button reads "Logging in..." and a second tap does nothing.
  - Verify: component tests, including accessibility labels and the error announcement.
  - Depends on: 1, 2
  - Files: `src/components/login-form.tsx`, `src/constants/theme.ts`, `src/__tests__/login-form.test.tsx`

- [ ] **Task 5: Connect the login and home screens** (built and tested; phone check pending)
  - Acceptance: signed-out users see only login; a successful login shows name and role; Logout returns to login. The shopping list counter and Explore screens are removed.
  - Verify: route tests; sign in on a phone with a demo account.
  - Depends on: 3, 4
  - Files: `package.json` (gradient), `src/app/_layout.tsx`, `src/app/login.tsx`, `src/app/(app)/index.tsx`, `src/__tests__/routes.test.tsx`; delete `src/app/index.tsx`, `src/app/explore.tsx` and the unused tab bar (`app-tabs.tsx`, `app-tabs.web.tsx`)

### Checkpoint B
- [x] All checks pass
- [ ] Login, wrong password and logout work on a phone against the local backend
- [ ] User reviews the screens before Phase 3

## Phase 3: Stay signed in and finish

- [ ] **Task 6: Restore the session at launch**
  - Acceptance: a valid token opens home with no login flash; a 401 deletes the token and shows login; an unreachable backend keeps the token and offers Retry and Logout.
  - Verify: tests for all three cases and for a storage read failure; restart the app on a phone.
  - Depends on: 5
  - Files: `src/context/session.tsx`, `src/app/_layout.tsx`, `src/components/connection-error.tsx`, `src/__tests__/session.test.tsx`, `src/__tests__/routes.test.tsx`

- [ ] **Task 7: Remove starter components left unused**
  - Acceptance: no component remains that only the removed tabs, counter or Explore screens used; nothing else is deleted.
  - Verify: search for imports before each deletion; all checks pass.
  - Depends on: 6
  - Files: likely `hint-row.tsx`, `web-badge.tsx`, `external-link.tsx` and `ui/collapsible.tsx` in `src/components/` (deletions only)

- [ ] **Task 8: Verify against the spec on devices**
  - Acceptance: every acceptance scenario and edge case has a recorded result on iOS and Android, or is marked unverified; all three demo roles can sign in; VoiceOver or TalkBack can complete sign-in.
  - Verify: follow the spec line by line and record the results.
  - Depends on: 7
  - Files: `specs/001-login-screen/verification.md`

### Checkpoint C
- [ ] Success criteria SC-001 to SC-005 are met, or gaps are reported
- [ ] `testneo-ecommerce-demo` has no code changes
- [ ] User gives final approval
