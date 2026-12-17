# Changelog

All notable changes to HeartWave are documented here. Entries from `1.0.0` to
`1.1.2` describe the earlier **LoveAlarm** beta builds; the official HeartWave
release starts again at `1.0.0` under its own heading.

## [HeartWave 1.0.0] - 2026-12-17

The first official release under the HeartWave name. HeartWave is inspired by
LoveAlarm; it is an independent project and is not affiliated with or endorsed
by LoveAlarm or its developers.

### Added

- **Release signing.** The official Android APK is signed with a dedicated
  HeartWave release keystore (`CN=HeartWave, OU=Android Release, O=HeartWave`)
  instead of the Android debug key. `plugins/withAndroidReleaseSigning.js`
  injects the signing config during `expo prebuild` from environment variables,
  and `npm run check:release -- --apk <file>` verifies the version metadata and
  refuses a debug-signed artifact. The earlier LoveAlarm beta APKs were
  debug-signed, so Android requires an uninstall before installing the official
  release.
- **QR sharing on Share a heart.** `add-crush.tsx` offers a **Show QR** /
  **Hide QR** action that renders the user's HeartWave code as a scannable QR
  (`HeartWaveQr`, built on `qrcode-generator`) alongside **Copy my code**.
  Scanning or typing the code is handled outside the app with the phone camera.

### Changed

- **Official 3-second notification chime.** The alarm now plays a soft 3-second
  stereo chime. `assets/sounds/heartwave_alarm_source.wav` (3.00 s, 48 kHz,
  16-bit PCM stereo, 576,078 bytes) is re-encoded by `scripts/build-alarm.py`
  to a 192 kbps stereo MP3 at peak 0.80 with a 2 ms fade-in and 18 ms fade-out.
  Both `assets/sounds/heartwave_alarm.mp3` and the Android raw mirror are the
  same 72,576-byte file (decoded peak 0.768, zero clipped samples). The chime
  replaced both the earlier synthesized sound and the interim FL Studio track.
  Android notification channels were bumped to `heartwave-alarm-v3`,
  `heartwave-alarm-quiet-v3` and `heartwave-alarm-silent-v3`; the v1 and v2
  channels from earlier builds are deleted so the new chime takes effect.
- **Likes play out on the Nearby screen, not in a pop-up.** The full-screen alarm
  overlay is gone. A like now bursts the fingerprint heart in place, pulses the
  single line under it ("X people nearby like you" or "No one nearby has liked
  you yet"), and slides in a small note for a few seconds that opens Admirers
  when tapped. Other counts moved out of Nearby: Profile shows likes, matches,
  people you liked and people nearby in four stat tiles; Admirers shows the
  nearby count and total likes.
- **Blush-and-rose visual language.** The dark indigo theme was replaced with
  blush-to-cream surfaces (`#FFF6F2` → `#FBE4E0`), plum ink text, deep rose
  accents (`#C2255C`), and soft rose-tinted shadows. Playfair Display now sets
  wordmarks, titles, and section labels over Manrope body copy. Rose gradient
  primary buttons, oversized heart watermarks, a layered rose
  `FingerprintHeart` with side-heart bursts, heart-shaped radar blips with a
  rose halo for mutual likes, a gradient mutual-arrival banner, a blush pill
  behind the focused tab, and a watermarked Admirers hero carry the romantic
  look. Copy was rewritten in sentence case, decorative glow pools and sparkles
  were removed, and launcher, adaptive, splash, notification, and favicon icons
  were redrawn in blush/rose and regenerated with `npm run build:icons`.
  `app.json` now requests `userInterfaceStyle: "light"` with adaptive and splash
  backgrounds `#FFF6F2` and notification color `#C2255C`.
- **Borderless Nearby radar.** The visible disc outline, concentric rings,
  crosshairs and pause dimmer were removed from `RadarDisc`; the soft rose wash
  now fades to transparent at the rim while the rotating sweep, pulsing heart
  blips and fingerprint heart animations continue unchanged.
- **Official naming and version metadata.** `app.json` and `package.json`
  declare version `1.0.0` with Android `versionCode` `5`; the in-app About line,
  README badge, release notes, poster and end card show `1.0.0`, and the poster
  and end card now say **Official release** and link to
  `github.com/EvilPhonix/HeartWave`.
- **Repository name and credit.** The GitHub repository is renamed from
  `lovealarm` to `HeartWave`; the README, poster/end-card URLs, marketing copy
  and About footer credit LoveAlarm as the inspiration and state that HeartWave
  is not affiliated with it. Offline/local behaviour, the storage key
  `heartwave-store-v1`, persisted store version `5`, and BLE protocol v2 are
  unchanged.
- **Documentation and promo art** were refreshed for the official release:
  app screenshots, hero/social/protocol/alarm-policy composites, the printable
  poster and end card, release notes, `GITHUB_UPDATE.md`, and marketing copy.

## [1.1.2] - 2026-12-15

### Fixed

- **Rings and vibrates with the app closed or the phone in a pocket.**
  - The alarm is now played once by the native background module on the alarm
    audio stream, instead of a loop owned by a full-screen React Native modal.
    This path does not depend on a notification channel, the notification
    permission, or AlarmManager, so Doze cannot defer it.
  - Notification delivery is immediate: the old one-second `TIME_INTERVAL`
    trigger went through AlarmManager and could be held back while the phone
    dozed. The notification now uses a channel-aware trigger.
  - Notification channels are versioned (`heartwave-alarm-v2`, `heartwave-alarm-quiet-v2`,
    `heartwave-alarm-silent-v2`) with explicit `enableVibrate` and vibration patterns.
    Android freezes a channel's sound and vibration at creation, so upgrading
    from 1.1.x could otherwise stay silent; the old channels are removed.
  - Background sync no longer waits on a JS timer for an optional profile
    exchange. React Native pauses timers when the app leaves the foreground, so
    two stalled workers could wedge the sync queue and stop like detection.

### Changed

- The full-screen **"I'm awake"** page is gone. A like now bursts the big heart
  on the Nearby screen and shows how many people like you below it, while the
  chime and vibration play once. The 75-second re-entry gap is unchanged.

### Added (Phase 6 - Protocol v2)

- **HMAC rotating BLE tokens**: Per-install random 32-byte HMAC-SHA256 secret stored
  as hex under `tokenSecret`; token = first 32 hex chars (128-bit) of
  `HMAC-SHA256(secret, "heartwave:v2:token:<epoch>")`; `epoch = floor(now / 15min)`;
  accepted windows = current ±1; alias derived from token via `aliasForToken`.
- **Wire messages** (`hello`, `like`, `profile_request`) carry `senderToken`; `like`
  / `profile_request` carry `targetToken`; `PROTOCOL_VERSION = 2`; v1 messages rejected.
- **hello** carries no display name. **IdentityResponse** carries `userId` (stable
  random public contact code), rotating `token`/`alias`, tailored `likesYou`, `mode`,
  and Open-mode-only first-name `cardName`; no photo/name in Crush identity.
- **Profiles carry `card?: boolean`**: Crush sends nothing until mutual like (then
  full name+photo); Open sends first-name+photo discovery card before mutual and
  full after mutual. Receiver rejects non-card profile unless mutual.
- **Accept/read identity requires prior `hello`**; blocked senders denied;
  send-time re-check in queued profile send.
- **Inbound BLE rate limits per `centralId`**: inbox messages 30/10s, profile
  requests 3/30s, identity reads 20/10s via pure `SlidingWindowRateLimiter`;
  limiters prune + reset in cleanup.
- **Block list stored as `blocked: Record<userId, BlockedPeer {userId, alias, blockedAt}>`**:
  blocking removes likes/received/peers, clears matching alarm, bumps `syncEpoch`;
  BLE/store ignore blocked senders; explicit code add unblocks.
- **Persist version bumped 4 → 5** (migration strips pre-v5 cached names/photos/profileComplete/profileScope;
  validates secret; defaults `blocked: {}`).
- **`setSetting('mode', ...)` bumps `syncEpoch`** so mode switches resync nearby peers immediately.

### Security & privacy

- Profile and like state stay in AsyncStorage; there is no app account or backend.
- The BLE identity exchange sends display names before a mutual like, and a
  nearby peer's profile request can cause the name and optional photo to be sent.
  Mutual reveal gates parts of the interface, not this BLE transfer.
- Pocket mode keeps the existing link alive in the background. It does not add a
  server, telemetry, or any new data collection; the notification is composed
  locally.
- BLE peers are not cryptographically authenticated.
- **Tokens are identifiers, not signatures or ciphertext**. BLE messages can be
  observed in range, and the stable random `userId` can correlate a phone over time.
- **Not encryption**. Crush mode keeps names and photos off the wire before a
  mutual like, and Open mode shares only a first-name discovery card before a
  match. BLE traffic is still unencrypted: a nearby passive observer or modified
  peer can read whatever is transmitted, and the stable random HeartWave ID can
  correlate a phone over time. Blocking is local to your phone and cannot stop a
  blocked person from broadcasting to others.
- **Rate limits, not immunity**. Inbound BLE writes and reads are rate-limited per
  connected phone, which blunts accidental loops and naive floods, but it cannot
  stop a determined attacker with many devices or a modified radio stack.
- **Two radios, one service**. Each phone advertises and runs a GATT server while
  also scanning and connecting. Simultaneous cross-connections can occasionally
  be flaky on real hardware; the app retries with cooldowns.

## [1.1.1] - 2026-12-14

...

### Fixed

- **HeartWave stays discoverable and ringable when the app is closed.** The
  background service no longer depends on holding a connection to another
  HeartWave phone, which meant no service ever started when nobody was nearby and
  Android killed the app (and its advertisement and GATT server) shortly after it
  left the foreground. A new local native module
  (`modules/heartwave-background`) runs the app's own `connectedDevice`
  foreground service from the moment the radio is up, so scanning, advertising
  and alarms survive the screen going off and the app being swiped away.
- Pocket mode is now **on by default** and can still be turned off in Settings.
  Existing installs are migrated to the new default once. The notification
  permission is requested after onboarding instead of only when toggling the
  setting.

## [1.1.0] - 2026-12-12

### Added

- **Ring in your pocket (Android, opt-in).** Settings → *Ring in your pocket* holds
  one BLE link open with a `connectedDevice` foreground service, so scanning and
  the alarm survive a locked screen. A like that arrives while the app is not
  visible is posted as a local notification that opens the Likes screen.
- Own notification channels: `heartwave-alarm` on the alarm audio stream, and
  `heartwave-alarm-quiet` used when the app's Sound setting is off. Android 8+ takes a
  notification's sound from its channel, so the channel is chosen at post time.
- `assets/notification-icon.png` for the status-bar icon.

### Changed

- Privacy copy now matches the wire protocol. The app **masks** one-sided likes;
  it does not make the profile anonymous. Every screen that mentioned privacy says
  what leaves the phone over Bluetooth instead of claiming names and photos stay
  private.
- The Likes modal kicker is **ONE-SIDED LIKES** (was `PRIVATE LIKES`).
- `README.md` gained a "masking, not anonymity" section and honest pocket-mode
  limitations; the artwork and marketing posts were re-rendered from the rebuilt
  UI.
- Version `1.1.0`, `versionCode` 2. Same application id (`com.heartwave.app`)
  and the same sideload signing key as 1.0.0, so the APK updates in place and
  keeps the local profile, likes and matches.

### Security & privacy

- Profile and like state stay in AsyncStorage; there is still no app account or
  backend.
- The BLE identity exchange sends display names before a mutual like, and a
  nearby peer's profile request can cause the name and optional photo to be sent.
  Mutual reveal gates parts of the interface, not this BLE transfer.
- Pocket mode keeps the existing link alive in the background. It does not add a
  server, telemetry, or any new data collection; the notification is composed
  locally.
- BLE peers are not cryptographically authenticated.

### Known limitations

- Two physical phones are still required for real discovery; Demo mode simulates
  peers on one phone.
- RSSI is an approximate proximity signal, not location; the app does not request
  GPS or keep location history.
- The included APK uses Android debug signing and is not suitable for Google Play.
- **Known limitations** section now states that force stop, reboot, and OEM
  battery managers can still end pocket mode. Pocket mode can only start while
  the app is in the foreground, but no nearby phone is required.

## [1.0.0] - 2026-12-10

### Added

- Nearby Bluetooth LE discovery and directed quiet likes.
- Alarm on a newly received like, with re-entry behavior after a peer has been out of range.
- Mutual-like screens and match alarm state.
- Local profiles with an optional photo, plus one-phone Demo mode.
- Settings for sound, vibration, Demo mode, and erasing local app data.
- Android 1.0.0 APK for sideloading and testing.

### Security & privacy

- Profile and like state are stored locally in AsyncStorage; there is no app account or backend.
- The BLE identity exchange sends display names before a mutual like, and a nearby peer's profile request can cause the name and optional photo to be sent. Mutual reveal gates parts of the interface, not this BLE transfer.
- BLE peers are not cryptographically authenticated.

### Known limitations

- BLE discovery and alarms run only while the app is foregrounded.
- RSSI is an approximate proximity signal, not location; the app does not request GPS or keep location history.
- The included APK uses Android debug signing and is not suitable for Google Play.
- Real discovery requires two compatible phones; Demo mode simulates peers on one phone.
