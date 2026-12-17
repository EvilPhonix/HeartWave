import { isDemoId } from '@/core/ids';
import { isMutual, isPeerNearby } from '@/core/likes';
import type {
  IncomingLike,
  IncomingLikeView,
  OutgoingLike,
  PeerRecord,
  PeerView,
} from '@/core/types';
import type { AppState } from '@/store/appStore';

function peerIsLive(state: Pick<AppState, 'settings'>, peer: PeerRecord, now: number): boolean {
  return state.settings.demoMode && isDemoId(peer.userId)
    ? true
    : isPeerNearby(peer, now);
}

function likeIsLive(
  state: Pick<AppState, 'settings'>,
  like: IncomingLike,
  now: number
): boolean {
  return state.settings.demoMode && isDemoId(like.userId)
    ? true
    : now - like.lastSeenAt <= 75_000;
}

export function getNearbyPeerViews(state: AppState, now: number): PeerView[] {
  return Object.values(state.peers)
    .filter((peer) => peer.userId !== state.profile?.userId)
    .filter((peer) => !state.blocked[peer.userId])
    .filter((peer) => peerIsLive(state, peer, now))
    .map((peer) => {
      const likedByMe = Boolean(state.likes[peer.userId]);
      const likesMe = Boolean(state.received[peer.userId]?.active);
      return {
        userId: peer.userId,
        alias: peer.alias,
        displayName: peer.displayName ?? peer.alias,
        photoBase64: peer.profileComplete ? peer.photoBase64 : null,
        photoMime: peer.photoMime,
        lastSeenAt: peer.lastSeenAt,
        rssi: peer.rssi,
        likedByMe,
        likesMe,
        mutual: likedByMe && likesMe,
        isDemo: isDemoId(peer.userId),
        isNearby: peerIsLive(state, peer, now),
      };
    })
    .sort((a, b) => (b.rssi ?? -100) - (a.rssi ?? -100) || b.lastSeenAt - a.lastSeenAt);
}

export function getIncomingLikeViews(state: AppState, now: number): IncomingLikeView[] {
  return Object.values(state.received)
    .filter((like) => like.active && !state.blocked[like.userId])
    .filter((like) => likeIsLive(state, like, now))
    .map((like) => {
      const mutual = isMutual(like.userId, state.likes, state.received);
      const peer = state.peers[like.userId];
      return {
        userId: like.userId,
        alias: like.alias || peer?.alias || 'Nearby heart',
        displayName: mutual ? peer?.displayName ?? null : null,
        photoBase64: mutual ? peer?.photoBase64 ?? null : null,
        photoMime: mutual ? peer?.photoMime ?? null : null,
        firstSeenAt: like.firstSeenAt,
        lastSeenAt: like.lastSeenAt,
        mutual,
        likedByMe: Boolean(state.likes[like.userId]),
        isDemo: isDemoId(like.userId),
      };
    })
    .sort(
      (a, b) =>
        Number(b.mutual) - Number(a.mutual) ||
        b.lastSeenAt - a.lastSeenAt ||
        a.alias.localeCompare(b.alias)
    );
}

export function getAllIncomingLikeViews(state: AppState, now: number): IncomingLikeView[] {
  return Object.values(state.received)
    .filter((like) => like.active && !state.blocked[like.userId])
    .map((like) => {
      const mutual = isMutual(like.userId, state.likes, state.received);
      const peer = state.peers[like.userId];
      return {
        userId: like.userId,
        alias: like.alias || peer?.alias || 'Nearby heart',
        displayName: mutual ? peer?.displayName ?? null : null,
        photoBase64: mutual ? peer?.photoBase64 ?? null : null,
        photoMime: mutual ? peer?.photoMime ?? null : null,
        firstSeenAt: like.firstSeenAt,
        lastSeenAt: like.lastSeenAt,
        mutual,
        likedByMe: Boolean(state.likes[like.userId]),
        isDemo: isDemoId(like.userId),
      };
    })
    .sort(
      (a, b) =>
        Number(b.mutual) - Number(a.mutual) ||
        b.lastSeenAt - a.lastSeenAt ||
        a.alias.localeCompare(b.alias)
    );
}

export interface OutgoingLikeView {
  like: OutgoingLike;
  peer: PeerRecord | undefined;
  mutual: boolean;
  nearby: boolean;
}

export function getOutgoingLikeViews(state: AppState, now: number): OutgoingLikeView[] {
  return Object.values(state.likes)
    .filter((like) => !state.blocked[like.userId])
    .map((like) => {
      const peer = state.peers[like.userId];
      return {
        like,
        peer,
        mutual: isMutual(like.userId, state.likes, state.received),
        nearby: peer ? peerIsLive(state, peer, now) : false,
      };
    })
    .sort((a, b) => b.like.updatedAt - a.like.updatedAt);
}

export function getLiveIncomingCount(state: AppState, now: number): number {
  return Object.values(state.received).filter(
    (like) => like.active && !state.blocked[like.userId] && likeIsLive(state, like, now)
  ).length;
}

/**
 * Counts active likes that arrived after the Admirers tab was last opened,
 * regardless of whether the admirer is still nearby.
 */
export function getUnseenIncomingCount(
  state: Pick<AppState, 'received' | 'admirersSeenAt' | 'blocked'>
): number {
  return Object.values(state.received).filter(
    (like) =>
      like.active &&
      !state.blocked[like.userId] &&
      like.firstSeenAt > state.admirersSeenAt
  ).length;
}
