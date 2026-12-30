# AHM: the Abdul's Halaal Market mobile app

React Native with Expo. It talks to the same server as the website, so products, prices, offers, couriers and accounts are the same in both. Ordering is still on WhatsApp.

What is in it: the shop with search, categories, filters and sorting; items with several supplier offers (compare by price, size and place); the Farm inputs and Snacks tabs; clear stock wording (In stock, Only 4 left, Out of stock); the cart with delivery choices and the WhatsApp order; optional accounts with Near me; **paid reservations** (hold items for up to a week; the fee grows with the days and the number of units); notifications for daily deals, new arrivals and farm inputs; and, for beta testers, **paying in full for a warehouse item with a QR code receipt and tracking**.

```
mobile/
  app.json            name AHM, icons, plugins (notifications, location)
  eas.json            build profiles: development, preview, production
  .env.example        the server address
  src/app/            the screens (Expo Router: one file is one screen)
  src/components/     cards, filters, carousel, sheets
  src/state/          account, cart, location, filters, notifications
  src/lib/            API client, WhatsApp message, cart rules, theme
  src/push/           asking permission, the push token, Android channels
```

## 1. Run it on your own network

Do this first. You need the server running, your phone on the same Wi-Fi as your computer, and Node 20 or newer.

1. Update the database once: in phpMyAdmin, run `db/migrations/push_notifications.sql` (after the earlier migrations). The server tells you if you forget.
2. Start the server as usual (`cd server`, `npm run dev`).
3. Find your computer's address. In PowerShell run `ipconfig` and read the IPv4 Address of your Wi-Fi, for example `192.168.1.50`.
4. Let your phone in through the Windows firewall. In PowerShell opened as Administrator:
   ```
   New-NetFirewallRule -DisplayName "AHM server" -Direction Inbound -Protocol TCP -LocalPort 5000 -Action Allow
   New-NetFirewallRule -DisplayName "Expo Metro" -Direction Inbound -Protocol TCP -LocalPort 8081 -Action Allow
   ```
5. Check it from the phone: open `http://192.168.1.50:5000/api/config` in the phone's browser. You should see some text starting with `{"name":"Abdul's Halaal Market"`. If not, the phone is on a different network or the firewall is still blocking it. Fix this before going on.
6. In the mobile folder:
   ```
   cd mobile
   npm install
   copy .env.example .env
   ```
   Open `.env` and put your address in both lines (`http://192.168.1.50:5000`).
7. `npx expo start`. Scan the QR code with the Expo Go app (Android) or the Camera app (iPhone, with Expo Go installed).

`localhost` does not work from a phone, because it means the phone itself. The Android emulator reaches your computer at `10.0.2.2`, and the app uses that on its own when `.env` is empty.

Expo Go is fine for everything except notifications on Android (see below). Near me needs an account: register inside the app first.

## 2. Notifications

How it works: when someone turns notifications on, the phone gets a push token from Expo and the app sends it to your server (`/api/push/register`) with their choices (deals, new arrivals, farm inputs) and, if they picked one, their district. You write a message in **Admin, Notifications**. The server sends it through Expo's push service to the phones that want that kind, in the district you choose. Tapping it opens the right screen. Phones that uninstalled the app are removed automatically.

Notifications do not work in Expo Go on Android, in the web preview, or in an emulator without Google services. They need a real build of the app. One-time setup:

1. `npm install -g eas-cli`, then `eas login` (an Expo account is free).
2. In the mobile folder, `eas init`. It creates the Expo project and writes a project id into `app.json`. Push tokens will not work without it.
3. **Android (Firebase):**
   - Create a project at console.firebase.google.com and add an Android app with the package name `com.abdulshalaalmarket.ahm` (change it first in `app.json` if you want a different one, and use the same one here).
   - Download `google-services.json` and put it in the mobile folder. In `app.json`, add `"googleServicesFile": "./google-services.json"` inside `"android"`.
   - In Firebase, Project settings, Service accounts, generate a new private key. Then run `eas credentials`, choose Android, and upload it as the FCM V1 service account key.
4. **iPhone:** needs an Apple Developer account. Run `eas build --platform ios` and answer the prompts. EAS creates the push key for you.
5. Build a development version and install it on your phone:
   ```
   eas build --profile development --platform android
   ```
   Open the link EAS gives you on the phone and install the APK. Then run `npx expo start --dev-client` on your computer and open the AHM app on the phone.
6. In the app: Account, Notifications, Turn on notifications, then **Send me a test notification**. It should arrive in a few seconds. If you turned on "Enhanced Push Security" in your Expo account, put your access token in `server/.env` as `EXPO_ACCESS_TOKEN`.
7. Send a real one from the website admin: Notifications, write it, check how many phones it will reach, Send. On a product's edit page there is a **Tell app users about this** link that fills in the message for you.

## 3. Release

1. In `eas.json` put your live server address in the `preview` and `production` profiles (replace `https://CHANGE-ME.example`). The app refuses to start with the placeholder, on purpose.
2. A test build anyone can install: `eas build --profile preview --platform android`.
3. The Play Store build: `eas build --profile production --platform android`. It makes an `.aab` file. Upload it in the Play Console to Internal testing first. After that, `eas submit --profile production --platform android` can do the upload (it needs a Google service account key, saved as `google-service-account.json`, which is never committed).
4. The version number is `version` in `app.json`. The build number goes up by itself.

Before the store listing:
- Privacy policy: use `https://your-domain/privacy` (the Privacy page now covers accounts, notifications and location).
- The app lets people delete their account inside the app (Account, Delete my account). Google Play also asks for a web address for this: the website's Account page does the same thing.
- Screenshots and the long description are yours to write. The icon and splash screen are made from your logo (`assets/images`).

## 4. Trying the beta features

Run `npm run seed-beta` in the `server` folder (after the database updates). It creates the demo warehouses, demo snacks and four test accounts: three beta testers and one regular shopper. The phone numbers and passwords are in the main README. Sign in to the app with a beta tester, open a snack, and you see **Pay now, collect later (beta)**. Choose the other city's warehouse to see the moving fee and the days it takes. After paying you land on the receipt. Then, in the website admin, open **Orders**, move the order along (*Send it*, *It has arrived*) and watch the app's tracking and notifications follow. At **At the counter**, type the receipt number to hand it over. Sign in as the regular shopper to see that none of this shows for them.

## 5. Checks

```
npm test            rules for prices, the WhatsApp message, the cart and couriers
npm run typecheck   TypeScript
```

## Good to know

- Only a signed-in shopper can use Near me. The phone's location stays on the phone and is only sent to sort results. The server does not save it.
- Light theme only, because the brand is cream and green.
- Phones on Android 13 or newer ask for notification permission. The app asks only when the shopper says yes to its own question first.
- The Delivery, Returns, Terms and Privacy pages open from the website, so you edit them in one place.
- If the app says it cannot reach the shop: the address in `.env` is wrong, the server is off, or the firewall rule is missing. For a build made with EAS, check `eas.json` and build again.
