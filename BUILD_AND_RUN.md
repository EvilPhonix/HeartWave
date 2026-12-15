# LoveAlarm — Build & Run Guide

## 📦 APK Build (Recommended: EAS Cloud)

> **Local toolchain on this machine:** JDK 21, Android SDK 37 and NDK live in `C:\LoveAlarmBuild` (`tools\jdk\jdk-21.0.13.1+2`, `sdk`).
> There is no EAS login, so builds are done locally with `C:\LoveAlarmBuild\run-build-release6.cmd`
> (sets `JAVA_HOME` / `ANDROID_HOME`, then runs `gradlew.bat assembleRelease --no-daemon`).
> The commands below work on any machine that has the toolchain, or in GitHub Actions / any CI with the Expo token.

### 1. One-time EAS setup (on your machine)

```bash
# Install EAS CLI
npm i -g eas-cli

# Log in to your Expo account (creates ~/.expo/credentials.json)
eas login

# Link this project to EAS (creates eas.json if missing, prompts for project ID)
eas build:configure
```

### 2. Build the preview APK (internal distribution, installs on any Android 8+ device)

```bash
eas build --profile preview --platform android
```

The command prints a URL like `https://expo.dev/accounts/<you>/projects/lovealarm/builds/<id>`. Open it — the **Artifacts** tab has a direct **`.apk` download**.

### 3. Build the production AAB (for Play Store)

```bash
eas build --profile production --platform android
```

### 4. Local Gradle build (JDK 21 + Android SDK 37 + NDK 27 + CMake 3.31.6)

```bash
# Generate native android/ios folders (CNG)
npx expo prebuild --platform android --no-install

# Build release APK (on this machine, run C:\LoveAlarmBuild\run-build-release6.cmd instead,
# or set JAVA_HOME / ANDROID_HOME to C:\LoveAlarmBuild\tools\jdk\jdk-21.0.13.1+2 and C:\LoveAlarmBuild\sdk)
cd android
./gradlew assembleRelease
# Output: android/app/build/outputs/apk/release/app-release.apk
```

**Check the local native module first.** `modules/lovealarm-background` is
autolinked from `modules/` (`expo.autolinking.nativeModulesDir` in
`package.json`), and the Gradle manifest merge is the only thing that brings
`LoveAlarmForegroundService` into the APK. TypeScript, lint and Vitest all pass
even if that link breaks, so run:

```bash
npm run check:native
```

It resolves the module with the same `expo-modules-autolinking` CLI Gradle uses,
then asserts the service entry in `modules/lovealarm-background/android/src/main/AndroidManifest.xml`
(`stopWithTask="false"`, `foregroundServiceType="connectedDevice"`), that the BLE
engine actually calls the bridge, the one-shot native ring bridge, and the
Kotlin/JS module name match. After a build, add `--apk` to check the merged
manifest inside the artifact:

```powershell
npm run check:native -- --apk C:\LoveAlarmBuild\LoveAlarm-1.1.2-android.apk
```

That reads the APK with `aapt2` (from `AAPT2` or `ANDROID_HOME`), or you can look
yourself:

```powershell
& "C:\LoveAlarmBuild\sdk\build-tools\37.0.0\aapt2.exe" dump xmltree --file AndroidManifest.xml `
  C:\LoveAlarmBuild\LoveAlarm-1.1.2-android.apk | Select-String LoveAlarmForegroundService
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

### 5. Ship it as an update, not a second app

Every build from this repo keeps the application id `com.lovealarm.nearby` and
the same sideload key, so a new APK replaces the installed app and keeps the
store (profile, likes, matches):

```powershell
adb install -r C:\LoveAlarmBuild\LoveAlarm-1.1.2-android.apk
```

Bump `expo.android.versionCode` in `app.json` for every release (1.0.0 = 1,
1.1.0 = 2, 1.1.1 = 3, 1.1.2 = 4, ...). Opening the APK on the phone shows **Update** instead of
**Install** as long as the installed copy came from the same key. Switching to
an EAS or Play-signed build changes the key, and Android then requires one
uninstall first.

### 6. iOS is not shipped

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
| **Sound file** | Bundled `assets/sounds/love_alarm.mp3` (77 KB). The in-app overlay follows media volume; the pocket notification rings on the alarm stream. |
| **Photo permission** | Only when user taps “Choose a profile photo”. Compressed to 320 px JPEG on-device. |
| **Storage** | All data in `AsyncStorage` key `lovealarm-store-v1`. Settings → “Erase this phone’s data” wipes it. |

---

## ✨ Complete Feature List

### Nearby (Home) — `src/app/(tabs)/nearby.tsx`
- Full-bleed cyan→blush gradient hero with animated fingerprint heart.
- Live “X hearts nearby” count from active BLE peers.
- White **HeartSeal** button opens bottom sheet.
- Status chip: *Discovering / Demo mode / Bluetooth off / Needs permission* with coloured dot.
- Tap seal → animated round button: **Test ring** (demo) or **Restart discovery** (real).

### Nearby Sheet — `src/ui/NearbySheet.tsx`
- Lists every peer in range, sorted by RSSI (strongest first).
- Shows alias, signal badge (*Right here / Close / Nearby*), Demo tag.
- **Like / Unlike** toggle per peer — writes directed like over GATT.
- One-sided like: receiver sees only a masked “♥︎ Likes you”.
- Mutual like: both sides reveal **name + photo** instantly.
- Inline notice: “A one-sided like stays masked on the other phone…”

### Likes — `src/app/(tabs)/likes.tsx`
- Editorial header: **HEARTS BEFORE NAMES / Likes** with rotated HeartSeal.
- “Nearby, right now” note card: huge secret-heart count, mutual hint, masked avatar stack (first 5), “+N” bubble.
- **See who is close** → opens Manage Likes modal.
- **Mutual matches** section: revealed cards with photo ring, “You both said yes”.
- **People you liked** list: avatar, name, status chip (*Match / Nearby / Out of range*).
- Privacy footer explaining mutual-reveal policy.

### Manage Likes Modal — `src/app/manage-likes.tsx`
- Modal header **ONE-SIDED LIKES / Who likes you** with close button.
- Legend: lock icon + “Secret until you both like each other”.
- **Mutual matches**: cards with Unmatch button → confirmation dialog.
- **Secret admirers**: masked avatars + “Like back” button.
- “Like back” on a secret admirer → mutual reveal + alarm on both phones.
- Empty state with “Back to nearby” CTA.
- Footer shield: “This list is stored only on your phone.”

### Profile — `src/app/(tabs)/profile.tsx`
- Header **THE CARD IN YOUR POCKET / You** with Edit/Cancel pill button.
- Identity card: large avatar with rose ring + heart sticker, name, “In Bluetooth range only” pill, profile disclosure note.
- Stats strip: *Likes / Mutual / You liked* (tap → Manage Likes).
- **Edit mode**: photo picker (84 dp circle), name field (30 chars, live counter), validation, Save haptics.
- Disclosure note with shield icon: nearby phones receive the name and photo.

### Settings — `src/app/(tabs)/settings.tsx`
- Status panel: live BLE state (scanning / advertising / peers seen) with gradient background.
- Runtime triad: Scanner / Your card / In range.
- **Retry Bluetooth setup** button when not active.
- Foreground note: explains that locking the phone stops listening, or confirms pocket mode is on.
- **Alerts**: Alarm sound toggle, Vibration toggle, **Preview** button (plays alarm locally).
- **Ring in your pocket** toggle (Android, on by default): asks for notification permission, then runs the app's `modules/lovealarm-background` foreground service so the phone stays discoverable and likes arrive as notifications with the screen off or the app closed.
- **Demo mode** toggle: pauses real BLE, injects 5 peers, 2 secret likes, 1 mutual match.
- **Test ring** button in demo mode.
- **Privacy & local data**: 4 info cards (No servers / Mutual reveal / Proximity not GPS / Start fresh).
- **Erase this phone’s data** → confirmation dialog → wipes store → returns to onboarding.
- About footer with version and limitation notice.

### Onboarding — `src/app/onboarding.tsx`
- Centered gradient mark + **LoveAlarm** wordmark + tagline.
- “Let the right heart find you” split-line title.
- Photo picker (optional), name field (required), char counter.
- Web notice: “Bluetooth discovery needs the LoveAlarm Android app.”
- Three value pills: *Nearby only / Works offline / Mutual reveal*.
- Continue button enabled only after name entered.

### Alarm Ringing — `src/alarm/useAlarmAlerts.ts`
- One chime and one vibration per like, never a loop.
- Android plays the bundled `love_alarm.mp3` and vibrates from the native
  `LoveAlarmBackground` module, so it rings with the app closed or the phone in a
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
- Pocket mode (Android, default on): `modules/lovealarm-background` runs a `connectedDevice` foreground service for as long as the radio is up, so the process (and the JS runtime, advertisement, GATT server and scan) survives the app being closed. It does not need a peer connection.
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
- Zustand v5 + AsyncStorage persistence (`lovealarm-store-v1`).
- Selectors in `useSelectors.ts` memoize derived arrays (incoming/outgoing views, mutual flag, nearby flag).
- Privacy: identity payload only exposes `likesYou` for the requesting central.

### Demo Mode — `src/core/demo.ts`
- 5 deterministic peers (Mina, Jae, Sora, Alex, Yuna) with aliases, photos, RSSI.
- 2 incoming one-sided likes, 1 mutual match.
- “Right here · Simulated” distance badge.
- Test ring triggers full alarm overlay with demo peer.

### Theming — `src/ui/theme.ts`, `src/ui/components.tsx`
- **Palette**: cyan→blush hero gradient, off-white sheets (`#FFF7F9`), rose `#FF5C8A`, teal `#00C8DB`.
- **Fonts**: DM Sans (400/500/600/700) via `@expo-google-fonts/dm-sans`.
- **Primitives**: `Background`, `Screen` (brand wordmark), `Sheet` (rounded top), `Avatar` (masked/ring), `Button` (5 variants), `Card`, `SettingRow`, `SectionLabel`, `ConfirmDialog`, `EmptyState`, `StatusPill`, `Divider`.
- **Heart art**: `FingerprintHeart` (nearby hero), `HeartSeal` (app icon, seal button).

### App Icon & Splash
- **Source**: `HeartSeal` white line-art on cyan→blush gradient.
- Assets generated: `icon.png` (1024² opaque), `android-icon-foreground.png` (512² transparent, centered), `android-icon-background.png` (512² gradient), `android-icon-monochrome.png` (432² silhouette), `favicon.png` (48²), `splash-icon.png` (1024² transparent).
- `app.json`: adaptive icon background `#00D2E3`, splash background `#00B9C8`.

### Tests — `src/**/*.test.ts` (Vitest)
- Wire protocol encode/decode, profile chunking.
- Mutual/privacy selectors (one-sided vs mutual, mask logic).
- Ring policy (first-seen, grace window, re-ring, global throttle).
- Store ring signal (one bump per ringing like).
- Notification copy (one-sided admirer never named, mutual match revealed).
- **41 tests in 7 files, all passing**.

---

## 🚀 Quick Start for a New Machine

```bash
# 1. Clone / copy project
cd LoveAlarm

# 2. Install deps
npm install          # or: bun install

# 3. Verify toolchain
npx expo-doctor      # should show 19/20 (only .expo git-ignore warning)
npx tsc --noEmit
npx expo lint
npx vitest run

# 4. Build APK (needs EAS login)
eas build --profile preview --platform android
# → wait → download .apk from the printed URL

# 5. Install on two Android 8+ phones
#    adb install lovealarm-preview.apk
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
      nearby.tsx        # home — keep as-is
      likes.tsx         # redesigned
      profile.tsx       # redesigned
      settings.tsx      # redesigned
    index.tsx           # hydration gate
    onboarding.tsx      # first-run profile
    manage-likes.tsx    # modal (ConfirmDialog)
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