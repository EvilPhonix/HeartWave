export type UserId = string;

export interface UserProfile {
  userId: string;
  displayName: string;
  photoBase64: string | null;
  photoMime: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface PeerProfile {
  userId: string;
  displayName: string;
  photoBase64: string | null;
  photoMime: string | null;
  updatedAt: number;
}

export interface PeerRecord {
  userId: string;
  alias: string;
  displayName: string | null;
  photoBase64: string | null;
  photoMime: string | null;
  profileUpdatedAt: number;
  profileComplete: boolean;
  firstSeenAt: number;
  lastSeenAt: number;
  rssi: number | null;
}

export interface OutgoingLike {
  userId: UserId;
  alias: string;
  createdAt: number;
  updatedAt: number;
}

export interface IncomingLike {
  userId: UserId;
  alias: string;
  active: boolean;
  firstSeenAt: number;
  lastSeenAt: number;
  updatedAt: number;
  lastAlarmAt?: number;
}

export interface AlarmItem {
  id: string;
  peerId: UserId;
  alias: string;
  mutual: boolean;
  reason: 'proximity' | 'match' | 'demo';
  displayName: string | null;
  photoBase64: string | null;
  photoMime: string | null;
  createdAt: number;
}

export interface AppSettings {
  sound: boolean;
  vibration: boolean;
  demoMode: boolean;
  /** Keep the Bluetooth radio running with the screen off (Android pocket mode). */
  backgroundAlerts: boolean;
}

export type BlePhase =
  | 'idle'
  | 'starting'
  | 'active'
  | 'needs-permission'
  | 'bluetooth-off'
  | 'unsupported'
  | 'error';

export interface BleRuntimeStatus {
  phase: BlePhase;
  scanning: boolean;
  advertising: boolean;
  nearbySeen: number;
  error: string | null;
}

export interface PeerView {
  userId: UserId;
  alias: string;
  displayName: string;
  photoBase64: string | null;
  photoMime: string | null;
  lastSeenAt: number;
  rssi: number | null;
  likedByMe: boolean;
  likesMe: boolean;
  mutual: boolean;
  isDemo: boolean;
  isNearby: boolean;
}

export interface IncomingLikeView {
  userId: UserId;
  alias: string;
  displayName: string | null;
  photoBase64: string | null;
  photoMime: string | null;
  lastSeenAt: number;
  mutual: boolean;
  likedByMe: boolean;
  isDemo: boolean;
}
