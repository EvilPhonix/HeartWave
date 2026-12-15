import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { demoIncomingLikes, demoOutgoingLikes, demoPeerRecords } from '@/core/demo';
import { aliasFor, isDemoId } from '@/core/ids';
import { shouldRing } from '@/core/likes';
import type {
  AlarmItem,
  AppSettings,
  BleRuntimeStatus,
  IncomingLike,
  OutgoingLike,
  PeerRecord,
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
  displayName: string;
  photoBase64: string | null;
  photoMime: string | null;
  profileUpdatedAt: number;
  lastSeenAt: number;
  rssi: number | null;
  profileComplete: boolean;
}

interface ReceiveLikeInput {
  senderId: string;
  senderAlias: string;
  active: boolean;
  updatedAt: number;
  seenAt: number;
}

export interface AppState {
  profile: UserProfile | null;
  likes: Record<string, OutgoingLike>;
  received: Record<string, IncomingLike>;
  peers: Record<string, PeerRecord>;
  settings: AppSettings;
  ble: BleRuntimeStatus;
  activeAlarm: AlarmItem | null;
  alarmQueue: AlarmItem[];
  syncEpoch: number;

  createProfile: (input: ProfileInput) => void;
  updateProfile: (input: ProfileInput) => void;
  resetProfile: () => void;
  toggleLike: (peerId: string, alias?: string) => void;
  removeLike: (peerId: string) => void;
  receivePeer: (peer: ReceivePeerInput) => void;
  receiveLike: (input: ReceiveLikeInput) => void;
  dismissAlarm: () => void;
  simulateRing: (peerId?: string) => void;
  setSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
  setDemoMode: (enabled: boolean) => void;
  setBleStatus: (status: Partial<BleRuntimeStatus>) => void;
}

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

function enqueueAlarm(state: Pick<AppState, 'activeAlarm' | 'alarmQueue'>, item: AlarmItem) {
  if (state.activeAlarm) {
    return { alarmQueue: [...state.alarmQueue, item] };
  }
  return { activeAlarm: item };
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

function withoutDemo<T extends Record<string, unknown>>(record: T): T {
  return Object.fromEntries(
    Object.entries(record).filter(([key]) => !isDemoId(key))
  ) as T;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      profile: null,
      likes: {},
      received: {},
      peers: {},
      settings: {
        sound: true,
        vibration: true,
        demoMode: false,
        // On by default: without the background service the phone stops
        // advertising the moment the app is closed, so nobody can find or ring it.
        backgroundAlerts: true,
      },
      ble: initialBleStatus,
      activeAlarm: null,
      alarmQueue: [],
      syncEpoch: 0,

      createProfile: (input) => {
        const trimmedName = input.displayName.trim();
        if (!trimmedName) {
          return;
        }
        set((state) => ({
          profile: createUserProfile({ ...input, displayName: trimmedName }),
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
          likes: {},
          received: {},
          peers: {},
          settings: { ...state.settings, demoMode: false },
          activeAlarm: null,
          alarmQueue: [],
          ble: initialBleStatus,
          syncEpoch: state.syncEpoch + 1,
        }));
      },

      toggleLike: (peerId, alias) => {
        const state = get();
        if (!state.profile || peerId === state.profile.userId) {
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
          },
        };
        set({ likes, syncEpoch: state.syncEpoch + 1 });

        if (state.received[peerId]?.active) {
          const nextState = get();
          set((current) => ({
            ...enqueueAlarm(current, buildAlarm(nextState, peerId, alias ?? peer?.alias ?? '', 'match', now)),
          }));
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

      receivePeer: (input) => {
        const state = get();
        if (!state.profile || input.userId === state.profile.userId) {
          return;
        }

        const previous = state.peers[input.userId];
        const profileIsNewer = !previous || input.profileUpdatedAt >= previous.profileUpdatedAt;
        const applyProfile = input.profileComplete && profileIsNewer;
        const displayName =
          input.displayName || previous?.displayName || aliasFor(input.userId);

        const nextPeer: PeerRecord = {
          userId: input.userId,
          alias: input.alias || previous?.alias || aliasFor(input.userId),
          displayName,
          photoBase64: applyProfile
            ? input.photoBase64
            : previous?.photoBase64 ?? input.photoBase64,
          photoMime: applyProfile
            ? input.photoMime
            : previous?.photoMime ?? input.photoMime,
          profileUpdatedAt: applyProfile
            ? input.profileUpdatedAt
            : previous?.profileUpdatedAt ?? input.profileUpdatedAt,
          profileComplete: applyProfile ? true : previous?.profileComplete ?? false,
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
        if (!state.profile || input.senderId === state.profile.userId) {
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
          const alarmState = {
            ...current,
            received: { ...current.received, [input.senderId]: nextLike },
          };
          return {
            received: alarmState.received,
            ...(shouldAlarm
              ? enqueueAlarm(
                  current,
                  buildAlarm(alarmState, input.senderId, alias, 'proximity', input.seenAt)
                )
              : {}),
          };
        });
      },

      dismissAlarm: () => {
        const state = get();
        if (state.alarmQueue.length === 0) {
          set({ activeAlarm: null });
          return;
        }
        const [next, ...rest] = state.alarmQueue;
        set({ activeAlarm: next, alarmQueue: rest });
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
          ...enqueueAlarm(
            current,
            buildAlarm(current, peerId, alias, 'demo', now)
          ),
        }));
      },

      setSetting: (key, value) => {
        set((state) => ({
          settings: { ...state.settings, [key]: value },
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
            alarmQueue: [],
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
      name: 'lovealarm-store-v1',
      storage: createJSONStorage(() => AsyncStorage),
      version: 2,
      migrate: (persisted, version) => {
        const state = persisted as Partial<AppState> | undefined;
        if (version < 2 && state?.settings) {
          // Older builds defaulted pocket mode to off, which left the phone
          // invisible whenever the app was closed. Turn it on once; the Settings
          // toggle still lets the person opt out again.
          return {
            ...state,
            settings: { ...state.settings, backgroundAlerts: true },
          } as AppState;
        }
        return (state ?? {}) as AppState;
      },
      partialize: (state) => ({
        profile: state.profile,
        likes: state.likes,
        received: state.received,
        peers: state.peers,
        settings: state.settings,
      }),
    }
  )
);
