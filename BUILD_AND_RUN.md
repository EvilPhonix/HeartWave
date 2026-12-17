# HeartWave — Build & Run Guide

## 📦 APK Build (Official Release)

> **Local toolchain on this machine:** JDK 21, Android SDK 37 and NDK live in `C:\LoveAlarmBuild` (`tools\jdk\jdk-21.0.13.1+2`, `sdk`).
> There is no EAS login, so the official release was built locally with `C:\LoveAlarmBuild\run-build-release9.cmd`
> (sets `JAVA_HOME`, `ANDROID_HOME` and the release-signing variables, then runs `gradlew.bat assembleRelease bundleRelease --no-daemon`).
> The commands below work on any machine that has the toolchain, or in GitHub Actions / any CI with an Expo token.

### 1. Official release signing (one-time keystore setup)

The official APK must be signed with the **HeartWave release keystore**, not
the Android debug key. `expo prebuild` regenerates `android/` from scratch, so
the signing config cannot be hand-edited into `android/app/build.gradle`; the
local config plugin `plugins/withAndroidReleaseSigning.js` injects it from
environment variables during prebuild:

| Variable | Value |
|---|---|
| `HEARTWAVE_RELEASE_STORE_FILE` | Path to `heartwave-release.keystore` |
| `HEARTWAVE_RELEASE_STORE_PASSWORD` | Keystore password |
| `HEARTWAVE_RELEASE_KEY_ALIAS` | `heartwave` |
| `HEARTWAVE_RELEASE_KEY_PASSWORD` | Key password |

On this machine the keystore lives outside the repository at
`C:\LoveAlarmBuild\release\heartwave-release.keystore` (alias `heartwave`,
PKCS12, RSA 4096, valid until 2054, certificate SHA-256
`C9:91:01:95:E1:C0:68:BC:CE:32:65:21:07:F6:61:C2:A1:9B:AC:29:4D:75:E5:53:ED:0C:87:5E:F1:30:4C:A6`).
The passwords are saved beside it in
`C:\LoveAlarmBuild\release\release-signing.properties` and
`keystore-password.txt`.

**Back up `C:\LoveAlarmBuild\release\` and keep it private.** Losing the
keystore means future releases cannot update installed copies; leaking it lets
anyone sign updates. Never commit `*.keystore`, `*.jks`, `*.aab` or
`release-signing.properties`; they are in `.gitignore`.

To create a new keystore from scratch:

```powershell
keytool -genkeypair -v -keystore C:\LoveAlarmBuild\release\heartwave-release.keystore `
  -storetype PKCS12 -alias heartwave -keyalg RSA -keysize 4096 -validity 10000 `
  -dname "CN=HeartWave, OU=Android Release, O=HeartWave, L=Independent, ST=Independent, C=US"
```

When the variables are absent (debug builds or EAS cloud builds that supply
their own credentials), Gradle falls back to the debug key. `npm run
check:release` rejects a debug-signed APK, so the fallback cannot be published
by accident.

### 2. Local release build (APK + AAB)

```powershell
# Set JAVA_HOME / ANDROID_HOME, then export the four HEARTWAVE_RELEASE_* variables.
npx expo prebuild --platform android --no-install
npm run check:native
cd android
.\gradlew.bat assembleRelease bundleRelease --no-daemon
```

Outputs:

- APK: `android/app/build/outputs/apk/release/app-release.apk`
- AAB: `android/app/build/outputs/bundle/release/app-release.aab`

On this machine run `C:\LoveAlarmBuild\run-build-release9.cmd`, which sets the
toolchain and signing environment and writes `C:\LoveAlarmBuild\gradle-release9.log`.
Copy the APK to the release name and verify it:

```powershell
Copy-Item android\app\build\outputs\apk\release\app-release.apk C:\LoveAlarmBuild\HeartWave-1.0.0-android.apk
npm run check:release -- --apk C:\LoveAlarmBuild\HeartWave-1.0.0-android.apk
```

`check:release` uses `aapt2` and `apksigner` to assert the package id
(`com.heartwave.app`), `versionName` `1.0.0`, `versionCode` `5`, minSdk 26,
targetSdk 36, APK Signature Scheme v2, and that the signer is not
`CN=Android Debug`. It prints the APK SHA-256 and signing certificate digest.
Set `ANDROID_HOME` / `ANDROID_SDK_ROOT` (or `AAPT2` / `APKSIGNER`) so it can find
the tools.

### 3. Native module check

**Check the local native module first.** `modules/heartwave-background` is
autolinked from `modules/` (`expo.autolinking.nativeModulesDir` in
`package.json`), and the Gradle manifest merge is the only thing that brings
`HeartWaveForegroundService` into the APK. TypeScript, lint and Vitest all pass
even if that link breaks, so run:

```bash
npm run check:native
```

It resolves the module with the same `expo-modules-autolinking` CLI Gradle uses,
then asserts the service entry in `modules/heartwave-background/android/src/main/AndroidManifest.xml`
(`stopWithTask="false"`, `foregroundServiceType="connectedDevice"`), that the BLE
engine actually calls the bridge, the one-shot native ring bridge, and the
Kotlin/JS module name match. After a build, add `--apk` to check the merged
manifest inside the artifact:

```powershell
npm run check:native -- --apk C:\LoveAlarmBuild\HeartWave-1.0.0-android.apk
```

That reads the APK with `aapt2` (from `AAPT2` or `ANDROID_HOME`), or you can look
yourself:

```powershell
& "C:\LoveAlarmBuild\sdk\build-tools\37.0.0\aapt2.exe" dump xmltree --file AndroidManifest.xml `
  C:\LoveAlarmBuild\HeartWave-1.0.0-android.apk | Select-String HeartWaveForegroundService
```

Note that `android/app/src/main/AndroidManifest.xml` will never contain the
service — it comes from the module's manifest at merge time, which is why the
check looks at the merged/built manifest instead.

**Windows long paths:** a clean native build writes object paths longer than
260 characters (react-native-gesture-handler codegen). The ninja 1.10.2 bundled
with CMake 3.22.1 fails with `Filename longer than 260 characters`; use ninja
1.12.1+ (from CMake 3.31.6) and keep Windows `LongPathsEnabled=1`. On this
machine `sdk\cmake\3.22.1\bin\ninja.exe` was replaced with the 1.12.1 binary
(backup: `ninja.exe.1.10.2.bak`).

### 4. Versioning and in-place updates

The official release is version `1.0.0` (`versionCode` 5). Earlier **LoveAlarm
beta** builds (1.0.0–1.1.2) were signed with the shared Android debug key, so
they cannot update in place to the release-signed official APK: uninstall the
beta first (this erases its local profile and likes), then install HeartWave.

```powershell
adb uninstall com.heartwave.app
adb install C:\LoveAlarmBuild\HeartWave-1.0.0-android.apk
```

For every later release, bump `expo.android.versionCode` (and normally
`versionName`) in `app.json` and keep signing with the same release keystore;
Android then shows **Update** instead of **Install** and keeps the store
(profile, likes, matches). Switching to an EAS- or Play-signed build changes the
key, and Android requires one uninstall first.

### 5. EAS cloud builds (optional)

```bash
# Preview APK (internal distribution)
eas build --profile preview --platform android

# Production AAB (Play Store)
eas build --profile production --platform android
```

EAS manages its own signing credentials unless you configure local
credentials. An EAS-signed APK uses a different key from the local release
keystore, so switching between them requires an uninstall. In CI the workflow
needs `EXPO_TOKEN` in the repository secrets.

### 6. Sound master

The bundled alarm is generated from `assets/sounds/heartwave_alarm_source.wav`
via `python scripts/build-alarm.py`, which writes
`assets/sounds/heartwave_alarm.mp3` and the Android raw mirror. The
`expo-notifications` config plugin copies the MP3 into
`android/app/src/main/res/raw/heartwave_alarm.mp3` during prebuild; the
currently generated copies are byte-identical (72,576 bytes, SHA-256
`431684FDAB7F5D6012B688BFDE7C53E5B25F7563EB7950F6BCCB2C4EB055173D`).

### 7. iOS is not shipped

This release targets Android. The React Native code is still cross-platform, but
no iPhone build is produced or supported: Apple's toolchain (`xcodebuild`,
`codesign`) only runs on macOS, and App Store/TestFlight distribution needs a
paid Apple Developer Program account. There is no `.ipa` in the repository and
no iOS download promised anywhere.

If that changes, the build has to happen on macOS or on EAS with an Apple
account (`npx eas-cli@latest build --platform ios --profile production`).

---

## 🖥️ System Requirements

| Layer | Minimum | Recommended |
|-------|---------|-------------|
| **OS** | Windows 10 64-bit / macOS 13+ / Ubuntu 22.04+ | Same |
| **Node.js** | 22 LTS (`^22.13.0 || ^24.3.0 || >=26`) | 22 LTS |
| **npm / Bun** | npm 10+ or Bun 1.1+ | Bun 1.1+ |
| **JDK** | 21 | 21 |
| **Android SDK** | API 37, Build-Tools 37.0.0, Platform-Tools, NDK 27.1.12297006, CMake 3.31.6 (or CMake 3.22.1 with ninja 1.12.1+) | Same |
| **Android device/emulator** | Android 8.0 (API 26), Bluetooth LE, 2 GB RAM | Android 13+, 4 GB RAM, BLE 5.0 |
| **Expo account** | Free tier | Free / Production |
| **EAS CLI** | `npm i -g eas-cli@latest` | Same |
| **Git** | 2.40+ (for `expo-doctor` hygiene) | Same |

---

## 📲 What Is Required to Run the App

| Requirement | Details |
|-------------|---------|
| **Development build** | `expo-ble-kit` contains native code → **Expo Go will not work**. Install the `.apk` from EAS or `npx expo run:android`. |
| **Bluetooth permissions** | Android 12+: “Nearby devices” runtime permission, requested on first launch. |
| **Bluetooth hardware** | Phone must support **Bluetooth Low Energy (LE) Central + Peripheral**. Most phones since ~2014 do. |
| **Background by default (Android)** | **Settings → Ring in your pocket** is on by default. Its own `connectedDevice` foreground service keeps advertising, the GATT server, scanning, and alarms alive with the screen off or the app closed. With it off, the app must stay open and visible. |
| **Two devices for real testing** | One device can run **Demo mode** (Settings → Demo mode) to simulate peers, likes, and the alarm. |
| **Notification permission** | Android 13+: requested after onboarding (or when you turn on **Ring in your pocket**). The alarm channel uses the alarm audio stream, so the chime rings at alarm volume. |
| **Sound file** | Bundled `assets/sounds/heartwave_alarm.mp3` (72,576 bytes, 3.00 s, 48 kHz stereo, 192 kbps), encoded by `scripts/build-alarm.py` from the soft 3-second master `assets/sounds/heartwave_alarm_source.wav` (48 kHz, 16-bit PCM stereo). The chime follows alarm volume; the pocket notification rings on the alarm stream. |
| **Photo permission** | Only when user taps “Choose a profile photo”. Compressed to 320 px JPEG on-device. |
| **Storage** | All data in `AsyncStorage` key `heartwave-store-v1`. Settings → “Erase this phone’s data” wipes it. |

---

## ✨ Complete Feature List

### Nearby (Home) — `src/app/(tabs)/nearby.tsx`
- Blush-to-cream background with oversized heart watermarks, a borderless soft rose radar wash that fades to transparent at the rim, pulsing heart-shaped blips and a layered rose fingerprint heart.
- Playfair Display wordmark and tagline; soft blush pill marks the focused tab.
- Live likes line under the heart: "X people nearby like you" (or "No one nearby has liked you yet").
- Status pill opens the nearby-hearts sheet; nearby count, matches and liked count live in Profile and Admirers.
- A like bursts the heart, pulses the likes line and slides in a compact arrival banner (rose gradient for a mutual match) — no full-screen page.
- Top actions: add a crush by code, and restart discovery (or test a ring in demo mode).

### Nearby Sheet — `src/ui/NearbySheet.tsx`
- Lists every peer in range, sorted by RSSI (strongest first).
- Shows alias, signal badge (*Right here / Close / Nearby*), Demo tag.
- **Like / Unlike** toggle per peer — writes directed like over GATT.
- One-sided like: receiver sees only a masked “♥︎ Likes you”.
- Mutual like: both sides reveal **name + photo** instantly.
- Inline notice: “A one-sided like stays masked on the other phone…”

### Admirers — `src/app/(tabs)/admirers.tsx`
- Heart-watermarked hero card: **Hearts for you** count, mutual hint, masked avatar stack (first 5), nearby row and gradient **See who likes you** CTA.
- **Secret admirers** section: rose-tinted masked cards with Like back and block actions.
- **Mutual matches** section: revealed photo/name cards with Match tag and a link to Manage likes.
- Hero and section labels use Playfair Display with sentence-case copy.

### Manage Likes Modal — `src/app/manage-likes.tsx`
- Modal header **Quiet likes / Who likes you** with close button.
- Legend: lock icon + “Secret until you both like each other”.
- **Mutual matches** (“Identity revealed”): cards with Unmatch button → confirmation dialog.
- **Secret admirers**: masked top row + full-width **Like back** button.
- “Like back” on a secret admirer → mutual reveal + alarm on both phones.
- Empty state with a prompt to keep Bluetooth on or try Demo mode.
- Footer shield: “This list is stored only on your phone. It is not uploaded anywhere.”

### Profile — `src/app/(tabs)/profile.tsx`
- Header **Your card / Profile** with Edit/Cancel pill button.
- Identity card: avatar with rose-gradient fallback, heart seal and status ring, name, “In Bluetooth range only” pill, profile disclosure note.
- Four stat tiles: *Likes / Matches / Liked / Nearby*. Nearby shows only the single likes line under the heart; the other counts live here and in Admirers.
- **Your HeartWave code** card for sharing/copying your random contact ID, plus **Add a crush** and **Who likes you** actions.
- **Edit mode**: photo picker, name field (30 chars, live counter), validation, Save my card.
- Disclosure note with shield icon: nearby phones receive the name and photo according to your mode.

### Share a Heart — `src/app/add-crush.tsx`
- **Your HeartWave code** card: copy your code or toggle **Show QR** / **Hide QR** to display it as a scannable QR for someone to scan with their phone camera.
- **Enter their code** card: type their HeartWave code to add an outgoing like before you meet.

### Settings — `src/app/(tabs)/settings.tsx`
- Status panel: live BLE state (scanning / advertising / peers seen) with gradient background.
- Runtime triad: Scanner / Your card / In range.
- **Retry Bluetooth setup** button when not active.
- Foreground note: explains that locking the phone stops listening, or confirms pocket mode is on.
- **Discovery**: Quick pause switch and Discovery mode picker (Crush / Open).
- **Alerts**: Alarm sound toggle, Vibration toggle, Quiet hours (default 11:00 PM–7:00 AM with Starts/Ends steppers), **Hear it first** with **Preview** button (plays alarm locally).
- **Ring in your pocket** toggle (Android, on by default): asks for notification permission, then runs the app's `modules/heartwave-background` foreground service so the phone stays discoverable and likes arrive as notifications with the screen off or the app closed.
- **Demo mode** toggle: pauses real BLE, injects 5 peers, 2 secret likes, 1 mutual match; shows **Test ring**.
- **Privacy & data**: info cards (No servers, no accounts / Names stay on your phone / Proximity, not location / Erase data).
- **Erase this phone’s data** → confirmation dialog → wipes store → returns to onboarding.
- **Blocked people** list with Unblock buttons, plus the About footer with version, **Inspired by LoveAlarm** credit, and limitation/non-affiliation notice.

### Onboarding — `src/app/onboarding.tsx`
- Five steps with a segmented progress bar: promise → age check → discovery mode → permissions → profile card.
- Promise step: HeartSeal, “Close hearts. No cloud. No noise.”, four promise rows and **I understand**.
- Age check: “Are you 18 or older?” with under-18 path blocked.
- Discovery mode picker (Crush private by default / Open discovery card), then Nearby discovery + optional Pocket alerts permission cards.
- Profile step: photo picker (optional), 30-character name field, web notice, and **Enter HeartWave**.
- Playfair Display titles on the blush gradient with heart decorations.

### Alarm Ringing — `src/alarm/useAlarmAlerts.ts`
- One chime and one vibration per like, never a loop.
- Android plays the bundled soft 3-second `heartwave_alarm.mp3` and vibrates from the native
  `HeartWaveBackground` module, so it rings with the app closed or the phone in a
  pocket (the foreground service keeps the process alive).
- The Nearby screen’s big heart bursts in place and the count below it shows how
  many people like you; there is no full-screen “I’m awake” page.
- The 75-second re-entry gap and 20-second minimum gap in `src/core/likes.ts`
  still decide when the same person may ring again.
- With the app not visible, a notification is posted too (`src/alarm/notifications.ts`),
  on a silent channel when the native chime already ran. Tapping it opens Likes.

### BLE Engine — `src/ble/bleEngine.ts`
- **Dual role**: Central (scan + connect) + Peripheral (GATT server advertise).
- Service UUID `f0e1d2c3-b4a5-4678-9abc-def012340001`.
- Characteristics: Identity (read, per-reader `likesYou`), Inbox (write hello/like/profile_request), Profile (notify chunked frames).
- Sync loop per peer: connect → MTU → hello → read identity → subscribe profile → write directed like → disconnect.
- Pocket mode (Android, default on): `modules/heartwave-background` runs a `connectedDevice` foreground service for as long as the radio is up, so the process (and the JS runtime, advertisement, GATT server and scan) survives the app being closed. It does not need a peer connection.
- Encounter deduplication by stable `userId`.
- Rate limits: success 10 s, failure 25 s, discovery TTL 30 s.
- Automatic adapter recovery on `bluetooth-off` / `unsupported` / `error`.

### Wire Protocol — `src/core/wire.ts`
- Binary frames: `type:u8 | len:u16be | payload`.
- Identity ≤ 480 bytes (aliases only, no full like lists).
- Profile chunks ≤ MTU−3, reassembled with message-id / offset / total.
- UTF-8 encode/decode without `TextEncoder` (JSI compatible).

### Likes Policy — `src/core/likes.ts`
- **Ring once** when incoming like first seen.
- **No repeat** while peer stays in range (75 s grace after last sight).
- **Re-ring** only after peer leaves (>75 s) and returns.
- Global **20 s** minimum between any two rings.

### Store & Selectors — `src/store/`
- Zustand v5 + AsyncStorage persistence (`heartwave-store-v1`).
- Selectors in `useSelectors.ts` memoize derived arrays (incoming/outgoing views, mutual flag, nearby flag).
- Privacy: identity payload only exposes `likesYou` for the requesting central.

### Demo Mode — `src/core/demo.ts`
- 5 deterministic peers (Mina, Jae, Sora, Alex, Yuna) with aliases, photos, RSSI.
- 2 incoming one-sided likes, 1 mutual match.
- “Right here · Simulated” distance badge.
- Test ring triggers the inline heart burst, count pulse, short note and chime with demo peer.

### Theming — `src/ui/theme.ts`, `src/ui/components.tsx`
- **Palette**: blush/rose (`#FFF6F2` background, `#FFFFFF` cards, `#FBE9E4` raised, `#3B1F2B` plum ink, `#C2255C` rose primary, `#9C1B49` bright rose, `#8A5E12` amber highlights) with soft rose-tinted shadows.
- **Fonts**: Playfair Display (600/700/700 italic) for wordmarks, titles, section labels and headlines; Manrope (400/500/600/700) for body and controls, loaded via `@expo-google-fonts/playfair-display` and `@expo-google-fonts/manrope`.
- **Primitives**: `Background`, `Screen` (brand wordmark), `Sheet` (rounded top), `Avatar` (masked/ring), `Button` (rose-gradient primary, soft, outline, ghost, danger), `Card`, `SettingRow`, `SectionLabel`, `ConfirmDialog`, `EmptyState`, `StatusPill`, `Divider`.
- **Heart art**: `FingerprintHeart` (layered rose heart with beat/burst/side-hearts), `RadarDisc` (borderless soft rose wash, rotating sweep, pulsing heart blips, mutual halo), `HeartWaveQr` (scannable QR from the HeartWave code), `HeartSeal` (avatar fallback).

### App Icon & Splash
- **Style**: rose heart with a cream heartbeat line on a blush tile; SVG masters in `assets/icon/*.svg` regenerate with `npm run build:icons`.
- Assets generated: `icon.png` (1024²), `android-icon-foreground.png` (1024² transparent), `android-icon-background.png` (1024² blush), `android-icon-monochrome.png` (1024² silhouette), `favicon.png` (48²), `splash-icon.png` (1024² transparent), `notification-icon.png` (96² white glyph).
- `app.json`: `userInterfaceStyle: "light"`, adaptive icon background `#FFF6F2`, splash background `#FFF6F2`, notification color `#C2255C`.

### Tests — `src/**/*.test.ts` (Vitest)
- Wire protocol encode/decode, profile chunking.
- Mutual/privacy selectors (one-sided vs mutual, mask logic).
- Ring policy (first-seen, grace window, re-ring, global throttle).
- Store ring signal (one bump per ringing like).
- Notification copy (one-sided admirer never named, mutual match revealed).
- **91 tests in 10 files, all passing**.

---

## 🚀 Quick Start for a New Machine

```bash
# 1. Clone / copy project
cd HeartWave

# 2. Install deps
npm install          # or: bun install

# 3. Verify toolchain
npx expo-doctor      # should show 19/20 (only .expo git-ignore warning)
npx tsc --noEmit
npx expo lint
npx vitest run

# 4. Build the release APK
#    local: set HEARTWAVE_RELEASE_* variables, npx expo prebuild --platform android --no-install,
#           then cd android && ./gradlew assembleRelease bundleRelease
#    cloud: eas build --profile preview --platform android

# 5. Install on two Android 8+ phones
#    adb install heartwave-preview.apk
#    (or transfer the file and tap to install)

# 6. Run
#    - Grant Bluetooth + Nearby-devices permissions
#    - Create profile on each phone
#    - Keep both apps open, Bluetooth on
#    - Tap a heart on one → other rings
#    - Like back → both reveal names/photos + match alarm
```

---

## 📂 Project Structure (relevant files)

```
src/
  app/
    (tabs)/
      admirers.tsx      # Admirers (incoming likes + matches)
      nearby.tsx        # home radar + inline arrivals
      profile.tsx       # redesigned
      settings.tsx      # redesigned
    index.tsx           # hydration gate
    onboarding.tsx      # first-run profile
    add-crush.tsx       # add a crush by code or QR (modal)
    manage-likes.tsx    # incoming likes management modal (ConfirmDialog)
  alarm/
    useAlarmAlerts.ts   # one chime + vibration per like
    notifications.ts    # pocket-mode notification channels
  ble/
    bleEngine.ts        # dual-role GATT + scan
  core/
    ids.ts              # stable userId, initials
    likes.ts            # ring policy
    demo.ts             # demo peers + likes
    types.ts            # TypeScript interfaces
    wire.ts             # binary protocol
  hooks/
    useNow.ts           # 10 s ticker for "nearby now"
  lib/
    photos.ts           # pick → 320 px JPEG → base64
  store/
    appStore.ts         # Zustand + AsyncStorage
    useSelectors.ts     # memoized privacy selectors
  ui/
    theme.ts            # colors, gradients, fonts, radius, shadow
    components.tsx      # all shared primitives
    FingerprintHeart.tsx
    HeartSeal.tsx
    NearbySheet.tsx
    ConfirmDialog.tsx
```

---

## ⚠️ Known Limitations (MVP)

1. **Background work is Android-only** — pocket mode requires the app's foreground service; a force stop, reboot, or OEM battery manager can still end it.
2. **Silent mode** mutes audio; visual + haptics still fire.
3. **RSSI ≈ distance** — no GPS, no trilateration.
4. **No authentication** — offline BLE cannot verify peer identity.
5. **Expo Go unsupported** — must use development build.
6. **Two radios, one service** — simultaneous central/peripheral can be flaky; retries with back-off.
7. **Physical devices required** — simulator/emulator BLE is unreliable.

---

## 📄 License

See `LICENSE` (MIT).