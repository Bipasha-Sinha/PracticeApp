# TestNeo Ecom — Android customer app

A small Android app for the TestNeo ecom demo store, built so TestNeo can drive it with plain-English steps. A customer can log in, search products, add them to the cart, check out and see **"Order Placed Successfully!"**. Every button and field has visible text, and a matching `testID` / accessibility label (an Android `resource-id`).

App ID: `com.testneo.ecommerce.demo` · Backend: `http://testneo-ecom.testneo.ai/api` (online) · Demo account: **`john@test.com` / `john123`**

## Install the APK

You'll receive `app-release.apk`. It runs on its own: no Expo server, project checkout or local backend is needed, only an internet connection.

1. Start an Android emulator (Android 9 or newer), then install the app with **either**:
   - `adb install -r app-release.apk`, or
   - drag `app-release.apk` onto the emulator window.
2. Open **PracticeApp** in the emulator and log in as john.

On an Android phone, open the APK file and allow "Install unknown apps" when asked.

## API URL setting

The APK built with the command below talks to **`http://testneo-ecom.testneo.ai/api`**. The address is fixed into the APK when it is built, so **changing it means rebuilding and reinstalling**.

| Backend | `EXPO_PUBLIC_API_URL` | Works on |
|---|---|---|
| Online server | `http://testneo-ecom.testneo.ai/api` | Emulators and phones |
| Local, from an emulator | `http://10.0.2.2:9000` | Emulators on the computer running the backend |
| Local, from a phone | `http://<your computer's address>:9000` | Phones on the same Wi-Fi |

- **Online server:** keep `/api`, with no slash at the end. Without it, the server returns the website instead of data. Use `http`, because its HTTPS certificate doesn't match the domain.
- **Local backend:** start it with `cd testneo-ecommerce-demo && ./start_backend.sh`. Its products, carts and orders are separate from the online server's.
- **If the variable isn't set,** `src/config.ts` falls back to `http://10.0.2.2:9000`, the local backend.
- Plain `http://` is allowed on purpose (`usesCleartextTraffic` in `app.json`). Traffic, including passwords, is not encrypted, so use demo accounts only.

## Build the APK

Needs: Node, Java 17 (Zulu 17), and the Android SDK command-line tools, with `JAVA_HOME` and `ANDROID_HOME` set. Android Studio isn't required.

```bash
npm install
npx expo prebuild -p android --clean        # generates android/ (never edit it by hand)
cd android
EXPO_PUBLIC_API_URL=http://testneo-ecom.testneo.ai/api ./gradlew assembleRelease --no-daemon
# APK: android/app/build/outputs/apk/release/app-release.apk
```

The first build downloads its tools and takes 15–30 minutes. Later builds take a few minutes. The APK is signed with the Android debug key: fine for emulators, not for the Play Store.

## Develop

```bash
npx expo start      # Expo Go on a phone, or press "a" for a running emulator
npx expo lint && npx tsc --noEmit && npx jest
```

Copy `.env.example` to `.env.local` to choose the backend, and restart Expo after changing it. Specs and the task list are in `specs/` and `tasks/`.

## Test with TestNeo

Before a run:

- **Turn off clipboard sharing** in the emulator (⋯ → Settings → Enable clipboard sharing), then restart it. Otherwise the keyboard can show copied text on top of the app and block taps.
- **Check John's cart.** Old items can push the order over the $10,000 limit (see below).
- **Install the latest APK**, in TestNeo too if it keeps its own copy.

Order journey, starting logged out:

```
Launch the app "com.testneo.ecommerce.demo"
Enter "john@test.com" in the "Email" field
Enter "john123" in the "Password" field
Tap on the "Login" button
Verify text "Our Products" is visible
Tap on "Nike Air Max 270"
Verify text "$99.99" is visible
Tap on the "Add to Cart" button
Verify text "Product added to cart!" is visible
Tap on the "Back" button
Tap on the "Cart" button
Verify text "Shopping Cart" is visible
Tap on the "Proceed to Checkout" button
Enter "John" in the "First Name" field
Enter "Doe" in the "Last Name" field
Enter "john@test.com" in the "Email" field
Enter "123 Main Street" in the "Address" field
Enter "New York" in the "City" field
Enter "NY" in the "State" field
Enter "10001" in the "ZIP" field
Tap on the "Place Order" button
Verify text "Order Placed Successfully!" is visible
```

Payment defaults to Credit/Debit Card, and no card details are needed. Each successful run places an order in the demo store.

## Known backend issues

These come from the backend, which this app must not change:

- **Each backend restart adds up to 3 products to every user's cart.** Orders over $10,000 **including tax** are rejected with "Order maximum is $10000.0", so remove items from John's cart (Cart → Remove) before checking out. A successful order empties the cart.
- **Tapping "+" or "-" in the Cart shows an error, but the new quantity is saved.** It appears when the cart is reopened.
- **The order total is higher than Checkout shows.** The backend adds 10% tax, plus $5 shipping on orders under $50.
