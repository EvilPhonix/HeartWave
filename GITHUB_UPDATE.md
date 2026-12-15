# GitHub update — LoveAlarm 1.1.1

**Nothing here has been pushed yet.** The local folder is ready; this is the
checklist to apply it. 1.1.1 is a small, focused release: it fixes the bug where a
closed app disappeared from Bluetooth, and it replaces the repo poster with the
new comic poster.

## Current state of `EvilPhonix/lovealarm`

Expected before you push (verify with `git log -1 --oneline` in your clone):

| | |
|---|---|
| Visibility | Public, default branch `main` |
| Tree | 1.1.0 release: pocket mode, notification channels, Android-only artwork, `marketing/` |
| Releases | `v1.1.0` (latest) and `v1.0.0` |
| Topics | `android` `bluetooth` `ble` `react-native` `expo` `typescript` `dating-app` `offline` `privacy` `opensource` |
| Description | already honest about the BLE profile exchange |
| Poster | the gradient poster from 1.1.0 (`docs/poster.png`, 3200 × 4526) |

Local build for this release:

| | |
|---|---|
| Version | `1.1.1` (`versionCode` 3) |
| APK | `C:\LoveAlarmBuild\verified-release-1.1.1\LoveAlarm-1.1.1-android.apk` — 96,608,188 bytes (97 MB) |
| APK SHA-256 | `0490BB977B760BF8E8CF50A65364820114514A7FC6A6D7CEB644653727BAAE2A` |
| Package / signer | `com.lovealarm.nearby`; V2 signer `fac61745…1033b9c` — the same key as 1.0.0 and 1.1.0, so it updates in place |
| Poster | `docs/poster.png` = `marketing/poster/lovealarm-poster.png` — 1600 × 2844, 2.4 MB |
| Build env | JDK 21 + SDK 37 + NDK 27 + CMake 3.31.6/ninja 1.12.1, `C:\LoveAlarmBuild\run-build-release6.cmd` |
| Source set | 1.1.0's set plus the files in §1.2 |

**Do not commit** `*.apk`, `*.zip`, `node_modules/`, `android/`, `ios/`,
`.expo/`, `dist/`, `expo-env.d.ts`, `marketing/video-studio/node_modules/`.

---

## 0. What is new in 1.1.1

**The bug.** Pocket mode started its foreground service only after the app had
successfully connected to a peer (`ensurePocketAnchor` → `keepAliveInBackground`).
With nobody nearby there was no connection, so no service ever started, and
Android killed the process — taking the BLE advertisement, the GATT server, the
scan and the alarm with it. Opening the app made the phone visible; swiping it away
made it invisible again.

**The fix.** A local Expo module, `modules/lovealarm-background`, runs the app's
own `connectedDevice` foreground service as soon as the radio starts, with
`stopWithTask="false"` and an ongoing notification. The service is tied to pocket
mode, not to a peer connection, so it stops only when pocket mode is turned off —
a Bluetooth adapter restart no longer drops it. The JS bridge is
`src/background/backgroundService.ts` and is null-safe on web, iOS and Expo Go
(`requireOptionalNativeModule`).

**Behaviour changes users will notice:**

- Pocket mode is **on by default** (Settings toggle is now an opt-out). Existing
  installs are migrated to the new default exactly once (`version: 1 → 2`).
- The notification permission is requested **during onboarding** on Android, and
  older installs are asked once on the next launch.
- Settings copy says what the service does and what turning it off costs.
- Nothing else changes: same package, same signing key, same protocol, same data.

---

## 1. Apply the update

`D:\LoveAlarm` is not a clone, so clone first and copy over it. `robocopy` without
`/PURGE` leaves GitHub-only files alone; 1.1.1 deletes nothing.

```powershell
git clone https://github.com/EvilPhonix/lovealarm.git C:\LoveAlarmGitHub
robocopy D:\LoveAlarm C:\LoveAlarmGitHub /E `
  /XD node_modules android ios .expo dist .git .vscode `
  /XF *.apk *.zip *.tsbuildinfo expo-env.d.ts
cd C:\LoveAlarmGitHub
git status --short
```

Expected: no deletions. `git status --short` must match §1.2 — nothing else should
appear as added.

Commit and push:

```powershell
git add -A
git commit -m "Release 1.1.1: keep the phone discoverable after the app is closed"
git push
```

Do **not** `git init` over the existing history.

### 1.1 Quick local check before pushing

```powershell
npm ci
npx tsc --noEmit
npx expo lint
npx vitest run          # 38 tests in 7 files
```

### 1.2 Files added or changed in 1.1.1

New:

- `modules/lovealarm-background/expo-module.config.json`
- `modules/lovealarm-background/android/build.gradle`
- `modules/lovealarm-background/android/src/main/AndroidManifest.xml`
- `modules/lovealarm-background/android/src/main/java/expo/modules/lovealarmbackground/LoveAlarmBackgroundModule.kt`
- `modules/lovealarm-background/android/src/main/java/expo/modules/lovealarmbackground/LoveAlarmForegroundService.kt`
- `src/background/backgroundService.ts`
- `src/background/backgroundService.test.ts`
- `src/store/appStoreMigration.test.ts`
- `marketing/poster/build_poster.py`
- `marketing/poster/characters/boy.webp`
- `marketing/poster/characters/girl.webp`

Changed:

- `src/ble/bleEngine.ts` — service lifecycle is tied to pocket mode; start on
  `performStart`, re-check the native `isRunning` on resume, no stop in
  `cleanupResources`, no `POCKET_*` anchor constants or `keepAliveInBackground`.
- `src/ble/useBleLifecycle.ts`, `src/app/(tabs)/settings.tsx` — copy and comments.
- `src/store/appStore.ts` — `backgroundAlerts` defaults to `true`, store
  `version: 2`, one-time migration.
- `src/app/onboarding.tsx`, `src/alarm/useAlarmNotifications.ts` — notification
  permission at onboarding, one-time ask for older installs.
- `app.json` — `version` 1.1.1, `versionCode` 3, no stale
  `android.foregroundService`; `package.json` / `package-lock.json` — 1.1.1.
- `README.md`, `CHANGELOG.md`, `BUILD_AND_RUN.md`, `DEVICE_TESTING.md`,
  `PRIVACY.md`, `CONTRIBUTING.md`, `FEATURES_AND_TESTS_SUMMARY.md`, `UI_TOUR.md`,
  `docs/README-IMAGES.md`, `marketing/POSTS.md`, `.gitattributes` (`*.webp binary`).
- `docs/poster.png` and `marketing/poster/lovealarm-poster.png` — the new comic
  poster (see §3).
- `GITHUB_UPDATE.md` — this file.

Nothing is deleted in this release. `assets/sounds/love-alarm.mp3` was already
removed in 1.1.0.

---

## 2. Publish the release

Keep `v1.1.0` and `v1.0.0`; each APK updates the previous install in place, so all
three assets stay meaningful.

1. **Releases → Draft a new release**
2. Tag `v1.1.1`, target `main`, title `LoveAlarm 1.1.1 — stays discoverable when closed`
3. Attach `C:\LoveAlarmBuild\verified-release-1.1.1\LoveAlarm-1.1.1-android.apk`
4. Paste the notes below, publish

```text
LoveAlarm 1.1.1 — the app still finds the other phone after you close it.

Fixed
• Closing LoveAlarm no longer makes the phone invisible. Pocket mode used to start
  its foreground service only after connecting to a peer, so with nobody nearby
  Android killed the app and its Bluetooth advertisement — the other phone could
  not discover it or ring it. 1.1.1 runs its own connectedDevice foreground
  service from the moment the radio is up, so scanning, advertising and alarms
  survive the screen going off and the app being swiped away.

Changed
• Pocket mode is now on by default; the Settings toggle is an opt-out.
• The notification permission is requested during onboarding (older installs are
  asked once on the next launch).
• Same package and same signing key as 1.1.0 and 1.0.0, so it updates in place and
  keeps your profile, likes and matches.

Install / update:
  adb install -r LoveAlarm-1.1.1-android.apk

SHA-256: 0490BB977B760BF8E8CF50A65364820114514A7FC6A6D7CEB644653727BAAE2A

Android 8.0+ (API 26). Sideload only — not on Google Play. Debug-signed.
Two honest limits: Android still needs the app to be launched in the foreground
once after install before a background service may start, and Force stop,
a reboot, or an aggressive OEM battery manager will end the service until you
open the app again.
```

With the GitHub CLI (notes also saved at
`C:\LoveAlarmBuild\verified-release-1.1.1\release-notes-1.1.1.md`):

```powershell
gh release create v1.1.1 "C:\LoveAlarmBuild\verified-release-1.1.1\LoveAlarm-1.1.1-android.apk" `
  --title "LoveAlarm 1.1.1 — stays discoverable when closed" `
  --notes-file C:\LoveAlarmBuild\verified-release-1.1.1\release-notes-1.1.1.md
```

The README download table links to `releases/latest`, which resolves to 1.1.1 once
published; 1.1.0 and 1.0.0 stay listed for history.

---

## 3. The new poster

`docs/poster.png` and `marketing/poster/lovealarm-poster.png` are the same file:
a 1600 × 2844 (9:16) four-panel comic poster built from the two character cutouts.

| | |
|---|---|
| Panels | 1) boy on a city street + girl on a cherry-blossom street, caption "Two people. One secret." 2) "Just one street apart…" with Bluetooth LE waves between the phones 3) "MUTUAL MATCH! You both said yes." with two "Someone nearby likes you / R-RING!" cards |
| Footer | LoveAlarm wordmark, "Rings when someone who likes you is close.", `PUBLIC BETA TEST · v1.1.1 · ANDROID 8.0+`, `Offline · Bluetooth LE · Open Source · MIT`, `github.com/EvilPhonix/lovealarm`, phone mockup |
| Size | 2.4 MB PNG — well under GitHub's 5 MB recommendation for repo images |
| Where it shows | README footer (`45%` width, links to the full file) and `marketing/POSTS.md` |

It is generated, not hand-edited, so it can be rebuilt from the repo:

```powershell
python marketing/poster/build_poster.py
```

- Script: `marketing/poster/build_poster.py` (Pillow + NumPy; renders at 3× and
  downsamples to 1600 × 2844).
- Characters: `marketing/poster/characters/boy.webp`, `girl.webp` (transparent
  cutouts, 1600 px wide).
- Logo: `assets/icon.png`; fonts: the app's own DM Sans in
  `node_modules/@expo-google-fonts/dm-sans` (run `npm ci` first).

The 1.1.0 gradient poster is **replaced**, not kept next to it; it is still in git
history if you ever want it back (`git show v1.1.0:docs/poster.png`). If you would
rather attach the poster to the release as well:

```powershell
gh release upload v1.1.1 "D:\LoveAlarm\marketing\poster\lovealarm-poster.png"
```

---

## 4. Repository settings

- **Description:** unchanged from 1.1.0 (it already mentions pocket mode). No edit
  needed.
- **Topics:** unchanged.
- **Social preview:** unchanged (`docs/social-preview.png` from 1.1.0).
- **Pages / Wiki / Discussions:** nothing to enable.

---

## 5. GitHub Actions

`.github/workflows/build-apk.yml` is manual-dispatch only; push builds remain
disabled until the **`EXPO_TOKEN`** repository secret is configured. This
release preserves that safe setting, so pushing 1.1.1 will not start an Actions
run. After the secret is configured, dispatch the workflow manually and verify
the result before claiming a successful build. Locally, Expo autolinking
resolved `lovealarm-background` →
`expo.modules.lovealarmbackground.LoveAlarmBackgroundModule`.

---

## 6. Verify after pushing

1. README renders: the poster shows the comic panels and the footer banner; the
   download table lists 1.1.1 (97 MB, `0490BB97…BAAE2A`), 1.1.0 and 1.0.0; the
   version badge reads 1.1.1.
2. "What's new in 1.1.1" renders and its link to `CHANGELOG.md#111---2026-12-14`
   lands on the 1.1.1 entry.
3. `docs/poster.png` is 1600 × 2844 and opens the full-size image when clicked;
   `marketing/poster/lovealarm-poster.png` is byte-identical.
4. Release `v1.1.1` exists with the APK asset and the checksum above; `v1.1.0` and
   `v1.0.0` are still there.
5. On a phone: install over the 1.1.0 build (`adb install -r`), open the app once,
   then leave it (Home, then swipe it away). The ongoing notification stays, and a
   second phone still discovers it and rings. Turn **Ring in your pocket** off and
   the notification and the advertisement stop.
6. `npx tsc --noEmit`, `npx expo lint`, `npx vitest run` are clean (38 tests).
7. Pushing 1.1.1 does not start Actions because the workflow is manual-only.
   After configuring `EXPO_TOKEN`, manually dispatch it and verify the run.

---

## 7. Wording to keep out of the repository

No App Store, TestFlight, iPhone support, `.ipa`, Google Play listing, or user
counts. The honest lines are: Android 8.0+, sideload/APK only, debug-signed,
pocket mode is an Android foreground service that Android may still stop after a
Force stop, a reboot, or an OEM battery sweep, two phones are needed for real
discovery (Demo mode works on one), and the profile travels over Bluetooth to
nearby phones — masking is a UI rule, not anonymity or encryption.
