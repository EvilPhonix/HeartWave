# Privacy

LoveAlarm has no user accounts or app backend. The source contains no analytics, crash-reporting, or advertising integration. The app does not request GPS; Bluetooth signal strength (RSSI) is only an approximate proximity hint.

## Data on this phone

The app persists the local profile, likes, received likes, nearby peers, and settings in AsyncStorage under `lovealarm-store-v1`. The Settings screen offers an erase-data action. This local storage is not described as encrypted.

## What nearby BLE peers can receive

The current protocol does **not** keep names and photos secret until a mutual like:

- The `hello` BLE message includes the sender's display name.
- A read of the BLE identity characteristic returns the profile display name and a per-reader `likesYou` value.
- When a peer sends `profile_request`, the app sends its profile payload directly over BLE. That payload includes the display name and, when present, the optional photo. The request/response path does not check for a mutual like.
- Directed like/unlike messages are also exchanged over BLE.

The interface masks one-sided likes and reveals a mutual match, but that presentation rule is not transport-level confidentiality. BLE peers are not cryptographically authenticated; users should assume a nearby compatible peer can learn the transmitted identity/profile details. Bluetooth advertising itself can also be observed by nearby devices.

## Network and location

The app source has no account service or app backend and contains no analytics, crash-reporting, or ad SDK integration. No GPS permission is configured; RSSI should not be treated as distance or location, and the app does not maintain location history.

## Data-safety-style summary

- **Collected by the developer:** No account or app-backend collection is implemented in the inspected source.
- **Shared with nearby devices:** Display name and identity are sent over BLE; a profile request can also send the optional photo. Directed like state is exchanged.
- **Stored locally:** Profile, likes, peer records, and settings in AsyncStorage under `lovealarm-store-v1`.
- **Location:** No GPS collection; BLE RSSI is an approximate proximity signal.

This is a code-based description of the current release, not a platform privacy certification.
