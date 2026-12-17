<h1 align="center">HeartWave</h1>

<p align="center">An offline, nearby-only dating alarm over Bluetooth LE for Android; Crush mode keeps names and photos off the wire until a mutual like, while Open mode shares a first-name-and-photo discovery card.</p>

<p align="center">
  <a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT License"></a>
  <img src="https://img.shields.io/badge/platform-Android%208.0%2B-green" alt="Android 8.0+">
  <img src="https://img.shields.io/badge/version-1.0.0-ff5c8a" alt="Version 1.0.0">
</p>

<p align="center">
  <img src="./docs/hero.png" alt="HeartWave hero - blush and rose gradient with a Playfair Display wordmark and two tilted phones showing Admirers and the Nearby fingerprint-heart radar" width="100%" />
</p>

> **Privacy notice (current source, BLE protocol v2):** In the default **Crush** mode, nearby messages carry only a random HeartWave contact ID and a rotating HMAC-derived token; your display name and photo are sent only after you both like each other. **Open** mode deliberately shares a first-name-and-photo discovery card with nearby peers and sends your full profile only after a mutual like. Blocked people are hidden and ignored on this phone, and inbound BLE traffic is rate-limited, but BLE messages are **not encrypted or authenticated**. Treat anything sent in range as visible to a nearby modified peer or passive observer; see [Privacy](./PRIVACY.md). Earlier LoveAlarm beta APKs may have used an older, less private exchange (also described in PRIVACY.md); this official release uses protocol v2.

## Download

**Official release: HeartWave 1.0.0.** Source and APK live at
[github.com/EvilPhonix/HeartWave](https://github.com/EvilPhonix/HeartWave).

| Version | File | Size | SHA-256 | Download |
|---|---|---|---|---|
| 1.0.0 (official) | `HeartWave-1.0.0-android.apk` | 97,123,052 bytes | `C4DD12DE...84CEA` | [GitHub Releases](https://github.com/EvilPhonix/HeartWave/releases/latest) |

Earlier **LoveAlarm beta** builds are kept on the [Releases page](https://github.com/EvilPhonix/HeartWave/releases)
for history. They use a different app name and the Android debug signing key, so
they cannot be updated in place by the official release:

| Beta | File | Size | SHA-256 | Release |
|---|---|---|---|---|
| 1.1.2 | `LoveAlarm-1.1.2-android.apk` | 96,603,828 bytes | `559007E4190A7D07642EA74573E00293963234EE7B79321CCDC944E1E27E3982` | [v1.1.2](https://github.com/EvilPhonix/HeartWave/releases/tag/v1.1.2) |
| 1.1.1 | `LoveAlarm-1.1.1-android.apk` | 96,608,188 bytes | `0490BB977B760BF8E8CF50A65364820114514A7FC6A6D7CEB644653727BAAE2A` | [v1.1.1](https://github.com/EvilPhonix/HeartWave/releases/tag/v1.1.1) |
| 1.1.0 | `LoveAlarm-1.1.0-android.apk` | 94,117,872 bytes | `B0DEDEC8DB60BE328024DFA9E113BB43F6A1A8DA2FBE777F9515E6392DC5ADA3` | [v1.1.0](https://github.com/EvilPhonix/HeartWave/releases/tag/v1.1.0) |
| 1.0.0 | `LoveAlarm-1.0.0-android.apk` | 93,341,191 bytes | `7B96C33EF56CEAAC0089973A39D3AE3EB5F932841D086FDF9EDF1AB5208D38C6` | [v1.0.0](https://github.com/EvilPhonix/HeartWave/releases/tag/v1.0.0) |

### Install on your phone

Allow your file manager to install unknown apps, then open the downloaded APK, or run `adb install -r HeartWave-1.0.0-android.apk`. HeartWave 1.0.0 is signed with the project's release keystore (`CN=HeartWave, OU=Android Release, O=HeartWave`), not the Android debug key. The earlier LoveAlarm beta builds were debug-signed, so Android refuses to update over a beta install: uninstall the beta first (that erases its local profile, likes and matches), then install HeartWave fresh. Grant Bluetooth and Nearby devices permissions on first launch.

### Requirements

Android 8.0 (API 26) or newer. Two phones are needed for real discovery; Demo mode works on one phone.

### What's new in 1.0.0

HeartWave 1.0.0 is the first official release under the HeartWave name.

- **New notification chime.** The alarm now plays a soft 3-second stereo chime
  (48 kHz, 192 kbps MP3) instead of the earlier FL Studio track. The Android
  notification channels were bumped to `heartwave-alarm-v3` and friends so the
  new sound takes effect on upgrade; the older channels are deleted.
- **Release signing.** The APK is signed with a dedicated HeartWave release
  keystore rather than the Android debug key, so it can be published and is
  suitable as the base for future updates (keep the keystore backed up).
- **Official naming and version.** `1.0.0` (`versionCode` 5) everywhere: app
  metadata, the About footer, README, release notes, poster and end card.
- **Borderless Nearby radar.** The hard disc outline, rings, crosshairs and pause
  dimmer are gone; a soft rose wash fades out at the rim while the sweep, heart
  blips and fingerprint heart keep animating.
- **QR sharing.** Share a heart can show your HeartWave code as a scannable QR
  code next to **Copy my code**.
- **Credit.** HeartWave is inspired by LoveAlarm; it is an independent project
  and is not affiliated with or endorsed by LoveAlarm.

Full notes: [CHANGELOG](./CHANGELOG.md#heartwave-100---2026-12-17).

---

A fully offline, nearby-only dating alarm for Android, built with Expo.

Two phones discover each other over Bluetooth LE. You can like the people around
you at any time. When someone who likes you comes into range, your phone rings
and/or vibrates. The app keeps a one-sided admirer masked until **both** people
like each other; a mutual like reveals names and photos in the app.

There is no account system, no backend, no analytics, and no cloud copy of your
profile or likes.

## What it does

- **Nearby hearts** — continuously scans for other HeartWave phones and shows who
  is in range, sorted by signal strength. The home screen centres on a borderless
  soft rose radar wash with a layered rose fingerprint heart; tapping it opens the
  nearby-hearts sheet, and holding it pauses discovery without erasing anything.
- **Quiet likes** — tap a heart on the Nearby screen. The like echoes the peer's
  rotating token and carries an opaque alias rather than your name, and the
  receiving app draws a masked heart. In Crush mode names and photos never leave
  the phone until a mutual like; Open mode shares a first-name-and-photo
  discovery card before a match.
- **Alarm** — when a like is first seen (and again after that person leaves and
  comes back), the phone plays the bundled `heartwave_alarm.mp3` (a soft 3-second
  chime) once and vibrates; the big heart on the Nearby screen bursts
  in place, the single line under it updates to show how many people nearby like
  you, and a small note slides in without leaving the radar. The radar is a
  borderless soft rose wash with no rings or crosshairs, so only the rotating
  sweep, pulsing heart blips and fingerprint heart animate.
- **Share a heart** — in the Add a crush sheet you can copy your HeartWave code,
  show it as a QR code for someone to scan, or enter their code to add an
  outgoing like before you meet.
- **Mutual reveal** — once you both like each other, both Admirers screens reveal
  the name and photo, and the arrival note on Nearby names your match while you
  are close.
- **Admirers** — the Admirers tab shows how many nearby people like you, with a
  masked hero, a "like back" action and the mutual matches list.
- **Block list** — block someone from Nearby, Admirers, or Who likes you. Their
  likes, messages, and profile requests are ignored on this phone, and they can
  be unblocked from Settings.
- **Local profiles** — a display name and an optional photo, compressed on-device
  before it is ever shared according to your discovery mode.
- **Demo mode** — one-phone simulation of nearby people, secret likes, a mutual
  match, and a test alarm.

## Screens

<p align="center">
  <img src="./docs/screens.png" alt="HeartWave UI on a blush and rose background: Nearby with a borderless soft rose radar wash and fingerprint heart, Admirers with masked admirers and mutual matches, Profile with four stat tiles and HeartWave code, Settings with discovery and alert controls" width="100%" />
</p>

## Important limitations

- **Ring in your pocket (Android, on by default).** Settings → **Ring in your
  pocket** runs the app's own `connectedDevice` foreground service, which keeps
  the process, the BLE advertisement, the GATT server and the scan alive with the
  screen off **or after the app is closed or swiped away**. Android shows an
  ongoing "HeartWave is listening" notification while it runs. A like that lands
  while the app is not visible arrives as a local notification that opens the
  Admirers screen. The service starts while the app is visible (the OS refuses a
  background start); turning the setting off stops it. A force stop, a reboot or
  an OEM battery manager that ignores the service still ends background work.
- **Foreground only without pocket mode.** With pocket mode off, scanning,
  advertising, and alarms work only while HeartWave is open. Locking the phone or
  closing the app stops BLE work.
- **Best-effort alarm.** Android can mute the chime when the phone is on silent or
  in Do Not Disturb. The visual alarm always appears and haptics are attempted,
  so a silent phone may only show the alert.
- **Approximate distance.** RSSI is a rough proximity hint, not a distance or
  location. The app never requests GPS and stores no location history.
- **No authentication.** Offline BLE cannot prove who a device really is. Rotating
  tokens make captured messages expire, but they are not signatures: a malicious
  peer can lie about its identity, replay a token during its validity window, or
  run a modified app that ignores the sharing rules.
- **Privacy gating, not encryption.** Crush mode keeps names and photos off the
  wire before a mutual like, and Open mode shares only a first-name discovery
  card before a match. BLE traffic is still unencrypted: a nearby passive observer
  or modified peer can read whatever is transmitted, and the stable random
  HeartWave ID can correlate a phone over time. Blocking is local to your phone
  and cannot stop a blocked person from broadcasting to others.
- **Rate limits, not immunity.** Inbound BLE writes and reads are rate-limited per
  connected phone, which blunts accidental loops and naive floods, but it cannot
  stop a determined attacker with many devices or a modified radio stack.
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

Every APK produced from this repo uses the application id `com.heartwave.app`.
The official release is signed with the HeartWave release keystore; the earlier
LoveAlarm beta builds used the Android debug key, so a beta install cannot be
updated in place. Uninstall the beta (this erases its local profile and likes),
then install the official APK:

```powershell
adb install -r C:\LoveAlarmBuild\HeartWave-1.0.0-android.apk
```

If you already have this official release key installed, Android shows
**Update** and keeps the profile and likes. Android only shows "App not
installed" when the installed copy was signed by a different key (an older beta
build, an EAS build or a store build) — uninstall that copy once, then install
the APK.

### Permissions

Grant Bluetooth access on first launch. Android 12+ may also ask for "Nearby
devices". Photo access is requested only when you choose a profile photo. Denying
Bluetooth leaves the app usable in Demo mode.

## Testing with two phones

1. Install the same development build on both phones.
2. Create a profile on each.
3. Leave HeartWave open on both phones, with Bluetooth on.
4. Tap a heart for the other person on one phone.
5. The receiving phone should show an increase in the likes line and ring for
   the one-sided like within a few seconds.
6. Like back on the receiving phone. Both Admirers screens should reveal names and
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
  <img src="./docs/protocol.png" alt="HeartWave BLE service UUID f0e1d2c3-b4a5-4678-9abc-def012340001 with identity (0002), inbox (0003), profile (0004) attributes; rotating HMAC-SHA256 tokens per 15 min; hello/like/profile_request messages carry senderToken and targetToken; PROTOCOL_VERSION = 2; v1 messages rejected; identity gating requires prior hello; block list guards; per-central sliding window rate limits (inbox 30/10s, profile 3/30s, identity 20/10s)" width="100%" />
</p>

### Identity and privacy

Each install creates a random stable `userId` (the public HeartWave contact ID
used by HeartWave codes) and a separate random 256-bit `tokenSecret` with
`expo-crypto`. The secret never leaves the phone: it is the HMAC-SHA256 key for
a **rotating presence token** that changes every 15 minutes.

- **Rotating tokens on the wire.** `hello`, `like`, and `profile_request` carry a
  token derived as `HMAC-SHA256(tokenSecret, "heartwave:v2:token:" + epoch)`
  truncated to 128 bits (hex), plus a friendly `Heart ABCD` alias derived from
  that token. There is no display name in `hello` or in a Crush-mode identity.
- **Directed likes.** A `like`/`profile_request` must echo one of the receiver's
  current tokens. The receiver accepts the current time window plus one window
  of clock skew on each side, so a captured message stops working after that.
- **Tailored identity reads.** After `hello`, a central reads the peer identity,
  which returns a fresh rotating token, the random contact ID, the discovery
  mode, and a **per-reader** `likesYou` boolean. A phone never receives a list of
  everyone the peer liked. The identity read is refused until the central has
  sent `hello`, and blocked contacts are refused outright.
- **Profile gating.** In **Crush mode** the profile payload (display name plus
  optional photo) is sent only after both sides like each other. In **Open
  mode** a non-mutual peer can request only a discovery card (first name plus
  optional photo, `card: true`); the full profile still waits for a mutual like.
  The receiving app also rejects a non-card profile from a non-mutual peer.
- **Blocking and rate limits.** Blocking removes the person's likes, matches,
  and cached peer record and makes this phone ignore their `hello`/`like`/
  `profile_request` messages, refuse identity reads, and filter them from every
  list. Per-central sliding windows cap inbox writes (30 per 10 s), identity
  reads (20 per 10 s), and profile requests (3 per 30 s). Limits reset when the
  radio restarts.
- **Not encryption.** Tokens are identifiers, not signatures or ciphertext. BLE
  messages can be observed in range, and the stable random `userId` still lets
  observers correlate a phone over time. See [PRIVACY.md](./PRIVACY.md).

### BLE layout

All phones advertise one service and run one GATT server. The advertisement
contains only the service UUID (no local name), so Android does not broadcast
the phone's Bluetooth name.

| Attribute | UUID | Purpose |
| --- | --- | --- |
| Service | `f0e1d2c3-b4a5-4678-9abc-def012340001` | HeartWave service |
| Identity | `…0002` | Readable JSON identity with a rotating token and per-reader `likesYou` flag |
| Inbox | `…0003` | Writable JSON messages (`hello`, `like`, `profile_request`) |
| Profile | `…0004` | Notifications carrying a gated card or full profile JSON |

Profile frames are length-prefixed and chunked to fit the negotiated MTU. The
sender awaits each notification, so a large photo is paced to the link. Frames
carry a message id, total length, and offset; the receiver reassembles them,
ignoring duplicates and out-of-order chunks.

### Sync loop

Each phone scans for the service UUID, then for every discoverable peer:

1. Connect and request a larger MTU on Android.
2. Write `hello` with the contact ID, a current rotating token, profile version,
   and chunk size — never a display name.
3. Read the peer identity (rotating token, mode, targeted `likesYou`).
4. Record the peer under its contact ID and its incoming like state.
5. If the peer is mutual or in Open mode, subscribe to profile notifications and
   request the profile, echoing the peer's rotating token.
6. Write the directed like/unlike message, also echoing the peer's token.
7. Disconnect and retry later.

Successful syncs are rate-limited to ~10s per peer; failures back off to ~25s.
Encounter state is deduplicated by stable `userId`.

### Alarm policy

<p align="center">
  <img src="./docs/alarm-policy.png" alt="Alarm policy: first sighting rings, silence while nearby, 75s re-entry gap, max 1 ring per 20s per person; on Android native module plays chime once on alarm audio stream, works with app closed or phone in pocket" width="100%" />
</p>

`src/core/likes.ts` defines the policy:

- ring the first time a like is seen,
- do not ring again while the person stays nearby,
- ring again only after they have been out of range for 75 seconds,
- never more than once per 20 seconds for the same person.

The alarm uses one bundled MP3, `assets/sounds/heartwave_alarm.mp3` (72,576
bytes, 3.00 s, 48 kHz stereo, 192 kbps), and rings once per like. The master is
the soft 3-second chime kept at `assets/sounds/heartwave_alarm_source.wav`
(3.00 s stereo, 48 kHz, 16-bit PCM, 576,078 bytes). `python scripts/build-alarm.py`
fades the edges (2 ms in, 18 ms out), normalises the peak to 0.80 and encodes the
MP3 (decoded peak 0.768, no clipped samples), writing both
`assets/sounds/heartwave_alarm.mp3` and the Android raw resource
`heartwave_alarm.mp3` with identical bytes. On Android the chime and vibration are played by
the native background module, so they work with the app closed or the phone in a
pocket; elsewhere the app plays the same file while it is in front. The visual
alert stays on the Nearby screen: the big heart bursts in place, the single line
under it reads how many people nearby like you, and the rest of the counts
(people nearby, matches, people you liked) live in Profile and Admirers. The
chime follows alarm volume; vibration and the heart animation still fire when
sound cannot play.

When **Settings → Ring in your pocket** is on (Android, the default), a like that
lands while the app is not visible also posts a local notification, and tapping
it opens the Admirers screen. Android 8+ takes a notification's sound from its
channel, so the app creates a loud channel, a vibrate-only channel, and a silent
channel (used when the native chime already ran). Channel ids are versioned
(`heartwave-alarm-v3` and friends) because Android freezes channel settings at
creation, and the earlier v1 and v2 channels are deleted on upgrade.

Pocket mode runs the app's own `connectedDevice` foreground service from the
first moment the radio work is up. It does not depend on connecting to another
phone, so this phone stays discoverable even when no peer has been seen yet:
closing the app or swiping it from recents leaves the advertisement, GATT server
and scan running. Two consequences are worth knowing: Android only lets the
service start while the app is visible, and a force stop, a reboot or an OEM
battery manager that ignores foreground services still ends background work. See
[DEVICE_TESTING.md](./DEVICE_TESTING.md) for the two-phone checklist.

## Visual design

Every screen shares the same HeartWave language: blush-to-cream surfaces,
plum ink text, deep rose accents, Playfair Display headlines over Manrope body
copy, rounded cards, and soft rose-tinted shadows instead of neon glows. Copy is
sentence case and conversational. The Nearby screen centres on a borderless soft
rose radar wash with heart-shaped blips (mutual blips get a rose halo) that fades
into the background instead of a hard disc, with a layered `FingerprintHeart`
that beats, bursts, and throws off small side-hearts when a like arrives;
oversized heart watermarks sit behind the content, a blush pill marks the
focused tab, and one-sided admirers stay masked behind rose-tinted cards. Profile
carries four stat tiles, Admirers opens with a watermarked hero, Share a heart
offers a scannable QR alongside Copy code, and primary buttons use a rose
gradient. A like animates right on the radar — the
heart bursts, the count under it pulses, and a compact arrival note slides in for
a few seconds instead of opening a separate full-screen alert. The launcher icon
is a blush tile with a rose heart and cream heartbeat line; the splash uses the
same palette. Icon sources live in `assets/icon/` and regenerate with
`npm run build:icons`; `scripts/build-alarm.py` re-encodes the bundled 3-second
chime.

## Project structure

```
src/
  app/                 Expo Router routes
    (tabs)/            Nearby, Admirers, Profile, Settings
    index.tsx          Hydration gate / redirect
    onboarding.tsx     First-run onboarding
    add-crush.tsx      Add a crush by HeartWave code (modal)
    manage-likes.tsx   Incoming likes and matches modal
  alarm/               Ring/vibrate alerts, bundled 3-second chime and notification channels
  background/          Native keep-alive foreground service bridge (Android)
  ble/                 GATT server, scanner, sync loop, lifecycle hook
  core/                Types, wire protocol, tokens, rate limiting, likes policy, demo data, UTF-8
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
npm run build:icons # re-render PNG icons from the SVG masters in assets/icon/
python scripts/build-alarm.py # re-encode the bundled chime master to heartwave_alarm.mp3
python scripts/build-docs-images.py # rebuild docs/hero, screens, social preview, protocol and alarm-policy images
npm run check:native # asserts modules/heartwave-background is autolinked (Android)
npm run check:release -- --apk HeartWave-1.0.0-android.apk # verifies version metadata and that the APK is not debug-signed
npm run android     # expo run:android
npm start           # expo start
```

Tests cover the wire protocol and profile framing, rotating HMAC tokens, the
sliding-window rate limiter, mutual/privacy selectors, blocking and persistence
migration, the ring policy, the notification copy and the background-service
bridge (91 tests). They do not exercise the native BLE stack, and they cannot
see the Gradle manifest merge, so run `npm run check:native` before building the
APK.

## Data and reset

Everything is stored in AsyncStorage under `heartwave-store-v1`: the local
profile, the rotating-token secret, outgoing and incoming likes, nearby peer
records, the block list, settings, consent timestamps, and the Admirers seen
marker. Settings → **Erase this phone's data** removes the profile, likes,
matches, block list, token secret, and nearby history, then returns to
onboarding.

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
  reboot, or "put app to sleep" removes it until HeartWave is opened again. See
  [DEVICE_TESTING.md](./DEVICE_TESTING.md).
- **Notification has no chime** — check Android Settings → Apps → HeartWave →
  Notifications → **Nearby alarms**: the channel's sound must not be set to
  "None", and the app's own Settings → Sound must be on.

## Building from source

Install dependencies with `npm install`. To reproduce the local Android release
build, export the release-signing variables (`HEARTWAVE_RELEASE_STORE_FILE`,
`HEARTWAVE_RELEASE_STORE_PASSWORD`, `HEARTWAVE_RELEASE_KEY_ALIAS`,
`HEARTWAVE_RELEASE_KEY_PASSWORD`), run `npx expo prebuild --platform android
--no-install`, then run `.\gradlew.bat assembleRelease` (and optionally
`bundleRelease` for an AAB) from the generated `android/` directory, and verify
the artifact with `npm run check:release -- --apk <file>`. The config plugin
`plugins/withAndroidReleaseSigning.js` injects the signing config during
prebuild; without the variables Gradle falls back to the debug key, which
`check:release` rejects. The build toolchain is JDK 21, Android SDK platform 37,
Android build-tools 37.0.0, NDK 27.1.12297006, and CMake 3.31.6. See
[BUILD_AND_RUN.md](./BUILD_AND_RUN.md) for the keystore setup and full commands.

For a development build, run `npx expo run:android`. For an EAS cloud build, run
`eas build --profile preview --platform android`; cloud builds require
`EXPO_TOKEN` in the repository's secrets.

On Windows, enable `LongPathsEnabled=1` before native code generation so Ninja
can work with paths longer than the traditional `MAX_PATH` limit.

## Downloads

See [GitHub Releases](https://github.com/EvilPhonix/HeartWave/releases) for APKs
and release history.

## Changelog

See [CHANGELOG.md](./CHANGELOG.md).

## Privacy

See [PRIVACY.md](./PRIVACY.md) for what the current BLE protocol shares with
nearby peers in Crush and Open mode, how rotating tokens, blocks, and rate
limits work, and what remains unencrypted.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

Released under the [MIT License](./LICENSE).

## Disclaimer

HeartWave is inspired by **LoveAlarm**. It is an independent project and is not
affiliated with, sponsored by, or endorsed by LoveAlarm or its developers, and is
not affiliated with any webtoon, drama, or other app.

HeartWave is a hobby and experimental project provided without warranty.
Bluetooth LE peers are not cryptographically authenticated, and the protocol
does not encrypt its messages: Open mode or a mutual match shares profile
details with nearby phones by design.

<p align="center">
  <a href="./docs/poster.png"><img src="./docs/poster.png" alt="HeartWave official release poster in blush and rose: a white heart filled with rose fingerprint ridges, Playfair Display headline 'Your phone rings when someone nearby likes you', v1.0.0 chip, Official release label, and a Download free APK button linking to github.com/EvilPhonix/HeartWave" width="45%" /></a>
</p>
