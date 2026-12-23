# Guftgu

Practise your pitch out loud. It interrupts when you get vague.

This version is scripted: it tests how the interruption feels. The microphone and AI come next.

## Run it on your iPhone

1. Install **Expo Go** from the App Store and sign in. Use the same free Expo account on your Mac.
2. On your Mac, in this folder:
   ```
   npm install
   npx expo login
   npx expo start
   ```
3. Keep both devices on the same Wi-Fi, then scan the QR code with the iPhone Camera app.

If it won't connect (college Wi-Fi often blocks this), turn on your iPhone's hotspot and join it from the Mac.

## Requirements

- Xcode 26.4 or newer (Expo SDK 58). Check with `xcodebuild -version`, and make sure `xcode-select -p` points at `/Applications/Xcode.app/Contents/Developer`.
- CocoaPods, and about 10 GB of free disk space for the first iPhone build.
- Speech recognition needs a development build, so Expo Go no longer runs this app. Build it once with `npx expo run:ios --device`, then use `npx expo start` as usual.

## Where things are

- `src/session.ts`: the scripts, questions, verdicts and how long each mode waits before cutting in
- `src/screens/Talk.tsx`: talking, the interruption and its haptics
- `src/theme.ts`: colours and fonts
