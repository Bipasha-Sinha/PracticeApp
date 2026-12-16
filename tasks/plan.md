# Implementation Plan: TestNeo Mobile Login Screen — V1

Source spec: `specs/001-login-screen/spec.md`
Task list: `tasks/todo.md`

## Overview

Build sign-in, session restore and logout for the TestNeo mobile app against the existing backend. The logic comes first, with tests, then the screens. The app is usable end to end after Task 5; Task 6 adds staying signed in.

## Dependency Graph

```
1 Tooling
└── 2 API client
    ├── 3 Session (sign in, log out) ──┐
    └── 4 Login form ──────────────────┴── 5 Routes ── 6 Session restore ── 7 Cleanup ── 8 Device check
```

Tasks 3 and 4 are independent of each other. Everything else is sequential.

## Architecture Decisions

- **One session status, not several booleans**: `loading`, `signedOut`, `signedIn` or `offline`. Impossible combinations cannot occur, and each status maps to one screen.
- **Expo Router `Stack.Protected` guards routes**: when the guard changes, the router switches screens and clears the old history. This also satisfies the Android Back requirement.
- **The API client maps failures to one error type** with a message that is safe to display. Screens never read raw responses, so internal 500 text cannot leak.
- **`LoginForm` receives `onSubmit` as a prop**: it can be tested without a router, storage or network.
- **`KeyboardAvoidingView` with `behavior="padding"` inside a scrollable screen**: Expo's docs say both platforms need a `behavior`, because Android apps are edge-to-edge.
- **Route tests use `expo-router/testing-library`**: on SDK 58 it needs `@testing-library/react-native` 14 or newer.

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| This Mac has no iOS simulator or Android emulator | High | Use Expo Go on physical phones. The spec needs both an iPhone and an Android phone, or that platform stays unverified. |
| A phone cannot reach the backend (Wi-Fi, firewall, plain HTTP) | High | Open `http://<Mac LAN IP>:9000/health` in the phone's browser before Task 5's check |
| Jest setup conflicts with React 19.3 or SDK 58 | Medium | Do it first, with a small passing test, before other work depends on it |
| Login form flashes before a saved session loads | Medium | Show the loading state until status is known; tested in Task 6 |
| Uncommitted work is lost again | Medium | Commit after every task |

## Open Questions

1. Which phones are available for testing: iPhone, Android, or both?
