# Spec Delta: Session for the customer app

**Status**: Approved 2026-12-18
**Module**: `session` (see `capability-map.md`)
**Changes**: `specs/001-login-screen/spec.md`, built through Task 5. Everything not listed here stays as that spec says.

## Objective

Make the existing login match the brief: axios, token refresh copied from the web app, test IDs, and Products as the first screen after login.

## Current Behavior

- `fetch` client; only the access token is stored.
- The session is lost when the app restarts.
- A placeholder home shows the user's name, role and a Logout button.
- A failed logout shows a native alert.

## New Behavior

1. **API client** `src/lib/api.ts` uses axios. Every request reads the API URL from `src/config.ts`, the only place it is set: `EXPO_PUBLIC_API_URL`, falling back to `http://10.0.2.2:9000`. The token goes in a Bearer header.
2. **Error text and timeout**: user-facing messages and the 15-second timeout stay as in `001-login-screen`.
3. **Tokens**: both the access and refresh tokens are kept in `expo-secure-store`. The web app keeps both too.
4. **Refresh**, copied from the web `api.js`:
   - On a 401, if a refresh token exists, call `POST /auth/refresh`, save the new access token and retry the request once.
   - If the refresh fails, delete both tokens and return to Login.
   - The refresh token goes in the query string (`?refresh_token=`). The web app sends it in a JSON body, which the backend rejects with a 422.
5. **Launch**: with a saved token, check `GET /users/me` before showing anything. Rejected → Login. Unreachable → show "Can't reach the server. Check your connection and try again." with "Retry" and "Logout" buttons. Valid → Products.
6. **After login**, the app opens Products, which replaces the placeholder home. Any role can log in; the web's admin redirect is not copied.
7. **Logout** is a "Logout" button on Products. If the token cannot be deleted, an error appears as text on the screen, not an alert.
8. **Test IDs**: every control gets a `testID` and an `accessibilityLabel` equal to its visible text:

   | Control | Visible text | `testID` |
   |---|---|---|
   | Email field | label "Email" | `Email` |
   | Password field | label "Password" | `Password` |
   | Password toggle | "Show password" / "Hide password" | the visible text |
   | Login button | "Login" | `Login` |
   | Logout button | "Logout" | `Logout` |
   | Retry button | "Retry" | `Retry` |

   The "Login" heading is a header, not a button. TestNeo should target the button by `testID`.
9. **Error wording**: a wrong password shows the backend's own text, "Incorrect email or password". The brief's example "Invalid credentials" is not used, because the backend never sends it.

## Success Criteria

- Logging in as john opens Products; restarting the app keeps him signed in.
- An expired access token is refreshed without returning to Login (tested by mocking a 401 then a successful refresh).
- A failed refresh returns to Login, with both tokens deleted.
- No `Alert` remains in the app.
- Each control in the table above can be found by its `testID` and by its label.
- Login's existing tests still pass, updated where the wording changed.

## Boundaries

Add `axios`. Remove nothing from `001-login-screen` except the placeholder home and the logout alert.
