# Privacy

HeartWave has no user accounts or app backend. The source contains no analytics, crash-reporting, or advertising integration. The app does not request GPS; Bluetooth signal strength (RSSI) is only an approximate proximity hint.

This page describes the **current source with BLE protocol v2**. It is a code-based description, not a platform privacy certification. Earlier LoveAlarm beta APKs may have used an older exchange; see [Older builds](#older-builds) at the end.

## Data on this phone

The app persists the following in AsyncStorage under `heartwave-store-v1`:

- local profile: random HeartWave ID, display name, optional compressed photo;
- a random 256-bit **rotating-token secret** used to derive BLE presence tokens (it never leaves the phone);
- outgoing likes, incoming likes, nearby peer records, and the local block list;
- settings (including Crush or Open discovery mode and quiet hours), onboarding consent timestamps, and the Admirers seen marker.

The Settings screen offers an erase-data action that removes all of the above and returns to onboarding. This local storage is not described as encrypted. The optional photo is stored on-device as base64 in the same local store.

## What nearby BLE peers can receive

### Advertising

The phone advertises only the HeartWave service UUID. The app does not put a local name or profile in the advertisement, so Android does not broadcast the user's Bluetooth device name. The operating system and Bluetooth radio may still expose radio-level identifiers (such as the BLE address, subject to OS privacy features) to nearby scanners.

### Inbox messages (`hello`, `like`, `profile_request`)

- `hello` contains the random HeartWave contact ID (`userId`, also the ID encoded in a HeartWave code), a **rotating HMAC token** and derived `Heart ABCD` alias, a profile version, a chunk size, and a timestamp. It contains **no display name and no photo**.
- `like` contains the sender's contact ID and rotating token, the receiver's current rotating token echoed as `targetToken`, an active/unlike boolean, and a timestamp. Likes must echo a token the receiver currently accepts (current 15-minute window, plus one window of clock skew on each side), so captured likes expire.
- `profile_request` similarly carries the sender's contact ID and token plus the receiver's echoed `targetToken`. Profile requests are rate-limited per connected phone.

### Identity read

A central must send `hello` before it may read the identity characteristic. The identity JSON contains:

- the random HeartWave contact ID;
- the phone's current rotating token and rotating alias;
- profile version and update timestamp;
- whether this particular reader is liked (`likesYou` is tailored per reader, never a list of everyone the phone liked);
- the discovery mode (`crush` or `open`);
- **Crush mode:** no display name and no photo;
- **Open mode:** a first name (`cardName`, the first word of the display name) as a discovery card.

### Profile notifications

Profiles travel as chunked GATT notifications and follow the discovery mode:

- **Crush mode (default):** the app sends the full profile payload (display name, optional photo, profile version) **only after a mutual like**. Before both people like each other, a profile request is ignored by the app.
- **Open mode:** before a match, the app will answer a profile request with a **discovery card**: first name plus the optional photo, marked `card: true`. The full display name is still reserved for after a mutual like.
- On the receiving side, the app rejects an unsolicited `card: false` profile from a peer unless the like is mutual. A modified app can of course ignore its own sending rules, but an honest phone will not hand it a profile before the gate opens.

### What is still exposed

- **No encryption or authentication.** BLE messages are plain JSON. A passive observer in radio range can read tokens, like state, and any profile or Open-mode discovery card that is transmitted. There are no signatures, so a malicious peer can lie about its contact ID, copy another token, or replay a captured message while the echoed token is still accepted.
- **Rotating tokens are not full anonymity.** Tokens are `HMAC-SHA256(tokenSecret, "heartwave:v2:token:" + epoch)` truncated to 128 bits and rotate every 15 minutes. The stable random HeartWave contact ID, Open-mode discovery card, and radio-level behavior can still let nearby observers correlate a phone over time.
- **Open mode is deliberately public to nearby peers.** Choosing Open mode shares a first name and photo with phones in range before any like.
- **Blocking is local.** Blocking a contact hides them from this phone's lists and makes this phone ignore their messages, likes, and profile requests and refuse their identity reads once they identify in `hello`. The blocked person is not notified, and blocking cannot stop them from advertising, liking, or talking to other phones. Because messages are unauthenticated, a modified app could also use a different contact ID.
- **Rate limits are best-effort.** Inbound inbox writes are limited to 30 per 10 seconds per connected phone, identity reads to 20 per 10 seconds, and profile requests to 3 per 30 seconds. Excess traffic is dropped or refused. These limits reset when the radio restarts and do not stop attacks from many devices or at the radio layer.

## Ring in your pocket

Pocket mode is on by default, Android only, and can be turned off in Settings → **Ring in your pocket**. When it is on, the app runs its own `connectedDevice` foreground service for as long as Bluetooth work is active, so the advertisement, GATT server, scan and notification path survive a locked screen and the app being closed. Android shows an ongoing "HeartWave is listening" notification for as long as the service runs.

- The service is local. Nothing is uploaded, and no new data is collected.
- The alarm notification is composed on the phone from the peer profile already received over BLE after the privacy gate allowed it.
- The service starts while the app is visible and stops when pocket mode is turned off or app data is erased.
- Pocket mode does not bypass the privacy gate: background profile requests still require a mutual like in Crush mode, or an Open-mode discovery card.

## Network and location

The app source has no account service or app backend and contains no analytics, crash-reporting, or ad SDK integration. No GPS permission is configured; RSSI should not be treated as distance or location, and the app does not maintain location history.

## Data-safety-style summary

- **Collected by the developer:** No account or app-backend collection is implemented in the inspected source.
- **Shared with nearby devices:** A random HeartWave contact ID, rotating HMAC tokens/aliases, discovery mode, and directed like state. Open mode shares a first-name-and-photo discovery card before a match. After a mutual like, the display name and optional photo are shared. No messages are encrypted or authenticated.
- **Stored locally:** Profile, rotating-token secret, likes, peer records, block list, settings, and consent markers in AsyncStorage under `heartwave-store-v1`.
- **Location:** No GPS collection; BLE RSSI is an approximate proximity signal.
- **Background service:** Pocket mode is an Android foreground service that keeps BLE advertising, scanning, the GATT server and the local notification path alive while the app is closed; it does not transmit data anywhere.
- **Blocking and rate limits:** Applied locally on this phone; they reduce unwanted contact and naive floods but are not a cryptographic guarantee.

## Older builds

Earlier LoveAlarm beta APKs built before protocol v2 sent the display name in `hello` and identity reads and could answer a profile request with name and photo before any mutual like. If you are using one of those APKs, assume a nearby compatible peer can learn your display name and photo. The current source requires a mutual like in Crush mode before sharing a full profile, and confines Open mode to a first-name-and-photo discovery card.
