import {
  BleError,
  BleErrorCode,
  BleManager,
  normalizeUUID,
  type Advertisement,
  type BleState,
  type GattServer,
  type Peripheral,
  type ScanSession,
  type Subscription,
} from 'expo-ble-kit';
import { Platform } from 'react-native';

import { aliasFor } from '@/core/ids';
import {
  MAX_PROFILE_BYTES,
  PROFILE_CHUNK_PAYLOAD,
  ProfileReassembler,
  buildProfileFrames,
  encodeWireMessage,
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
import type { BlePhase, BleRuntimeStatus } from '@/core/types';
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
/** Retry interval for the pocket-mode anchor, so a failed link is not hammered. */
const POCKET_RETRY_MS = 15_000;
/** An advertisement this fresh is safe to connect to; older ids may have rotated. */
const POCKET_FRESH_MS = 5_000;
const POCKET_RECONNECT = {
  // ~60 s of retries (2+4+8+16+30). Android rotates BLE addresses, so a link
  // that stays down this long is usually a new address; the scan has to find it
  // again and the anchor is replaced instead of retrying a dead address forever.
  maxAttempts: 5,
  initialDelayMs: 2_000,
  maxDelayMs: 30_000,
} as const;

interface CentralState {
  senderId: string;
  senderAlias: string;
  chunkSize: number;
  lastSeenAt: number;
}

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
 * Pocket mode keeps one connection open with `keepAliveInBackground`, which is
 * what makes Android run a foreground service and stop the OS from freezing the
 * scan while the screen is off. Off unless the person turns it on in Settings.
 */
let pocketMode = false;
let pocketPeripheral: Peripheral | null = null;
let pocketPeripheralId: string | null = null;
let pocketListener: Subscription | null = null;
let pocketPendingId: string | null = null;
let lastPocketAttempt = 0;

/** Peripheral id -> when its advertisement was last seen. */
const discovered = new Map<string, number>();
const activePeripherals = new Map<string, Peripheral>();
const lastAttempt = new Map<string, number>();
const failedAttempts = new Set<string>();
const syncQueue: string[] = [];
const inFlight = new Set<string>();
const knownCentrals = new Map<string, CentralState>();
const profileSendQueues = new Map<string, Promise<void>>();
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

      let payload = makeProfilePayload(profile, profile.photoBase64, profile.photoMime);
      if (payload.length > MAX_PROFILE_BYTES) {
        payload = makeTextOnlyProfilePayload(profile);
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
  if (!profile || message.senderId === profile.userId) {
    return;
  }

  if (message.type === 'hello') {
    knownCentrals.set(centralId, {
      senderId: message.senderId,
      senderAlias: message.senderAlias,
      chunkSize: message.chunkSize,
      lastSeenAt: Date.now(),
    });
    state.receivePeer({
      userId: message.senderId,
      alias: message.senderAlias,
      displayName: message.senderName,
      photoBase64: null,
      photoMime: null,
      profileUpdatedAt: message.profileVersion,
      lastSeenAt: Date.now(),
      rssi: null,
      profileComplete: false,
    });
    return;
  }

  if (message.type === 'like') {
    if (message.targetId !== profile.userId) {
      return;
    }
    state.receiveLike({
      senderId: message.senderId,
      senderAlias: message.senderAlias,
      active: message.active,
      updatedAt: message.at,
      seenAt: Date.now(),
    });
    return;
  }

  if (message.type === 'profile_request') {
    const current = knownCentrals.get(centralId);
    knownCentrals.set(centralId, {
      senderId: message.senderId,
      senderAlias: message.senderAlias,
      chunkSize: current?.chunkSize ?? PROFILE_CHUNK_PAYLOAD,
      lastSeenAt: Date.now(),
    });
    await sendProfileTo(centralId);
  }
}

function registerGattServer(gattServer: GattServer): void {
  gattServer.onReadRequest(({ characteristic, centralId }) => {
    if (characteristic !== IDENTITY_UUID) {
      throw new BleError(BleErrorCode.READ_NOT_PERMITTED, 'This attribute is not readable');
    }

    const state = useAppStore.getState();
    const profile = state.profile;
    if (!profile) {
      throw new BleError(BleErrorCode.READ_NOT_PERMITTED, 'No profile is available');
    }

    // Tailor the answer to the reader: only reveal whether we like them, not
    // everyone we have ever liked. The hello write is processed before the
    // read, so the central is normally known by now.
    const reader = knownCentrals.get(centralId);
    const likesYou = reader ? Boolean(state.likes[reader.senderId]) : false;
    return makeIdentityResponse(profile, aliasFor(profile.userId), likesYou);
  });

  gattServer.onWriteRequest(async ({ characteristic, value, centralId }) => {
    if (characteristic !== INBOX_UUID) {
      throw new BleError(BleErrorCode.WRITE_NOT_PERMITTED, 'This attribute is not writable');
    }

    const message = parseWireMessage(value);
    if (!message) {
      throw new BleError(BleErrorCode.INVALID_ARGUMENT, 'Malformed nearby message');
    }

    await handleWireMessage(centralId, message);
  });
}

function releasePocketAnchor(): void {
  const peripheral = pocketPeripheral;
  const anchorId = pocketPeripheralId;
  pocketPeripheral = null;
  pocketPeripheralId = null;
  pocketPendingId = null;
  pocketListener?.remove();
  pocketListener = null;
  if (anchorId) {
    activePeripherals.delete(anchorId);
  }
  if (peripheral && peripheral.state !== 'disconnected') {
    void peripheral.disconnect().catch(() => undefined);
  }
}

/**
 * Connects to one discovered peer and holds that link open. The connection
 * itself is not special; it exists so Android keeps a `connectedDevice`
 * foreground service (and therefore this process and its scan) alive.
 */
async function ensurePocketAnchor(): Promise<void> {
  if (
    !pocketMode ||
    pocketPeripheralId ||
    pocketPendingId ||
    !desiredRunning ||
    Platform.OS !== 'android'
  ) {
    return;
  }
  const now = Date.now();
  if (now - lastPocketAttempt < POCKET_RETRY_MS) {
    return;
  }
  // Only anchor to a peer that advertised in the last few seconds. A stale id
  // (Android rotates BLE addresses) would otherwise be retried until it expires.
  const candidate = Array.from(discovered.entries()).find(
    ([id, seenAt]) =>
      now - seenAt < POCKET_FRESH_MS && !inFlight.has(id) && !activePeripherals.has(id)
  )?.[0];
  if (!candidate) {
    return;
  }

  lastPocketAttempt = now;
  pocketPendingId = candidate;
  const peripheral = BleManager.getPeripheral(candidate);
  try {
    BleManager.android.setForegroundServiceNotification({
      title: 'LoveAlarm is listening',
      text: 'Watching for nearby hearts while the screen is off.',
      channelName: 'Background listening',
      smallIcon: 'notification_icon',
    });
    await peripheral.connect({
      timeoutMs: CONNECT_TIMEOUT_MS,
      autoDiscover: true,
      keepAliveInBackground: true,
      reconnect: POCKET_RECONNECT,
      android: { requestMtu: 517, autoConnect: false },
    });

    if (!pocketMode || !desiredRunning) {
      pocketPendingId = null;
      await peripheral.disconnect().catch(() => undefined);
      return;
    }

    pocketPeripheral = peripheral;
    pocketPeripheralId = candidate;
    pocketPendingId = null;
    pocketListener = peripheral.addConnectionStateListener((state) => {
      if (state === 'disconnected' && pocketPeripheralId === candidate) {
        pocketPeripheral = null;
        pocketPeripheralId = null;
        pocketListener?.remove();
        pocketListener = null;
        lastPocketAttempt = 0;
        void ensurePocketAnchor();
      }
    });
  } catch (error) {
    pocketPendingId = null;
    if (__DEV__) {
      console.warn(`[LoveAlarm] pocket anchor failed: ${String(error)}`);
    }
  }
}

/**
 * Turns the always-on listening anchor on or off. The lifecycle hook keeps this
 * in sync with the `backgroundAlerts` setting; it is a no-op off Android.
 */
export function setPocketMode(enabled: boolean): void {
  if (pocketMode === enabled) {
    return;
  }
  pocketMode = enabled;
  if (!enabled) {
    releasePocketAnchor();
    return;
  }
  lastPocketAttempt = 0;
  void ensurePocketAnchor();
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
          console.warn(`[LoveAlarm] sync ${id} failed: ${bleError.code} ${bleError.message}`);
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

  useAppStore.getState().receivePeer({
    userId: peerProfile.userId,
    alias: peerIdentity.alias,
    displayName: peerProfile.displayName,
    photoBase64: peerProfile.photoBase64,
    photoMime: peerProfile.photoMime,
    profileUpdatedAt: peerProfile.updatedAt,
    lastSeenAt: Date.now(),
    rssi,
    profileComplete: true,
  });
  return true;
}

async function syncPeer(peripheralId: string): Promise<void> {
  const state = useAppStore.getState();
  if (!desiredRunning || !state.profile || state.settings.demoMode) {
    return;
  }

  const peripheral = BleManager.getPeripheral(peripheralId);
  // A pending anchor owns the connect; the anchor itself syncs once it is up.
  if (peripheralId === pocketPendingId) {
    return;
  }
  if (peripheralId === pocketPeripheralId && peripheral.state === 'reconnecting') {
    return;
  }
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
    const introAlias = aliasFor(introProfile.userId);
    const now = Date.now();

    // Say hello before reading: the peer's read handler then knows who is
    // asking and can answer with a targeted "likesYou" instead of a list of
    // everyone it has liked.
    await peripheral.write(
      LOVE_SERVICE_UUID,
      INBOX_UUID,
      encodeWireMessage({
        v: 1,
        type: 'hello',
        senderId: introProfile.userId,
        senderAlias: introAlias,
        senderName: introProfile.displayName,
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
    if (!current.profile || peerIdentity.userId === current.profile.userId) {
      return;
    }

    const knownPeer = current.peers[peerIdentity.userId];
    const needsProfile =
      !knownPeer ||
      !knownPeer.profileComplete ||
      knownPeer.profileUpdatedAt !== peerIdentity.profileVersion;

    current.receivePeer({
      userId: peerIdentity.userId,
      alias: peerIdentity.alias,
      displayName: peerIdentity.displayName,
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

    if (needsProfile) {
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
    // write can never hide a mutual like.
    await peripheral.write(
      LOVE_SERVICE_UUID,
      INBOX_UUID,
      encodeWireMessage({
        v: 1,
        type: 'like',
        senderId: latestProfile.userId,
        senderAlias: introAlias,
        targetId: peerIdentity.userId,
        active: Boolean(latest.likes[peerIdentity.userId]),
        at: Date.now(),
      })
    );

    if (subscription) {
      await peripheral.write(
        LOVE_SERVICE_UUID,
        INBOX_UUID,
        encodeWireMessage({
          v: 1,
          type: 'profile_request',
          senderId: latestProfile.userId,
          senderAlias: introAlias,
          at: Date.now(),
        })
      );
      await Promise.race([profileReceived, delay(PROFILE_WAIT_MS)]);
    }
  } finally {
    subscription?.remove();
    activePeripherals.delete(peripheralId);
    // The pocket anchor must survive the sync that used it, otherwise the
    // foreground service stops as soon as the first sync finishes.
    if (peripheral.state === 'connected' && pocketPeripheralId !== peripheralId) {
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
      if (pocketMode) {
        void ensurePocketAnchor();
      }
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
      error: 'Nearby discovery needs the LoveAlarm Android app. Demo mode still works.',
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
        localName: 'LoveAlarm',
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
  releasePocketAnchor();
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
  radioNeedsRestart = false;
}

export function startBle(): Promise<void> {
  desiredRunning = true;
  if (startTask) {
    return startTask;
  }
  // The lifecycle hook calls this on every app-state change; re-running the
  // setup while the radio work is up would open a second scan and GATT server.
  if (radioRunning) {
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
