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
  card?: boolean;
}

export type ProfileScope = 'card' | 'full';

export interface PeerRecord {
  userId: string;
  alias: string;
  displayName: string | null;
  photoBase64: string | null;
  photoMime: string | null;
  profileUpdatedAt: number;
  profileComplete: boolean;
  /** Whether the cached profile is the full one or an Open-mode discovery card. */
  profileScope?: ProfileScope;
  firstSeenAt: number;
  lastSeenAt: number;
  rssi: number | null;
}

export interface BlockedPeer {
  userId: UserId;
  alias: string;
  blockedAt: number;
}

export interface OutgoingLike {
  userId: UserId;
  alias: string;
  createdAt: number;
  updatedAt: number;
  /** How this crush was added: discovered nearby, or entered by HeartWave code. */
  source?: 'nearby' | 'code';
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

export type DiscoveryMode = 'crush' | 'open';

export interface ConsentState {
  privacyAcceptedAt: number | null;
  ageConfirmedAt: number | null;
}

export interface AppSettings {
  sound: boolean;
  vibration: boolean;
  demoMode: boolean;
  /** Keep the Bluetooth radio running with the screen off (Android pocket mode). */
  backgroundAlerts: boolean;
  /** How HeartWave introduces you to nearby phones. Crush is private by default. */
  mode: DiscoveryMode;
  /** Quick pause: stop scanning and advertising without erasing anything. */
  discoveryPaused: boolean;
  /** Mute alarm sound and heartbeat vibration during quiet hours. */
  quietHoursEnabled: boolean;
  /** Minutes after midnight when quiet hours begin (default 23:00). */
  quietStart: number;
  /** Minutes after midnight when quiet hours end (default 07:00). */
  quietEnd: number;
}

export type QuietHoursRange = Pick<
  AppSettings,
  'quietHoursEnabled' | 'quietStart' | 'quietEnd'
>;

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
  firstSeenAt: number;
  lastSeenAt: number;
  mutual: boolean;
  likedByMe: boolean;
  isDemo: boolean;
}
