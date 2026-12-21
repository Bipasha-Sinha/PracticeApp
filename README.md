# TestNeo Ecom — Android customer app

A small Android app for the TestNeo ecom demo store, built so TestNeo can drive it with plain-English steps. A customer can log in, search products, add them to the cart, check out and see **"Order Placed Successfully!"**. Every button and field has visible text, and a matching `testID` / accessibility label (an Android `resource-id`).

App ID: `com.testneo.ecommerce.demo` · Backend: the existing FastAPI server, port 9000 · Demo account: **`john@test.com` / `john123`**

## Install the APK

You'll receive `app-release.apk`. It runs on its own: no Expo server or project checkout is needed.

1. Start the backend on the computer that runs the emulator: `cd testneo-ecommerce-demo && ./start_backend.sh`.
2. Start an Android emulator (Android 9 or newer), then install the app with **either**:
   - `adb install -r app-release.apk`, or
   - drag `app-release.apk` onto the emulator window.
3. Open **PracticeApp** in the emulator and log in as john.

## API URL setting

The app talks to **`http://10.0.2.2:9000`**, the Android emulator's address for the computer it runs on. The address is fixed into the APK when it is built, so **changing it means rebuilding**.

- It is set in exactly one place, `src/config.ts`, which reads `EXPO_PUBLIC_API_URL` and falls back to `http://10.0.2.2:9000`.
- For a phone on the same Wi-Fi, use the computer's network address instead, for example `http://192.168.1.20:9000`.
- Plain `http://` is allowed on purpose (`usesCleartextTraffic` in `app.json`), because the demo backend has no HTTPS.

## Build the APK

Needs: Node, Java 17 (Zulu 17), and the Android SDK command-line tools, with `JAVA_HOME` and `ANDROID_HOME` set. Android Studio isn't required.

```bash
npm install
npx expo prebuild -p android --clean        # generates android/ (never edit it by hand)
cd android
EXPO_PUBLIC_API_URL=http://10.0.2.2:9000 ./gradlew assembleRelease --no-daemon
# APK: android/app/build/outputs/apk/release/app-release.apk
```

The first build downloads its tools and takes 15–30 minutes. Later builds take a few minutes. The APK is signed with the Android debug key: fine for emulators, not for the Play Store.

## Develop

```bash
npx expo start      # Expo Go on a phone, or press "a" for a running emulator
npx expo lint && npx tsc --noEmit && npx jest
```

For a phone, put `EXPO_PUBLIC_API_URL=http://<your computer's address>:9000` in `.env.local` (see `.env.example`). Specs and the task list are in `specs/` and `tasks/`.

## Known backend issues

These come from the backend, which this app must not change:

- **Each backend restart adds up to 3 products to every user's cart.** Orders over $10,000 are rejected, so empty John's cart (Cart → Remove) before checking out.
- **Tapping "+" or "-" in the Cart shows an error, but the new quantity is saved.** It appears when the cart is reopened.
- **The order total is higher than Checkout shows.** The backend adds 10% tax, plus $5 shipping on orders under $50.
