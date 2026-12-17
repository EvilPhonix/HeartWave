# Device testing: pocket mode and the alarm notification

Everything below needs two real phones. Nothing in this checklist can be verified
in a simulator or on the web build.

## What you need

- An Android phone with Android 8.0 (API 26) or newer — the notification channel
  and the foreground service both need it. Android 12+ (API 31) or newer is the
  intended target.
- A second phone with HeartWave installed, for the "someone likes you" case.
- A development build or the release APK. Expo Go does not include the BLE
  native module, so it cannot be used.

Build and install (both machines must be on the same commit):

```bash
npx expo prebuild --platform android --no-install
npm run check:native            # fails if modules/heartwave-background is not autolinked
npx expo run:android            # dev build, or:
eas build --profile preview --platform android
```

To test the official release APK, uninstall any earlier LoveAlarm beta build
first: the beta APKs were debug-signed and the official HeartWave 1.0.0 is
signed with the release keystore, so Android refuses to update in place (and an
uninstall erases the local profile and likes). After the first official install,
later builds signed with the same release key update in place:

```powershell
adb uninstall com.heartwave.app
adb install C:\LoveAlarmBuild\HeartWave-1.0.0-android.apk
```

With both phones close and pocket mode on, lock the phone, then like it from
the other phone. This phone must play the new soft 3-second chime and vibrate
within a few seconds, with no notification permission granted, and the Nearby
screen must show the heart burst and the like count when you unlock it.

Also check the background service: open the app once, press Home, swipe it out
of recents, and confirm the ongoing notification stays and a second phone can
still discover and ring it.

If you change notification channel settings, install over the previous build:
this release deletes the older v1 and v2 channels and creates
`heartwave-alarm-v3` and friends, because Android freezes a channel's sound and
audio attributes when it is first created.

## 1. Permission and channel

Pocket mode is on by default, so create a profile and accept the notification
permission dialog that follows. If you dismissed it, open **Settings → Ring in
your pocket**, turn it off and on again to be asked again.

1. Allow the permission. The toggle stays on and the note "Android keeps an
   ongoing 'listening' notification while pocket mode is on" appears.
2. Deny it, then try again: the app says notifications are blocked, and the
   service still runs until you turn the toggle off (Android hides its notice).

If an older install with the v1 or v2 channels is still present (for example
from a debug-to-debug update during development), clearing app data is not
required: the old channels are deleted and the v3 channels are created on the
first alarm.

Check in **Android Settings → Apps → HeartWave → Notifications**:

- Channel **Nearby alarms** exists, importance High/Urgent, sound set.
- Channel **Background listening** exists at Low importance.
- The app's notification icon is a white heart (no coloured square).

## 2. Foreground service

1. With pocket mode on, bring the app to the foreground for a few seconds. No
   other phone has to be nearby.
2. Press Home, then lock the screen. A persistent **"HeartWave is listening"**
   notification must appear and remain.
3. Pull down the shade and confirm the notification is ongoing (cannot be swiped
   away) and that tapping it opens HeartWave.
4. In **Developer options → Running services** (or `adb shell dumpsys activity
   services | findstr HeartWaveForegroundService`), the `connectedDevice`
   service is running with type `connectedDevice`.

The service starts from the app's own `/modules/heartwave-background` native
module, not from a peer connection, so the first sync is not required.

## 3. Alarm while locked

1. Keep both phones close, pocket mode on, screen locked.
2. On phone B, tap the heart for phone A from the Nearby screen.
3. Phone A must:
   - play the chime once from the native background module,
   - vibrate if Vibration is on and the system allows it,
   - show a notification **"Someone nearby likes you"** (silent when the chime
     already rang),
   - not ring twice for the same like.
4. Tap the notification. The app opens on **Admirers**, the notification clears, and
   no full-screen overlay appears.
5. Like back from phone B's Admirers screen (mutual), then repeat: phone A's
   notification should read **"<Name> likes you too"**.

## 4. App open, then pocketed

1. Open HeartWave on the Nearby screen and wait for a like.
2. The big heart must burst in place, the chime must play once, and the count
   below the heart must show how many people like you.
3. No full-screen “I’m awake” page appears.
4. Immediately lock the screen: the chime must not loop, and the notification
   (where the platform shows one) must not ring a second time.

## 5. Doze, battery, and OEM behaviour

1. Leave the phone locked and still for 30+ minutes, then repeat the like.
   Android's Doze can delay the scan; the foreground service should keep it
   running, but this is the single most OEM-dependent check.
2. On Xiaomi/Huawei/Oppo/Samsung, repeat after setting the app's battery usage to
   **Unrestricted** / disabling "Put app to sleep". Record whether the ongoing
   notification survives without that.
3. Turn pocket mode off, lock the phone, and confirm the ongoing notification
   disappears and scanning stops (Settings shows the foreground note again).
4. Reboot the phone with pocket mode previously on. The service is not restored
   after a reboot; opening the app restarts it. A force stop works the same way.
5. Open the app, then swipe it away from recents (do **not** force stop). On the
   other phone, open Nearby: this phone must still be listed and the heart must
   still ring it. This is the case the background service exists for.

## 6. Web

- The pocket-mode toggle is disabled; the heart animation, chime and demo mode
  work.

## What to report back

For each step: pass/fail, phone model, Android version, and whether the app was
built from the repo (dev build or release APK). The two things most likely to
differ between phones are the Doze result (step 5) and whether the foreground
service survives the OEM battery manager.
