# Device testing: pocket mode and the alarm notification

Everything below needs two real phones. Nothing in this checklist can be verified
in a simulator or on the web build.

## What you need

- An Android phone with Android 8.0 (API 26) or newer — the notification channel
  and the foreground service both need it. Android 12+ (API 31) or newer is the
  intended target.
- A second phone with LoveAlarm installed, for the "someone likes you" case.
- A development build or the release APK. Expo Go does not include the BLE
  native module, so it cannot be used.

Build and install (both machines must be on the same commit):

```bash
npx expo prebuild --platform android --no-install
npx expo run:android            # dev build, or:
eas build --profile preview --platform android
```

To test the release APK, install it over the previous build so the profile and
likes survive (`adb install -r`). The 1.1.1 APK is signed with the same key as
1.1.0 and 1.0.0, so Android shows **Update** rather than installing a second app:

```powershell
adb install -r C:\LoveAlarmBuild\verified-release-1.1.1\LoveAlarm-1.1.1-android.apk
```

1.1.1 changed the background service, so also check the case the release fixes:
open the app once, press Home, swipe it out of recents, and confirm the ongoing
notification stays and a second phone can still discover and ring it.

If you change notification channel settings and want to test them from scratch,
clear the app's data instead of just updating — Android freezes a channel's sound
and audio attributes when the channel is first created.

## 1. Permission and channel

Pocket mode is on by default, so create a profile and accept the notification
permission dialog that follows. If you dismissed it, open **Settings → Ring in
your pocket**, turn it off and on again to be asked again.

1. Allow the permission. The toggle stays on and the note "Android keeps an
   ongoing 'listening' notification while pocket mode is on" appears.
2. Deny it, then try again: the app says notifications are blocked, and the
   service still runs until you turn the toggle off (Android hides its notice).

Uninstall any older build first: Android freezes a channel's sound and audio
attributes when it is created, so a channel from a previous install keeps the
old behaviour.

Check in **Android Settings → Apps → LoveAlarm → Notifications**:

- Channel **Nearby alarms** exists, importance High/Urgent, sound set.
- Channel **Background listening** exists at Low importance.
- The app's notification icon is a white heart (no coloured square).

## 2. Foreground service

1. With pocket mode on, bring the app to the foreground for a few seconds. No
   other phone has to be nearby.
2. Press Home, then lock the screen. A persistent **"LoveAlarm is listening"**
   notification must appear and remain.
3. Pull down the shade and confirm the notification is ongoing (cannot be swiped
   away) and that tapping it opens LoveAlarm.
4. In **Developer options → Running services** (or `adb shell dumpsys activity
   services | findstr LoveAlarmForegroundService`), the `connectedDevice`
   service is running with type `connectedDevice`.

The service starts from the app's own `/modules/lovealarm-background` native
module, not from a peer connection, so the first sync is not required.

## 3. Alarm while locked

1. Keep both phones close, pocket mode on, screen locked.
2. On phone B, tap the heart for phone A from the Nearby screen.
3. Phone A must:
   - show a notification **"Someone nearby likes you"** with the chime,
   - vibrate if the system allows it,
   - not show a duplicate banner once the app is opened.
4. Tap the notification. The app opens on **Likes**, the notification clears, and
   no full-screen overlay appears over it.
5. Like back from phone B's Likes screen (mutual), then repeat: phone A's
   notification should read **"<Name> likes you too"**.

## 4. App open, then pocketed

1. Open LoveAlarm and wait for the alarm overlay to show for a like.
2. Immediately lock the screen.
3. The overlay's audio stops (background playback is disabled) and one
   notification takes over instead of the chime repeating.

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

- The pocket-mode toggle is disabled; the alarm overlay and demo mode work.

## What to report back

For each step: pass/fail, phone model, Android version, and whether the app was
built from the repo (dev build or release APK). The two things most likely to
differ between phones are the Doze result (step 5) and whether the foreground
service survives the OEM battery manager.
