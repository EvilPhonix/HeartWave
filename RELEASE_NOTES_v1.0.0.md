## LoveAlarm 1.0.0 — first public build

LoveAlarm is an offline, nearby-only dating alarm. Two phones discover each other over Bluetooth LE; you can quietly like nearby people, and your phone rings when someone who likes you comes into range. No accounts, app backend, or analytics are implemented. **Important privacy detail:** the current BLE protocol sends display names during discovery/identity exchange and can send a requested profile, including its optional photo, before a mutual like. Mutual reveal applies to the interface, not to BLE transport.

### What's in this build

- Nearby BLE discovery and quiet, directed likes.
- Alarm on a newly received like, with re-entry behavior after a peer has left range.
- Mutual-like and match screens, local profiles, and a one-phone Demo mode.
- Settings for sound, vibration, Demo mode, and erasing local app data.

### Install

1. Download `LoveAlarm-1.0.0-android.apk` below.
2. Allow "install unknown apps" for your file manager, then open the APK.
3. Grant Bluetooth / Nearby devices access and create a profile.

Or: `adb install -r LoveAlarm-1.0.0-android.apk`

### Known limitations

- Foreground only: scanning, advertising and alarms stop when the app leaves the foreground.
- Android only in this release; iOS needs a macOS build or EAS cloud build.
- The APK is configured with the Android debug keystore: it is installable for testing, but cannot be uploaded to Google Play. Android may show a Play Protect warning.
- Alarm is best effort; RSSI is only an approximate proximity hint. The app does not request GPS or keep location history.
- BLE peers cannot be cryptographically authenticated.
- Names are sent during BLE discovery/identity exchange, and a profile request can send the profile/photo before a mutual like; do not assume these details are private from nearby peers.

### Checksums

| File | SHA-256 |
|---|---|
| LoveAlarm-1.0.0-android.apk | 7B96C33EF56CEAAC0089973A39D3AE3EB5F932841D086FDF9EDF1AB5208D38C6 |

Requires Android 8.0 (API 26)+ · arm64-v8a / armeabi-v7a / x86_64 / x86 · 89 MB
