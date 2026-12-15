# Privacy

LoveAlarm has no user accounts or app backend. The source contains no analytics, crash-reporting, or advertising integration. The app does not request GPS; Bluetooth signal strength (RSSI) is only an approximate proximity hint.

This page describes the **1.1.1 Android release**. It is a code-based description, not a platform privacy certification.

## Data on this phone

The app persists the local profile, likes, received likes, nearby peers, and settings in AsyncStorage under `lovealarm-store-v1`. The Settings screen offers an erase-data action. This local storage is not described as encrypted.

## What nearby BLE peers can receive

The current protocol does **not** keep names and photos secret until a mutual like:

- The `hello` BLE message includes the sender's display name.
- A read of the BLE identity characteristic returns the profile display name and a per-reader `likesYou` value.
- When a peer sends `profile_request`, the app sends its profile payload directly over BLE. That payload includes the display name and, when present, the optional photo. The request/response path does not check for a mutual like.
- Directed like/unlike messages are also exchanged over BLE.

The interface masks one-sided likes and reveals a mutual match, but that presentation rule is not transport-level confidentiality. BLE peers are not cryptographically authenticated; users should assume a nearby compatible peer can learn the transmitted identity/profile details. Bluetooth advertising itself can also be observed by nearby devices.

## Ring in your pocket

Pocket mode is on by default, Android only, and can be turned off in Settings → **Ring in your pocket**. When it is on, the app runs its own `connectedDevice` foreground service for as long as Bluetooth work is active, so the advertisement, GATT server, scan and notification path survive a locked screen and the app being closed. Android shows an ongoing "LoveAlarm is listening" notification for as long as the service runs.

- The service is local. Nothing is uploaded, and no new data is collected.
- The alarm notification is composed on the phone from the peer profile already received over BLE.
- The service starts while the app is visible and stops when pocket mode is turned off or app data is erased.
- Pocket mode does not change what nearby peers can receive; the profile exchange described above still happens.

## Network and location

The app source has no account service or app backend and contains no analytics, crash-reporting, or ad SDK integration. No GPS permission is configured; RSSI should not be treated as distance or location, and the app does not maintain location history.

## Data-safety-style summary

- **Collected by the developer:** No account or app-backend collection is implemented in the inspected source.
- **Shared with nearby devices:** Display name and identity are sent over BLE; a profile request can also send the optional photo. Directed like state is exchanged.
- **Stored locally:** Profile, likes, peer records, and settings in AsyncStorage under `lovealarm-store-v1`.
- **Location:** No GPS collection; BLE RSSI is an approximate proximity signal.
- **Background service:** Pocket mode is an Android foreground service that keeps BLE advertising, scanning, the GATT server and the local notification path alive while the app is closed; it does not transmit data anywhere.
