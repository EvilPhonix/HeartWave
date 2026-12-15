# GitHub update — LoveAlarm 1.1.2

**Nothing here has been pushed yet.** The local folder is ready; this is the
checklist to apply it. 1.1.2 is a focused alarm fix: likes now ring and vibrate
with the app closed or the phone in a pocket, and the full-screen “I’m awake”
page is replaced by an in-place heart burst.

## Current state of `EvilPhonix/lovealarm`

Expected before you push (verify with `git log -1 --oneline` in your clone):

| | |
|---|---|
| Visibility | Public, default branch `main` |
| Tree | 1.1.1 release: background service, pocket mode on by default, comic poster |
| Releases | `v1.1.1`, `v1.1.0` and `v1.0.0` |
| Topics | `android` `bluetooth` `ble` `react-native` `expo` `typescript` `dating-app` `offline` `privacy` `opensource` |
| Description | already honest about the BLE profile exchange |
| Poster | the comic poster from 1.1.1 (`docs/poster.png`, 1600 × 2844) |

Local build for this release:

| | |
|---|---|
| Version | `1.1.2` (`versionCode` 4) |
| APK | `C:\LoveAlarmBuild\LoveAlarm-1.1.2-android.apk` — 96,603,828 bytes (97 MB) |
| APK SHA-256 | `559007E4190A7D07642EA74573E00293963234EE7B79321CCDC944E1E27E3982` |
| Package / signer | `com.lovealarm.nearby`; V2 signer `fac61745…1033b9c` — the same key as 1.0.0, 1.1.0 and 1.1.1, so it updates in place |
| Poster | unchanged from 1.1.1 (`docs/poster.png` = `marketing/poster/lovealarm-poster.png`, 1600 × 2844, 2.4 MB) |
| Build env | JDK 21 + SDK 37 + NDK 27 + CMake 3.31.6/ninja 1.12.1, `C:\LoveAlarmBuild\run-build-release7.cmd` |
| Source set | 1.1.1's tree plus the files in §1.2 |

**Do not commit** `*.apk`, `*.zip`, `node_modules/`, `android/`, `ios/`,
`.expo/`, `dist/`, `expo-env.d.ts`, `marketing/video-studio/node_modules/`.

---

## 0. What is new in 1.1.2

**The bug.** A like arrived in the foreground service process, but the alarm was
still owned by the full-screen React Native modal and by a notification scheduled
through AlarmManager. Android pauses JS timers when the app leaves the foreground
and defers inexact alarms in Doze, so a pocketed phone could stay silent. A like
detected while the app was backgrounded could also die on an optional profile
wait (`Promise.race([profileReceived, delay(3500)])`), wedging two sync workers and
stopping further detection.

**The fix.**

- `modules/lovealarm-background` gained `LoveAlarmAlerts`: one `MediaPlayer` play
  of the bundled `love_alarm` raw resource on the alarm stream, plus a waveform
  vibration. It is called from the JS subscription that receives the BLE event, so
  it does not use a notification channel, the notification permission, or
  AlarmManager.
- `postAlarmNotification` uses a channel-aware trigger (immediate) instead of a
  one-second `TIME_INTERVAL`, and posts on versioned `love-alarm-v2`,
  `love-alarm-quiet-v2` and `love-alarm-silent-v2` channels with explicit
  `enableVibrate` and vibration patterns. The 1.1.x channels are deleted on first
  run because Android freezes channel sound/vibration at creation.
- Background sync skips the profile subscription and its JS-timer wait when the
  app is not active; the identity read still delivers the like state.
- The store now increments `ringSignal` for each like that rings. The ringer
  watches that counter, so two different likes both ring even though only the
  latest alarm is kept.

**Behaviour changes users will notice:**

- A like plays the chime once and vibrates once; it no longer loops until an
  “I’m awake” button is pressed.
- The big heart on the Nearby screen bursts in place, and the count below it now
  reads “person likes you” / “people like you”.
- The 75-second re-entry gap and 20-second minimum gap are unchanged.
- Same package and signing key; profile, likes and matches survive the update.

---

## 1. Apply the update

`D:\LoveAlarm` is not a clone, so clone first and copy over it. `robocopy` without
`/PURGE` leaves GitHub-only files alone; 1.1.2 deletes only the two replaced alarm
sources listed in §1.2.

```powershell
git clone https://github.com/EvilPhonix/lovealarm.git C:\LoveAlarmGitHub
robocopy D:\LoveAlarm C:\LoveAlarmGitHub /E `
  /XD node_modules android ios .expo dist .git .vscode `
  /XF *.apk *.zip *.tsbuildinfo expo-env.d.ts
cd C:\LoveAlarmGitHub
git rm src/alarm/AlarmOverlay.tsx src/alarm/useAlarmNotifications.ts
git status --short
```

`robocopy` copies but never deletes, so the two replaced alarm sources are removed
explicitly — without that `git rm`, the clone would keep the old files and the
history would show them as still present.

Expected: those two deletions, the changes in §1.2, and nothing else. Extras
listed as added mean a stray file was copied.

Commit and push:

```powershell
git add -A
git commit -m "Release 1.1.2: ring and vibrate with the app closed or in a pocket"
git push
```

Do **not** `git init` over the existing history.

### 1.1 Quick local check before pushing

```powershell
npm ci
npx tsc --noEmit
npx expo lint
npx vitest run          # 41 tests in 7 files
npm run check:native    # 15 checks, plus 3 APK manifest checks with --apk
```

### 1.2 Files added or changed in 1.1.2

New:

- `src/alarm/useAlarmAlerts.ts`
- `modules/lovealarm-background/android/src/main/java/expo/modules/lovealarmbackground/LoveAlarmAlerts.kt`

Deleted:

- `src/alarm/AlarmOverlay.tsx` (the full-screen “I’m awake” modal)
- `src/alarm/useAlarmNotifications.ts` (replaced by `useAlarmAlerts`)

Changed:

- `modules/lovealarm-background/android/src/main/java/expo/modules/lovealarmbackground/LoveAlarmBackgroundModule.kt`
  — exposes `Function("ring")`.
- `src/background/backgroundService.ts` and its test — `ringBackgroundAlert`.
- `src/alarm/notifications.ts` — channel-aware trigger, v2 channels, silent
  channel, legacy channel cleanup.
- `src/store/appStore.ts` and `src/store/appStore.test.ts` — `ringSignal`
  replaces `alarmQueue`; every ringing like increments it.
- `src/store/selectors.test.ts` — test state uses `ringSignal`.
- `src/ble/bleEngine.ts` — no profile wait while backgrounded.
- `src/ui/FingerprintHeart.tsx` — `burstKey` one-shot heart burst.
- `src/app/(tabs)/nearby.tsx` — passes `ringSignal`, “people like you” label.
- `src/app/_layout.tsx` — mounts `useAlarmAlerts`, no `AlarmOverlay`.
- `app.json` — `version` 1.1.2, `versionCode` 4; `package.json` /
  `package-lock.json` — 1.1.2.
- `scripts/check-native-module.mjs` — asserts the native `ring` function and the
  JS call to it.
- `README.md`, `CHANGELOG.md`, `BUILD_AND_RUN.md`, `DEVICE_TESTING.md`,
  `PRIVACY.md`, `UI_TOUR.md`, `CONTRIBUTING.md`,
  `FEATURES_AND_TESTS_SUMMARY.md`, `GITHUB_UPDATE.md` — release notes, test
  counts and paths.

Nothing is deleted except the two replaced alarm files. The poster, signing key,
package id, BLE protocol and stored data are unchanged.

### 1.3 How the native module reaches the APK

This is the one part of 1.1.2 that TypeScript cannot check, so verify it
explicitly before publishing:

| Step | Who does it | Where to see it |
|---|---|---|
| Discover the module | `expo-modules-autolinking` scans `modules/` (the default `nativeModulesDir`, now pinned in `package.json`) | `npx expo-modules-autolinking resolve --platform android` lists `lovealarm-background` with `sourceDir: …\modules\lovealarm-background\android` |
| Include the Gradle project | `expoAutolinking.useExpoModules()` in the generated `android/settings.gradle` | `android/settings.gradle`, generated by `npx expo prebuild` |
| Merge the service into the APK manifest | Gradle manifest merge of the module's `AndroidManifest.xml` | `android/app/build/intermediates/merged_manifests/release/processReleaseManifest/AndroidManifest.xml` **and** the built APK |
| Compile the Kotlin | `expo-module-gradle-plugin` builds the module as a library | `expo.modules.lovealarmbackground.LoveAlarmForegroundService` in `mapping.txt` |

`android/app/src/main/AndroidManifest.xml` and `app.json` never mention the
service: it is contributed by the module at merge time. Checking only the app
manifest looks like the service is missing, so check the merged manifest or the
APK instead:

```powershell
# 1. the module is discovered by the same CLI Gradle uses
npx expo-modules-autolinking resolve --platform android | Select-String lovealarm-background

# 2. the released APK really declares the service
& "C:\LoveAlarmBuild\sdk\build-tools\37.0.0\aapt2.exe" dump xmltree --file AndroidManifest.xml `
  C:\LoveAlarmBuild\LoveAlarm-1.1.2-android.apk | Select-String LoveAlarmForegroundService

# 3. one command that checks all of it, in CI before the EAS build and against the APK
npm run check:native -- --apk C:\LoveAlarmBuild\LoveAlarm-1.1.2-android.apk
```

Expected in step 2 (`stopWithTask=false` and `foregroundServiceType=0x10`, i.e.
`connectedDevice`):

```text
E: service
  A: android:name="expo.modules.lovealarmbackground.LoveAlarmForegroundService"
  A: android:exported=false
  A: android:stopWithTask=false
  A: android:foregroundServiceType=0x00000010
```

For reference, the 1.1.2 APK was checked this way and passes 18/18;
`npm run check:native` now guards the wiring in CI, so a future rename of the
module, its manifest service, the native ring function, or the JS module name
fails the build instead of shipping a pocket mode that quietly does nothing.

The APK in `C:\LoveAlarmBuild\LoveAlarm-1.1.2-android.apk` was rebuilt from a
clean `npx expo prebuild --platform android --no-install`, and `npm run
check:native -- --apk …` reports 18/18 checks, including the three APK manifest
assertions above. Version `1.1.2`, `versionCode` 4, minSdk 26, targetSdk 36, V2
signer `fac61745…1033b9c` (same key as 1.0.0/1.1.0/1.1.1).

---

## 2. Publish the release

Keep `v1.1.1`, `v1.1.0` and `v1.0.0`; each APK updates the previous install in
place, so all four assets stay meaningful.

1. **Releases → Draft a new release**
2. Tag `v1.1.2`, target `main`, title `LoveAlarm 1.1.2 — rings in your pocket`
3. Attach `C:\LoveAlarmBuild\LoveAlarm-1.1.2-android.apk`
4. Paste the notes below, publish

```text
LoveAlarm 1.1.2 — likes ring and vibrate with the app closed or the phone in a pocket.

Fixed
• The chime and vibration are now played once by the native background module on
  the alarm audio stream. They no longer depend on a notification channel, the
  notification permission, or AlarmManager, which Android defers while dozing.
• Notifications are posted immediately on versioned channels with explicit
  vibration. Upgrading from 1.1.x no longer reuses a frozen silent channel.
• Background like detection no longer stalls on a JS timer that Android pauses
  when the app leaves the foreground.

Changed
• The full-screen “I’m awake” page is gone. A like bursts the big heart on the
  Nearby screen and shows how many people like you below it.
• The same 75-second re-entry gap still prevents repeat rings.
• Same package and same signing key as 1.1.1, 1.1.0 and 1.0.0, so it updates in
  place and keeps your profile, likes and matches.

Install / update:
  adb install -r LoveAlarm-1.1.2-android.apk

SHA-256: 559007E4190A7D07642EA74573E00293963234EE7B79321CCDC944E1E27E3982

Android 8.0+ (API 26). Sideload only — not on Google Play. Debug-signed.
Two honest limits: Android still needs the app to be launched in the foreground
once after install before a background service may start, and Force stop,
a reboot, or an aggressive OEM battery manager will end the service until you
open the app again.
```

With the GitHub CLI (notes also saved at
`C:\LoveAlarmBuild\release-notes-1.1.2.md`):

```powershell
gh release create v1.1.2 "C:\LoveAlarmBuild\LoveAlarm-1.1.2-android.apk" `
  --title "LoveAlarm 1.1.2 — rings in your pocket" `
  --notes-file C:\LoveAlarmBuild\release-notes-1.1.2.md
```

The README download table links to `releases/latest`, which resolves to 1.1.2 once
published; 1.1.1, 1.1.0 and 1.0.0 stay listed for history.

---

## 3. The poster

The poster is unchanged from 1.1.1; its footer still reads `v1.1.1`. That is
intentional for this bugfix release — regenerating it would change the marketing
asset without changing the message. If you want the footer to track the app
version, edit line 525 of `marketing/poster/build_poster.py` and run
`python marketing/poster/build_poster.py`; commit both outputs together.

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
gh release upload v1.1.2 "D:\LoveAlarm\marketing\poster\lovealarm-poster.png"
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

`.github/workflows/build-apk.yml` remains manual-dispatch only, per the release
maintainer's decision. Push builds remain disabled even though the checklist
source describes them; do not change the live trigger. The workflow still needs
the **`EXPO_TOKEN`** secret. 1.1.1 added a step before the build:

```yaml
- name: Verify the native background module
  run: npm run check:native
```

It runs when a build is manually dispatched. A broken autolinking link (missing
`expo-module.config.json`, renamed Kotlin class, a module moved out of `modules/`)
fails before EAS runs. Do not claim a push-triggered run or a green Actions build;
the same autolinking is verified locally with `npm run check:native` and against
the supplied APK with `npm run check:native -- --apk …`. It resolves
`lovealarm-background` → `expo.modules.lovealarmbackground.LoveAlarmBackgroundModule`.

---

## 6. Verify after pushing

1. README renders: the poster shows the comic panels and the footer banner; the
   download table lists 1.1.2 (97 MB, `559007E4…7E3982`), 1.1.1, 1.1.0 and 1.0.0;
   the version badge reads 1.1.2.
2. "What's new in 1.1.2" renders and its link to `CHANGELOG.md#112---2026-12-15`
   lands on the 1.1.2 entry.
3. `docs/poster.png` is 1600 × 2844 and opens the full-size image when clicked;
   `marketing/poster/lovealarm-poster.png` is byte-identical.
4. Release `v1.1.2` exists with the APK asset and the checksum above; `v1.1.1`,
   `v1.1.0` and `v1.0.0` are still there.
5. `npm run check:native` passes locally, and the released APK's manifest contains
   `LoveAlarmForegroundService` with `stopWithTask=false` and
   `foregroundServiceType=0x10` (commands in §1.3).
6. On a phone: install over 1.1.1 (`adb install -r`), open the app once so the
   foreground service starts, lock the phone, then like it from a second phone.
   It must chime and vibrate once, even with notifications denied. Unlock it: the
   Nearby heart has burst and the count says how many people like you.
7. `npx tsc --noEmit`, `npx expo lint`, `npx vitest run` are clean (41 tests).
8. No Actions run is expected from the push because the live workflow is
   manual-dispatch only. Dispatch it manually after `EXPO_TOKEN` is configured;
   verify the result before claiming a successful workflow.

---

## 7. Wording to keep out of the repository

No App Store, TestFlight, iPhone support, `.ipa`, Google Play listing, or user
counts. The honest lines are: Android 8.0+, sideload/APK only, debug-signed,
pocket mode is an Android foreground service that Android may still stop after a
Force stop, a reboot, or an OEM battery sweep, two phones are needed for real
discovery (Demo mode works on one), and the profile travels over Bluetooth to
nearby phones — masking is a UI rule, not anonymity or encryption.
