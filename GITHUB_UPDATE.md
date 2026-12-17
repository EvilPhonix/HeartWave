# GitHub update — HeartWave 1.0.0 official release

This checklist records the source update and official release verification for
HeartWave 1.0.0. `D:\LoveAlarm` was the prepared working copy.

HeartWave 1.0.0 is the first **official release** under the HeartWave name. It
replaces the earlier LoveAlarm beta line on the default branch and adds:

- the official **soft 3-second notification chime** (48 kHz stereo, 192 kbps MP3);
- **release signing** with a dedicated HeartWave keystore instead of the Android
  debug key;
- a refreshed **blush-and-rose** visual language, borderless Nearby radar with
  inline likes, and QR code sharing for your HeartWave code;
- official-release version metadata (`1.0.0`, `versionCode` 5), poster, end card,
  docs, screenshots and a re-rendered ad;
- an explicit **Inspired by LoveAlarm** credit and a non-affiliation notice.

> **Credit:** HeartWave is inspired by **LoveAlarm**. It is an independent
> project and is not affiliated with, sponsored by, or endorsed by LoveAlarm or
> its developers, nor with any webtoon, drama, or other app. Keep that wording in
> the README, About screen, release notes and anywhere the origin comes up.

---

## 1. Current state vs. what you are shipping

| | |
|---|---|
| Repository before this update | `EvilPhonix/lovealarm` (public, default branch `main`) — **rename to `HeartWave` (slug `heartwave`)** |
| Releases before this update | `v1.1.2` (latest, debug-signed beta), `v1.1.1`, `v1.1.0`, `v1.0.0` (debug-signed, LoveAlarm-branded) — **keep them all for history** |
| Existing `v1.0.0` tag | **Already taken** by the earlier LoveAlarm 1.0.0 beta. Use tag `heartwave-1.0.0` for the official release (see §5) |
| Topics / description | Already describe HeartWave honestly; no change needed |
| Official version | `1.0.0`, Android `versionCode` 5 |
| Package id | `com.heartwave.app` (unchanged) |
| APK | `HeartWave-1.0.0-android.apk` — 97,123,052 bytes (92.5 MB) |
| APK SHA-256 | `C4DD12DE737325BE15261B128FF9CEB56C415F2A617548C4A2BA855C32284CEA` |
| AAB | `HeartWave-1.0.0-android.aab` — 70,062,878 bytes (66.8 MB) |
| AAB SHA-256 | `E9A2073F01C48F304FFABC29F434CB185B993A42F09CA840F4D5D4F9A94616D2` |
| Signer | `CN=HeartWave, OU=Android Release, O=HeartWave, L=Independent, ST=Independent, C=US`; certificate SHA-256 `C9910195E1C068BCCE32652107F661C2A19BAC294D75E553ED0C875EF1304CA6` (not the Android debug key) |
| Poster | `marketing/poster/heartwave-poster.png` = `docs/poster.png` (1600 × 2844) — **Official release · Android**, **Download free APK**, `github.com/EvilPhonix/HeartWave`, `v1.0.0` |
| End card | `marketing/poster/heartwave-endcard.png` (1080 × 1920) — **Official release · Android**, **HeartWave 1.0 is live on GitHub**, `v1.0.0` |
| Ad | `marketing/ad/heartwave-ad-1080x1920.mp4` — re-rendered with the official chime, the official end card and the voice line “HeartWave 1.0 is live on GitHub.” |
| Build | `C:\LoveAlarmBuild\run-build-release9.cmd` (JDK 21, Android SDK 37, build-tools 37.0.0, NDK 27.1.12297006, CMake 3.31.6) |
| Keystore | `C:\LoveAlarmBuild\release\heartwave-release.keystore` (outside the repo; back it up, never commit it) |
| Checks | `npx tsc --noEmit`, `npx expo lint`, `npx vitest run` (91 tests), `npm run check:native`, `npm run check:release -- --apk …`, `npm run check:native -- --apk …` |

**Do not commit** `*.apk`, `*.aab`, `*.keystore`, `*.jks`, `release-signing.properties`,
`node_modules/`, `android/`, `ios/`, `.expo/`, `dist/`, `expo-env.d.ts`,
`marketing/ad/build/` or `*.tsbuildinfo`. `.gitignore` already ignores signing
material and build artifacts.

---

## 2. What changed in the official 1.0.0 release

### 2.1 Official alarm chime

- Source master: `assets/sounds/heartwave_alarm_source.wav` — 3.000 s, 48 kHz
  stereo, 16-bit PCM, 576,078 bytes (copied from the supplied
  `3-second_chime,_soft_#1-1797496104075.wav`).
- `scripts/build-alarm.py` applies a 2 ms fade-in and 18 ms fade-out, normalises
  the peak to 0.80, encodes a 192 kbps stereo MP3, and writes both
  `assets/sounds/heartwave_alarm.mp3` and
  `android/app/src/main/res/raw/heartwave_alarm.mp3`. Both are byte-identical:
  72,576 bytes, SHA-256
  `431684FDAB7F5D6012B688BFDE7C53E5B25F7563EB7950F6BCCB2C4EB055173D`.
  Decoded audio is 3.024 s, peak 0.768, zero clipped samples.
- `src/alarm/notifications.ts` uses channel ids `heartwave-alarm-v3`,
  `heartwave-alarm-quiet-v3` and `heartwave-alarm-silent-v3`, and deletes the
  legacy v1 and v2 channels on first run. Android freezes a channel's sound and
  audio attributes at creation, so the bump is what makes the new chime play on
  updated installs.
- `src/alarm/useAlarmAlerts.ts` and `HeartWaveAlerts.kt` comments describe the
  soft 3-second release chime.

### 2.2 Production signing

- `plugins/withAndroidReleaseSigning.js` is a config plugin registered in
  `app.json`. `npx expo prebuild` regenerates `android/` from scratch, so the
  plugin injects `signingConfigs.release` into the generated
  `android/app/build.gradle` at prebuild time from four environment variables:
  `HEARTWAVE_RELEASE_STORE_FILE`, `HEARTWAVE_RELEASE_STORE_PASSWORD`,
  `HEARTWAVE_RELEASE_KEY_ALIAS`, `HEARTWAVE_RELEASE_KEY_PASSWORD`.
- When those variables are absent, Gradle falls back to the debug key so debug
  builds and EAS cloud builds still work. `npm run check:release -- --apk <file>`
  refuses a debug-signed artifact and asserts the package id, `versionName`
  `1.0.0`, `versionCode` 5, `minSdk` 26, `targetSdk` 36, APK Signature Scheme v2
  and a non-`CN=Android Debug` signer.
- Generated release keystore (PKCS12, RSA 4096, alias `heartwave`, valid until
  2054) lives at `C:\LoveAlarmBuild\release\heartwave-release.keystore`; the
  passwords and alias are beside it in `release-signing.properties` and
  `keystore-password.txt`. **Back up that folder somewhere private and offline.**
  Losing it means future releases cannot update installed copies; leaking it
  lets anyone sign updates.
- `.gitignore` now ignores `*.keystore` and `release-signing.properties` /
  `credentials/` in addition to `*.jks`, `*.p8`, `*.p12`, `*.key`.

### 2.3 Version metadata, UI and artwork

- `app.json`, `package.json`, `package-lock.json` and the Settings About line
  read `1.0.0`; Android `versionCode` is `5`.
- Settings About now reads “Inspired by LoveAlarm.” and states that HeartWave is
  an independent project not affiliated with LoveAlarm or any webtoon, drama, or
  other app.
- Blush-and-rose redesign: light theme (`#FFF6F2` → `#FBE4E0`, plum ink, rose
  `#C2255C`), Playfair Display + Manrope, redrawn launcher/adaptive/splash/
  notification/favicon icons, inline likes on Nearby, borderless radar wash,
  QR code sharing via `qrcode-generator` (`src/ui/HeartWaveQr.tsx`,
  **Show QR / Hide QR** in `src/app/add-crush.tsx`).
- Regenerated: `marketing/poster/heartwave-poster.png`,
  `docs/poster.png`, `marketing/poster/heartwave-endcard.png`,
  `docs/screens.png`, `docs/hero.png`, `docs/social-preview.png`,
  `docs/protocol.png`, `docs/alarm-policy.png`, and
  `marketing/ad/heartwave-ad-1080x1920.mp4` (+ storyboard).
- Unchanged on purpose: offline/local behaviour, storage key
  `heartwave-store-v1`, persisted store version `5`, BLE protocol v2.

### 2.4 Files added or changed in this release

New:

- `plugins/withAndroidReleaseSigning.js` — prebuild-safe release signing plugin.
- `scripts/check-release-apk.mjs` — production release artifact verifier.
- `src/ui/HeartWaveQr.tsx` — QR rendering for the HeartWave code.
- `assets/sounds/heartwave_alarm_source.wav` — 48 kHz stereo master.
- `marketing/poster/heartwave-endcard.png`, `marketing/ad/heartwave-ad-1080x1920.mp4`,
  `marketing/ad/heartwave-ad-storyboard.png`.

Deleted / removed from the shipping tree:

- Earlier alarm master/source files replaced by the new chime (the old FL Studio
  master and generated MP3s were overwritten — keep the older 1.1.x assets only
  in git history, do not re-add them).
- Any checked-in legacy launch image not used by the current app.

Changed (high level):

- Alarm: `scripts/build-alarm.py`, `assets/sounds/heartwave_alarm.mp3`,
  `src/alarm/notifications.ts`, `src/alarm/useAlarmAlerts.ts`,
  `modules/heartwave-background/.../HeartWaveAlerts.kt` (comments).
- Signing/build: `app.json` (plugin entry, version, icons, notification color),
  `package.json` / `package-lock.json` (`qrcode-generator`, `check:release`
  script, version 1.0.0), `.gitignore`.
- UI/theme: `src/app/**`, `src/ui/**`, `src/theme/**` (blush/rose redesign,
  borderless radar, inline likes, QR sharing, About credit).
- Docs/marketing: `README.md`, `CHANGELOG.md`, `GITHUB_UPDATE.md`,
  `BUILD_AND_RUN.md`, `DEVICE_TESTING.md`, `PRIVACY.md`, `UI_TOUR.md`,
  `FEATURES_AND_TESTS_SUMMARY.md`, `docs/README-IMAGES.md`,
  `marketing/POSTS.md`, `marketing/poster/build_poster.py`,
  `marketing/poster/build_endcard.py`, `marketing/ad/*`,
  `scripts/build-docs-images.py`.
- Generated native `android/` is **not** committed; it is recreated by prebuild.

---

## 3. Apply the update and rename the repository

`D:\LoveAlarm` is not a git clone. Clone the existing repo first (it may already
be renamed to `HeartWave`; old URLs redirect), copy this working tree over it,
check what changed, commit and push. `robocopy` without `/PURGE` leaves
GitHub-only files alone.

```powershell
git clone https://github.com/EvilPhonix/HeartWave.git C:\LoveAlarmGitHub
# if the clone URL fails, the old name is still fine until the rename:
# git clone https://github.com/EvilPhonix/lovealarm.git C:\LoveAlarmGitHub

robocopy D:\LoveAlarm C:\LoveAlarmGitHub /E `
  /XD node_modules android ios .expo dist .git .vscode `
  /XF *.apk *.aab *.zip *.tsbuildinfo expo-env.d.ts release-signing.properties

cd C:\LoveAlarmGitHub
git status --short
```

Make sure **no** `*.keystore`, `*.jks`, `*.aab`, `*.apk`, `release-signing.properties`,
`marketing/ad/build/` or credentials file appears as untracked. If a file was
tracked before and no longer exists locally (for example the old alarm master or
assets), remove it explicitly with `git rm <path>` so git does not keep it.

```powershell
git add -A
git commit -m "Release HeartWave 1.0.0: official chime, release signing, blush-rose redesign"
git push origin main
```

Do **not** `git init` over the existing history and do not force-push.

### 3.1 Rename the GitHub repository to HeartWave

In GitHub: **Repository → Settings → General → Repository name** change
`lovealarm` to **`HeartWave`** and click **Rename**. GitHub keeps redirects from
the old `EvilPhonix/lovealarm` URLs and changes the slug to
`github.com/EvilPhonix/HeartWave`. Then update the local remote:

```powershell
git remote set-url origin https://github.com/EvilPhonix/HeartWave.git
```

If the repo is renamed **before** the clone in §3, no remote edit is needed. Do
not create a new empty repository and overwrite the old one — the history and the
existing releases must be preserved.

Optional: update the repository **Website** field to
`https://github.com/EvilPhonix/HeartWave/releases/latest` and confirm the social
preview uses `docs/social-preview.png`.

### 3.2 Quick local check before pushing

```powershell
npm ci
npx tsc --noEmit
npx expo lint
npx vitest run            # 91 tests in 10 files
npm run check:native      # 14 checks
npm run check:release -- --apk C:\LoveAlarmBuild\HeartWave-1.0.0-android.apk
npm run check:native -- --apk C:\LoveAlarmBuild\HeartWave-1.0.0-android.apk   # 18 checks
```

---

## 4. Signing and building an official APK

### 4.1 Environment

| Variable | Value on this machine |
|---|---|
| `JAVA_HOME` | `C:\LoveAlarmBuild\tools\jdk\jdk-21.0.13.1+2` |
| `ANDROID_HOME` / `ANDROID_SDK_ROOT` | `C:\LoveAlarmBuild\sdk` |
| `HEARTWAVE_RELEASE_STORE_FILE` | `C:\LoveAlarmBuild\release\heartwave-release.keystore` |
| `HEARTWAVE_RELEASE_STORE_PASSWORD` | in `C:\LoveAlarmBuild\release\release-signing.properties` |
| `HEARTWAVE_RELEASE_KEY_ALIAS` | `heartwave` |
| `HEARTWAVE_RELEASE_KEY_PASSWORD` | in `C:\LoveAlarmBuild\release\release-signing.properties` |

On this machine `C:\LoveAlarmBuild\run-build-release9.cmd` sets all of them and
runs:

```bat
cd /d D:\LoveAlarm\android
call gradlew.bat assembleRelease bundleRelease --no-daemon --console=plain
```

From scratch on any machine:

```powershell
npx expo prebuild --platform android --no-install
# confirm android/app/build.gradle contains signingConfigs.release and the raw MP3 mirror:
Select-String android\app\build.gradle -Pattern "heartwave-release-signing|HEARTWAVE_RELEASE"
Get-Item android\app\src\main\res\raw\heartwave_alarm.mp3

cd android
.\gradlew.bat assembleRelease bundleRelease --no-daemon
cd ..

Copy-Item android\app\build\outputs\apk\release\app-release.apk C:\LoveAlarmBuild\HeartWave-1.0.0-android.apk -Force
Copy-Item android\app\build\outputs\bundle\release\app-release.aab C:\LoveAlarmBuild\HeartWave-1.0.0-android.aab -Force

npm run check:release -- --apk C:\LoveAlarmBuild\HeartWave-1.0.0-android.apk
npm run check:native -- --apk C:\LoveAlarmBuild\HeartWave-1.0.0-android.apk
```

If the release-signing variables are missing, Gradle falls back to the debug key
and `check:release` fails with “signer is not the Android debug certificate”.
Never publish an APK that fails `check:release`.

To create a new keystore (only if starting over — back it up first):

```powershell
keytool -genkeypair -v -keystore C:\LoveAlarmBuild\release\heartwave-release.keystore `
  -storetype PKCS12 -storepassword "<strong-password>" -keypass "<strong-password>" `
  -alias heartwave -keyalg RSA -keysize 4096 -validity 10000 `
  -dname "CN=HeartWave, OU=Android Release, O=HeartWave, L=Independent, ST=Independent, C=US"
```

For EAS cloud builds (`eas build --profile preview|production --platform android`)
EAS supplies its own credentials; that APK is signed with a different key from
the local release keystore, so switching between them requires an uninstall.
`.github/workflows/build-apk.yml` remains manual-dispatch only; this source push
will not start an Actions run. A manually dispatched EAS build requires
`EXPO_TOKEN` in repository secrets. Do not claim a green Actions run unless one
is manually started and its result is verified.

---

## 5. Publish the official release (tag conflict with old `v1.0.0`)

The tag **`v1.0.0` already exists** on GitHub and belongs to the earlier
LoveAlarm-branded, debug-signed beta release. **Do not delete, move or overwrite
`v1.0.0`, `v1.1.0`, `v1.1.1` or `v1.1.2`** — they are part of the history and
the README lists them. Publish the official release under a new tag:

- Tag: `heartwave-1.0.0` (target `main`)
- Title: `HeartWave 1.0.0 — Official release`
- Assets: `HeartWave-1.0.0-android.apk`; optionally also
  `HeartWave-1.0.0-android.aab`, `heartwave-poster.png` and
  `heartwave-ad-1080x1920.mp4`
- Mark as **latest release** (do not mark as pre-release); `/releases/latest`
  then resolves to it.

With GitHub CLI (notes also saved at `C:\LoveAlarmBuild\release-notes-1.0.0.md`):

```powershell
gh release create heartwave-1.0.0 `
  "C:\LoveAlarmBuild\HeartWave-1.0.0-android.apk" `
  "C:\LoveAlarmBuild\HeartWave-1.0.0-android.aab" `
  --target main `
  --title "HeartWave 1.0.0 — Official release" `
  --notes-file C:\LoveAlarmBuild\release-notes-1.0.0.md
```

Or in the browser: **Releases → Draft a new release → Choose a tag →
`heartwave-1.0.0` → target `main`**, title and notes as below.

Release notes:

```text
HeartWave 1.0.0 — the first official release.

HeartWave is inspired by LoveAlarm. It is an independent project and is not
affiliated with, sponsored by, or endorsed by LoveAlarm or its developers.

What's new
• New official notification chime: a soft 3-second stereo sound (48 kHz,
  192 kbps MP3), played once per like by the native background module. Android
  notification channels move to heartwave-alarm-v3 and friends; older v1/v2
  channels are deleted on upgrade.
• Release-signed APK: signed with the HeartWave release keystore (certificate
  CN=HeartWave, OU=Android Release, O=HeartWave), not the Android debug key.
  Verified with APK Signature Scheme v2 and checked before publishing.
• Official release metadata: version 1.0.0 across app, About, README, docs,
  poster and end card.
• Blush-and-rose redesign with Playfair Display + Manrope typography, redrawn
  launcher/notification icons, and a borderless rose Nearby radar.
• Likes now play out inline on Nearby (heart burst, count, short arrival note)
  instead of a full-screen overlay.
• Share a heart now shows your HeartWave code as a scannable QR code.
• Credit in Settings → About: Inspired by LoveAlarm; independent project, not
  affiliated with LoveAlarm or any webtoon, drama, or other app.

Honest install note
The earlier LoveAlarm beta APKs (1.0.0–1.1.2) were debug-signed. This release
uses a different signing key and app name, so Android will not update over a
beta install: uninstall the beta first, then install HeartWave. That erases the
beta's local profile, likes and matches (there is no export). Later releases
signed with the same HeartWave release key will update in place.

Install
  adb uninstall com.heartwave.app   # only if a debug-signed beta is installed
  adb install HeartWave-1.0.0-android.apk
  # or copy the APK to the phone, allow "install unknown apps", tap to install

APK:     HeartWave-1.0.0-android.apk
Size:    97,123,052 bytes
SHA-256: C4DD12DE737325BE15261B128FF9CEB56C415F2A617548C4A2BA855C32284CEA
AAB:     HeartWave-1.0.0-android.aab (optional, for stores/CI)
SHA-256: E9A2073F01C48F304FFABC29F434CB185B993A42F09CA840F4D5D4F9A94616D2

Requirements: Android 8.0+ (API 26). Sideload only — not on Google Play.
Two phones are needed for real discovery; Demo mode works on one phone.
Permissions: Bluetooth / Nearby devices; notifications are optional.
Privacy: BLE messages are not encrypted or authenticated, and in Open mode a
first-name-and-photo discovery card is sent before a match. In Crush mode names
and photos are only sent after a mutual like. Masking is a UI rule, not
encryption — see PRIVACY.md.

Two honest limits: Android still needs the app launched in the foreground once
after install before the background service may start, and Force stop, a reboot,
or an aggressive OEM battery manager ends the service until you open the app
again.
```

---

## 6. The poster, end card and ad

| Asset | Path | Notes |
|---|---|---|
| Poster | `marketing/poster/heartwave-poster.png` and `docs/poster.png` | 1600 × 2844, rebuilt by `python marketing/poster/build_poster.py`; top pill **Official release · Android**, button **Download free APK** / `github.com/EvilPhonix/HeartWave`, chips `Android 8.0+`, `Open source · MIT`, `v1.0.0` |
| End card | `marketing/poster/heartwave-endcard.png` | 1080 × 1920, rebuilt by `python marketing/poster/build_endcard.py`; **HeartWave 1.0 is live on GitHub**, same button and chips |
| Ad | `marketing/ad/heartwave-ad-1080x1920.mp4` (+ storyboard) | 18.5 s, 1080 × 1920; uses the new chime and the official end card and voice line “HeartWave 1.0 is live on GitHub.” |
| Docs composites | `docs/screens.png`, `docs/hero.png`, `docs/social-preview.png`, `docs/protocol.png`, `docs/alarm-policy.png` | rebuilt with `python scripts/build-docs-images.py` from the updated screenshots and poster |

Poster/end-card copy is generated in code. Both scripts use the app's own
Playfair Display and Manrope fonts from `node_modules` (run `npm ci` first).
`tests`/docs do not embed the old LoveAlarm poster; earlier `lovealarm-ad-*`
files, if kept, are historical only and should not be linked from the README or
release.

To attach the poster to the release as well:

```powershell
gh release upload heartwave-1.0.0 "D:\LoveAlarm\marketing\poster\heartwave-poster.png"
```

---

## 7. Versioning and upgrade rules

- Official release is **`1.0.0` (`versionCode` 5)** under the new release key.
- Older published LoveAlarm beta releases went up to **`1.1.2` (`versionCode` 4)**
  and were **debug-signed**. Even though the official release's `versionCode` 5
  is greater than 4, the signatures do not match, so Android rejects an
  in-place update ("App not installed"). Uninstall the beta once, then install
  HeartWave; local data is erased.
- After installing the official release, future builds signed with the same
  `heartwave-release.keystore` update in place. For the next official release,
  bump `expo.version` and `expo.android.versionCode` in `app.json` (use a
  `versionCode` greater than 5) and keep using the same keystore.
- Do not reuse the Android debug keystore or commit any release key.

---

## 8. Verify after publishing

1. README renders: the badge reads `1.0.0`; the download table lists the official
   `1.0.0` APK (92.5 MB, `C4DD12DE…4CEA`) first and the earlier
   LoveAlarm beta builds for history; the poster shows **Official release ·
   Android**, **Download free APK** and `github.com/EvilPhonix/HeartWave`.
2. "What's new in 1.0.0" links to
   `CHANGELOG.md#heartwave-100---2026-12-17` and lands on the official entry.
3. The repo URL redirects from `EvilPhonix/lovealarm` to
   `EvilPhonix/HeartWave` (rename keeps redirects), and the old release tags
   still exist.
4. Release `heartwave-1.0.0` exists with `HeartWave-1.0.0-android.apk`, the
   checksum matches, it is marked **Latest**, and `v1.0.0`/`v1.1.0`/`v1.1.1`/
   `v1.1.2` are still present.
5. `npm run check:release -- --apk …` passes all checks (non-debug signer,
   `com.heartwave.app`, `1.0.0`/`1`, minSdk 26, targetSdk 36, v2 signature), and
   `npm run check:native -- --apk …` passes 18/18 including
   `HeartWaveForegroundService` in the merged manifest.
6. On two phones: uninstall any beta first, install the official APK, create a
   profile, keep both phones nearby, like from one. The other must play the soft
   3-second chime and vibrate once with the app closed or pocketed, and Nearby
   must show the inline burst/count. Also verify **Show QR** renders the code and
   the channel list shows `heartwave-alarm-v3` (not v1/v2) after the first alarm.
7. `npx tsc --noEmit`, `npx expo lint`, `npx vitest run` (91 tests),
   `npm run check:native` are clean.
8. The existing GitHub Actions workflow remains manual-dispatch only. No run is
    expected from the source push; if one is manually dispatched, verify its
    result before reporting it.

---

## 9. Wording to keep out of the repository

No App Store, TestFlight, iPhone support, `.ipa`, Google Play listing with a
live link, or user counts. The honest lines are: Android 8.0+ (API 26),
sideload/APK only, the official release is signed with the HeartWave release
key, earlier LoveAlarm beta APKs were debug-signed and need an uninstall, pocket
mode is an Android foreground service that the system may still stop after a
Force stop, reboot, or OEM battery sweep, two phones are needed for real
discovery (Demo mode works on one), and the profile travels over Bluetooth to
nearby phones — masking is a UI rule, not encryption or plain anonymity. Also
never imply HeartWave is affiliated with, sponsored by, or endorsed by LoveAlarm.
