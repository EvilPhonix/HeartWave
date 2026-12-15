import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { IncomingLike, PeerRecord, UserProfile } from '@/core/types';
import { useAppStore } from '@/store/appStore';

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async () => null,
    setItem: async () => undefined,
    removeItem: async () => undefined,
  },
}));

vi.mock('expo-crypto', () => ({
  randomUUID: () => 'me',
}));

const NOW = 1_000_000;

const profile: UserProfile = {
  userId: 'me',
  displayName: 'Me',
  photoBase64: null,
  photoMime: null,
  createdAt: 1,
  updatedAt: 1,
};

function peer(overrides: Partial<PeerRecord> = {}): PeerRecord {
  return {
    userId: 'peer-1',
    alias: 'Heart ABCD',
    displayName: 'Mina Park',
    photoBase64: null,
    photoMime: null,
    profileUpdatedAt: 1,
    profileComplete: true,
    firstSeenAt: NOW - 200_000,
    lastSeenAt: NOW - 90_000,
    rssi: -50,
    ...overrides,
  };
}

function received(overrides: Partial<IncomingLike> = {}): IncomingLike {
  return {
    userId: 'peer-1',
    alias: 'Heart ABCD',
    active: true,
    firstSeenAt: NOW - 200_000,
    lastSeenAt: NOW - 90_000,
    updatedAt: 1,
    lastAlarmAt: NOW - 90_000,
    ...overrides,
  };
}

function seePeer(seenAt: number): void {
  useAppStore.getState().receivePeer({
    userId: 'peer-1',
    alias: 'Heart ABCD',
    displayName: 'Mina Park',
    photoBase64: null,
    photoMime: null,
    profileUpdatedAt: 1,
    lastSeenAt: seenAt,
    rssi: -50,
    profileComplete: true,
  });
}

function receiveLike(seenAt: number): void {
  useAppStore.getState().receiveLike({
    senderId: 'peer-1',
    senderAlias: 'Heart ABCD',
    active: true,
    updatedAt: seenAt,
    seenAt,
  });
}

beforeEach(() => {
  vi.spyOn(Date, 'now').mockReturnValue(NOW);
  useAppStore.setState({
    profile,
    likes: {},
    received: {},
    peers: {},
    settings: { sound: true, vibration: true, demoMode: false, backgroundAlerts: false },
    activeAlarm: null,
    ringSignal: 0,
    syncEpoch: 0,
  });
});

describe('incoming alarms', () => {
  it('rings again after an admirer left and returned', () => {
    useAppStore.setState({
      peers: { 'peer-1': peer() },
      received: { 'peer-1': received() },
    });

    // Seeing the peer must not refresh the like's proximity window before the
    // ring decision, or the 90s absence would be mistaken for continuous contact.
    seePeer(NOW);
    expect(useAppStore.getState().received['peer-1'].lastSeenAt).toBe(NOW - 90_000);

    receiveLike(NOW);
    expect(useAppStore.getState().activeAlarm).toMatchObject({
      peerId: 'peer-1',
      reason: 'proximity',
      mutual: false,
    });
  });

  it('stays quiet while the admirer remains nearby', () => {
    useAppStore.setState({
      peers: { 'peer-1': peer() },
      received: {
        'peer-1': received({ lastSeenAt: NOW - 10_000, lastAlarmAt: NOW - 30_000 }),
      },
    });

    seePeer(NOW);
    receiveLike(NOW);
    expect(useAppStore.getState().activeAlarm).toBeNull();
  });

  it('rings on the first like and keeps the identity private', () => {
    useAppStore.setState({ peers: { 'peer-1': peer() } });

    receiveLike(NOW);
    expect(useAppStore.getState().activeAlarm).toMatchObject({
      peerId: 'peer-1',
      reason: 'proximity',
      mutual: false,
      displayName: null,
      photoBase64: null,
    });
  });

  it('bumps the ring signal once per like that rings', () => {
    useAppStore.setState({ peers: { 'peer-1': peer() } });

    receiveLike(NOW);
    expect(useAppStore.getState().ringSignal).toBe(1);

    // Still nearby and inside the 75-second re-entry gap: no second ring.
    receiveLike(NOW + 1_000);
    expect(useAppStore.getState().ringSignal).toBe(1);
  });
});
