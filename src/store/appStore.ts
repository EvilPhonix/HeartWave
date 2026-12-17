import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { demoIncomingLikes, demoOutgoingLikes, demoPeerRecords } from '@/core/demo';
import { aliasFor, isDemoId } from '@/core/ids';
import {
  DEFAULT_QUIET_END_MINUTES,
  DEFAULT_QUIET_START_MINUTES,
  normalizeMinuteOfDay,
  shouldRing,
} from '@/core/likes';
import { randomSecretHex } from '@/core/tokens';
import type {
  AlarmItem,
  AppSettings,
  BleRuntimeStatus,
  BlockedPeer,
  ConsentState,
  IncomingLike,
  OutgoingLike,
  PeerRecord,
  ProfileScope,
  UserProfile,
} from '@/core/types';

interface ProfileInput {
  displayName: string;
  photoBase64: string | null;
  photoMime: string | null;
}

interface ReceivePeerInput {
  userId: string;
  alias: string;
  displayName: string | null;
  photoBase64: string | null;
  photoMime: string | null;
  profileUpdatedAt: number;
  lastSeenAt: number;
  rssi: number | null;
  profileComplete: boolean;
  profileScope?: ProfileScope;
}

interface ReceiveLikeInput {
  senderId: string;
  senderAlias: string;
  active: boolean;
  updatedAt: number;
  seenAt: number;
}

export type AddCrushResult = 'added' | 'exists' | 'self' | 'invalid';

export interface AppState {
  profile: UserProfile | null;
  /** Per-install HMAC key for rotating BLE tokens. Never sent to peers. */
  tokenSecret: string | null;
  likes: Record<string, OutgoingLike>;
  received: Record<string, IncomingLike>;
  peers: Record<string, PeerRecord>;
  /** People this phone ignores over BLE and hides from matches. */
  blocked: Record<string, BlockedPeer>;
  settings: AppSettings;
  /** Onboarding acknowledgements: privacy promise and 18+ age gate. */
  consent: ConsentState;
  /**
   * When the Admirers tab was last opened. Likes first seen after this timestamp
   * are "unseen" and show a coral dot on the tab until it is opened again.
   */
  admirersSeenAt: number;
  ble: BleRuntimeStatus;
  activeAlarm: AlarmItem | null;
  /**
   * Increments once for every like that should ring. The ringer watches this
   * instead of `activeAlarm`, so two likes in a row are two rings even though
   * only the latest alarm is kept.
   */
  ringSignal: number;
  syncEpoch: number;

  createProfile: (input: ProfileInput) => void;
  updateProfile: (input: ProfileInput) => void;
  resetProfile: () => void;
  acceptPrivacyPromise: () => void;
  confirmAge: () => void;
  markAdmirersSeen: () => void;
  toggleLike: (peerId: string, alias?: string) => void;
  removeLike: (peerId: string) => void;
  addCrushByCode: (userId: string) => AddCrushResult;
  blockPeer: (userId: string, alias?: string) => void;
  unblockPeer: (userId: string) => void;
  ensureTokenSecret: () => string;
  receivePeer: (peer: ReceivePeerInput) => void;
  receiveLike: (input: ReceiveLikeInput) => void;
  dismissAlarm: () => void;
  simulateRing: (peerId?: string) => void;
  setSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
  setDemoMode: (enabled: boolean) => void;
  setBleStatus: (status: Partial<BleRuntimeStatus>) => void;
}

const initialConsent: ConsentState = {
  privacyAcceptedAt: null,
  ageConfirmedAt: null,
};

const initialBleStatus: BleRuntimeStatus = {
  phase: 'idle',
  scanning: false,
  advertising: false,
  nearbySeen: 0,
  error: null,
};

function makeAlarmId(): string {
  return `alarm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function ringAlarm(state: Pick<AppState, 'ringSignal'>, item: AlarmItem) {
  return { activeAlarm: item, ringSignal: state.ringSignal + 1 };
}

function buildAlarm(
  state: Pick<AppState, 'likes' | 'received' | 'peers'>,
  peerId: string,
  alias: string,
  reason: AlarmItem['reason'],
  createdAt: number
): AlarmItem {
  const mutual = Boolean(state.likes[peerId]) && Boolean(state.received[peerId]?.active);
  const peer = state.peers[peerId];
  return {
    id: makeAlarmId(),
    peerId,
    alias: peer?.alias ?? alias,
    mutual,
    reason,
    displayName: mutual ? peer?.displayName ?? null : null,
    photoBase64: mutual ? peer?.photoBase64 ?? null : null,
    photoMime: mutual ? peer?.photoMime ?? null : null,
    createdAt,
  };
}

function createUserProfile(input: ProfileInput): UserProfile {
  const now = Date.now();
  const userId = Crypto.randomUUID();
  return {
    userId,
    displayName: input.displayName.trim(),
    photoBase64: input.photoBase64,
    photoMime: input.photoBase64 ? input.photoMime ?? 'image/jpeg' : null,
    createdAt: now,
    updatedAt: now,
  };
}

const SECRET_PATTERN = /^[0-9a-f]{64}$/;

function validSecret(value: unknown): string | null {
  return typeof value === 'string' && SECRET_PATTERN.test(value) ? value : null;
}

function withoutDemo<T extends Record<string, unknown>>(record: T): T {
  return Object.fromEntries(
    Object.entries(record).filter(([key]) => !isDemoId(key))
  ) as T;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      profile: null,
      tokenSecret: null,
      likes: {},
      received: {},
      peers: {},
      blocked: {},
      settings: {
        sound: true,
        vibration: true,
        demoMode: false,
        // On by default: without the background service the phone stops
        // advertising the moment the app is closed, so nobody can find or ring it.
        backgroundAlerts: true,
        mode: 'crush',
        discoveryPaused: false,
        quietHoursEnabled: true,
        quietStart: DEFAULT_QUIET_START_MINUTES,
        quietEnd: DEFAULT_QUIET_END_MINUTES,
      },
      consent: initialConsent,
      admirersSeenAt: 0,
      ble: initialBleStatus,
      activeAlarm: null,
      ringSignal: 0,
      syncEpoch: 0,

      createProfile: (input) => {
        const trimmedName = input.displayName.trim();
        if (!trimmedName) {
          return;
        }
        set((state) => ({
          profile: createUserProfile({ ...input, displayName: trimmedName }),
          tokenSecret: randomSecretHex(32),
          syncEpoch: state.syncEpoch + 1,
        }));
      },

      updateProfile: (input) => {
        const state = get();
        if (!state.profile) {
          return;
        }
        const trimmedName = input.displayName.trim();
        if (!trimmedName) {
          return;
        }
        const now = Date.now();
        set({
          profile: {
            ...state.profile,
            displayName: trimmedName,
            photoBase64: input.photoBase64,
            photoMime: input.photoBase64 ? input.photoMime ?? 'image/jpeg' : null,
            updatedAt: now,
          },
          syncEpoch: state.syncEpoch + 1,
        });
      },

      resetProfile: () => {
        set((state) => ({
          profile: null,
          tokenSecret: null,
          likes: {},
          received: {},
          peers: {},
          blocked: {},
          settings: {
            ...state.settings,
            demoMode: false,
            mode: 'crush',
            discoveryPaused: false,
            quietHoursEnabled: true,
            quietStart: DEFAULT_QUIET_START_MINUTES,
            quietEnd: DEFAULT_QUIET_END_MINUTES,
          },
          consent: initialConsent,
          admirersSeenAt: 0,
          activeAlarm: null,
          ble: initialBleStatus,
          syncEpoch: state.syncEpoch + 1,
        }));
      },

      acceptPrivacyPromise: () => {
        set((state) => ({
          consent: { ...state.consent, privacyAcceptedAt: Date.now() },
        }));
      },

      confirmAge: () => {
        set((state) => ({
          consent: { ...state.consent, ageConfirmedAt: Date.now() },
        }));
      },

      markAdmirersSeen: () => {
        set({ admirersSeenAt: Date.now() });
      },

      toggleLike: (peerId, alias) => {
        const state = get();
        if (!state.profile || peerId === state.profile.userId || state.blocked[peerId]) {
          return;
        }

        if (state.likes[peerId]) {
          const likes = { ...state.likes };
          delete likes[peerId];
          set({ likes, syncEpoch: state.syncEpoch + 1 });
          return;
        }

        const now = Date.now();
        const peer = state.peers[peerId];
        const likes: Record<string, OutgoingLike> = {
          ...state.likes,
          [peerId]: {
            userId: peerId,
            alias: alias ?? peer?.alias ?? aliasFor(peerId),
            createdAt: now,
            updatedAt: now,
            source: 'nearby',
          },
        };
        set({ likes, syncEpoch: state.syncEpoch + 1 });

        if (state.received[peerId]?.active) {
          const nextState = get();
          set((current) =>
            ringAlarm(
              current,
              buildAlarm(nextState, peerId, alias ?? peer?.alias ?? '', 'match', now)
            )
          );
        }
      },

      removeLike: (peerId) => {
        const state = get();
        if (!state.likes[peerId]) {
          return;
        }
        const likes = { ...state.likes };
        delete likes[peerId];
        set({ likes, syncEpoch: state.syncEpoch + 1 });
      },

      addCrushByCode: (userId) => {
        const state = get();
        const normalized = userId.trim().toLowerCase();
        if (!state.profile || !normalized) {
          return 'invalid';
        }
        if (normalized === state.profile.userId.toLowerCase()) {
          return 'self';
        }
        if (state.likes[normalized]) {
          return 'exists';
        }

        const now = Date.now();
        const alias = state.peers[normalized]?.alias ?? aliasFor(normalized);
        const likes: Record<string, OutgoingLike> = {
          ...state.likes,
          [normalized]: {
            userId: normalized,
            alias,
            createdAt: now,
            updatedAt: now,
            source: 'code',
          },
        };

        set((current) => {
          let blocked = current.blocked;
          if (blocked[normalized]) {
            blocked = { ...blocked };
            delete blocked[normalized];
          }
          return {
            likes,
            blocked,
            syncEpoch: current.syncEpoch + 1,
            ...(current.received[normalized]?.active
              ? ringAlarm(
                  current,
                  buildAlarm({ ...current, likes }, normalized, alias, 'match', now)
                )
              : {}),
          };
        });
        return 'added';
      },

      blockPeer: (userId, alias) => {
        const state = get();
        if (!state.profile || !userId || userId === state.profile.userId) {
          return;
        }
        const label =
          alias?.trim() ||
          state.peers[userId]?.displayName ||
          state.received[userId]?.alias ||
          state.likes[userId]?.alias ||
          state.blocked[userId]?.alias ||
          aliasFor(userId);
        const blocked: Record<string, BlockedPeer> = {
          ...state.blocked,
          [userId]: {
            userId,
            alias: label,
            blockedAt: state.blocked[userId]?.blockedAt ?? Date.now(),
          },
        };
        const likes = { ...state.likes };
        delete likes[userId];
        const received = { ...state.received };
        delete received[userId];
        const peers = { ...state.peers };
        delete peers[userId];
        set({
          blocked,
          likes,
          received,
          peers,
          activeAlarm: state.activeAlarm?.peerId === userId ? null : state.activeAlarm,
          syncEpoch: state.syncEpoch + 1,
        });
      },

      unblockPeer: (userId) => {
        const state = get();
        if (!state.blocked[userId]) {
          return;
        }
        const blocked = { ...state.blocked };
        delete blocked[userId];
        set({ blocked, syncEpoch: state.syncEpoch + 1 });
      },

      ensureTokenSecret: () => {
        const state = get();
        const existing = validSecret(state.tokenSecret);
        if (existing && existing === state.tokenSecret) {
          return existing;
        }
        const secret = randomSecretHex(32);
        set({ tokenSecret: secret });
        return secret;
      },

      receivePeer: (input) => {
        const state = get();
        if (
          !state.profile ||
          input.userId === state.profile.userId ||
          state.blocked[input.userId]
        ) {
          return;
        }

        const previous = state.peers[input.userId];
        const incomingScope: ProfileScope =
          input.profileScope ?? (input.profileComplete ? 'full' : 'card');
        let applyProfile = false;
        if (input.profileComplete) {
          if (!previous || !previous.profileComplete) {
            applyProfile = true;
          } else if (input.profileUpdatedAt > previous.profileUpdatedAt) {
            applyProfile = true;
          } else if (input.profileUpdatedAt === previous.profileUpdatedAt) {
            // An Open-mode card and a full profile share a version; upgrade
            // card -> full without letting a later card overwrite a full one.
            applyProfile = incomingScope === 'full' && previous.profileScope !== 'full';
          }
        }

        const alias = input.alias || previous?.alias || aliasFor(input.userId);
        const displayName = applyProfile
          ? input.displayName || previous?.displayName || alias
          : previous?.profileScope === 'full'
            ? previous.displayName || input.displayName || alias
            : input.displayName || previous?.displayName || alias;

        const nextPeer: PeerRecord = {
          userId: input.userId,
          alias,
          displayName,
          photoBase64: applyProfile
            ? input.photoBase64
            : previous?.photoBase64 ?? input.photoBase64,
          photoMime: applyProfile ? input.photoMime : previous?.photoMime ?? input.photoMime,
          profileUpdatedAt: applyProfile
            ? input.profileUpdatedAt
            : previous?.profileUpdatedAt ?? input.profileUpdatedAt,
          profileComplete: applyProfile ? true : previous?.profileComplete ?? false,
          profileScope: applyProfile ? incomingScope : previous?.profileScope,
          firstSeenAt: previous?.firstSeenAt ?? input.lastSeenAt,
          lastSeenAt: Math.max(previous?.lastSeenAt ?? 0, input.lastSeenAt),
          rssi: input.rssi ?? previous?.rssi ?? null,
        };

        // Only a like message refreshes an incoming like's lastSeenAt. Doing it
        // here as well would erase the out-of-range gap before receiveLike runs,
        // so a returning admirer could never ring a second time.
        set((current) => ({
          peers: { ...current.peers, [input.userId]: nextPeer },
        }));
      },

      receiveLike: (input) => {
        const state = get();
        if (
          !state.profile ||
          input.senderId === state.profile.userId ||
          state.blocked[input.senderId]
        ) {
          return;
        }

        const previous = state.received[input.senderId];

        if (!input.active) {
          if (!previous) {
            return;
          }
          const received = { ...state.received };
          delete received[input.senderId];
          set({ received });
          return;
        }

        const shouldAlarm = shouldRing(previous, input.seenAt);
        const alias =
          input.senderAlias || previous?.alias || state.peers[input.senderId]?.alias || aliasFor(input.senderId);
        const nextLike: IncomingLike = {
          userId: input.senderId,
          alias,
          active: true,
          firstSeenAt: previous?.firstSeenAt ?? input.seenAt,
          lastSeenAt: Math.max(previous?.lastSeenAt ?? 0, input.seenAt),
          updatedAt: Math.max(previous?.updatedAt ?? 0, input.updatedAt),
          lastAlarmAt: shouldAlarm ? input.seenAt : previous?.lastAlarmAt,
        };

        set((current) => {
          const received = { ...current.received, [input.senderId]: nextLike };
          return {
            received,
            ...(shouldAlarm
              ? ringAlarm(
                  current,
                  buildAlarm(
                    { ...current, received },
                    input.senderId,
                    alias,
                    'proximity',
                    input.seenAt
                  )
                )
              : {}),
          };
        });
      },

      dismissAlarm: () => {
        set({ activeAlarm: null });
      },

      simulateRing: (peerId = 'demo-jae') => {
        const state = get();
        const peer = state.peers[peerId];
        const alias = peer?.alias ?? aliasFor(peerId);
        const now = Date.now();
        set((current) => ({
          received: current.received[peerId]
            ? {
                ...current.received,
                [peerId]: { ...current.received[peerId], lastAlarmAt: now },
              }
            : current.received,
          ...ringAlarm(current, buildAlarm(current, peerId, alias, 'demo', now)),
        }));
      },

      setSetting: (key, value) => {
        set((state) => ({
          settings: { ...state.settings, [key]: value },
          // Switching Crush/Open changes how peers see this phone; resync now.
          ...(key === 'mode' ? { syncEpoch: state.syncEpoch + 1 } : {}),
        }));
      },

      setDemoMode: (enabled) => {
        const state = get();
        if (state.settings.demoMode === enabled) {
          return;
        }

        if (!enabled) {
          set({
            settings: { ...state.settings, demoMode: false },
            likes: withoutDemo(state.likes),
            received: withoutDemo(state.received),
            peers: withoutDemo(state.peers),
            activeAlarm: null,
            syncEpoch: state.syncEpoch + 1,
          });
          return;
        }

        const now = Date.now();
        set({
          settings: { ...state.settings, demoMode: true },
          peers: { ...state.peers, ...demoPeerRecords(now) },
          received: { ...state.received, ...demoIncomingLikes(now) },
          likes: { ...state.likes, ...demoOutgoingLikes(now) },
          ble: initialBleStatus,
          syncEpoch: state.syncEpoch + 1,
        });
      },

      setBleStatus: (status) => {
        set((state) => ({ ble: { ...state.ble, ...status } }));
      },
    }),
    {
      name: 'heartwave-store-v1',
      storage: createJSONStorage(() => AsyncStorage),
      version: 5,
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as Partial<AppState>;
        const settings = state.settings
          ? {
              ...state.settings,
              // Older builds defaulted pocket mode to off, which left the phone
              // invisible whenever the app was closed. Turn it on once; the
              // Settings toggle still lets the person opt out again.
              ...(version < 2 ? { backgroundAlerts: true } : {}),
              mode: state.settings.mode === 'open' ? 'open' : 'crush',
              discoveryPaused: state.settings.discoveryPaused === true,
              quietHoursEnabled: state.settings.quietHoursEnabled !== false,
              quietStart:
                typeof state.settings.quietStart === 'number' &&
                Number.isFinite(state.settings.quietStart)
                  ? normalizeMinuteOfDay(state.settings.quietStart)
                  : DEFAULT_QUIET_START_MINUTES,
              quietEnd:
                typeof state.settings.quietEnd === 'number' &&
                Number.isFinite(state.settings.quietEnd)
                  ? normalizeMinuteOfDay(state.settings.quietEnd)
                  : DEFAULT_QUIET_END_MINUTES,
            }
          : state.settings;
        // v5 adds the rotating-token secret and block list. Older builds cached
        // names/photos from the open v1 protocol; drop those copies so the
        // privacy gate applies to upgraded installs too.
        const peers =
          state.peers && version < 5
            ? Object.fromEntries(
                Object.entries(state.peers).map(([userId, peer]) => {
                  const alias = peer.alias || aliasFor(userId);
                  return [
                    userId,
                    {
                      ...peer,
                      alias,
                      displayName: alias,
                      photoBase64: null,
                      photoMime: null,
                      profileUpdatedAt: 0,
                      profileComplete: false,
                      profileScope: undefined,
                    },
                  ];
                })
              )
            : state.peers;
        return {
          ...state,
          ...(peers ? { peers } : {}),
          ...(settings ? { settings } : {}),
          tokenSecret: validSecret(state.tokenSecret),
          blocked: state.blocked ?? {},
          consent: state.consent ?? initialConsent,
          admirersSeenAt: state.admirersSeenAt ?? 0,
        } as AppState;
      },
      partialize: (state) => ({
        profile: state.profile,
        tokenSecret: state.tokenSecret,
        likes: state.likes,
        received: state.received,
        peers: state.peers,
        blocked: state.blocked,
        settings: state.settings,
        consent: state.consent,
        admirersSeenAt: state.admirersSeenAt,
      }),
    }
  )
);
