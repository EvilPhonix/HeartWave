import {
  BleError,
  BleErrorCode,
  BleManager,
  normalizeUUID,
  type Advertisement,
  type BlePermissions,
  type BleState,
  type GattServer,
  type Peripheral,
  type ScanSession,
  type Subscription,
} from 'expo-ble-kit';
import { Platform, AppState } from 'react-native';

import {
  isBackgroundServiceRunning,
  startBackgroundService,
  stopBackgroundService,
} from '@/background/backgroundService';
import { aliasForToken } from '@/core/ids';
import {
  MAX_PROFILE_BYTES,
  PROFILE_CHUNK_PAYLOAD,
  ProfileReassembler,
  buildProfileFrames,
  encodeWireMessage,
  firstName,
  makeIdentityResponse,
  makeProfilePayload,
  makeTextOnlyProfilePayload,
  parseIdentity,
  parseProfilePayload,
  parseWireMessage,
  profileChunkSizeForMtu,
  type IdentityResponse,
  type WireMessage,
} from '@/core/protocol';
import { SlidingWindowRateLimiter } from '@/core/rateLimit';
import {
  currentRotatingToken,
  isAcceptedRotatingToken,
} from '@/core/tokens';
import type { BlePhase, BleRuntimeStatus, ProfileScope } from '@/core/types';
import { useAppStore } from '@/store/appStore';

export const LOVE_SERVICE_UUID = normalizeUUID('f0e1d2c3-b4a5-4678-9abc-def012340001');
export const IDENTITY_UUID = normalizeUUID('f0e1d2c3-b4a5-4678-9abc-def012340002');
export const INBOX_UUID = normalizeUUID('f0e1d2c3-b4a5-4678-9abc-def012340003');
export const PROFILE_UUID = normalizeUUID('f0e1d2c3-b4a5-4678-9abc-def012340004');

const SUCCESS_SYNC_COOLDOWN_MS = 10_000;
const FAILED_SYNC_COOLDOWN_MS = 25_000;
const CONNECT_TIMEOUT_MS = 9_000;
const PROFILE_WAIT_MS = 3_500;
const MAX_PARALLEL_SYNCS = 2;
/** Stop retrying and counting a peripheral once its advertisements stop. */
const DISCOVERY_TTL_MS = 30_000;

interface CentralState {
  senderId: string;
  chunkSize: number;
  lastSeenAt: number;
}

/** Inbound messages one connected central may send in a sliding window. */
const INBOUND_MESSAGE_LIMIT = 30;
const INBOUND_MESSAGE_WINDOW_MS = 10_000;
/** Profile requests are heavier (chunked notifications), so limit separately. */
const PROFILE_REQUEST_LIMIT = 3;
const PROFILE_REQUEST_WINDOW_MS = 30_000;
/** Identity reads are cheap, but still rate-limited per central. */
const IDENTITY_READ_LIMIT = 20;
const IDENTITY_READ_WINDOW_MS = 10_000;

let desiredRunning = false;
/** True once scanning, advertising, and the GATT server are actually up. */
let radioRunning = false;
let startTask: Promise<void> | null = null;
let server: GattServer | null = null;
let advertisement: Advertisement | null = null;
let scan: ScanSession | null = null;
let stateSubscription: Subscription | null = null;
let storeSubscription: (() => void) | null = null;
let lastSyncEpoch = 0;
/** Set when the adapter leaves poweredOn, so coming back can rebuild the radio work. */
let radioNeedsRestart = false;

/**
 * Pocket mode (Android) runs a foreground service owned by this app for as long
 * as the radio work is up. That is what stops Android from freezing the scan
 * with the screen off and, more importantly, from killing the process (and with
 * it the advertisement and GATT server) when the app is closed or swiped away.
 * It deliberately does not depend on a peer connection: nobody has to be nearby
 * for this phone to stay discoverable.
 */
let pocketMode = false;
/** True once the native keep-alive service is up for this radio session. */
let backgroundServiceActive = false;

/** Peripheral id -> when its advertisement was last seen. */
const discovered = new Map<string, number>();
const activePeripherals = new Map<string, Peripheral>();
const lastAttempt = new Map<string, number>();
const failedAttempts = new Set<string>();
const syncQueue: string[] = [];
const inFlight = new Set<string>();
const knownCentrals = new Map<string, CentralState>();
const profileSendQueues = new Map<string, Promise<void>>();
const inboundMessageLimiter = new SlidingWindowRateLimiter({
  limit: INBOUND_MESSAGE_LIMIT,
  windowMs: INBOUND_MESSAGE_WINDOW_MS,
});
const profileRequestLimiter = new SlidingWindowRateLimiter({
  limit: PROFILE_REQUEST_LIMIT,
  windowMs: PROFILE_REQUEST_WINDOW_MS,
});
const identityReadLimiter = new SlidingWindowRateLimiter({
  limit: IDENTITY_READ_LIMIT,
  windowMs: IDENTITY_READ_WINDOW_MS,
});
let activeWorkers = 0;
let profileMessageId = 1;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function setStatus(status: Partial<BleRuntimeStatus>): void {
  useAppStore.getState().setBleStatus(status);
}

function phaseForState(state: BleState): BlePhase {
  switch (state) {
    case 'poweredOn':
      return 'active';
    case 'poweredOff':
      return 'bluetooth-off';
    case 'unauthorized':
      return 'needs-permission';
    case 'unsupported':
      return 'unsupported';
    default:
      return 'error';
  }
}

function describeError(error: unknown): string {
  const bleError = BleError.fromNative(error);
  switch (bleError.code) {
    case BleErrorCode.BLUETOOTH_POWERED_OFF:
      return 'Bluetooth is off. Turn it on to find nearby hearts.';
    case BleErrorCode.BLUETOOTH_UNAUTHORIZED:
    case BleErrorCode.PERMISSION_DENIED:
      return 'Bluetooth permission is needed to find people nearby.';
    case BleErrorCode.BLUETOOTH_UNSUPPORTED:
      return 'This device does not support Bluetooth LE.';
    case BleErrorCode.MISCONFIGURED:
      return 'Bluetooth setup is incomplete. Rebuild the development app.';
    case BleErrorCode.ADVERTISING_FAILED:
      return 'Could not start sharing your presence over Bluetooth.';
    default:
      return bleError.message || 'Bluetooth is unavailable right now.';
  }
}

function nextProfileMessageId(): number {
  const id = profileMessageId;
  profileMessageId = profileMessageId >= 0xffff ? 1 : profileMessageId + 1;
  return id;
}

async function sendProfileTo(centralId: string): Promise<void> {
  const previous = profileSendQueues.get(centralId) ?? Promise.resolve();
  const task = previous
    .catch(() => undefined)
    .then(async () => {
      if (!desiredRunning || !server) {
        return;
      }
      const state = useAppStore.getState();
      const profile = state.profile;
      if (!profile) {
        return;
      }

      // Re-check the gate at send time: state can change while this queued
      // notification is waiting, and a blocked or unmatched Crush-mode peer must
      // never receive a name or photo.
      const senderId = knownCentrals.get(centralId)?.senderId;
      if (!senderId || state.blocked[senderId]) {
        return;
      }
      const mutual =
        Boolean(state.likes[senderId]) && Boolean(state.received[senderId]?.active);
      const scope: ProfileScope | null = mutual
        ? 'full'
        : state.settings.mode === 'open'
          ? 'card'
          : null;
      if (!scope) {
        return;
      }

      let payload = makeProfilePayload(profile, profile.photoBase64, profile.photoMime, {
        scope,
      });
      if (payload.length > MAX_PROFILE_BYTES) {
        payload = makeTextOnlyProfilePayload(profile, { scope });
      }
      if (payload.length > MAX_PROFILE_BYTES) {
        return;
      }

      const chunkSize = Math.max(
        4,
        Math.min(220, knownCentrals.get(centralId)?.chunkSize ?? PROFILE_CHUNK_PAYLOAD)
      );
      const frames = buildProfileFrames(payload, nextProfileMessageId(), chunkSize);
      for (const frame of frames) {
        if (!desiredRunning || !server) {
          return;
        }
        await server.notify(PROFILE_UUID, frame, { centrals: [centralId] });
      }
    });

  profileSendQueues.set(centralId, task);
  try {
    await task;
  } finally {
    if (profileSendQueues.get(centralId) === task) {
      profileSendQueues.delete(centralId);
    }
  }
}

async function handleWireMessage(
  centralId: string,
  message: WireMessage
): Promise<void> {
  const state = useAppStore.getState();
  const profile = state.profile;
  if (
    !profile ||
    message.senderId === profile.userId ||
    state.blocked[message.senderId]
  ) {
    return;
  }
  const now = Date.now();

  if (message.type === 'hello') {
    knownCentrals.set(centralId, {
      senderId: message.senderId,
      chunkSize: message.chunkSize,
      lastSeenAt: now,
    });
    state.receivePeer({
      userId: message.senderId,
      alias: aliasForToken(message.senderToken),
      displayName: null,
      photoBase64: null,
      photoMime: null,
      profileUpdatedAt: message.profileVersion,
      lastSeenAt: now,
      rssi: null,
      profileComplete: false,
    });
    return;
  }

  if (message.type === 'like') {
    // Likes must echo one of our current rotating tokens, so an old captured
    // like cannot be replayed indefinitely.
    const secret = state.ensureTokenSecret();
    if (!(await isAcceptedRotatingToken(secret, message.targetToken, now))) {
      return;
    }
    state.receiveLike({
      senderId: message.senderId,
      senderAlias: aliasForToken(message.senderToken),
      active: message.active,
      updatedAt: message.at,
      seenAt: now,
    });
    return;
  }

  if (message.type === 'profile_request') {
    const secret = state.ensureTokenSecret();
    if (!(await isAcceptedRotatingToken(secret, message.targetToken, now))) {
      return;
    }
    profileRequestLimiter.prune(now);
    if (!profileRequestLimiter.allow(centralId, now)) {
      return;
    }
    const current = knownCentrals.get(centralId);
    knownCentrals.set(centralId, {
      senderId: message.senderId,
      chunkSize: current?.chunkSize ?? PROFILE_CHUNK_PAYLOAD,
      lastSeenAt: now,
    });
    const latest = useAppStore.getState();
    if (latest.blocked[message.senderId]) {
      return;
    }
    // Crush mode keeps name and photo on the phone until both people match.
    // Open mode deliberately shares a first-name-and-photo discovery card.
    // sendProfileTo re-checks this gate when the queued notification runs.
    await sendProfileTo(centralId);
  }
}

function registerGattServer(gattServer: GattServer): void {
  gattServer.onReadRequest(async ({ characteristic, centralId }) => {
    if (characteristic !== IDENTITY_UUID) {
      throw new BleError(BleErrorCode.READ_NOT_PERMITTED, 'This attribute is not readable');
    }

    const state = useAppStore.getState();
    const profile = state.profile;
    if (!profile) {
      throw new BleError(BleErrorCode.READ_NOT_PERMITTED, 'No profile is available');
    }

    // A central identifies itself with hello before reading. Requiring that
    // lets a blocked sender be refused instead of handing out even a token.
    const reader = knownCentrals.get(centralId);
    if (!reader) {
      throw new BleError(BleErrorCode.READ_NOT_PERMITTED, 'Identify before reading');
    }
    if (state.blocked[reader.senderId]) {
      throw new BleError(BleErrorCode.READ_NOT_PERMITTED, 'This phone is unavailable');
    }

    const now = Date.now();
    identityReadLimiter.prune(now);
    if (!identityReadLimiter.allow(centralId, now)) {
      throw new BleError(BleErrorCode.READ_NOT_PERMITTED, 'Too many identity reads');
    }

    // The identity carries no display name or photo in Crush mode: only a
    // rotating token/alias, the public contact id, and a tailored likesYou flag.
    const secret = state.ensureTokenSecret();
    const rotating = await currentRotatingToken(secret, now);
    const likesYou = Boolean(state.likes[reader.senderId]);
    const mode = state.settings.mode;
    return makeIdentityResponse({
      profile,
      token: rotating.token,
      alias: rotating.alias,
      likesYou,
      mode,
      cardName: mode === 'open' ? firstName(profile.displayName) : undefined,
    });
  });

  gattServer.onWriteRequest(async ({ characteristic, value, centralId }) => {
    if (characteristic !== INBOX_UUID) {
      throw new BleError(BleErrorCode.WRITE_NOT_PERMITTED, 'This attribute is not writable');
    }

    const now = Date.now();
    inboundMessageLimiter.prune(now);
    if (!inboundMessageLimiter.allow(centralId, now)) {
      return;
    }

    const message = parseWireMessage(value);
    if (!message) {
      throw new BleError(BleErrorCode.INVALID_ARGUMENT, 'Malformed nearby message');
    }

    await handleWireMessage(centralId, message);
  });
}

/**
 * Starts the keep-alive foreground service if pocket mode is on and the radio is
 * actually up. Called while the app is in the foreground (Android 12+ refuses a
 * start from the background); once it runs, closing the app no longer stops the
 * advertisement, GATT server, scan or alarms.
 */
function ensureBackgroundService(): void {
  if (
    !pocketMode ||
    !desiredRunning ||
    !radioRunning ||
    Platform.OS !== 'android'
  ) {
    return;
  }
  if (!useAppStore.getState().profile) {
    return;
  }
  // Trust the native service over our flag: Android may have stopped it while
  // the radio work kept running (or refused the first start).
  if (backgroundServiceActive && isBackgroundServiceRunning()) {
    return;
  }
  if (startBackgroundService()) {
    backgroundServiceActive = true;
  } else {
    backgroundServiceActive = false;
    if (__DEV__) {
      console.warn('[HeartWave] keep-alive foreground service could not start');
    }
  }
}

function stopBackgroundServiceIfNeeded(): void {
  backgroundServiceActive = false;
  stopBackgroundService();
}

/**
 * Turns pocket mode on or off. The lifecycle hook keeps this in sync with the
 * `backgroundAlerts` setting; it is a no-op off Android.
 */
export function setPocketMode(enabled: boolean): void {
  if (pocketMode === enabled) {
    return;
  }
  pocketMode = enabled;
  if (enabled) {
    ensureBackgroundService();
  } else {
    stopBackgroundServiceIfNeeded();
  }
}

function scheduleSync(peripheralId: string, force = false): void {
  if (!desiredRunning || inFlight.has(peripheralId)) {
    return;
  }

  const now = Date.now();
  const cooldown = failedAttempts.has(peripheralId)
    ? FAILED_SYNC_COOLDOWN_MS
    : SUCCESS_SYNC_COOLDOWN_MS;
  const last = lastAttempt.get(peripheralId) ?? 0;
  if (!force && now - last < cooldown) {
    return;
  }

  lastAttempt.set(peripheralId, now);
  syncQueue.push(peripheralId);
  pumpQueue();
}

function pumpQueue(): void {
  if (!desiredRunning) {
    return;
  }
  while (activeWorkers < MAX_PARALLEL_SYNCS && syncQueue.length > 0) {
    const id = syncQueue.shift();
    if (!id || inFlight.has(id)) {
      continue;
    }
    inFlight.add(id);
    activeWorkers += 1;
    void syncPeer(id)
      .then(() => {
        failedAttempts.delete(id);
      })
      .catch((error) => {
        failedAttempts.add(id);
        if (__DEV__) {
          const bleError = BleError.fromNative(error);
          console.warn(`[HeartWave] sync ${id} failed: ${bleError.code} ${bleError.message}`);
        }
      })
      .finally(() => {
        inFlight.delete(id);
        activeWorkers -= 1;
        pumpQueue();
      });
  }
}

function receivePeerProfile(
  peerIdentity: IdentityResponse,
  bytes: Uint8Array,
  rssi: number | null
): boolean {
  const peerProfile = parseProfilePayload(bytes);
  if (!peerProfile || peerProfile.userId !== peerIdentity.userId) {
    return false;
  }

  const state = useAppStore.getState();
  const mutual =
    Boolean(state.likes[peerProfile.userId]) &&
    Boolean(state.received[peerProfile.userId]?.active);
  // A non-mutual peer may only ever supply an Open-mode discovery card. Even a
  // modified app cannot push a full name/photo before both people matched.
  if (!mutual && !peerProfile.card) {
    return false;
  }

  state.receivePeer({
    userId: peerProfile.userId,
    alias: peerIdentity.alias,
    displayName: peerProfile.displayName,
    photoBase64: peerProfile.photoBase64,
    photoMime: peerProfile.photoMime,
    profileUpdatedAt: peerProfile.updatedAt,
    lastSeenAt: Date.now(),
    rssi,
    profileComplete: true,
    profileScope: peerProfile.card ? 'card' : 'full',
  });
  return true;
}

async function syncPeer(peripheralId: string): Promise<void> {
  const state = useAppStore.getState();
  if (!desiredRunning || !state.profile || state.settings.demoMode) {
    return;
  }

  const peripheral = BleManager.getPeripheral(peripheralId);
  activePeripherals.set(peripheralId, peripheral);
  let subscription: Subscription | null = null;
  let resolveProfile: (() => void) | null = null;
  const profileReceived = new Promise<void>((resolve) => {
    resolveProfile = resolve;
  });

  try {
    if (peripheral.state !== 'connected') {
      await peripheral.connect({
        timeoutMs: CONNECT_TIMEOUT_MS,
        autoDiscover: true,
        android: {
          requestMtu: 517,
          autoConnect: false,
        },
      });
    }

    const introState = useAppStore.getState();
    const introProfile = introState.profile;
    if (!introProfile) {
      return;
    }
    const secret = introState.ensureTokenSecret();
    const now = Date.now();
    const ownToken = (await currentRotatingToken(secret, now)).token;

    // Say hello before reading: the peer's read handler then knows who is
    // asking and can answer with a targeted "likesYou" instead of a list of
    // everyone it has liked. The rotating token replaces a broadcast name.
    await peripheral.write(
      LOVE_SERVICE_UUID,
      INBOX_UUID,
      encodeWireMessage({
        v: 2,
        type: 'hello',
        senderId: introProfile.userId,
        senderToken: ownToken,
        profileVersion: introProfile.updatedAt,
        chunkSize: profileChunkSizeForMtu(peripheral.mtu),
        at: now,
      })
    );

    const rssi = await peripheral.readRssi().catch(() => null);
    const identityBytes = await peripheral.read(LOVE_SERVICE_UUID, IDENTITY_UUID);
    const peerIdentity = parseIdentity(identityBytes);
    if (!peerIdentity) {
      throw new Error('Nearby profile was not readable');
    }

    const current = useAppStore.getState();
    if (
      !current.profile ||
      peerIdentity.userId === current.profile.userId ||
      current.blocked[peerIdentity.userId]
    ) {
      return;
    }

    current.receivePeer({
      userId: peerIdentity.userId,
      alias: peerIdentity.alias,
      displayName: peerIdentity.cardName ?? null,
      photoBase64: null,
      photoMime: null,
      profileUpdatedAt: peerIdentity.profileVersion,
      lastSeenAt: Date.now(),
      rssi,
      profileComplete: false,
    });

    current.receiveLike({
      senderId: peerIdentity.userId,
      senderAlias: peerIdentity.alias,
      active: peerIdentity.likesYou,
      updatedAt: peerIdentity.updatedAt,
      seenAt: Date.now(),
    });

    const afterIdentity = useAppStore.getState();
    const mutualNow =
      Boolean(afterIdentity.likes[peerIdentity.userId]) && peerIdentity.likesYou;
    const canRequestProfile = peerIdentity.mode === 'open' || mutualNow;
    const neededScope: ProfileScope = mutualNow ? 'full' : 'card';
    const knownPeer = afterIdentity.peers[peerIdentity.userId];
    const needsProfile =
      canRequestProfile &&
      (!knownPeer ||
        !knownPeer.profileComplete ||
        knownPeer.profileUpdatedAt !== peerIdentity.profileVersion ||
        (neededScope === 'full' && knownPeer.profileScope !== 'full'));

    // Profiles carry the name and photo, which only the screen needs, and in
    // Crush mode they are only sent after a mutual like. In a pocket the app is
    // backgrounded and React Native pauses JS timers, so the profile wait below
    // would never finish and two such workers would wedge the sync queue,
    // stopping like detection entirely. In that case skip the optional profile
    // exchange; the identity read above already delivered the like state.
    const appActive = AppState.currentState === 'active';
    if (needsProfile && appActive) {
      const reassembler = new ProfileReassembler();
      try {
        subscription = await peripheral.subscribe(
          LOVE_SERVICE_UUID,
          PROFILE_UUID,
          (value) => {
            try {
              const complete = reassembler.push(value);
              if (complete && receivePeerProfile(peerIdentity, complete, rssi)) {
                resolveProfile?.();
              }
            } catch {
              // A malformed chunk is ignored; the next sync can retry.
            }
          }
        );
      } catch {
        subscription = null;
      }
    }

    const latest = useAppStore.getState();
    const latestProfile = latest.profile;
    if (!latestProfile) {
      return;
    }

    // Repeat the directed like after reading too, so a race with the hello
    // write can never hide a mutual like. The target echoes the peer's current
    // rotating token, so stale likes cannot be replayed.
    await peripheral.write(
      LOVE_SERVICE_UUID,
      INBOX_UUID,
      encodeWireMessage({
        v: 2,
        type: 'like',
        senderId: latestProfile.userId,
        senderToken: ownToken,
        targetToken: peerIdentity.token,
        active: Boolean(latest.likes[peerIdentity.userId]),
        at: Date.now(),
      })
    );

    if (subscription && AppState.currentState === 'active') {
      await peripheral.write(
        LOVE_SERVICE_UUID,
        INBOX_UUID,
        encodeWireMessage({
          v: 2,
          type: 'profile_request',
          senderId: latestProfile.userId,
          senderToken: ownToken,
          targetToken: peerIdentity.token,
          at: Date.now(),
        })
      );
      await Promise.race([profileReceived, delay(PROFILE_WAIT_MS)]);
    }
  } finally {
    subscription?.remove();
    activePeripherals.delete(peripheralId);
    if (peripheral.state === 'connected') {
      await peripheral.disconnect().catch(() => undefined);
    }
  }
}

function handleScanError(error: BleError): void {
  if (!desiredRunning) {
    return;
  }
  setStatus({
    scanning: false,
    phase: phaseForState(BleManager.state) === 'active' ? 'error' : phaseForState(BleManager.state),
    error: describeError(error),
  });
}

function startScanning(): void {
  scan = BleManager.startScan(
    {
      services: [LOVE_SERVICE_UUID],
      allowDuplicates: true,
      reportIntervalMs: 850,
      android: {
        scanMode: 'lowLatency',
        callbackType: 'allMatches',
        matchMode: 'aggressive',
      },
    },
    (results) => {
      if (!desiredRunning) {
        return;
      }
      const now = Date.now();
      for (const result of results) {
        if (result.isConnectable === false) {
          continue;
        }
        discovered.set(result.id, now);
        scheduleSync(result.id);
      }
      for (const [id, seenAt] of discovered) {
        if (now - seenAt > DISCOVERY_TTL_MS) {
          discovered.delete(id);
        }
      }
      setStatus({ scanning: true, nearbySeen: discovered.size });
    },
    handleScanError
  );
}

async function performStart(): Promise<void> {
  const initialState = useAppStore.getState();
  if (!initialState.profile || initialState.settings.demoMode) {
    setStatus({
      phase: 'idle',
      scanning: false,
      advertising: false,
      nearbySeen: 0,
      error: null,
    });
    return;
  }

  if (Platform.OS === 'web') {
    setStatus({
      phase: 'unsupported',
      scanning: false,
      advertising: false,
      error: 'Nearby discovery needs the HeartWave Android app. Demo mode still works.',
    });
    return;
  }

  setStatus({ phase: 'starting', error: null, scanning: false, advertising: false });

  try {
    const permissions = await BleManager.requestPermissionsAsync({
      scan: true,
      connect: true,
      advertise: true,
    });
    if (!desiredRunning) {
      return;
    }
    if (
      permissions.scan !== 'granted' ||
      permissions.connect !== 'granted' ||
      permissions.advertise !== 'granted'
    ) {
      setStatus({
        phase: 'needs-permission',
        scanning: false,
        advertising: false,
        error: 'Allow Bluetooth access so nearby hearts can find you.',
      });
      return;
    }

    const bluetoothState = BleManager.state;
    if (bluetoothState !== 'poweredOn') {
      setStatus({
        phase: phaseForState(bluetoothState),
        scanning: false,
        advertising: false,
        error:
          bluetoothState === 'unknown' || bluetoothState === 'resetting'
            ? 'Bluetooth is starting. Tap retry in a moment.'
            : describeError(
                new BleError(
                  bluetoothState === 'poweredOff'
                    ? BleErrorCode.BLUETOOTH_POWERED_OFF
                    : bluetoothState === 'unauthorized'
                      ? BleErrorCode.BLUETOOTH_UNAUTHORIZED
                      : BleErrorCode.BLUETOOTH_UNSUPPORTED,
                  'Bluetooth is not ready'
                )
              ),
      });
      return;
    }

    stateSubscription = BleManager.addStateListener((nextState) => {
      if (!desiredRunning) {
        return;
      }
      if (nextState !== 'poweredOn') {
        radioNeedsRestart = true;
        setStatus({
          phase: phaseForState(nextState),
          scanning: false,
          advertising: false,
          error:
            nextState === 'unknown' || nextState === 'resetting'
              ? 'Bluetooth is restarting. Tap retry in a moment.'
              : null,
        });
        return;
      }

      if (radioNeedsRestart) {
        // The OS tears down the scan, advertisement, and GATT server when the
        // adapter cycles. Rebuild them instead of showing a healthy status for
        // radio work that no longer exists.
        radioNeedsRestart = false;
        void restartBle();
        return;
      }
      setStatus({ phase: 'active', error: null });
    });

    const gattServer = await BleManager.openGattServer([
      {
        uuid: LOVE_SERVICE_UUID,
        characteristics: [
          {
            uuid: IDENTITY_UUID,
            properties: ['read'],
            permissions: ['readable'],
          },
          {
            uuid: INBOX_UUID,
            properties: ['write', 'writeWithoutResponse'],
            permissions: ['writeable'],
          },
          {
            uuid: PROFILE_UUID,
            properties: ['notify'],
            permissions: [],
          },
        ],
      },
    ]);
    if (!desiredRunning) {
      await gattServer.close().catch(() => undefined);
      return;
    }
    server = gattServer;
    registerGattServer(gattServer);

    const runningAdvertisement = await BleManager.startAdvertising(
      {
        // Only the HeartWave service UUID is advertised. A localName would make
        // Android broadcast the phone's own Bluetooth name, which is a privacy leak.
        serviceUUIDs: [LOVE_SERVICE_UUID],
      },
      {
        connectable: true,
        android: {
          mode: 'balanced',
          txPower: 'medium',
        },
      }
    );
    if (!desiredRunning) {
      await runningAdvertisement.stop().catch(() => undefined);
      return;
    }
    advertisement = runningAdvertisement;

    startScanning();
    lastSyncEpoch = useAppStore.getState().syncEpoch;
    storeSubscription = useAppStore.subscribe((next) => {
      if (next.syncEpoch !== lastSyncEpoch) {
        lastSyncEpoch = next.syncEpoch;
        syncNow();
      }
    });

    setStatus({
      phase: 'active',
      scanning: true,
      advertising: true,
      error: null,
    });
    radioRunning = true;
    ensureBackgroundService();
  } catch (error) {
    if (desiredRunning) {
      setStatus({
        phase: 'error',
        scanning: false,
        advertising: false,
        error: describeError(error),
      });
    }
    await cleanupResources();
  }
}

async function cleanupResources(): Promise<void> {
  radioRunning = false;
  // The keep-alive service is tied to pocket mode, not to one radio session:
  // stopBle() also runs during a Bluetooth adapter restart (restartBle), and
  // Android 12+ would refuse to start the service again from the background.
  // It is stopped by setPocketMode(false) instead.
  scan?.stop();
  scan = null;
  stateSubscription?.remove();
  stateSubscription = null;
  storeSubscription?.();
  storeSubscription = null;

  const currentAdvertisement = advertisement;
  advertisement = null;
  if (currentAdvertisement) {
    await currentAdvertisement.stop().catch(() => undefined);
  }

  const currentServer = server;
  server = null;
  if (currentServer) {
    await currentServer.close().catch(() => undefined);
  }

  const peripherals = Array.from(activePeripherals.values());
  activePeripherals.clear();
  await Promise.all(
    peripherals.map((peripheral) =>
      peripheral.state === 'connected'
        ? peripheral.disconnect().catch(() => undefined)
        : Promise.resolve()
    )
  );

  discovered.clear();
  syncQueue.length = 0;
  inFlight.clear();
  lastAttempt.clear();
  failedAttempts.clear();
  knownCentrals.clear();
  profileSendQueues.clear();
  inboundMessageLimiter.reset();
  profileRequestLimiter.reset();
  identityReadLimiter.reset();
  radioNeedsRestart = false;
}

export type NearbyPermissionState = 'granted' | 'missing' | 'blocked' | 'unsupported';

function summarizeBlePermissions(permissions: BlePermissions): NearbyPermissionState {
  if (
    permissions.scan === 'granted' &&
    permissions.connect === 'granted' &&
    permissions.advertise === 'granted'
  ) {
    return 'granted';
  }
  // If the OS will not show the prompt again, the person has to use Settings.
  return permissions.canAskAgain ? 'missing' : 'blocked';
}

/** Reads the BLE permission state without showing a prompt. */
export async function getNearbyPermissionState(): Promise<NearbyPermissionState> {
  if (Platform.OS === 'web') {
    return 'unsupported';
  }
  try {
    return summarizeBlePermissions(await BleManager.getPermissionsAsync());
  } catch {
    return 'blocked';
  }
}

/** Asks for Bluetooth scan/connect/advertise permission from a user action. */
export async function requestNearbyPermissions(): Promise<NearbyPermissionState> {
  if (Platform.OS === 'web') {
    return 'unsupported';
  }
  try {
    return summarizeBlePermissions(
      await BleManager.requestPermissionsAsync({
        scan: true,
        connect: true,
        advertise: true,
      })
    );
  } catch {
    return 'blocked';
  }
}

export function startBle(): Promise<void> {
  if (useAppStore.getState().settings.discoveryPaused) {
    desiredRunning = false;
    return Promise.resolve();
  }
  desiredRunning = true;
  if (startTask) {
    return startTask;
  }
  // The lifecycle hook calls this on every app-state change; re-running the
  // setup while the radio work is up would open a second scan and GATT server.
  if (radioRunning) {
    // But do use the moment the app is back in front to start the keep-alive
    // service if Android refused the start while the app was in the background.
    ensureBackgroundService();
    return Promise.resolve();
  }
  startTask = performStart().finally(() => {
    startTask = null;
  });
  return startTask;
}

export async function stopBle(): Promise<void> {
  desiredRunning = false;
  await cleanupResources();
  // A start can begin while cleanup is awaited (app returning to the
  // foreground); do not overwrite that newer status with "idle".
  if (!desiredRunning) {
    setStatus({
      phase: 'idle',
      scanning: false,
      advertising: false,
      nearbySeen: 0,
      error: null,
    });
  }
}

export async function restartBle(): Promise<void> {
  if (useAppStore.getState().settings.discoveryPaused) {
    return;
  }
  await stopBle();
  await delay(250);
  await startBle();
}

/** Forces an immediate resync after a like or profile change. */
export function syncNow(): void {
  if (!desiredRunning) {
    return;
  }
  for (const peripheralId of discovered.keys()) {
    lastAttempt.delete(peripheralId);
    failedAttempts.delete(peripheralId);
    scheduleSync(peripheralId, true);
  }
}
