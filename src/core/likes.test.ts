import { describe, expect, it } from 'vitest';

import {
  MIN_ALARM_GAP_MS,
  RE_ENTRY_GAP_MS,
  isMutual,
  isPeerNearby,
  shouldRing,
} from '@/core/likes';
import type { IncomingLike, OutgoingLike } from '@/core/types';

const like: OutgoingLike = {
  userId: 'peer-1',
  alias: 'Heart ABCD',
  createdAt: 1,
  updatedAt: 1,
};

function incoming(overrides: Partial<IncomingLike> = {}): IncomingLike {
  return {
    userId: 'peer-1',
    alias: 'Heart ABCD',
    active: true,
    firstSeenAt: 1,
    lastSeenAt: 1,
    updatedAt: 1,
    ...overrides,
  };
}

describe('mutual likes', () => {
  it('needs both an outgoing and an incoming like', () => {
    expect(isMutual('peer-1', { 'peer-1': like }, {})).toBe(false);
    expect(isMutual('peer-1', {}, { 'peer-1': incoming() })).toBe(false);
    expect(isMutual('peer-1', { 'peer-1': like }, { 'peer-1': incoming() })).toBe(true);
  });

  it('ignores an inactive incoming like', () => {
    expect(
      isMutual('peer-1', { 'peer-1': like }, { 'peer-1': incoming({ active: false }) })
    ).toBe(false);
  });
});

describe('nearby window', () => {
  it('expires a peer after the window', () => {
    expect(isPeerNearby({ lastSeenAt: 1_000 }, 1_000 + 74_000)).toBe(true);
    expect(isPeerNearby({ lastSeenAt: 1_000 }, 1_000 + 75_001)).toBe(false);
  });
});

describe('ring policy', () => {
  it('rings the first time a like is seen', () => {
    expect(shouldRing(undefined, 10_000)).toBe(true);
    expect(shouldRing(incoming({ active: false }), 10_000)).toBe(true);
  });

  it('does not ring again while the person stays nearby', () => {
    const previous = incoming({ lastSeenAt: 10_000, lastAlarmAt: 10_000 });
    expect(shouldRing(previous, 10_000 + 30_000)).toBe(false);
  });

  it('respects the minimum gap even after a re-entry', () => {
    const previous = incoming({
      lastSeenAt: 10_000,
      lastAlarmAt: 10_000 + RE_ENTRY_GAP_MS,
    });
    expect(
      shouldRing(previous, 10_000 + RE_ENTRY_GAP_MS + MIN_ALARM_GAP_MS - 1)
    ).toBe(false);
  });

  it('rings again after the person left and came back', () => {
    const previous = incoming({
      lastSeenAt: 10_000,
      lastAlarmAt: 10_000,
    });
    expect(shouldRing(previous, 10_000 + RE_ENTRY_GAP_MS)).toBe(true);
  });
});
