import { aliasFor } from './ids';
import type { IncomingLike, OutgoingLike, PeerRecord } from './types';

export interface DemoPeerDefinition {
  userId: string;
  displayName: string;
  rssi: number;
}

export const DEMO_PEERS: DemoPeerDefinition[] = [
  { userId: 'demo-mina', displayName: 'Mina Park', rssi: -44 },
  { userId: 'demo-jae', displayName: 'Jae Lee', rssi: -58 },
  { userId: 'demo-sora', displayName: 'Sora Kim', rssi: -66 },
  { userId: 'demo-alex', displayName: 'Alex Rivera', rssi: -72 },
  { userId: 'demo-yuna', displayName: 'Yuna Choi', rssi: -81 },
];

export function demoPeerRecords(now: number): Record<string, PeerRecord> {
  return Object.fromEntries(
    DEMO_PEERS.map((peer) => [
      peer.userId,
      {
        userId: peer.userId,
        alias: aliasFor(peer.userId),
        displayName: peer.displayName,
        photoBase64: null,
        photoMime: null,
        profileUpdatedAt: now,
        profileComplete: true,
        firstSeenAt: now,
        lastSeenAt: now,
        rssi: peer.rssi,
      } satisfies PeerRecord,
    ])
  );
}

export function demoIncomingLikes(now: number): Record<string, IncomingLike> {
  return {
    'demo-mina': {
      userId: 'demo-mina',
      alias: aliasFor('demo-mina'),
      active: true,
      firstSeenAt: now,
      lastSeenAt: now,
      updatedAt: now,
    },
    'demo-jae': {
      userId: 'demo-jae',
      alias: aliasFor('demo-jae'),
      active: true,
      firstSeenAt: now,
      lastSeenAt: now,
      updatedAt: now,
    },
  };
}

export function demoOutgoingLikes(now: number): Record<string, OutgoingLike> {
  return {
    'demo-mina': {
      userId: 'demo-mina',
      alias: aliasFor('demo-mina'),
      createdAt: now,
      updatedAt: now,
    },
    'demo-alex': {
      userId: 'demo-alex',
      alias: aliasFor('demo-alex'),
      createdAt: now,
      updatedAt: now,
    },
  };
}

export function demoPeer(userId: string): DemoPeerDefinition | undefined {
  return DEMO_PEERS.find((peer) => peer.userId === userId);
}
