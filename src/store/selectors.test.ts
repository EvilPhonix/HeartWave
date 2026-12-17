import { describe, expect, it } from 'vitest';

import type { IncomingLike, OutgoingLike, PeerRecord, UserProfile } from '@/core/types';
import type { AppState } from '@/store/appStore';
import {
  getAllIncomingLikeViews,
  getIncomingLikeViews,
  getLiveIncomingCount,
  getNearbyPeerViews,
  getOutgoingLikeViews,
  getUnseenIncomingCount,
} from '@/store/selectors';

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
    photoBase64: 'cGhvdG8=',
    photoMime: 'image/jpeg',
    profileUpdatedAt: 1,
    profileComplete: true,
    firstSeenAt: NOW,
    lastSeenAt: NOW,
    rssi: -50,
    ...overrides,
  };
}

function received(overrides: Partial<IncomingLike> = {}): IncomingLike {
  return {
    userId: 'peer-1',
    alias: 'Heart ABCD',
    active: true,
    firstSeenAt: NOW,
    lastSeenAt: NOW,
    updatedAt: 1,
    ...overrides,
  };
}

function outgoing(): OutgoingLike {
  return { userId: 'peer-1', alias: 'Heart ABCD', createdAt: 1, updatedAt: 1 };
}

function state(overrides: Partial<AppState> = {}): AppState {
  return {
    profile,
    tokenSecret: null,
    blocked: {},
    likes: {},
    received: {},
    peers: {},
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
    ble: { phase: 'active', scanning: true, advertising: true, nearbySeen: 1, error: null },
    activeAlarm: null,
    ringSignal: 0,
    syncEpoch: 0,
    ...overrides,
  } as unknown as AppState;
}

describe('incoming like privacy', () => {
  it('hides the name and photo for a one-sided like', () => {
    const view = getIncomingLikeViews(
      state({ peers: { 'peer-1': peer() }, received: { 'peer-1': received() } }),
      NOW
    )[0];
    expect(view).toMatchObject({
      mutual: false,
      displayName: null,
      photoBase64: null,
      photoMime: null,
      alias: 'Heart ABCD',
    });
  });

  it('reveals the name and photo once the like is mutual', () => {
    const view = getIncomingLikeViews(
      state({
        peers: { 'peer-1': peer() },
        received: { 'peer-1': received() },
        likes: { 'peer-1': outgoing() },
      }),
      NOW
    )[0];
    expect(view).toMatchObject({
      mutual: true,
      displayName: 'Mina Park',
      photoBase64: 'cGhvdG8=',
      photoMime: 'image/jpeg',
    });
  });

  it('drops likes that fell out of the live window', () => {
    expect(
      getIncomingLikeViews(
        state({ received: { 'peer-1': received({ lastSeenAt: NOW - 80_000 }) } }),
        NOW
      )
    ).toHaveLength(0);
    expect(getLiveIncomingCount(state({ received: { 'peer-1': received() } }), NOW)).toBe(1);
  });

  it('keeps demo likes live regardless of timestamps', () => {
    const demo = received({ userId: 'demo-mina', lastSeenAt: 0 });
    const view = getIncomingLikeViews(
      state({
        settings: {
          sound: true,
          vibration: true,
          demoMode: true,
          backgroundAlerts: false,
          mode: 'crush',
          discoveryPaused: false,
          quietHoursEnabled: true,
          quietStart: 23 * 60,
          quietEnd: 7 * 60,
        },
        received: { 'demo-mina': demo },
      }),
      NOW
    );
    expect(view).toHaveLength(1);
  });

  it('exposes every stored like on the manage screen', () => {
    const stale = received({ lastSeenAt: 0 });
    expect(getAllIncomingLikeViews(state({ received: { 'peer-1': stale } }), NOW)).toHaveLength(
      1
    );
  });
});

describe('nearby peers', () => {
  it('is mutual only when both sides liked each other', () => {
    const views = getNearbyPeerViews(
      state({
        peers: { 'peer-1': peer() },
        received: { 'peer-1': received() },
        likes: { 'peer-1': outgoing() },
      }),
      NOW
    );
    expect(views[0]).toMatchObject({ likedByMe: true, likesMe: true, mutual: true });
  });

  it('excludes the local user and stale peers', () => {
    const views = getNearbyPeerViews(
      state({
        peers: {
          me: peer({ userId: 'me' }),
          stale: peer({ userId: 'stale', lastSeenAt: NOW - 90_000 }),
          fresh: peer({ userId: 'fresh' }),
        },
      }),
      NOW
    );
    expect(views.map((view) => view.userId)).toEqual(['fresh']);
  });
});

describe('outgoing likes', () => {
  it('reports nearby and mutual status for the likes screen', () => {
    const views = getOutgoingLikeViews(
      state({
        peers: { 'peer-1': peer() },
        received: { 'peer-1': received() },
        likes: { 'peer-1': outgoing() },
      }),
      NOW
    );
    expect(views[0]).toMatchObject({ mutual: true, nearby: true });
  });
});

describe('blocked people', () => {
  it('are hidden from every selector and count even if stale records remain', () => {
    const blocked = {
      'peer-1': { userId: 'peer-1', alias: 'Heart ABCD', blockedAt: 1 },
    };
    const snapshot = state({
      blocked,
      peers: {
        'peer-1': peer(),
        'peer-2': peer({ userId: 'peer-2', alias: 'Heart WXYZ' }),
      },
      received: {
        'peer-1': received(),
        'peer-2': received({ userId: 'peer-2', alias: 'Heart WXYZ' }),
      },
      likes: {
        'peer-1': outgoing(),
        'peer-2': { ...outgoing(), userId: 'peer-2' },
      },
      admirersSeenAt: NOW - 10_000,
    });

    expect(getNearbyPeerViews(snapshot, NOW).map((view) => view.userId)).toEqual(['peer-2']);
    expect(getIncomingLikeViews(snapshot, NOW).map((view) => view.userId)).toEqual([
      'peer-2',
    ]);
    expect(getAllIncomingLikeViews(snapshot, NOW).map((view) => view.userId)).toEqual([
      'peer-2',
    ]);
    expect(getOutgoingLikeViews(snapshot, NOW).map((view) => view.like.userId)).toEqual([
      'peer-2',
    ]);
    expect(getLiveIncomingCount(snapshot, NOW)).toBe(1);
    expect(getUnseenIncomingCount(snapshot)).toBe(1);
  });
});

describe('unseen likes', () => {
  it('counts likes that arrived after the Admirers tab was last opened', () => {
    const fresh = received({ userId: 'fresh', firstSeenAt: NOW, lastSeenAt: NOW });
    const old = received({ userId: 'old', firstSeenAt: NOW - 50_000, lastSeenAt: NOW });
    const gone = received({ userId: 'gone', active: false, firstSeenAt: NOW, lastSeenAt: NOW });

    expect(
      getUnseenIncomingCount(
        state({
          received: { fresh, old, gone },
          admirersSeenAt: NOW - 10_000,
        })
      )
    ).toBe(1);
    expect(
      getUnseenIncomingCount(
        state({
          received: { fresh, old, gone },
          admirersSeenAt: NOW,
        })
      )
    ).toBe(0);
  });
});
