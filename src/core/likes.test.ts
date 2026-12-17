import { describe, expect, it } from 'vitest';

import {
  MIN_ALARM_GAP_MS,
  RE_ENTRY_GAP_MS,
  defaultQuietRange,
  formatMinuteOfDay,
  isMutual,
  isPeerNearby,
  isQuietHours,
  isQuietHoursAtMinute,
  shouldRing,
  stepMinuteOfDay,
} from '@/core/likes';
import type { IncomingLike, OutgoingLike, QuietHoursRange } from '@/core/types';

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

describe('quiet hours ring policy', () => {
  const quiet: QuietHoursRange = {
    quietHoursEnabled: true,
    quietStart: 23 * 60,
    quietEnd: 7 * 60,
  };

  function at(hour: number, minute = 0): number {
    return new Date(2026, 0, 15, hour, minute, 0, 0).getTime();
  }

  it('defaults to 11:00 PM through 7:00 AM', () => {
    expect(defaultQuietRange()).toEqual({
      quietHoursEnabled: true,
      quietStart: 1380,
      quietEnd: 420,
    });
  });

  it('treats a window crossing midnight as quiet at both ends', () => {
    expect(isQuietHoursAtMinute(22 * 60 + 59, 23 * 60, 7 * 60)).toBe(false);
    expect(isQuietHoursAtMinute(23 * 60, 23 * 60, 7 * 60)).toBe(true);
    expect(isQuietHoursAtMinute(0, 23 * 60, 7 * 60)).toBe(true);
    expect(isQuietHoursAtMinute(6 * 60 + 59, 23 * 60, 7 * 60)).toBe(true);
    expect(isQuietHoursAtMinute(7 * 60, 23 * 60, 7 * 60)).toBe(false);
  });

  it('supports daytime windows and treats equal bounds as off', () => {
    expect(isQuietHoursAtMinute(13 * 60, 12 * 60, 14 * 60)).toBe(true);
    expect(isQuietHoursAtMinute(15 * 60, 12 * 60, 14 * 60)).toBe(false);
    expect(isQuietHoursAtMinute(13 * 60, 12 * 60, 12 * 60)).toBe(false);
  });

  it('stays silent by timestamp only while enabled', () => {
    expect(isQuietHours(at(23, 30), quiet)).toBe(true);
    expect(isQuietHours(at(6, 59), quiet)).toBe(true);
    expect(isQuietHours(at(7, 0), quiet)).toBe(false);
    expect(isQuietHours(at(12, 0), quiet)).toBe(false);
    expect(isQuietHours(at(23, 30), { ...quiet, quietHoursEnabled: false })).toBe(false);
  });

  it('formats and steps minutes around the clock', () => {
    expect(formatMinuteOfDay(0)).toBe('12:00 AM');
    expect(formatMinuteOfDay(12 * 60)).toBe('12:00 PM');
    expect(formatMinuteOfDay(23 * 60)).toBe('11:00 PM');
    expect(formatMinuteOfDay(7 * 60 + 30)).toBe('7:30 AM');
    expect(stepMinuteOfDay(23 * 60, 60)).toBe(0);
    expect(stepMinuteOfDay(0, -30)).toBe(1410);
  });
});
