<h1 align="center">LoveAlarm</h1>

<p align="center">An offline, nearby-only dating alarm over Bluetooth LE for Android; this release shares display names during discovery and can share a requested profile before a mutual like.</p>

<p align="center">
  <a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT License"></a>
  <img src="https://img.shields.io/badge/platform-Android%208.0%2B-green" alt="Android 8.0+">
  <img src="https://img.shields.io/badge/version-1.1.2-ff5c8a" alt="Version 1.1.2">
</p>

<p align="center">
  <img src="./docs/hero.png" alt="LoveAlarm home screen — an offline Bluetooth dating alarm" width="100%" />
</p>

> **Privacy notice for version 1.1.2:** The interface masks one-sided likes, but the BLE protocol sends display names in discovery/identity messages and can send a full profile, including an optional photo, when a nearby peer requests it. This sharing is not gated on a mutual like. *Ring in your pocket* keeps the phone discoverable and ringable in the background but does not change what is shared. Do not treat names or photos as private from nearby BLE peers; see [Privacy](./PRIVACY.md).

## Download

| Version | File | Size | SHA-256 | Download |
|---|---|---|---|---|
| 1.1.2 | `LoveAlarm-1.1.2-android.apk` | 97 MB | `559007E4…7E3982` | [GitHub Releases](https://github.com/EvilPhonix/lovealarm/releases/latest) |
| 1.1.1 | `LoveAlarm-1.1.1-android.apk` | 97 MB | `0490BB97…BAAE2A` | [GitHub Releases](https://github.com/EvilPhonix/lovealarm/releases) |
| 1.1.0 | `LoveAlarm-1.1.0-android.apk` | 94 MB | `B0DEDEC8…C5ADA3` | [GitHub Releases](https://github.com/EvilPhonix/lovealarm/releases) |
| 1.0.0 | `LoveAlarm-1.0.0-android.apk` | 89 MB | `7B96C33E…8D38C6` | [GitHub Releases](https://github.com/EvilPhonix/lovealarm/releases) |

### Install on your phone

Allow your file manager to install unknown apps, then open the downloaded APK, or run `adb install -r LoveAlarm-1.1.2-android.apk`. Android may show a Play Protect warning because this APK uses debug signing. Grant Bluetooth and Nearby devices permissions on first launch.

1.1.2 uses the same application id (`com.lovealarm.nearby`) and the same sideload signing key as 1.0.0, 1.1.0 and 1.1.1, so it updates the installed app in place and keeps the local profile, likes and matches. Missed the 1.1.2 change? [It rings and vibrates with the app closed or the phone in a pocket](#whats-new-in-112).

### Requirements

Android 8.0 (API 26) or newer. Two phones are needed for real discovery; Demo mode works on one phone.

### What's new in 1.1.2

Likes now ring in your pocket. The chime and vibration are played once by the
native background module on the alarm audio stream, so they no longer depend on
a notification channel, the notification permission, or Android's Doze-friendly
alarm scheduler. Notifications are posted immediately on versioned channels
with explicit vibration, and background sync no longer waits on a JS timer that
React Native pauses, so like detection keeps running. The full-screen “I’m
awake” page is gone: a like bursts the big heart on the Nearby screen and shows
how many people like you below it, while the same 75-second re-entry gap still
prevents repeat rings.

Full notes: [CHANGELOG](./CHANGELOG.md#112---2026-12-15).

---

A fully offline, nearby-only dating alarm for Android, built with Expo.

Two phones discover each other over Bluetooth LE. You can like the people around
you at any time. When someone who likes you comes into range, your phone rings
and/or vibrates. The app keeps a one-sided admirer masked until **both** people
like each other; a mutual like reveals names and photos in the app.

There is no account system, no backend, no analytics, and no cloud copy of your
profile or likes.

## What it does

- **Nearby hearts** — continuously scans for other LoveAlarm phones and shows who
  is in range, sorted by signal strength. The home screen is a cyan-to-blush
  LoveAlarm-style hero: a fingerprint heart, the nearby-like count, and a white
  heart seal that opens the nearby-people sheet.
- **Quiet likes** — tap a heart on the Nearby screen. The like message carries an
  opaque alias rather than your name, and the receiving app draws a masked heart.
  Names and photos appear on the Likes screen only after a mutual like — the
  profile itself was already exchanged over Bluetooth (see below).
- **Alarm** — when a like is first seen (and again after that person leaves and
  comes back), the phone plays the bundled `love_alarm.mp3` once and vibrates;
  the big heart on the Nearby screen bursts and the count below it updates.
- **Mutual reveal** — once you both like each other, both Likes screens reveal
  the name and photo, and the alarm can show who it is.
- **Likes count** — the Likes tab shows how many nearby people like you, with a
  masked list and a "like back" action.
- **Local profiles** — a display name and an optional photo, compressed on-device
  before it is ever transmitted.
- **Demo mode** — one-phone simulation of nearby people, secret likes, a mutual
  match, and a test alarm.

## Screens

<p align="center">
  <img src="./docs/screens.png" alt="Nearby, Likes, Alarm and Settings screens" width="100%" />
</p>

## Important limitations

- **Ring in your pocket (Android, on by default).** Settings → **Ring in your
  pocket** runs the app's own `connectedDevice` foreground service, which keeps
  the process, the BLE advertisement, the GATT server and the scan alive with the
  screen off **or after the app is closed or swiped away**. Android shows an
  ongoing "LoveAlarm is listening" notification while it runs. A like that lands
  while the app is not visible arrives as a local notification that opens the
  Likes screen. The service starts while the app is visible (the OS refuses a
  background start); turning the setting off stops it. A force stop, a reboot or
  an OEM battery manager that ignores the service still ends background work.
- **Foreground only without pocket mode.** With pocket mode off, scanning,
  advertising, and alarms work only while LoveAlarm is open. Locking the phone or
  closing the app stops BLE work.
- **Best-effort alarm.** Android can mute the chime when the phone is on silent or
  in Do Not Disturb. The visual alarm always appears and haptics are attempted,
  so a silent phone may only show the alert.
- **Approximate distance.** RSSI is a rough proximity hint, not a distance or
  location. The app never requests GPS and stores no location history.
- **No authentication.** Offline BLE cannot prove who a device really is. The
  privacy design limits what is shared, but a malicious peer could lie about its
  identity.
- **Masking, not anonymity.** The app hides one-sided likes until they match, but
  every sync exchanges your display name and, on request, your photo with the
  nearby phone over Bluetooth. That exchange has no encryption or consent gate,
  so treat your profile as visible to anyone running LoveAlarm in range.
- **Two radios, one service.** Each phone advertises and runs a GATT server while
  also scanning and connecting. Simultaneous cross-connections can occasionally
  be flaky on real hardware; the app retries with cooldowns.
- **Expo Go is not enough.** `expo-ble-kit` includes native code. Use a
  development build (see below).
- **Physical testing is required.** BLE behavior cannot be fully verified in a
  simulator or on the web.

## Development requirements

- Node.js 20+ and npm (CI uses Node 22)
- Expo SDK 58
- A development build on a physical Android device
- Two devices for real discovery testing (Demo mode works with one)

## Getting started

```bash
npm install
npx expo start
```

The Metro bundler starts, but the BLE screens need a native development build.

### Android

With Android Studio / SDK installed and a device connected:

```bash
npx expo run:android
```

`android/` is generated. After changing `app.json` plugins (BLE, notifications),
run `npx expo prebuild --platform android --no-install` before building. On
Windows, the SDK's default CMake 3.22.1 ships a Ninja that cannot handle deep
`node_modules` paths; install CMake 3.31.6 with the SDK Manager and add
`android.cmakeVersion=3.31.6` to `android/gradle.properties` (re-add it after a
clean prebuild).

Or build in the cloud with EAS:

```bash
npx eas-cli@latest build --profile development --platform android
```

### Install or update the APK

Every APK produced from this repo uses the same application id
(`com.lovealarm.nearby`) and the same sideload signing key, so a newer version
replaces the installed app in place and keeps the profile and likes:

```powershell
adb install -r C:\LoveAlarmBuild\LoveAlarm-1.1.2-android.apk
```

Opening the APK in a file manager offers **Update** as well. Android only shows
"App not installed" when the installed copy was signed by a different key (an
EAS build or a store build) — uninstall that copy once, then install the APK.

### Permissions

Grant Bluetooth access on first launch. Android 12+ may also ask for "Nearby
devices". Photo access is requested only when you choose a profile photo. Denying
Bluetooth leaves the app usable in Demo mode.

## Testing with two phones

1. Install the same development build on both phones.
2. Create a profile on each.
3. Leave LoveAlarm open on both phones, with Bluetooth on.
4. Tap a heart for the other person on one phone.
5. The receiving phone should show an increase in the Likes count and ring for
   the one-sided like within a few seconds.
6. Like back on the receiving phone. Both Likes screens should reveal names and
   photos, and the match alarm should fire on both phones.

The sync loop retries every ~10 seconds while a phone stays in range, so the
first exchange can take a moment.

## Demo mode

Settings → **Demo mode** adds simulated nearby people, two secret admirers, and
one mutual match. Real Bluetooth pauses while Demo mode is on. Use **Test ring**
to preview the full alarm experience on one phone.

## How it works

### How the phones talk

<p align="center">
  <img src="./docs/protocol.png" alt="LoveAlarm BLE service and the seven-step sync loop" width="100%" />
</p>

### Identity and privacy

Each install creates a random stable `userId` with `expo-crypto` and stores it
locally. The profile (display name, optional 320px JPEG, version timestamp) is
exchanged directly over BLE.

When a central reads a peer's identity, the peer answers with a **per-reader**
`likesYou` boolean. A phone never receives a list of everyone the peer liked.
The central also writes a directed like/unlike message for that specific peer.
Mutual state is derived locally from your outgoing likes plus the incoming
directed likes — so a one-sided like reveals no name or photo on the receiver's
Likes screen.

That masking is a UI rule, not anonymity on the wire. The identity read returns
the display name, and the sync loop requests the profile (name + photo) from
every peer it meets, so nearby phones already hold your profile before any like
happens. What the app withholds is the mapping between a masked like and a
person in the Likes screen.

### BLE layout

All phones advertise one service and run one GATT server.

| Attribute | UUID | Purpose |
| --- | --- | --- |
| Service | `f0e1d2c3-b4a5-4678-9abc-def012340001` | LoveAlarm service |
| Identity | `…0002` | Readable JSON identity with a per-reader `likesYou` flag |
| Inbox | `…0003` | Writable JSON messages (`hello`, `like`, `profile_request`) |
| Profile | `…0004` | Notifications carrying chunked profile JSON |

Profile frames are length-prefixed and chunked to fit the negotiated MTU. The
sender awaits each notification, so a large photo is paced to the link. Frames
carry a message id, total length, and offset; the receiver reassembles them,
ignoring duplicates and out-of-order chunks.

### Sync loop

Each phone scans for the service UUID, then for every discoverable peer:

1. Connect and request a larger MTU on Android.
2. Write `hello` (identity, profile version, chunk size).
3. Read the peer identity (targeted `likesYou`).
4. Record the peer and its incoming like state.
5. Subscribe to profile notifications and request the profile if it is new.
6. Write the directed like/unlike message.
7. Disconnect and retry later.

Successful syncs are rate-limited to ~10s per peer; failures back off to ~25s.
Encounter state is deduplicated by stable `userId`.

### Alarm policy

<p align="center">
  <img src="./docs/alarm-policy.png" alt="When the alarm rings: first sighting, silence while nearby, 75 second re-entry gap, rings again on return" width="100%" />
</p>

`src/core/likes.ts` defines the policy:

- ring the first time a like is seen,
- do not ring again while the person stays nearby,
- ring again only after they have been out of range for 75 seconds,
- never more than once per 20 seconds for the same person.

The alarm uses one bundled MP3, `assets/sounds/love_alarm.mp3`, and rings once
per like. On Android the chime and vibration are played by the native background
module, so they work with the app closed or the phone in a pocket; elsewhere the
app plays the same file while it is in front. The visual alert is the big heart
on the Nearby screen, which bursts in place, with the number of people who like
you below it. The chime follows alarm volume; vibration and the heart animation
still fire when sound cannot play.

When **Settings → Ring in your pocket** is on (Android, the default), a like that
lands while the app is not visible also posts a local notification, and tapping
it opens the Likes screen. Android 8+ takes a notification's sound from its
channel, so the app creates a loud channel, a vibrate-only channel, and a silent
channel (used when the native chime already ran). Channel ids are versioned
(`love-alarm-v2` and friends) because Android freezes channel settings at
creation, and the 1.1.x channels are deleted on upgrade.

Pocket mode runs the app's own `connectedDevice` foreground service from the
first moment the radio work is up. It does not depend on connecting to another
phone, so this phone stays discoverable even when no peer has been seen yet:
closing the app or swiping it from recents leaves the advertisement, GATT server
and scan running. Two consequences are worth knowing: Android only lets the
service start while the app is visible, and a force stop, a reboot or an OEM
battery manager that ignores foreground services still ends background work. See
[DEVICE_TESTING.md](./DEVICE_TESTING.md) for the two-phone checklist.

## Visual design

Every screen shares the same LoveAlarm language: the cyan-to-blush home
gradient behind the header, a white wordmark, DM Sans, white cards, and rose
accents. Secondary screens drop into an off-white rounded sheet below the
gradient, while the Nearby home keeps its full-bleed hero and bottom-sheet
nearby list. The alarm overlay uses the same gradient so a ring feels like the
rest of the app. The launcher icon and splash reuse the same white heart-seal
line art on the cyan-to-blush gradient.

## Project structure

```
src/
  app/                 Expo Router routes
    (tabs)/            Nearby, Likes, Profile, Settings
    index.tsx          Hydration gate / redirect
    onboarding.tsx     Profile creation
    manage-likes.tsx   Likes and matches modal
  alarm/               Global ring/vibrate overlay and notification channels
  background/          Native keep-alive foreground service bridge (Android)
  ble/                 GATT server, scanner, sync loop, lifecycle hook
  core/                Types, wire protocol, likes policy, demo data, UTF-8
  hooks/               Clock, hydration
  lib/                 Photo picking and compression
  store/               Zustand store and privacy-aware selectors
  ui/                  Theme, shared components, heart hero, nearby sheet
```

## Scripts

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # expo lint
npm test            # vitest run
npm run check:native # asserts modules/lovealarm-background is autolinked (Android)
npm run android     # expo run:android
npm start           # expo start
```

Tests cover the wire protocol and profile framing, the mutual/privacy selectors,
the ring policy, the notification copy and the background-service bridge
(41 tests). They do not exercise the native BLE stack, and they cannot see the
Gradle manifest merge, so run `npm run check:native` before building the APK.

## Data and reset

Everything is stored in AsyncStorage under `lovealarm-store-v1`. Settings →
**Erase this phone's data** removes the profile, likes, matches, and nearby
history, then returns to onboarding.

## Troubleshooting

- **"Needs attention" on Nearby** — Bluetooth is off or permission was denied.
  Turn Bluetooth on and use the retry button or Settings → Retry Bluetooth setup.
- **No peers appear** — confirm both phones run a development build (not Expo
  Go), have Bluetooth on, have granted permissions, and keep pocket mode on
  (Settings → Ring in your pocket) so both phones keep advertising when closed.
- **First sync is slow** — advertising/scanning intervals and connection retries
  are conservative; wait up to ~30 seconds and keep both phones close.
- **Photo missing** — profiles larger than the profile budget fall back to
  text-only so the sync still completes.
- **Silent phone doesn't ring** — Android can mute the chime on silent or Do Not
  Disturb. Use vibration or the visual alarm; see the limitation above.
- **Pocket mode stops after a while** — Android's Doze and several OEM battery
  managers freeze background apps even with a foreground service. Set the app's
  battery usage to Unrestricted (Xiaomi, Huawei, Oppo, Samsung), and remember the
  service can only start while the app is in the foreground. A force stop,
  reboot, or "put app to sleep" removes it until LoveAlarm is opened again. See
  [DEVICE_TESTING.md](./DEVICE_TESTING.md).
- **Notification has no chime** — check Android Settings → Apps → LoveAlarm →
  Notifications → **Nearby alarms**: the channel's sound must not be set to
  "None", and the app's own Settings → Sound must be on.

## Building from source

Install dependencies with `npm install`. To reproduce the local Android release
build, run `npx expo prebuild --platform android`, then run `.\gradlew.bat
assembleRelease` from the generated `android/` directory. The build toolchain is
JDK 21, Android SDK platform 37, Android build-tools 37.0.0, NDK 27.1.12297006,
and CMake 3.31.6.

For a development build, run `npx expo run:android`. For an EAS cloud build, run
`eas build --profile preview --platform android`; cloud builds require
`EXPO_TOKEN` in the repository's secrets.

On Windows, enable `LongPathsEnabled=1` before native code generation so Ninja
can work with paths longer than the traditional `MAX_PATH` limit.

## Downloads

See [GitHub Releases](https://github.com/EvilPhonix/lovealarm/releases) for APKs
and release history.

## Changelog

See [CHANGELOG.md](./CHANGELOG.md).

## Privacy

See [PRIVACY.md](./PRIVACY.md) for what the current BLE protocol shares with
nearby peers, including before a mutual like.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

Released under the [MIT License](./LICENSE).

## Disclaimer

LoveAlarm is a hobby and experimental project provided without warranty.
Bluetooth LE peers are not cryptographically authenticated, and the current
protocol can share identity/profile details before a mutual like.

<p align="center">
  <a href="./docs/poster.png"><img src="./docs/poster.png" alt="LoveAlarm comic poster: two people one street apart, Bluetooth LE finds the nearby phone, mutual match, rings when someone who likes you is close" width="45%" /></a>
</p>
