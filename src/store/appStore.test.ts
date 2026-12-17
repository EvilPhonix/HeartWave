import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { IncomingLike, PeerRecord, UserProfile } from '@/core/types';
import { useAppStore } from '@/store/appStore';
import { getUnseenIncomingCount } from '@/store/selectors';

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async () => null,
    setItem: async () => undefined,
    removeItem: async () => undefined,
  },
}));

vi.mock('expo-crypto', () => ({
  randomUUID: () => 'me',
  getRandomBytes: (length: number) => new Uint8Array(length).fill(0xab),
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
    tokenSecret: null,
    likes: {},
    received: {},
    peers: {},
    blocked: {},
    settings: {
      sound: true,
      vibration: true,
      demoMode: false,
      backgroundAlerts: false,
      mode: 'crush',
      discoveryPaused: false,
      quietHoursEnabled: true,
      quietStart: 23 * 60,
      quietEnd: 7 * 60,
    },
    consent: { privacyAcceptedAt: null, ageConfirmedAt: null },
    admirersSeenAt: 0,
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

describe('onboarding consent and unseen likes', () => {
  it('records the privacy promise and age gate timestamps', () => {
    useAppStore.getState().acceptPrivacyPromise();
    useAppStore.getState().confirmAge();

    expect(useAppStore.getState().consent).toEqual({
      privacyAcceptedAt: NOW,
      ageConfirmedAt: NOW,
    });
  });

  it('marks a new like unseen until the Admirers tab is opened', () => {
    receiveLike(NOW - 5_000);
    expect(getUnseenIncomingCount(useAppStore.getState())).toBe(1);

    useAppStore.getState().markAdmirersSeen();
    expect(useAppStore.getState().admirersSeenAt).toBe(NOW);
    expect(getUnseenIncomingCount(useAppStore.getState())).toBe(0);

    useAppStore.getState().receiveLike({
      senderId: 'peer-2',
      senderAlias: 'Heart EFGH',
      active: true,
      updatedAt: NOW + 1,
      seenAt: NOW + 1,
    });
    expect(getUnseenIncomingCount(useAppStore.getState())).toBe(1);
  });

  it('erases consent and returns the mode, pause, and quiet hours to defaults', () => {
    useAppStore.getState().acceptPrivacyPromise();
    useAppStore.getState().confirmAge();
    useAppStore.getState().setSetting('mode', 'open');
    useAppStore.getState().setSetting('sound', false);
    useAppStore.getState().setSetting('discoveryPaused', true);
    useAppStore.getState().setSetting('quietHoursEnabled', false);
    useAppStore.getState().setSetting('quietStart', 60);
    useAppStore.getState().setSetting('quietEnd', 300);
    useAppStore.getState().markAdmirersSeen();

    useAppStore.getState().resetProfile();

    const state = useAppStore.getState();
    expect(state.profile).toBeNull();
    expect(state.consent).toEqual({ privacyAcceptedAt: null, ageConfirmedAt: null });
    expect(state.settings.mode).toBe('crush');
    expect(state.settings.sound).toBe(false);
    expect(state.settings.discoveryPaused).toBe(false);
    expect(state.settings.quietHoursEnabled).toBe(true);
    expect(state.settings.quietStart).toBe(23 * 60);
    expect(state.settings.quietEnd).toBe(7 * 60);
    expect(state.admirersSeenAt).toBe(0);
  });
});

describe('adding a crush by HeartWave code', () => {
  const friendId = '123e4567-e89b-12d3-a456-426614174000';

  it('adds a code-sourced outgoing like with a stable alias', () => {
    expect(useAppStore.getState().addCrushByCode(friendId)).toBe('added');
    const like = useAppStore.getState().likes[friendId];
    expect(like).toMatchObject({ userId: friendId, source: 'code' });
    expect(like.alias).toBeTruthy();
  });

  it('rejects duplicates, your own id, and empty ids', () => {
    useAppStore.setState({ profile: { ...profile, userId: friendId } });
    expect(useAppStore.getState().addCrushByCode('  ')).toBe('invalid');
    expect(useAppStore.getState().addCrushByCode(friendId.toUpperCase())).toBe('self');

    useAppStore.setState({ profile });
    expect(useAppStore.getState().addCrushByCode(friendId)).toBe('added');
    expect(useAppStore.getState().addCrushByCode(friendId)).toBe('exists');
  });

  it('rings as a match when that person already likes you', () => {
    useAppStore.setState({
      peers: { [friendId]: peer({ userId: friendId, alias: 'Heart ABCD' }) },
      received: { [friendId]: received({ userId: friendId }) },
    });

    expect(useAppStore.getState().addCrushByCode(friendId)).toBe('added');
    expect(useAppStore.getState().activeAlarm).toMatchObject({
      peerId: friendId,
      mutual: true,
      reason: 'match',
    });
  });

  it('clears a block when the person is explicitly added again by code', () => {
    useAppStore.getState().blockPeer(friendId, 'Heart ABCD');
    expect(useAppStore.getState().blocked[friendId]).toMatchObject({
      userId: friendId,
      alias: 'Heart ABCD',
    });

    expect(useAppStore.getState().addCrushByCode(friendId)).toBe('added');
    expect(useAppStore.getState().blocked[friendId]).toBeUndefined();
    expect(useAppStore.getState().likes[friendId]).toBeTruthy();
  });
});

describe('blocking people', () => {
  const blockedAt = NOW;

  it('removes their likes, match, peer record, and active alarm', () => {
    useAppStore.setState({
      peers: { 'peer-1': peer() },
      received: { 'peer-1': received() },
      likes: { 'peer-1': { userId: 'peer-1', alias: 'Heart ABCD', createdAt: 1, updatedAt: 1 } },
      activeAlarm: {
        id: 'alarm-1',
        peerId: 'peer-1',
        alias: 'Heart ABCD',
        mutual: true,
        reason: 'match',
        displayName: 'Mina Park',
        photoBase64: null,
        photoMime: null,
        createdAt: NOW,
      },
      syncEpoch: 4,
    });

    useAppStore.getState().blockPeer('peer-1', 'Mina Park');

    const state = useAppStore.getState();
    expect(state.blocked['peer-1']).toEqual({
      userId: 'peer-1',
      alias: 'Mina Park',
      blockedAt,
    });
    expect(state.peers['peer-1']).toBeUndefined();
    expect(state.received['peer-1']).toBeUndefined();
    expect(state.likes['peer-1']).toBeUndefined();
    expect(state.activeAlarm).toBeNull();
    expect(state.syncEpoch).toBe(5);
  });

  it('ignores later likes, peer sightings, and like taps from a blocked person', () => {
    useAppStore.getState().blockPeer('peer-1', 'Heart ABCD');
    useAppStore.getState().receiveLike({
      senderId: 'peer-1',
      senderAlias: 'Heart ABCD',
      active: true,
      updatedAt: NOW,
      seenAt: NOW,
    });
    seePeer(NOW);
    useAppStore.getState().toggleLike('peer-1', 'Heart ABCD');

    const state = useAppStore.getState();
    expect(state.received['peer-1']).toBeUndefined();
    expect(state.peers['peer-1']).toBeUndefined();
    expect(state.likes['peer-1']).toBeUndefined();
    expect(state.activeAlarm).toBeNull();
  });

  it('unblocks and accepts likes again', () => {
    useAppStore.getState().blockPeer('peer-1', 'Heart ABCD');
    const before = useAppStore.getState().syncEpoch;
    useAppStore.getState().unblockPeer('peer-1');

    expect(useAppStore.getState().blocked['peer-1']).toBeUndefined();
    expect(useAppStore.getState().syncEpoch).toBe(before + 1);

    receiveLike(NOW);
    expect(useAppStore.getState().received['peer-1']).toBeTruthy();
  });

  it('does not block yourself and ignores unknown unblocks', () => {
    const before = useAppStore.getState().syncEpoch;
    useAppStore.getState().blockPeer('me');
    useAppStore.getState().unblockPeer('never-blocked');
    expect(useAppStore.getState().blocked).toEqual({});
    expect(useAppStore.getState().syncEpoch).toBe(before);
  });

  it('erases the block list when local data is reset', () => {
    useAppStore.getState().blockPeer('peer-1', 'Heart ABCD');
    useAppStore.setState({ tokenSecret: 'ab'.repeat(32) });
    useAppStore.getState().resetProfile();
    expect(useAppStore.getState().blocked).toEqual({});
    expect(useAppStore.getState().tokenSecret).toBeNull();
  });
});

describe('per-install rotating token secret', () => {
  it('creates one random 256-bit secret and reuses it', () => {
    const first = useAppStore.getState().ensureTokenSecret();
    expect(first).toBe('ab'.repeat(32));
    expect(useAppStore.getState().tokenSecret).toBe(first);
    expect(useAppStore.getState().ensureTokenSecret()).toBe(first);
  });

  it('is created alongside a new profile and regenerated on reset', () => {
    useAppStore.getState().resetProfile();
    expect(useAppStore.getState().tokenSecret).toBeNull();

    useAppStore.getState().createProfile({
      displayName: 'Me',
      photoBase64: null,
      photoMime: null,
    });
    expect(useAppStore.getState().profile?.userId).toBe('me');
    expect(useAppStore.getState().tokenSecret).toBe('ab'.repeat(32));
  });

  it('repairs a corrupted stored secret instead of sending it', () => {
    useAppStore.setState({ tokenSecret: 'not-hex' });
    const secret = useAppStore.getState().ensureTokenSecret();
    expect(secret).toBe('ab'.repeat(32));
    expect(useAppStore.getState().tokenSecret).toBe(secret);
  });
});
