# Feature Specification: TestNeo Mobile Login Screen — V1

**Created**: 2026-12-16
**Status**: Approved 2026-12-16
**Input**: Build the TestNeo demo mobile app using the existing web frontend as reference. Login screen only for now. Web and mobile share the same backend API.

## Objective

Let an existing TestNeo demo user sign in on iOS or Android with the account they use on the web app, through the same, unmodified backend.

Reference code, in the `testneo-ecommerce-demo` repo (branch `sprint3`):

| Concern | File |
|---|---|
| Login UI | `frontend/src/pages/Login.jsx` |
| API client, error messages | `frontend/src/api.js` |
| Session state | `frontend/src/context/AuthContext.jsx` |
| Brand colours | `frontend/tailwind.config.js` |
| Login endpoint | `main.py`, `services/auth_service.py`, `schemas/user.py` |

## User Scenarios & Testing

### User Story 1 - Sign in (Priority: P1)

A user enters their email and password and reaches a signed-in screen.

1. **Given** a signed-out user, **When** the app opens, **Then** the login screen appears and the home screen cannot be reached.
2. **Given** valid credentials, **When** the user taps Login, **Then** the placeholder home shows their first name, last name and role.
3. **Given** a request in progress, **When** the user looks at the button, **Then** it reads "Logging in..." and is disabled, so a second tap sends nothing.
4. **Given** a signed-in user on Android, **When** they press Back, **Then** they do not return to the login screen.

### User Story 2 - Understand a failed sign-in (Priority: P1)

1. **Given** a wrong email or password, **When** the user submits, **Then** "Incorrect email or password" appears above the form and the typed email is kept.
2. **Given** an empty or malformed field, **When** the user submits, **Then** a message appears by that field and no request is sent.
3. **Given** an unreachable backend, **When** the user submits, **Then** a connection error appears within 15 seconds and they can try again.

### User Story 3 - Stay signed in, and log out (Priority: P2)

1. **Given** a signed-in user with a valid token, **When** they close and reopen the app, **Then** they land on home without seeing the login form flash.
2. **Given** an expired or rejected token, **When** the app opens, **Then** the token is deleted and the login screen appears.
3. **Given** a signed-in user, **When** they tap Logout, **Then** the token is deleted and the login screen appears, including after a restart.

### Edge Cases

- **Backend unreachable at launch with a saved token**: keep the token and offer Retry and Logout. (The web app signs the user out here. Mobile connections drop more often, so this differs on purpose.)
- **Small screen with the keyboard open**: the focused field and Login button stay reachable by scrolling.
- **Spaces around the email** (common with autofill): trimmed before sending. Passwords are sent exactly as typed.
- **Secure storage fails**: treat as signed out at launch; show an error if it happens during login.

## Requirements

### Functional Requirements

- **FR-001**: The screen MUST have a "Login" title, Email and Password fields, a Login button, and the text "Accounts are created by an administrator."
- **FR-002**: Placeholders MUST match web: "Enter your email" and "Enter your password".
- **FR-003**: The layout MUST use the web branding: white card on a gradient from `#0ea5e9` to `#0369a1`. It looks the same in light and dark mode.
- **FR-004**: The button MUST be `#0369a1`, not web's `#0284c7`, because white text on the web colour falls short of the 4.5:1 WCAG AA contrast ratio.
- **FR-005**: The email field MUST use the email keyboard with auto-capitalisation and auto-correct off. Both fields MUST support password-manager autofill.
- **FR-006**: The keyboard's Next key MUST move from email to password, and its submit key on password MUST submit the form.
- **FR-007**: The password MUST be hidden by default, with a show/hide toggle.
- **FR-008**: The access token MUST be kept in `expo-secure-store`. The refresh token MUST NOT be stored, since V1 does not use it.
- **FR-009**: On launch with a saved token, the app MUST check it with `GET /users/me` and show a loading state meanwhile.
- **FR-010**: Signed-in routes MUST be guarded with Expo Router protected routes.
- **FR-011**: The API base URL MUST come from `EXPO_PUBLIC_API_URL`. If it is missing, the app MUST fail with a clear message.
- **FR-012**: Inputs, the toggle and the button MUST have accessibility labels and touch targets of at least 44pt. Errors MUST be announced by screen readers.

### API Contract (existing, unchanged)

`POST /auth/login` with JSON `{ "email": string, "password": string }`

| Response | Body | App behaviour |
|---|---|---|
| 200 | `access_token`, `token_type`, `expires_in` (1800), `refresh_token`, `user` | Save the token, go to home |
| 401 | `detail`: "Incorrect email or password" or "Inactive user" | Show `detail` |
| 422 | `detail`: array of `{ msg, ... }` | Show the `msg` values |
| 500 | `detail` may contain internal error text | Show "Something went wrong. Please try again." |
| No response | none | Show "Can't reach the server. Check your connection and try again." |

`GET /users/me` with `Authorization: Bearer <token>` returns the user profile, or 401.

`user` includes `id`, `email`, `username`, `first_name`, `last_name`, and `role` (`customer`, `admin`, `moderator` or `support`).

Logout happens only on the device. The API info page lists `POST /auth/logout`, but no such route exists.

## Tech Stack

Existing: Expo SDK 58, React Native 0.88, React 19.3, Expo Router 58, TypeScript 6. HTTP uses the built-in `fetch`.

New dependencies (approving this spec approves these):

- `expo-secure-store`: token storage
- `expo-linear-gradient`: brand background
- Dev only: `jest-expo`, `jest`, `@types/jest`, `@testing-library/react-native`, plus the ESLint packages `expo lint` needs, which are not installed yet

## Commands

```bash
# Backend, run from the testneo-ecommerce-demo repo (port 9000)
./start_backend.sh

# Mobile app, run from this repo
npx expo start --ios
npx expo start --android
npx expo lint
npx tsc --noEmit
npx jest                       # after Jest is set up
npx expo install <package>     # the only way to add packages
```

`EXPO_PUBLIC_API_URL` in `.env.local`:

| Running on | Value |
|---|---|
| iOS simulator | `http://localhost:9000` |
| Android emulator | `http://10.0.2.2:9000` |
| Physical phone | `http://<Mac LAN IP>:9000` |

## Project Structure

```
src/app/_layout.tsx          → Session provider and route guards
src/app/login.tsx            → Login route
src/app/(app)/index.tsx      → Placeholder home
src/components/login-form.tsx → Form UI and validation
src/context/session.tsx      → Session state, login, logout
src/lib/api.ts               → fetch wrapper and error mapping
src/lib/token-storage.ts     → Secure storage wrapper
src/constants/theme.ts       → Add brand colours here
src/__tests__/               → Tests (never inside src/app/)
.env.example                 → Documents EXPO_PUBLIC_API_URL
```

## Code Style

Follow the existing project: kebab-case files, `@/` imports, function components, `StyleSheet.create`, single quotes, and `Spacing` values from the theme.

```tsx
import { StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';

type FormErrorProps = { message: string };

export function FormError({ message }: FormErrorProps) {
  return (
    <View accessibilityRole="alert" style={styles.container}>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.three, borderRadius: Spacing.two, backgroundColor: '#fef2f2' },
  text: { color: '#b91c1c' },
});
```

## Testing Strategy

- **Unit (Jest)**: every row of the API contract table, the timeout, and email trimming.
- **Component (React Native Testing Library)**: validation, loading state, duplicate taps, error display, show/hide password.
- **Session**: restore, 401 at launch, offline at launch, logout. Network and secure storage are mocked.
- **Manual**: all three user stories on an iOS simulator and an Android emulator against the local backend, using the demo accounts in the web repo's README.

Every acceptance scenario needs an automated test or a recorded manual check. There is no coverage percentage target.

## Boundaries

- **Always**: read the SDK 58 docs before using an Expo API; run lint, typecheck and tests before calling a task done.
- **Ask first**: any dependency not listed above; any change to the backend or web repo; replacing uncommitted work.
- **Never**: log or commit passwords or tokens; put secrets in `EXPO_PUBLIC_` variables; store tokens outside secure storage; hand-edit `ios/` or `android/`.

## Success Criteria

- **SC-001**: The seeded customer, admin and moderator accounts can all sign in on both iOS and Android.
- **SC-002**: Every acceptance scenario and edge case above passes.
- **SC-003**: Lint, typecheck and tests all pass.
- **SC-004**: No files change in the `testneo-ecommerce-demo` repo.
- **SC-005**: A VoiceOver or TalkBack user can complete sign-in and hears any errors.

## Out of Scope (Deferred)

- **Silent token refresh**: users sign in again after 30 minutes. The web client and backend also disagree today: the backend reads `refresh_token` from the query string, while web sends a JSON body.
- **Role-based redirects**: the admin and products screens do not exist on mobile yet.
- **Products, cart, checkout and admin screens**: later features, each with its own spec.
- **Registration**: disabled on web; admins create accounts.
- **Forgot password**: not on the web login page.
- **Biometric login**: not requested.
- **Expo web build**: the React web app already covers browsers.
- **Hosted backend and store release**: the hosted API did not accept HTTPS on 2026-12-16. It needs HTTPS before real credentials or release builds use it.

## Assumptions

- "Testneto" in the request means the TestNeo e-commerce demo.
- The app's name, icon and splash screen stay as they are in V1.

## Decisions

- The placeholder home replaces the shopping list counter in `src/app/index.tsx` and the Explore tab. The counter is committed first so it stays in git history.

## Open Questions

None.
