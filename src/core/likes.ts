import type { IncomingLike, OutgoingLike, PeerRecord, QuietHoursRange } from './types';

/** A peer remains "nearby" in the UI until this long after their last BLE sync. */
export const NEARBY_WINDOW_MS = 75_000;

/** A like rings again only after the person has been out of range for this long. */
export const RE_ENTRY_GAP_MS = 75_000;

/** Never ring twice for the same person faster than this. */
export const MIN_ALARM_GAP_MS = 20_000;

/** Default quiet-hours window: 11:00 PM through 7:00 AM, local time. */
export const DEFAULT_QUIET_START_MINUTES = 23 * 60;
export const DEFAULT_QUIET_END_MINUTES = 7 * 60;
export const MINUTES_PER_DAY = 24 * 60;

export function isMutual(
  peerId: string,
  likes: Record<string, OutgoingLike>,
  received: Record<string, IncomingLike>
): boolean {
  return Boolean(likes[peerId]) && Boolean(received[peerId]?.active);
}

export function isPeerNearby(
  peer: Pick<PeerRecord, 'lastSeenAt'>,
  now: number,
  windowMs = NEARBY_WINDOW_MS
): boolean {
  return now - peer.lastSeenAt <= windowMs;
}

export function shouldRing(
  previous: IncomingLike | undefined,
  now: number,
  reEntryGapMs = RE_ENTRY_GAP_MS,
  minAlarmGapMs = MIN_ALARM_GAP_MS
): boolean {
  if (!previous || !previous.active) {
    return true;
  }
  if (previous.lastAlarmAt && now - previous.lastAlarmAt < minAlarmGapMs) {
    return false;
  }
  return now - previous.lastSeenAt >= reEntryGapMs;
}

export function liveIncomingLikes(
  received: Record<string, IncomingLike>,
  now: number,
  windowMs = NEARBY_WINDOW_MS
): IncomingLike[] {
  return Object.values(received)
    .filter((like) => like.active && now - like.lastSeenAt <= windowMs)
    .sort((a, b) => b.lastSeenAt - a.lastSeenAt);
}

export function mutualPeerIds(
  likes: Record<string, OutgoingLike>,
  received: Record<string, IncomingLike>
): string[] {
  return Object.keys(likes).filter((peerId) => isMutual(peerId, likes, received));
}

/** Clamp a minute value to one local day (0 through 1439). */
export function normalizeMinuteOfDay(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return ((Math.round(value) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

/** Local clock minute (0 through 1439) for an epoch timestamp. */
export function minuteOfDay(timestamp: number): number {
  const date = new Date(timestamp);
  return date.getHours() * 60 + date.getMinutes();
}

/**
 * Whether a local minute falls inside quiet hours. Windows that cross midnight
 * (such as 23:00 to 07:00) are supported; equal start and end mean "off".
 */
export function isQuietHoursAtMinute(minute: number, start: number, end: number): boolean {
  const current = normalizeMinuteOfDay(minute);
  const from = normalizeMinuteOfDay(start);
  const until = normalizeMinuteOfDay(end);
  if (from === until) {
    return false;
  }
  if (from < until) {
    return current >= from && current < until;
  }
  return current >= from || current < until;
}

/** Fresh-install quiet-hours window (enabled by default). */
export function defaultQuietRange(): QuietHoursRange {
  return {
    quietHoursEnabled: true,
    quietStart: DEFAULT_QUIET_START_MINUTES,
    quietEnd: DEFAULT_QUIET_END_MINUTES,
  };
}

/** Ring-policy check: true when sound and vibration should stay silent now. */
export function isQuietHours(timestamp: number, range: QuietHoursRange): boolean {
  return (
    range.quietHoursEnabled &&
    isQuietHoursAtMinute(minuteOfDay(timestamp), range.quietStart, range.quietEnd)
  );
}

export function stepMinuteOfDay(minute: number, delta: number): number {
  return normalizeMinuteOfDay(minute + delta);
}

/** Formats minutes after midnight as a compact 12-hour clock label. */
export function formatMinuteOfDay(minute: number): string {
  const value = normalizeMinuteOfDay(minute);
  const hours24 = Math.floor(value / 60);
  const minutes = value % 60;
  const suffix = hours24 < 12 ? 'AM' : 'PM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${minutes.toString().padStart(2, '0')} ${suffix}`;
}
