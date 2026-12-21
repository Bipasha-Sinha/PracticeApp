# Spec Delta: Standalone APK and README handover

Status: implemented 2026-12-21
**Promotes** the deferred item "APK and README handover" from `capability-map.md`.
**Brief milestone 4**: "Hand over the APK plus a one-page README: how to build, install and the API URL setting."

## Objective

Give the TestNeo team an Android APK that runs **on its own** on an Android emulator, with no Expo server and no project checkout, plus a one-page README.

Today's debug APK (`android/app/build/outputs/apk/debug/app-debug.apk`) loads its code from the Expo server on the developer's Mac, so it is useless to anyone else.

## Current Behavior

- `npx expo run:android` or `./gradlew assembleDebug` builds a **debug** APK that needs Metro running. Verified on the emulator, 2026-12-21.
- The API address comes from `EXPO_PUBLIC_API_URL` in `.env.local` and falls back to `http://10.0.2.2:9000` (`src/config.ts`). Expo writes it into the app code when the code is bundled.
- `app.json` has a placeholder Android app ID, `com.anonymous.PracticeApp`, added by `expo prebuild` and not committed yet.
- The backend is plain `http://`. Android 9 and newer block plain-HTTP traffic in apps unless the app allows it. The Expo SDK 58 docs give the default as `usesCleartextTraffic: false` on Android 9+.
- `README.md` is the unchanged `create-expo-app` starter text.

## New Behavior

1. **Release APK.** A release build contains its own code and runs without Metro, built locally with the tools already installed (no Expo account).
   ```bash
   cd ~/PracticeApp
   EXPO_PUBLIC_API_URL=http://10.0.2.2:9000 npx expo run:android --variant release
   # APK: android/app/build/outputs/apk/release/app-release.apk
   ```
   The build pins the API address to the brief's emulator address on the command line. A phone-only `.env.local` address can't leak into the handover APK.
2. **Plain HTTP allowed.** Add `expo-build-properties` (with `npx expo install`) and set `android.usesCleartextTraffic: true` in `app.json`. Without it, the release APK cannot reach `http://10.0.2.2:9000`.
3. **Real app ID.** Replace `com.anonymous.PracticeApp` with `com.testneo.ecommerce.demo` in `app.json`.
4. **README.** Replace the starter `README.md` with one page:
   - what the app is
   - how to build it: tools needed, the command above, and where the APK appears
   - how to install it: `adb install -r app-release.apk`, or dragging it onto the emulator window
   - the API URL setting: what it is, how to change it, and that changing it means rebuilding
   - the demo account `john@test.com` / `john123`
   - the known backend risks from the capability map, in one line each
5. **Commit** the `app.json` and `package.json` changes that `expo prebuild` made, alongside the above.

## Success Criteria

- `app-release.apk` installs on the `pixel` emulator with `adb install -r`, with no Metro or Expo server involved.
- **With no Expo server reachable from the emulator**, the app opens to Login. Checked by ending the emulator's routes to Metro (`adb reverse --remove-all`) and the debug-host setting, not by stopping the user's own Expo server.
- The full journey passes on that APK: log in as john → search "iPhone" → Add to Cart → Cart → Checkout with Cash on Delivery → "Order Placed Successfully!".
- The test IDs still appear as Android `resource-id`s (Email, Password, Login, Place Order) in a `uiautomator` dump of the release APK.
- The API address inside the APK is `http://10.0.2.2:9000`, shown by the app reaching the backend through that address.
- The README fits on one page and its commands work as written, run once from a fresh terminal.
- **Unchanged:**
  - `npx expo start` with Expo Go on the phone still works with the phone's `.env.local` address.
  - The debug APK workflow still works.
  - Lint, typecheck and all Jest tests pass.

## Boundaries

Inherits everything in `capability-map.md`. Deltas:
- **Approved by approving this spec:** the one new dependency, `expo-build-properties`, installed with `npx expo install`.
- **Always:** generate `android/` with prebuild and configure it through `app.json`. Never hand-edit `android/`.
- **Never:** commit the APK, keystores or `.env.local`; turn off cleartext checks for anything except this demo app.
- **Ask first:** an app display name or icon change, or anything about Play Store signing.

## Out of Scope (Deferred)

- **Play Store signing and a private release keystore.** The local release build signs with the template's debug key. That's fine for installing on emulators, not for publishing.
- **EAS cloud builds.** They need an Expo account and aren't required for a local handover.
- **Appium setup and a TestNeo run.** Still waiting on the TestNeo team's confirmation that the Appium executor is built.
- **A per-network address setting in the app.** The brief says one config file; rebuilding to change the address is acceptable.
- **App name and icon.** The app stays "PracticeApp" unless you ask otherwise.

## Open Questions

1. ~~App ID~~ **Decided (user, 2026-12-21): `com.testneo.ecommerce.demo`.**
2. ~~Signing~~ **Answered:** the generated project signs release builds with the Android debug key. `apksigner` shows "CN=Android Debug", so the APK installs on emulators.
3. **Who receives the APK, and how?** Not answered yet. The README says "you'll receive `app-release.apk`" and names no location.
