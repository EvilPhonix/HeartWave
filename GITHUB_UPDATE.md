# GitHub update — LoveAlarm 1.1.0

**Release record:** This checklist documents the LoveAlarm 1.1.0 update. It was
prepared before publishing; verify the current GitHub state before repeating any
of its commands. The privacy copy reflects the BLE protocol, and the file list
below is the complete, verified source set.

## Baseline before the 1.1.0 update

| | |
|---|---|
| Visibility | Public, default branch `main` |
| Latest commit | `75d7030` — *docs: add README image assets* |
| Tree | 1.0.0 import + `CHANGELOG.md`, `CONTRIBUTING.md`, `PRIVACY.md`, `RELEASE_NOTES_v1.0.0.md`, `.gitattributes`, `.github/ISSUE_TEMPLATE/*` |
| Releases | 1 — *LoveAlarm 1.0.0 — first public APK* |
| Topics | `android`, `ble`, `bluetooth`, `bluetooth-low-energy`, `dating-app`, `expo`, `expo-router`, `expo-sdk-58`, `offline-first`, `privacy`, `proximity`, `react-native`, `react-native-ble`, `typescript`, `zustand` |
| Description | Offline, nearby-only dating alarm for Android. Two phones discover each other over Bluetooth LE; the app rings for nearby likes. The current protocol shares display names during discovery and can send a requested profile before a mutual like. No accounts, no app backend, no analytics. |
| iOS files on GitHub | none — there is no iOS workflow or `IOS_BUILD.md` to delete |

Local build for this release:

| | |
|---|---|
| Version | `1.1.0` (`versionCode` 2) |
| APK | `C:\LoveAlarmBuild\LoveAlarm-1.1.0-android.apk` — 94,117,872 bytes |
| APK SHA-256 | `B0DEDEC8DB60BE328024DFA9E113BB43F6A1A8DA2FBE777F9515E6392DC5ADA3` |
| Package / signing | `com.lovealarm.nearby`, debug-signed; signer equality with 1.0.0 is not independently verified |
| Marketing archive | `D:\LoveAlarm\LoveAlarm marketing.zip` — 15,466,410 bytes |
| Source set | 100 files, listed in §1.1 |

**Do not commit** `*.apk`, `LoveAlarm marketing.zip`, `node_modules/`, `android/`,
`ios/`, `.expo/`, `dist/`, `expo-env.d.ts`.

---

## 0. What differs from the repo today

| Area | GitHub (`75d7030`) | Local (to push) |
|---|---|---|
| README | Honest privacy preamble glued onto the stale 1.0.0 body: "iOS and Android", "names and photos stay private", `npm run ios`, no pocket mode | One merged README: keeps the preamble, download table (1.1.0 + 1.0.0), hero/screens/protocol/alarm/poster images and the Changelog/Privacy/Contributing footer; body is Android-only and honest |
| App code | 1.0.0: no `src/alarm/notifications.ts`, no notification tests, no pocket mode, old privacy strings | 1.1.0: 38 `src/` files, notification channels, pocket anchor, corrected copy |
| Alarm sound | `assets/sounds/love-alarm.mp3` (hyphen) | `assets/sounds/love_alarm.mp3` (underscore, used by `app.json` and `AlarmOverlay.tsx`) — **delete the hyphen file** |
| Assets | no `assets/notification-icon.png` | added for the notification channel |
| Screenshots | `docs/screenshots/01…06` | `01…08` (adds pocket mode and the alarm screen), all re-captured |
| Repo images | 1.0.0 renders | hero, screens, protocol, alarm-policy, poster, social-preview re-rendered Android-only |
| Marketing | not in the repo | `marketing/` (posts, poster, social, 8 screenshots), git-ignored zip for the release |
| Docs | `CHANGELOG` stops at 1.0.0; `PRIVACY`/`CONTRIBUTING` describe the foreground-only build | `CHANGELOG` has 1.1.0; `PRIVACY` adds the pocket-mode foreground service; `CONTRIBUTING` Node 22 + 32 tests |
| Config | 1.0.0 `app.json`, iOS platform allowed | no `ios` block, `platforms: ["android","web"]`, `versionCode` 2, package version `1.1.0` |
| CI | Node 20 | Node 22 (RN 0.88 needs `^22.13.0`) |

`.gitattributes` gains `*.zip binary`; otherwise it is unchanged. The
1.0.0 release notes stay as historical files — do not edit them.

---

## 1. Copy the 100 files

`D:\LoveAlarm` is not a clone, so clone first and copy over it. `robocopy` without
`/PURGE` leaves GitHub-only files alone; the only stale file to remove is the old
alarm sound.

```powershell
git clone https://github.com/EvilPhonix/lovealarm.git C:\LoveAlarmGitHub
robocopy D:\LoveAlarm C:\LoveAlarmGitHub /E `
  /XD node_modules android ios .expo dist .git .vscode `
  /XF *.apk *.zip *.tsbuildinfo expo-env.d.ts
cd C:\LoveAlarmGitHub
git rm assets/sounds/love-alarm.mp3
git status --short
```

Expected: one deletion (`assets/sounds/love-alarm.mp3`), a set of modified 1.0.0
files, and the new files from §1.1. `git status --short` is the real check: every
path it lists must appear in that file set, and nothing else should be deleted.

Commit and push:

```powershell
git add -A
git commit -m "Release 1.1.0: pocket mode, Android-only artwork, accurate privacy copy"
git push
```

Do **not** `git init` over the existing history — the repository already has the
1.0.0 import commits and a published 1.0.0 release.

### 1.1 Complete source set (100 files)

Verified by copying exactly this list into an empty directory and running
`npm ci`, `npx tsc --noEmit`, `npx vitest run` and `npx expo export`. Anything
not listed is generated or ignored.

Root and `.github/` (26)

- `.gitattributes`
- `.gitignore`
- `.github/ISSUE_TEMPLATE/bug_report.yml`
- `.github/ISSUE_TEMPLATE/feature_request.yml`
- `.github/workflows/build-apk.yml`
- `AGENTS.md`
- `app.json`
- `BUILD_AND_RUN.md`
- `build-lovealarm-apk.sh`
- `CHANGELOG.md`
- `CONTRIBUTING.md`
- `COPILOT_RELEASE_PROMPT.md`
- `DEVICE_TESTING.md`
- `eas.json`
- `eslint.config.js`
- `FEATURES_AND_TESTS_SUMMARY.md`
- `GITHUB_UPDATE.md`
- `LICENSE`
- `package.json`
- `package-lock.json`
- `PRIVACY.md`
- `README.md`
- `RELEASE_NOTES_v1.0.0.md`
- `tsconfig.json`
- `UI_TOUR.md`
- `vitest.config.mts`

`assets/` (8)

- `assets/android-icon-background.png`
- `assets/android-icon-foreground.png`
- `assets/android-icon-monochrome.png`
- `assets/favicon.png`
- `assets/icon.png`
- `assets/notification-icon.png`
- `assets/sounds/love_alarm.mp3`
- `assets/splash-icon.png`

`src/` (38)

- `src/alarm/AlarmOverlay.tsx`
- `src/alarm/notificationContent.test.ts`
- `src/alarm/notificationContent.ts`
- `src/alarm/notifications.ts`
- `src/alarm/useAlarmNotifications.ts`
- `src/app/(tabs)/_layout.tsx`
- `src/app/(tabs)/likes.tsx`
- `src/app/(tabs)/nearby.tsx`
- `src/app/(tabs)/profile.tsx`
- `src/app/(tabs)/settings.tsx`
- `src/app/_layout.tsx`
- `src/app/index.tsx`
- `src/app/manage-likes.tsx`
- `src/app/onboarding.tsx`
- `src/ble/bleEngine.ts`
- `src/ble/useBleLifecycle.ts`
- `src/core/demo.ts`
- `src/core/ids.ts`
- `src/core/likes.test.ts`
- `src/core/likes.ts`
- `src/core/protocol.test.ts`
- `src/core/protocol.ts`
- `src/core/types.ts`
- `src/core/utf8.ts`
- `src/hooks/useNow.ts`
- `src/hooks/useStoreHydrated.ts`
- `src/lib/photos.ts`
- `src/store/appStore.test.ts`
- `src/store/appStore.ts`
- `src/store/selectors.test.ts`
- `src/store/selectors.ts`
- `src/store/useSelectors.ts`
- `src/ui/components.tsx`
- `src/ui/ConfirmDialog.tsx`
- `src/ui/FingerprintHeart.tsx`
- `src/ui/HeartSeal.tsx`
- `src/ui/NearbySheet.tsx`
- `src/ui/theme.ts`

`docs/` (7 images + 1 doc) and `docs/screenshots/` (8)

- `docs/alarm-policy.png`
- `docs/hero.png`
- `docs/poster.png`
- `docs/protocol.png`
- `docs/README-IMAGES.md`
- `docs/screens.png`
- `docs/social-preview.png`
- `docs/screenshots/01-nearby.png`
- `docs/screenshots/02-nearby-sheet.png`
- `docs/screenshots/03-likes.png`
- `docs/screenshots/04-manage-likes.png`
- `docs/screenshots/05-profile.png`
- `docs/screenshots/06-settings.png`
- `docs/screenshots/07-pocket.png`
- `docs/screenshots/08-alarm.png`

`marketing/` (13) — optional for the build, needed for the corrected posts

- `marketing/POSTS.md`
- `marketing/poster/lovealarm-poster.png`
- `marketing/social/facebook-post.png`
- `marketing/social/instagram-post.png`
- `marketing/social/linkedin-post.png`
- `marketing/screenshots/01-nearby.png` … `08-alarm.png`

**New on GitHub:** `marketing/**`, `AGENTS.md`, `build-lovealarm-apk.sh`,
`GITHUB_UPDATE.md`, `assets/notification-icon.png`, `assets/sounds/love_alarm.mp3`,
`docs/screenshots/07-pocket.png`, `docs/screenshots/08-alarm.png`.
**Deleted on GitHub:** `assets/sounds/love-alarm.mp3`.
**Deleted other than that:** nothing.

### 1.2 Privacy copy in this release

The app **masks** one-sided likes; it does not make the profile anonymous. A
sync sends the display name in `hello` and identity; when a peer's profile is
missing or outdated, a `profile_request` can return the name and optional photo.
That response is not gated on a mutual like. So:

- `README.md` has a "masking, not anonymity" paragraph and a privacy notice at
  the top.
- `PRIVACY.md` documents the exchange and the pocket-mode foreground service.
- The screens say "masked", "not shown in the app until mutual" and "nearby
  phones receive this name over Bluetooth".
- The alarm overlay says "The app keeps one-sided admirers masked…".
- The Likes modal kicker is `ONE-SIDED LIKES`.
- The poster, screens composite, Instagram, Facebook and LinkedIn posts were
  re-rendered from the rebuilt UI after the copy change.

Never use *anonymous profile*, *names stay private*, *nothing leaves the phone*
or *end-to-end private* in future edits.

---

## 2. Update the release

Keep the existing **1.0.0** release (“LoveAlarm 1.0.0 — first public APK”). The
1.1.0 APK has the same application ID, but Android requires a matching signing
certificate to update an installed copy; this build's certificate was not
independently compared with 1.0.0.

1. **Releases → Draft a new release**
2. Tag `v1.1.0`, target `main`, title `LoveAlarm 1.1.0 — Android`
3. Attach `C:\LoveAlarmBuild\LoveAlarm-1.1.0-android.apk`
4. Publish using the accurate notes below

```text
LoveAlarm 1.1.0 — offline, nearby-only likes, now with pocket mode.

• Ring in your pocket (Android): opt-in foreground service keeps the BLE link
  alive with the screen off, so a like arrives as a local notification.
• Own alarm notification channel on the alarm audio stream, plus a silent
  channel when Sound is off.
• Full-screen alarm for one-sided admirers; names and photos are shown in the
  app only after a mutual like.
• No account, no server, no analytics, no cloud copy of the profile.

Install / update:
  adb install -r LoveAlarm-1.1.0-android.apk

Android can update an existing installation only when its signing certificate
matches. If Android rejects the update because the installed copy has a
different signature, uninstalling first will erase its local profile because
there is no export. This build's signing certificate was not independently
compared with 1.0.0.

SHA-256: B0DEDEC8DB60BE328024DFA9E113BB43F6A1A8DA2FBE777F9515E6392DC5ADA3

Android 8.0+ (API 26). Sideload only — not on Google Play. Debug-signed for
testing. One honest caveat: nearby phones receive your display name during
discovery and can receive your requested profile, including an optional photo,
before a mutual like. The app masks one-sided likes; it does not encrypt the
profile exchange.
```

The prepared marketing ZIP was not attached: its embedded `POSTS.md` still says
the photo is sent on every sync, while the app requests a missing or outdated
profile. The original archive was left unchanged; attach only a corrected
archive.

The README's download table links to `releases/latest`, which now resolves to
1.1.0 once it is published; the table also lists 1.0.0 for history.

---

## 3. Repository settings

- **Description:** keep the current honest text and add pocket mode. Suggested:

  `Offline, nearby-only dating alarm for Android. Two phones discover each other over Bluetooth LE; the app rings for nearby likes. The protocol shares display names during discovery and can send a requested profile before a mutual like. No accounts, no backend, no analytics. Pocket mode keeps the link alive with the screen off.`

- **Topics (set exactly):** `android` `bluetooth` `ble` `react-native` `expo`
  `typescript` `dating-app` `offline` `privacy` `opensource`. Do not add `ios`,
  `iphone` or `testflight`.
- **Social preview:** upload the new `docs/social-preview.png` (2560 × 1280,
  ~1.7 MB). GitHub's uploader rejects files over 1 MB; if it refuses, compress
  to JPEG at the same size (`magick docs/social-preview.png -quality 85 social-preview.jpg`).
- **Pages / Wiki / Discussions:** nothing to enable.

---

## 4. GitHub Actions

Only `.github/workflows/build-apk.yml` exists; it builds an EAS preview APK
through `workflow_dispatch`. Push builds stay disabled until `EXPO_TOKEN` is
configured in repository Actions secrets.

- Needs the repository secret **`EXPO_TOKEN`** (Settings → Secrets and variables
  → Actions). Without it, `eas build:configure` fails with "An Expo user account
  is required".
- Now uses **Node 22**, because React Native 0.88 requires
  `^22.13.0 || ^24.3.0 || >=26`.
- If the project was never linked, run `npx eas-cli@latest build:configure` once
  locally, commit the `extra.eas.projectId` it adds to `app.json`, and push.

After setting the secret, dispatch the workflow manually and verify the run.
The first push's workflow attempt failed because `eas build:configure` rejected
`--non-interactive`; that flag has been removed. The run did not reach EAS
authentication, and no new run has been claimed as successful.

---

## 5. Verify after pushing

1. README renders: hero, screens, protocol, alarm-policy and poster load; no
   "iPhone", "iOS", "TestFlight", `.ipa`, `npm run ios` or "names and photos stay
   private" text anywhere.
2. The download table shows 1.1.0 (94 MB, `B0DEDEC8…C5ADA3`) and 1.0.0.
3. `docs/screenshots/07-pocket.png` and `08-alarm.png` exist; `screens.png` shows
   the `ONE-SIDED LIKES` kicker and the masked-alarm copy.
4. `assets/sounds/love-alarm.mp3` is gone and `love_alarm.mp3` is present; the
   file tree has no other stale file.
5. Release `v1.1.0` exists with the APK asset and the checksum above; the 1.0.0
   release is still there.
6. `adb install -r LoveAlarm-1.1.0-android.apk` over the installed 1.0.0 build
   updates in place and keeps the profile.
7. Actions run on `main` is green.
8. Repo social preview and description show the Android-only card and the pocket
   mode line.

---

## 6. Wording to keep out of the repository

No App Store, TestFlight, iPhone support, `.ipa`, Google Play listing, or user
counts. The honest lines are: Android 8.0+, sideload/APK only, debug-signed,
pocket mode is an Android foreground service, two phones are needed for real
discovery (Demo mode works on one), and the profile travels over Bluetooth to
nearby phones — masking is a UI rule, not anonymity or encryption.
