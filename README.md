# Midyo

Midyo is a dark-mode Bluetooth companion for earbuds and headphones. It uses Expo Router, React Native, Tailwind CSS through Uniwind, Lucide, and react-native-ble-plx.

## Run locally

```sh
pnpm install --frozen-lockfile
pnpm exec expo run:android
```

Use `pnpm exec expo run:ios` on a Mac for iOS. After installing a development build, start Metro with `pnpm exec expo start --dev-client`. Bluetooth LE and the Android audio engine require native builds.

## Device and audio features

- Pair earbuds or headphones for media in Android Bluetooth settings. Use **Discover** to connect to a Bluetooth LE device for additional readings.
- **My Device** updates battery and health through GATT notifications where offered, backed by foreground reads every 15 seconds. The illustration shows left, right, and case values only when Midyo receives identifiable readings. Some accessories share a single level or use a proprietary protocol.
- On Android, enable the **Equalizer**, then start playback in a media app that opens an Android audio-effects session and routes media to Bluetooth. The media app retains playback and audio focus. **Me → Sound profiles** lets you save the current equalizer settings, apply a preset, and delete saved profiles.
- **Me → Settings → Persistent notification** shows the latest reported battery and equalizer status while connected on Android. Battery updates in the background depend on notification support from the peripheral and Android keeping the process active.
- **Listening time** estimates Bluetooth playback using Android audio activity and output routing. **Me → Listening data** shows aggregate totals. My Device shows the active audio device’s totals when available. History stays on the phone.
- **Movement reminders** use the phone’s step sensor while the app is open. The reminder describes the estimated walking or running pace.

The iOS app supports Bluetooth LE telemetry and foreground motion reminders. Media equalization, Android media-route statistics, and the persistent status notification are Android features.

## Checks

```sh
pnpm exec expo lint
pnpm exec tsc --noEmit
```
