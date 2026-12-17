# HeartWave — social posts (1.0.0 official release, Android)

Repository: https://github.com/EvilPhonix/HeartWave
Direct APK: https://github.com/EvilPhonix/HeartWave/releases/latest
Everything below matches what the app actually does. Keep the "honest limits" lines — they are part of the pitch.

> Privacy rule for this copy: the app **masks** one-sided likes, it does not make
> the profile anonymous. In Crush mode (the default) the display name and photo
> are only sent after a mutual like; in Open mode a first-name-and-photo
> discovery card is shared before a match. Say "masked", "not shown in the app",
> or "hidden until mutual" — never "private", "anonymous profile", "nothing
> leaves the phone" or "names and photos stay private".

> Credit rule: HeartWave is **inspired by LoveAlarm**. It is an independent
> project and is not affiliated with, sponsored by, or endorsed by LoveAlarm.

---

## X / Twitter

**Post A (short):**

```
Your phone rings when someone nearby likes you.

HeartWave is an offline Android dating app: no account, no server, no feed.
Two phones, Bluetooth, one soft 3-second chime.

HeartWave 1.0 is out — signed release APK, QR code sharing, borderless radar.

Download free APK 👇
github.com/EvilPhonix/HeartWave
```

**Post B (build-in-public):**

```
Shipped HeartWave 1.0.0, the first official release.

• New soft 3-second chime, encoded once and played from the native background module
• Release-signed APK (not the debug key)
• Show your HeartWave code as a QR to add someone before you meet
• Borderless rose radar with the likes line kept inline

91 tests, MIT, no backend. Inspired by LoveAlarm; an independent project.

github.com/EvilPhonix/HeartWave
```

**Reply to pin (both posts):**

```
Android 8.0+, sideload only — not on Google Play. Signed with the HeartWave release key; earlier LoveAlarm beta builds used the debug key, so uninstall a beta first. Two phones needed for real discovery; Demo mode works on one.
```

---

## Instagram

**Image:** `screenshots/01-nearby.png` (crop to 4:5) or `poster/heartwave-poster.png` for Stories.
**Alt text (poster):** Blush-and-rose official HeartWave 1.0.0 poster with a white heart filled with rose fingerprint ridges, Playfair Display headline "Your phone rings when someone nearby likes you.", subhead "An offline dating alarm. No account, no server — just Bluetooth.", three check cards ("Rings with the app closed or in your pocket", "Likes stay hidden until they're mutual", "No sign-up, no server, no feed"), a rose gradient button reading "Download free APK — github.com/EvilPhonix/HeartWave", an "Official release · Android" pill, and Android 8.0+ / Open source · MIT / v1.0.0 chips.
**Alt text (Nearby screenshot):** HeartWave Nearby screen in blush and rose with a borderless soft rose radar wash, layered rose fingerprint heart, five gold heart blips, and "3 people nearby like you" under the heart.

**Caption:**

```
Your phone rings when someone nearby likes you.

HeartWave is a small offline dating app for Android. No sign-up, no feed, no
server — two phones find each other over Bluetooth and you like people quietly.

When someone nearby likes you, the app shows a locked heart instead of a name.
In Crush mode, names and photos appear only after you both say yes. Open mode
shows a first-name-and-photo discovery card to nearby phones before a match.

HeartWave 1.0 is the first official release. A like plays one soft 3-second
chime from the background module, so it reaches you with the app closed or the
phone in your pocket. The radar is now a borderless rose wash, and you can show
your HeartWave code as a QR for someone to scan. No looping alarm, no "I'm
awake" screen — the big heart on Nearby bursts and the count below it shows how
many people like you.

It's open source, MIT licensed, and the APK is signed with the project's own
release key:

github.com/EvilPhonix/HeartWave

HeartWave was inspired by LoveAlarm; it's an independent project, not affiliated
with or endorsed by LoveAlarm. Android 8.0+. One honest caveat: masking is a UI
rule, not encryption — in Open mode your first-name-and-photo discovery card is
sent over Bluetooth to nearby HeartWave phones, and BLE traffic isn't encrypted
or authenticated. Don't put anything in your profile you wouldn't show the room.

#buildinpublic #opensource #reactnative #expo #bluetooth #androiddev
#datingapp #sideproject #typescript #mobileapps
```

**First comment (pin it):**

```
APK + source: github.com/EvilPhonix/HeartWave/releases/latest
Android 8.0+, sideload only for now — not on Google Play.
Earlier LoveAlarm beta installs used the debug key: uninstall the beta before installing HeartWave 1.0.
Two phones needed for discovery — one works in Demo mode.
```

---

## Facebook

**Image:** `screenshots/02-nearby-sheet.png` (1200x630 crop).
**Alt text:** HeartWave Nearby hearts sheet open over the blush-and-rose radar screen: rose-tinted card highlighting the simulated Mina Park mutual match ("Match", "You both chose each other") above hearts for Jae Lee, Sora Kim, Alex Rivera and Yuna Choi, with like and block controls and a "Test ring" button.

**Post:**

I built a dating app that doesn't have a backend.

HeartWave is offline and nearby-only. Two phones discover each other over
Bluetooth LE, you tap a heart to like someone quietly, and your phone rings when
someone nearby likes you. It runs on Android.

What it doesn't have:
• no account, no sign-up, no email
• no server, no analytics, no cloud copy of your profile
• no feed and no swiping deck

How it works: each phone advertises a Bluetooth LE service and scans for the same
UUID. A like is written as a directed message, echoing the peer's rotating
HMAC-derived token; the receiver accepts messages during the current 15-minute
window plus one window of clock skew. The Admirers screen draws a masked heart
(invisible name/photo) until a mutual like is formed. In Crush mode names and
photos are only sent after a mutual like; Open mode shares a first-name discovery
card before a match. The receiving app also rejects a non-card profile from a
non-mutual peer.

Profiles carry `card?: boolean`; Crush sends nothing until mutual like (then full
name+photo); Open sends first-name+photo discovery card before mutual and full
after mutual. Receiver rejects non-card profile unless mutual.

Worth saying plainly: nearby phones receive a rotating HMAC token rather than
your raw identifier, and the app masks one-sided likes as a UI rule, not
encryption — that is the trade-off for having no accounts at all. BLE messages
are not encrypted or authenticated; a nearby passive observer or modified peer
can read whatever is transmitted. Blocking is local to your phone and cannot
stop a blocked person from broadcasting to others.

HeartWave 1.0.0 is the first official release. A like now plays a soft 3-second
chime once, from the native background module, with the app closed or the phone
in a pocket. Notifications use the `heartwave-alarm-v3` channels and older
channels are deleted on upgrade. The Nearby radar is a borderless rose wash, the
heart bursts in place, and Share a heart can show your code as a QR code. The
APK is signed with the HeartWave release key and verified before publishing.

It's open source (MIT) and inspired by LoveAlarm — an independent project, not
affiliated with or endorsed by LoveAlarm. The Android APK is a direct download —
sideload only for now, not on Google Play:

https://github.com/EvilPhonix/HeartWave/releases/latest

Honest limits: the official APK is signed with the project's release key, while
earlier LoveAlarm beta builds were debug-signed and cannot be updated in place.
BLE peers aren't cryptographically verified. In Crush mode names and photos are
only sent after a mutual like; in Open mode a first-name discovery card is
shared before a match. Rate limits cap inbound writes (30 per 10s), profile
requests (3 per 30s), and identity reads (20 per 10s). The block list is local —
blocking hides messages, likes and profile requests. Two phones are needed to
see real discovery.

---

## LinkedIn

**Image:** `screenshots/05-profile.png` (1200×627 crop) or the poster.
**Alt text:** HeartWave Profile screen in blush and rose: Playfair Display "Profile" title over a faint heart watermark, "Ava" identity card with rose-gradient avatar and "In Bluetooth range only" pill, four stat tiles (3 likes, 1 matches, 2 liked, 5 nearby), and the HeartWave code card.

**Post:**

A dating app with no accounts, no backend and no cloud — now at its official 1.0 release on Android.

HeartWave is a side project where the whole product is two phones exchanging
likes over Bluetooth LE:

• Every phone advertises one GATT service and scans for the same UUID.
• A like is a directed write, echoing the peer's rotating HMAC-derived token;
  the receiver accepts messages during the current 15-minute window plus one
  window of clock skew. The Admirers screen masks one-sided admirers.
• Profiles (name + optional photo) are requested on sync, chunked to the
  negotiated MTU and reassembled with duplicate and out-of-order handling.
  Profiles carry `card?: boolean`; Crush sends nothing until mutual like (then
  full name+photo); Open sends first-name discovery card before mutual and full
  after mutual. Receiver rejects non-card profile unless mutual.
• A ring policy decides when to alarm: first sighting rings, silence while the
  person stays nearby, a 75-second re-entry gap afterwards.

HeartWave 1.0.0 packages the official release: a soft 3-second chime played
once by the native background module on the alarm stream, versioned notification
channels, a borderless rose Nearby radar with inline likes, QR code sharing for
your HeartWave code, and an APK signed with a dedicated release keystore and
checked with a release verification script.

Stack: Expo SDK 58, React Native 0.88 (New Architecture + Hermes), TypeScript,
Zustand, Vitest (91 tests covering framing, alarm policy, notification copy,
protocol v2, tokens, blocks, rate limits), plus a native Kotlin module checked
in CI.

HeartWave is inspired by LoveAlarm; it is an independent project and is not
affiliated with or endorsed by LoveAlarm.

Open source under MIT; the Android APK is a direct download:
https://github.com/EvilPhonix/HeartWave

#ReactNative #Expo #Bluetooth #BLE #TypeScript #OpenSource #Android
#MobileDevelopment

---

## Reddit

**Title:** `I built an offline dating app that rings when someone nearby likes you (Android, MIT, no backend)`

**Body:**

HeartWave is a small Android app I've been building: two phones, Bluetooth LE,
no accounts, no server. You like people quietly, and your phone rings when
someone nearby likes you back.

How it behaves:
• Likes are masked in the UI until mutual — you see a locked heart, not a name.
• The alarm rings once on first sighting, stays quiet while that person is
  nearby, and rings again if they leave and come back.
• A like rings with the app closed or the phone in your pocket: a foreground
  service owns a native MediaPlayer + vibration call, and the alarm plays one
  soft 3-second chime instead of looping.
• Demo mode lets you try it on one phone; real discovery needs two.
• Protocol v2: per-install HMAC-SHA256 rotating tokens change every 15 minutes;
  identity gating requires prior hello; the block list locally ignores blocked
  senders; sliding window rate limits (inbox 30/10s, profile 3/30s, identity
  20/10s) prevent floods and mitigate naive attackers.
• Share a heart can show your HeartWave code as a scannable QR code.

HeartWave 1.0.0 is the first official release: release-signed APK, new soft
3-second chime, borderless rose radar, and the inline likes line on Nearby.
HeartWave was inspired by LoveAlarm — independent project, not affiliated with
or endorsed by it.

Stack: Expo SDK 58, React Native, TypeScript, Zustand, Vitest (91 tests
covering framing, alarm policy, notification copy, protocol v2, tokens,
blocks, rate limits), a native Kotlin module for the background alarm, MIT
licensed.

APK + source: https://github.com/EvilPhonix/HeartWave/releases/latest

Honest limits: the APK is signed with the project's release key (earlier
LoveAlarm beta builds were debug-signed and need an uninstall), BLE peers aren't
cryptographically verified, and nearby phones receive a rotating HMAC token (not
raw name or photo) — masking is a UI rule, not encryption. Not on Google Play,
Android 8.0+.

Happy to answer anything about BLE on Android, especially keeping scans alive
through Doze.

**Flair/tone note:** post as a person, not a brand. Reply to "why not just use
Tinder" with the no-account/no-server answer and move on.

---

## Short blurb (WhatsApp / Telegram / Discord)

```
I made a tiny Android app called HeartWave. It rings when someone nearby who
likes you is close.

No sign-up, no server, no feed — it just uses Bluetooth. You add a name (and a
photo if you want), and if two people nearby like each other, both find out.

It's a free open-source release, Android only, and it's meant to be tried with
two phones next to each other: like from one, the other should ring — even with
the app closed or the phone in a pocket.

Download: github.com/EvilPhonix/HeartWave (open the APK, allow "install unknown
apps", then turn Bluetooth on). If you tried an earlier LoveAlarm beta, uninstall
it first — this release uses its own signing key. Tell me if it rings, if it
doesn't, and anything confusing.
```

---

## Poster

**File:** `poster/heartwave-poster.png` (1600x2844, 9:16 — the same file ships as `docs/poster.png`)
**Alt text:** HeartWave official release poster in blush and rose - white heart filled with rose fingerprint ridges, Playfair Display headline "Your phone rings when someone nearby likes you.", subhead "An offline dating alarm. No account, no server — just Bluetooth." Three check cards: rings with the app closed or in your pocket; likes stay hidden until they're mutual; no sign-up, no server, no feed. Rose gradient button: "Download free APK — github.com/EvilPhonix/HeartWave". Top pill: "Official release · Android". Footer chips: Android 8.0+, Open source · MIT, v1.0.0, plus "Two phones needed for real discovery · Demo mode works alone".

Rebuild it with `python marketing/poster/build_poster.py` — it draws the heart and
fingerprint in code (Pillow), uses Playfair Display and Manrope from
`node_modules/@expo-google-fonts/playfair-display` and `node_modules/@expo-google-fonts/manrope`,
and writes both copies in one run. No characters, photos or video frames are involved.
The companion end card is rebuilt with `python marketing/poster/build_endcard.py`.

Use it for Stories, a link attachment, a printed wall poster, or the repository
social preview.

---

## Animated ad (18.5 s reel)

**File:** `ad/heartwave-ad-1080x1920.mp4` — 1080×1920 (9:16), 30 fps, 18.5 s, AAC stereo, ~8 MB. **Storyboard:** `ad/heartwave-ad-storyboard.png`.

**What it shows:** a flat 2D-arcade zebra crossing. The boy walks in from the left and the girl from the right, both glued to their phones, and bump into each other ("BONK!"). The phones fly out of their hands and land on the stripes; when they crouch to grab them, both screens light up and ring the official HeartWave chime for exactly 3 seconds. They lift the phones, heart-eyes, a big heart bursts and floats above them; the scene dips to cream and the official end card takes over, with a soft voice saying "HeartWave 1.0 is live on GitHub."

**On-screen copy:** "Eyes on their phones." → "Neither saw the other." → "Both phones ring. / Someone nearby likes you." → "Love at first bump." → end card "HeartWave 1.0 is live on GitHub · Download free APK · github.com/EvilPhonix/HeartWave".

**Alt text:** 2D arcade cartoon street with a blush sky, cream clouds, flat shops and pedestrians. A boy in a cyan hoodie with an orange backpack and a girl in a rose dress with a cream tote walk toward each other on a zebra crossing, staring at their phones. BONK! star burst. Phones lie on the stripes glowing and pulsing as both ring. A big rose heart pops between the two as they hold their phones to their chests; heart-eyed, they lean together under a hovering heart. Then the HeartWave official end card: fingerprint heart, "HeartWave 1.0 is live on GitHub", QR-free GitHub link, v1.0.0 chip.

**Sound:** self-synthesised 120 BPM chiptune bed (bass, pulse arps, drums), footsteps, cartoon bonk, phone clacks, vibration buzz, the official soft 3-second chime layered twice (6.40–9.40 s, decoded from `assets/sounds/heartwave_alarm.mp3` into `build/chime.wav`), a sparkle arpeggio, and a neural-TTS voice line at 14.2 s. No stock music, no AI video service, no rejected characters or claims from the old ad.

Rebuild: `python marketing/ad/build_ad_audio.py` then `python marketing/ad/render_video.py`. Details and the full beat sheet are in `ad/README.md`.

Use it for Reels, Shorts, TikTok, Stories or a GitHub release video attachment. The old prompt files `GEMINI_AD_PROMPT.md`, `KLING_AD_PROMPT.md` and `OPENART_AD_PROMPT.md` are superseded and only kept for reference; the earlier `lovealarm-ad-*` files predate the official release and are kept only for history.

---

## Plain screenshots

High-resolution captures of the real app UI (1170×2532, device pixel ratio 3) — useful for README, store listing drafts, or carousels:

| File | Screen |
|---|---|
| `screenshots/01-nearby.png` | Nearby home — borderless rose radar wash, fingerprint heart, live likes line |
| `screenshots/02-nearby-sheet.png` | Nearby hearts sheet open over the radar |
| `screenshots/03-likes.png` | Admirers — masked admirers hero, live count, mutual matches |
| `screenshots/04-manage-likes.png` | Manage likes ("Quiet likes / Who likes you") |
| `screenshots/05-profile.png` | Profile card, four stat tiles, HeartWave code |
| `screenshots/06-settings.png` | Settings — discovery, alerts, quiet hours |
| `screenshots/07-pocket.png` | Settings scrolled to "Ring in your pocket" |
| `screenshots/08-alarm.png` | Inline arrival banner on Nearby after Test ring |

These were rendered from the compiled app (web target of the same React Native UI), with sample data injected: the people shown (Mina Park, Jae Lee, Sora Kim, Alex Rivera, Yuna Choi, "Ava") are demo personas used by the app itself, not real users. The web build's "not supported" banner was hidden before capture because it does not exist in the Android build.

---

## Posting notes

- **Instagram:** the caption has no clickable link — put the repo URL in your bio and pin the first comment above.
- **Facebook:** the link preview will pull the repo's Open Graph card.
- **LinkedIn:** attach the image natively (not a link preview) — LinkedIn down-ranks posts with external links, so put the URL in the first comment and add it to the post body only if you don't mind the reach hit.
- Say "masked", "not shown until mutual", "release-signed" and "Android 8.0+". Never say "anonymous profile", "names stay private", "nothing leaves the phone", "end-to-end private" or "debug-signed" about the official release — nearby phones receive a rotating HMAC token (not raw name or photo), and the official APK is signed with the HeartWave release key.
- Always mention that HeartWave is inspired by LoveAlarm and is not affiliated with or endorsed by it when the origin comes up.
- Don't claim Play Store availability, an iOS/TestFlight build, background discovery without pocket mode, or a user count.
- The official 1.0.0 APK updates in place over another install signed with the same HeartWave release key. Earlier LoveAlarm beta builds used the Android debug key, so Android refuses to update over them: uninstall the beta first (that wipes local data — there is no export), then install HeartWave 1.0.0. The same applies to EAS- or Play-signed builds.
