# LoveAlarm — launch posts (1.1.1, Android)

Repository: https://github.com/EvilPhonix/lovealarm
Direct APK: https://github.com/EvilPhonix/lovealarm/releases/latest
Everything below is written to match what the app actually does. Keep the "honest limits" lines in — they are part of the pitch.

> Privacy rule for this copy: the app **masks** one-sided likes, it does not make
> the profile anonymous. The display name and photo travel over Bluetooth to
> nearby phones on every sync. Say "masked", "not shown in the app", or "hidden
> until mutual" — never "private", "anonymous profile", "nothing leaves the
> phone" or "names and photos stay private".

---

## Instagram

**Image:** `social/instagram-post.png` (1080×1350, upload as-is, 4:5 portrait)
**Alt text:** Cyan-to-blush gradient poster. Headline "Rings when someone who likes you is close." A phone mockup shows LoveAlarm's home screen with a fingerprint heart and "3 hearts near you". Brandline reads "LoveAlarm · Android". Chips: No account, No cloud, Open source.

**Caption:**

```
Your phone rings when someone nearby likes you.

LoveAlarm is a small offline dating app for Android. No sign-up, no feed,
no cloud copy of your profile — two phones find each other over Bluetooth LE
and you like people quietly.

When someone nearby likes you, the app shows a locked heart instead of a name.
Names and photos appear in the app only after you both say yes.

New in 1.1: turn on "Ring in your pocket" and LoveAlarm keeps listening with
the screen off, so the chime can reach you with the phone in your pocket.

It's open source, MIT licensed, and the APK is a free download:

github.com/EvilPhonix/lovealarm

Built with Expo + React Native + TypeScript. Android 8.0+.

One honest caveat: masking is a UI rule, not encryption. Your name and photo
are sent over Bluetooth to nearby LoveAlarm phones — don't put anything in your
profile you wouldn't show the room.

#buildinpublic #opensource #reactnative #expo #bluetooth #androiddev
#datingapp #sideproject #typescript #mobileapps
```

**First comment (pin it):**

```
APK + source: github.com/EvilPhonix/lovealarm/releases/latest
Android 8.0+, sideload only for now — not on Google Play.
Two phones needed for discovery — one works in Demo mode.
```

---

## Facebook

**Image:** `social/facebook-post.png` (1200×630)
**Alt text:** Two tilted phone mockups on a cyan gradient — the LoveAlarm alarm screen and the Likes screen. Headline: "Like someone quietly. Get rung when they like you." Chips include "Android 8.0+" and "Masked likes".

**Post:**

```
I built a dating app that doesn't have a backend.

LoveAlarm is offline and nearby-only. Two phones discover each other over
Bluetooth LE, you tap a heart to like someone quietly, and your phone rings
when someone nearby likes you. It runs on Android.

What it doesn't have:
• no account, no sign-up, no email
• no server, no analytics, no cloud copy of your profile
• no feed and no swiping deck

How it works: each phone advertises a Bluetooth service and scans for the same
one. A like is written as a directed message, and the Likes screen draws it as
a locked heart instead of a name. Names and photos appear in the app once the
like is mutual; the alarm rings on the first sighting, stays quiet while that
person is nearby, and rings again if they leave and come back.

Worth saying plainly: your display name and photo are exchanged with nearby
phones on every sync. The app hides them until a match — that is masking, not
encryption, and it is the trade-off for having no accounts at all.

1.1 adds "Ring in your pocket": tap it once and the app keeps listening with
the screen off, so a like arriving while your phone is in your pocket still
rings. It's opt-in, it shows Android's ongoing "listening" notification, and
some phone makers' battery managers need an exception.

It's open source (MIT). The Android APK is a direct download — sideload only
for now, not on Google Play:

https://github.com/EvilPhonix/lovealarm/releases/latest

Honest limits: the current APK is debug-signed for testing, Bluetooth identity
can't be cryptographically verified, nearby phones receive your profile over
Bluetooth, and two phones are needed to see real discovery (Demo mode works on
one).
```

---

## LinkedIn

**Image:** `social/linkedin-post.png` (1200×627)
**Alt text:** Cyan gradient card with the headline "A dating app with no accounts, no backend and no cloud — just Bluetooth LE." beside a phone mockup of the Nearby hearts sheet. Brandline "LoveAlarm · Android · v1.1". Stack chips: Expo SDK 58, React Native 0.88, TypeScript, BLE (GATT), Zustand.

**Post:**

```
I shipped LoveAlarm 1.1 — a dating app with no accounts, no backend and no
cloud, on Android.

The whole product is two phones exchanging likes over Bluetooth LE:

• Every phone advertises one GATT service and scans for the same UUID.
• Identity is read per peer: a name plus a per-reader `likesYou` flag. A like is
  written as a directed message, so the receiver can tell that this specific
  peer likes them.
• The Likes screen masks one-sided admirers. The profile (name + photo) is
  requested on every sync, so masking is a UI rule, not anonymity on the wire —
  a deliberate trade-off for having no accounts.
• Profile photos are length-prefixed and chunked to the negotiated MTU, then
  reassembled with duplicate and out-of-order handling.
• A ring policy decides when to alarm: first sighting rings, a 20s minimum gap
  per person, a 75s re-entry gap after they leave, and silence while they stay
  nearby.

The 1.1 headline feature is "Ring in your pocket": Android only lets an app keep
Bluetooth alive in the background while a foreground service is running, so the
app holds one peer connection open with a connectedDevice service, re-anchors it
when Android rotates the peer's BLE address, and posts the alarm as a local
notification on a channel mapped to the alarm audio stream.

Stack: Expo SDK 58, React Native 0.88 (New Architecture + Hermes), TypeScript,
Zustand for local state, Vitest for the protocol, framing, alarm-policy and
notification-copy tests (32 passing).

The hard part wasn't the UI — it was BLE with no simulator story. Every change
needed two physical phones, and running advertising, scanning and a GATT server
at the same time is genuinely flaky on real hardware, so the sync loop is
deliberately conservative and rate-limited.

It's open source under MIT; the Android APK is a direct download:
https://github.com/EvilPhonix/lovealarm

Feedback on the BLE approach is very welcome — especially from anyone who has
shipped a scan alive through Doze.

#ReactNative #Expo #Bluetooth #BLE #TypeScript #OpenSource #MobileDevelopment
#Android
```

---

## Poster

**File:** `poster/lovealarm-poster.png` (1600×2844, 9:16 — the same file ships as `docs/poster.png`)
**Alt text:** Four-panel comic poster. Panel 1: a boy on a city street, a girl on a cherry-blossom street, caption "Two people. One secret. They secretly liked each other on LoveAlarm… but neither knew." Panel 2: "Just one street apart…" with both walking toward each other and cyan Bluetooth LE waves between their phones. Panel 3: both look at their phones with two pink "Someone nearby likes you / R-RING! R-RING!" alert cards and a bubble "MUTUAL MATCH! You both said yes." Footer: the LoveAlarm wordmark, "Rings when someone who likes you is close.", "PUBLIC BETA TEST · v1.1.1 · ANDROID 8.0+", "Offline · Bluetooth LE · Open Source · MIT", `github.com/EvilPhonix/lovealarm`, and a phone mockup of the "Someone nearby likes you" screen.

Rebuild it with `python marketing/poster/build_poster.py` — it uses the committed character cutouts in `marketing/poster/characters/`, the app icon and the app's own DM Sans.

Use it for a printed wall poster, a story/post attachment, or the repo's social preview image.

Use it for a printed wall poster, a story/post attachment, or the repo's social preview image.

---

## Plain screenshots

High-resolution captures of the real app UI (1170×2532, device pixel ratio 3) — useful for README, store listing drafts, or carousels:

| File | Screen |
|---|---|
| `screenshots/01-nearby.png` | Home / nearby hero |
| `screenshots/02-nearby-sheet.png` | Nearby hearts list with a mutual match |
| `screenshots/03-likes.png` | Likes — masked admirers + mutual matches |
| `screenshots/04-manage-likes.png` | Manage likes ("One-sided likes") |
| `screenshots/05-profile.png` | Your profile card and what leaves the phone |
| `screenshots/06-settings.png` | Settings, alerts, privacy |
| `screenshots/07-pocket.png` | Settings scrolled to "Ring in your pocket" |
| `screenshots/08-alarm.png` | Full-screen alarm for a nearby admirer |

These were rendered from the compiled app (web target of the same React Native UI), with sample data injected: the people shown (Mina Park, Jae Lee, Sora Kim, Alex Rivera, Yuna Choi, "Ava") are demo personas used by the app itself, not real users. The web build's "not supported" banner was hidden before capture because it does not exist in the Android build.

---

## Posting notes

- **Instagram:** the caption has no clickable link — put the repo URL in your bio and pin the first comment above.
- **Facebook:** the link preview will pull the repo's Open Graph card; the 1200×630 image is the correct ratio for it.
- **LinkedIn:** attach the image natively (not a link preview) — LinkedIn down-ranks posts with external links, so put the URL in the first comment and add it to the post body only if you don't mind the reach hit.
- Say "masked", "not shown until mutual" and "Android 8.0+". Never say "anonymous profile", "names stay private", "nothing leaves the phone" or "end-to-end private" — nearby phones receive the profile, and the app is debug-signed.
- Don't claim Play Store availability, an iOS/TestFlight build, background discovery without pocket mode, or a user count.
- The Android APK updates in place over 1.0.0 (same package and signing key). Anyone on an EAS- or Play-signed build has to uninstall once, which wipes local data — there is no export.
