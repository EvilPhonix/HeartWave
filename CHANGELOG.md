# Changelog

All notable changes to LoveAlarm are documented here.

## [1.0.0] - 2026-12-10

### Added

- Nearby Bluetooth LE discovery and directed quiet likes.
- Alarm on a newly received like, with re-entry behavior after a peer has been out of range.
- Mutual-like screens and match alarm state.
- Local profiles with an optional photo, plus one-phone Demo mode.
- Settings for sound, vibration, Demo mode, and erasing local app data.
- Android 1.0.0 APK for sideloading and testing.

### Security & privacy

- Profile and like state are stored locally in AsyncStorage; there is no app account or backend.
- The BLE identity exchange sends display names before a mutual like, and a nearby peer's profile request can cause the name and optional photo to be sent. Mutual reveal gates parts of the interface, not this BLE transfer.
- BLE peers are not cryptographically authenticated.

### Known limitations

- BLE discovery and alarms run only while the app is foregrounded.
- RSSI is an approximate proximity signal, not location; the app does not request GPS or keep location history.
- The included APK uses Android debug signing and is not suitable for Google Play.
- Real discovery requires two compatible phones; Demo mode simulates peers on one phone.
