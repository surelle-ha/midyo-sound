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
- **My Device** updates battery and health through GATT notifications where offered, backed by foreground reads every five seconds. The illustration shows left, right, and case values only when Midyo receives identifiable readings. Some accessories share a single level or use a proprietary protocol.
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

## Personalization and device intelligence

First launch opens onboarding for name, sound preference, and Bluetooth access. Me includes a Developer screen that clears Midyo settings, profiles, device records, battery samples, movement logs, and listening history, then reopens onboarding. Android permission choices are managed in system settings.

My Device uses a connection placeholder when no audio or BLE device is connected. Its Sound, Insights, and Wellness sections can be selected or swiped. Device illustrations stay outside the changing section. The device-type selector is a bottom sheet.

Hold a bud illustration or headphone channel button for a low-level stereo channel test. Android routes the test to a connected Bluetooth media device. Release stops it, with a five-second automatic limit.

Discover includes a device library with names, colors, device artwork, connection history, and recorded listening totals. Battery prediction starts after at least ten minutes of measured listening and a battery decrease. It resets the current consumption sequence when charge rises.

Media usage identifies Android players that share audio-effects sessions. Attribution is available when one identifiable session is present. Android does not provide a universal inventory of all media apps. Hardware testing is needed for earphone disconnect behavior, stereo output, movement sensing, and battery prediction.

## Structured commits

Install with pnpm to enable Husky. Commit messages follow Conventional Commits, for example feat: add a device library, or fix: clear disconnected battery readings.

## Sound DNA and reconnecting

Me includes Sound DNA, a deterministic visual fingerprint and personality derived from the five equalizer gains. Its trait percentages describe tuning preferences.

Discover opens the device library. Add a device opens the nearby scanner. Known BLE identifiers reconnect directly without a scan, and a saved BLE data connection is attempted once when the matching Bluetooth media route returns. Android also lists bonded audio devices when Nearby devices permission is available. Audio-only devices use Android Bluetooth settings to establish their audio connection.

Onboarding verifies Bluetooth power, Nearby devices access (or Location on older Android), notification permission on Android 13+, and motion permission before completion. Returning from system settings refreshes the permission checklist.

The device-type backdrop fades in place while the sheet slides independently. The equalizer toggle uses a short PCM click through Android media output.
