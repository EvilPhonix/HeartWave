# LoveAlarm - Features and Test Summary

## Application Overview

LoveAlarm is an Expo/React Native mobile application that enables **offline, proximity-based matching** using Bluetooth LE. There are no accounts, no cloud backend, and all data stays local on the user's phone.

The app navigates using **Expo Router** with these screens:

| Screen | Route | Description |
|--------|-------|-------------|
| **Onboarding** | `/onboarding` | Enter name and optional profile photo; first-time setup |
| **Index/Loading** | `/` | Splash screen while store hydrates from AsyncStorage |
| **Nearby** | `/nearby` | Main screen: Bluetooth discovery, nearby hearts, status chip |
| **Likes** | `/likes` | Secret incoming likes; reveals mutual matches |
| **Manage Likes** | `/manage-likes` | View all incoming likes, unlike/match management |
| **Profile** | `/profile` | Edit profile name and photo; view stats |
| **Settings** | `/settings` | Bluetooth status, alerts, demo mode, privacy, erase data |

## Core Features

### 1. Bluetooth LE Discovery & Communication
- Uses **expo-ble-kit** for scanning, advertising, and GATT-based communication
- Custom protocol over BLE (hello/like/profile messages, profile chunk framing)
- Advertises as "LoveAlarm" with a custom UUID service
- Reads peer identity & profile via GATT reads/notifications
- Sends hello, like, and profile_request messages to nearby devices

### 2. Profile & Like Management
- Users create a profile with a display name and optional photo (resized JPEG)
- **Outgoing likes**: Tap a heart on the Nearby screen to quietly like someone
- **Incoming likes**: Masked hearts appear when someone nearby likes you
- **Mutual reveal**: The app shows names/photos only after both users like each other
- Likes are stored locally in **Zustand** with AsyncStorage persistence

### 3. Proximity & Alarm Logic
- **Nearby window**: 75 seconds (`NEARBY_WINDOW_MS`) — a peer is "nearby" until this long after their last BLE sync
- **Alarm gap**: Minimum 20 seconds (`MIN_ALARM_GAP_MS`) between rings for the same person
- **Re-entry gap**: 75 seconds (`RE_ENTRY_GAP_MS`) before a person can ring again after leaving and returning
- **Ring policy**: First-time see always rings; subsequent rings respect the gap; after re-entry, rings again

### 4. Demo Mode
- Full-featured simulated experience for testing without Bluetooth
- Five demo peers (Mina, Jae, Sora, Alex, Yuna) with simulated RSSI values
- Demo mode adds simulated peers, likes, and a mutual match
- Real BLE discovery pauses when demo mode is enabled
- "Test ring" action triggers a haptic/audio alarm for a specific demo peer

### 5. Privacy & Data Policy
- **No accounts, no cloud** — all profile and like data stored locally
- Bluetooth uses signal strength as a rough distance hint; no GPS requested
- The Likes screen masks one-sided likes until they match; the profile (name +
  photo) is still exchanged over Bluetooth with nearby phones, unencrypted
- "Erase this phone" resets profile, likes, matches, and nearby history

### 6. Alerts & Haptics
- **Alarm sound**: Plays the LoveAlarm chime once when a nearby like is detected; on Android the native background module plays it, so it works with the app closed
- **Vibration**: Short waveform pattern from the native module (or `expo-haptics` in the foreground fallback)
- **Visual**: The big heart on Nearby bursts in place and the like count updates
- **Preview**: Button in Settings to preview the alarm sound/haptic
- Haptics via `expo-haptics` for selection and notification feedback

### 7. User Interface
- **Gradient-based theme**: cyan-to-blush hero gradient, rose accent, soft typography
- **Fingerprint heart** animation on Nearby screen
- **Heart seal** component (line-art decorative element)
- **Avatar** components with rounded edges, optional ring for mutual matches, masked initials for secret likes
- **Sheet/modal** UI for side drawers (Nearby sheet, Likes screen, Profile edit)
- **Status chip** showing Bluetooth phase (active, starting, needs-permission, bluetooth-off, unsupported, error)

### 8. Navigation
- **Expo Router** file-based navigation with `src/app/` routes
- Tab navigator with 5 tabs: Nearby, Likes, Profile, Settings
- Bottom tab bar with badges (incoming like count)
- Modal sheets for side interactions (manage likes, profile editing)

## Test Results

- **Vitest test suite**: 41/41 tests pass across 7 test files
- **Native module check**: `npm run check:native` — autolinking, foreground-service manifest, native ring bridge and Kotlin/JS names (15 checks, 18 with `--apk`)
- **Typecheck** (`tsc --noEmit`): No errors
- **Lint** (`expo lint`): No errors

### Test Files

| File | Tests | Description |
|------|-------|-------------|
| `core/likes.test.ts` | 14 | `isMutual`, `isPeerNearby`, `shouldRing` alarm policy, `liveIncomingLikes`, `mutualPeerIds` |
| `core/protocol.test.ts` | 15 | Wire message round-trips (hello/like/profile_request), identity response, profile framing, ProfileReassembler chunk reassembly, MTU-derived chunk sizes |
| `store/appStore.test.ts` | — | (inspected — stores hydration, profile creation, like toggling, demo mode, BLE status, reset) |
| `store/selectors.test.ts` | — | (inspected — selector logic for peer views, incoming like views) |

Key test coverage:
- **Wire protocol**: encode/decode hello/like/profile messages; validate magic bytes, version, field lengths
- **Profile framing**: `buildProfileFrames` and `ProfileReassembler` handle chunk reassembly with duplicates and out-of-order delivery
- **Likes logic**: mutual detection, nearby window expiration, alarm cooldown and re-entry policy
- **Store**: persistence hydration, demo mode toggle (adds/removes demo data, resets BLE state)

## Technical Stack

- **Framework**: Expo 58, React Native 0.88, React 19
- **Navigation**: Expo Router (file-based)
- **State**: Zustand (persisted to AsyncStorage)
- **BLE**: expo-ble-kit
- **Haptics**: expo-haptics
- **Photo picker & manipulation**: expo-image-picker, expo-image-manipulator
- **Vector icons**: expo-vector-icons (Ionicons)
- **Fonts**: DM Sans (Google Fonts)
- **Testing**: Vitest (node environment), 41 tests in 7 files, plus `npm run check:native` for the Android foreground service and native ring bridge

## Areas Not Covered (MVP scope)

- Background Bluetooth discovery on other platforms — this release targets
  Android; **Ring in your pocket** (on by default) keeps advertising, scanning,
  and alarms alive with the screen off or the app closed
- Pocket mode cannot survive a force stop, a reboot, or an OEM battery manager
  that ignores foreground services
- Expo Go cannot run the BLE module; a development build is required
- Camera roll integration beyond photo selection for profile
- Over-the-air updates via EAS Update
- Store signing: the shipped APK is debug-signed for sideloading