import { useMemo } from 'react';

import type { IncomingLikeView, PeerView } from '@/core/types';
import { useAppStore } from '@/store/appStore';
import {
  getAllIncomingLikeViews,
  getIncomingLikeViews,
  getLiveIncomingCount,
  getNearbyPeerViews,
  getOutgoingLikeViews,
  getUnseenIncomingCount,
  type OutgoingLikeView,
} from '@/store/selectors';

/**
 * Zustand v5 compares selector results with Object.is, so selectors that build
 * fresh arrays must run outside the selector. These hooks subscribe to the
 * store as a whole (a stable reference) and memoize the derived view models.
 */

export function useNearbyPeerViews(now: number): PeerView[] {
  const state = useAppStore((snapshot) => snapshot);
  return useMemo(() => getNearbyPeerViews(state, now), [state, now]);
}

export function useIncomingLikeViews(now: number): IncomingLikeView[] {
  const state = useAppStore((snapshot) => snapshot);
  return useMemo(() => getIncomingLikeViews(state, now), [state, now]);
}

export function useAllIncomingLikeViews(): IncomingLikeView[] {
  const state = useAppStore((snapshot) => snapshot);
  return useMemo(() => getAllIncomingLikeViews(state, 0), [state]);
}

export function useOutgoingLikeViews(now: number): OutgoingLikeView[] {
  const state = useAppStore((snapshot) => snapshot);
  return useMemo(() => getOutgoingLikeViews(state, now), [state, now]);
}

export function useLiveIncomingCount(now: number): number {
  const state = useAppStore((snapshot) => snapshot);
  return useMemo(() => getLiveIncomingCount(state, now), [state, now]);
}

export function useUnseenIncomingCount(): number {
  const state = useAppStore((snapshot) => snapshot);
  return useMemo(() => getUnseenIncomingCount(state), [state]);
}
