# Changelog

All notable changes to LoveAlarm are documented here.

## [1.1.2] - 2026-12-15

### Fixed

- **Rings and vibrates with the app closed or the phone in a pocket.**
  - The alarm is now played once by the native background module on the alarm
    audio stream, instead of a loop owned by a full-screen React Native modal.
    This path does not depend on a notification channel, the notification
    permission, or AlarmManager, so Doze cannot defer it.
  - Notification delivery is immediate: the old one-second `TIME_INTERVAL`
    trigger went through AlarmManager and could be held back while the phone
    dozed. The notification now uses a channel-aware trigger.
  - Notification channels are versioned (`love-alarm-v2`, `love-alarm-quiet-v2`,
    `love-alarm-silent-v2`) with explicit `enableVibrate` and vibration patterns.
    Android freezes a channel's sound and vibration at creation, so upgrading
    from 1.1.x could otherwise stay silent; the old channels are removed.
  - Background sync no longer waits on a JS timer for an optional profile
    exchange. React Native pauses timers when the app leaves the foreground, so
    two stalled workers could wedge the sync queue and stop like detection.

### Changed

- The full-screen **“I’m awake”** page is gone. A like now bursts the big heart
  on the Nearby screen and shows how many people like you below it, while the
  chime and vibration play once. The 75-second re-entry gap is unchanged.

## [1.1.1] - 2026-12-14

### Fixed

- **LoveAlarm stays discoverable and ringable when the app is closed.** The
  background service no longer depends on holding a connection to another
  LoveAlarm phone, which meant no service ever started when nobody was nearby and
  Android killed the app (and its advertisement and GATT server) shortly after it
  left the foreground. A new local native module
  (`modules/lovealarm-background`) runs the app's own `connectedDevice`
  foreground service from the moment the radio is up, so scanning, advertising
  and alarms survive the screen going off and the app being swiped away.
- Pocket mode is now **on by default** and can still be turned off in Settings.
  Existing installs are migrated to the new default once. The notification
  permission is requested after onboarding instead of only when toggling the
  setting.

## [1.1.0] - 2026-12-12

### Added

- **Ring in your pocket (Android, opt-in).** Settings → *Ring in your pocket* holds
  one BLE link open with a `connectedDevice` foreground service, so scanning and
  the alarm survive a locked screen. A like that arrives while the app is not
  visible is posted as a local notification that opens the Likes screen.
- Own notification channels: `love-alarm` on the alarm audio stream, and
  `love-alarm-quiet` used when the app's Sound setting is off. Android 8+ takes a
  notification's sound from its channel, so the channel is chosen at post time.
- `assets/notification-icon.png` for the status-bar icon.

### Changed

- Privacy copy now matches the wire protocol. The app **masks** one-sided likes;
  it does not make the profile anonymous. Every screen that mentioned privacy says
  what leaves the phone over Bluetooth instead of claiming names and photos stay
  private.
- The Likes modal kicker is **ONE-SIDED LIKES** (was `PRIVATE LIKES`).
- `README.md` gained a "masking, not anonymity" section and honest pocket-mode
  limitations; the artwork and marketing posts were re-rendered from the rebuilt
  UI.
- Version `1.1.0`, `versionCode` 2. Same application id (`com.lovealarm.nearby`)
  and the same sideload signing key as 1.0.0, so the APK updates in place and
  keeps the local profile, likes and matches.

### Security & privacy

- Profile and like state stay in AsyncStorage; there is still no app account or
  backend.
- The BLE identity exchange sends display names before a mutual like, and a
  nearby peer's profile request can cause the name and optional photo to be sent.
  Mutual reveal gates parts of the interface, not this BLE transfer.
- Pocket mode keeps the existing link alive in the background. It does not add a
  server, telemetry, or any new data collection; the notification is composed
  locally.
- BLE peers are not cryptographically authenticated.

### Known limitations

- Two physical phones are still required for real discovery; Demo mode simulates
  peers on one phone.
- RSSI is an approximate proximity signal, not location; the app does not request
  GPS or keep location history.
- The included APK uses Android debug signing and is not suitable for Google Play.
- **Known limitations** section now states that force stop, reboot, and OEM
  battery managers can still end pocket mode. Pocket mode can only start while
  the app is in the foreground, but no nearby phone is required.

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
