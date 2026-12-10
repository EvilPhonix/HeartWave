import type { IncomingLike, OutgoingLike, PeerRecord } from './types';

/** A peer remains "nearby" in the UI until this long after their last BLE sync. */
export const NEARBY_WINDOW_MS = 75_000;

/** A like rings again only after the person has been out of range for this long. */
export const RE_ENTRY_GAP_MS = 75_000;

/** Never ring twice for the same person faster than this. */
export const MIN_ALARM_GAP_MS = 20_000;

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
