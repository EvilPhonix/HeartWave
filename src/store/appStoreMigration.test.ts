import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppStore } from '@/store/appStore';

const storage = vi.hoisted(() => ({ stored: null as string | null }));

vi.mock('expo-crypto', () => ({
  randomUUID: () => 'me',
}));

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (key: string) =>
      key === 'heartwave-store-v1' ? storage.stored : null,
    setItem: async () => undefined,
    removeItem: async () => undefined,
  },
}));

function saved(version: number, state: unknown): void {
  storage.stored = JSON.stringify({ state, version });
}

beforeEach(() => {
  storage.stored = null;
});

describe('persisted settings migration', () => {
  it('turns pocket mode on for v1 installs and adds Phase 3 defaults', async () => {
    // A 1.1.0 install: pocket mode was opt-in, so it is saved as off.
    saved(1, {
      settings: {
        sound: true,
        vibration: true,
        demoMode: false,
        backgroundAlerts: false,
      },
    });

    await useAppStore.persist.rehydrate();

    const state = useAppStore.getState();
    // Without the background service the phone disappears from other phones as
    // soon as the app is closed, so older installs are moved to the new default.
    expect(state.settings.backgroundAlerts).toBe(true);
    expect(state.settings.mode).toBe('crush');
    expect(state.settings.discoveryPaused).toBe(false);
    expect(state.settings.quietHoursEnabled).toBe(true);
    expect(state.settings.quietStart).toBe(23 * 60);
    expect(state.settings.quietEnd).toBe(7 * 60);
    expect(state.consent).toEqual({ privacyAcceptedAt: null, ageConfirmedAt: null });
    expect(state.admirersSeenAt).toBe(0);
  });

  it('keeps a v2 pocket-mode choice and defaults the mode to Crush', async () => {
    saved(2, {
      settings: {
        sound: false,
        vibration: true,
        demoMode: false,
        backgroundAlerts: false,
      },
    });

    await useAppStore.persist.rehydrate();

    const state = useAppStore.getState();
    expect(state.settings.backgroundAlerts).toBe(false);
    expect(state.settings.sound).toBe(false);
    expect(state.settings.mode).toBe('crush');
    expect(state.settings.discoveryPaused).toBe(false);
    expect(state.settings.quietHoursEnabled).toBe(true);
    expect(state.consent).toEqual({ privacyAcceptedAt: null, ageConfirmedAt: null });
    expect(state.admirersSeenAt).toBe(0);
  });

  it('keeps saved Phase 4 pause and quiet-hours settings from v4', async () => {
    saved(4, {
      settings: {
        sound: true,
        vibration: true,
        demoMode: false,
        backgroundAlerts: true,
        mode: 'open',
        discoveryPaused: true,
        quietHoursEnabled: true,
        quietStart: 22 * 60 + 30,
        quietEnd: 6 * 60,
      },
    });

    await useAppStore.persist.rehydrate();

    const state = useAppStore.getState();
    expect(state.settings.mode).toBe('open');
    expect(state.settings.discoveryPaused).toBe(true);
    expect(state.settings.quietHoursEnabled).toBe(true);
    expect(state.settings.quietStart).toBe(22 * 60 + 30);
    expect(state.settings.quietEnd).toBe(6 * 60);
  });

  it('upgrading from v4 drops cached names and photos and adds a block list', async () => {
    saved(4, {
      profile: {
        userId: 'me',
        displayName: 'Me',
        photoBase64: null,
        photoMime: null,
        createdAt: 1,
        updatedAt: 1,
      },
      tokenSecret: 'not-a-valid-secret',
      likes: {
        'peer-1': { userId: 'peer-1', alias: 'Heart ABCD', createdAt: 1, updatedAt: 1 },
      },
      received: {
        'peer-1': {
          userId: 'peer-1',
          alias: 'Heart ABCD',
          active: true,
          firstSeenAt: 1,
          lastSeenAt: 2,
          updatedAt: 1,
        },
      },
      peers: {
        'peer-1': {
          userId: 'peer-1',
          alias: 'Heart ABCD',
          displayName: 'Mina Park',
          photoBase64: 'cGhvdG8=',
          photoMime: 'image/jpeg',
          profileUpdatedAt: 5,
          profileComplete: true,
          firstSeenAt: 1,
          lastSeenAt: 2,
          rssi: -50,
        },
      },
      settings: {
        sound: true,
        vibration: true,
        demoMode: false,
        backgroundAlerts: true,
        mode: 'open',
        discoveryPaused: false,
        quietHoursEnabled: true,
        quietStart: 23 * 60,
        quietEnd: 7 * 60,
      },
    });

    await useAppStore.persist.rehydrate();

    const state = useAppStore.getState();
    expect(state.tokenSecret).toBeNull();
    expect(state.blocked).toEqual({});
    expect(state.likes['peer-1']).toBeTruthy();
    expect(state.received['peer-1']).toBeTruthy();
    expect(state.peers['peer-1']).toMatchObject({
      userId: 'peer-1',
      alias: 'Heart ABCD',
      displayName: 'Heart ABCD',
      photoBase64: null,
      photoMime: null,
      profileUpdatedAt: 0,
      profileComplete: false,
    });
    expect(state.peers['peer-1'].profileScope).toBeUndefined();
  });

  it('keeps a v5 token secret, block list, and unlocked match profile', async () => {
    const secret = 'cd'.repeat(32);
    saved(5, {
      profile: {
        userId: 'me',
        displayName: 'Me',
        photoBase64: null,
        photoMime: null,
        createdAt: 1,
        updatedAt: 1,
      },
      tokenSecret: secret,
      blocked: {
        'peer-2': { userId: 'peer-2', alias: 'Heart WXYZ', blockedAt: 42 },
      },
      peers: {
        'peer-1': {
          userId: 'peer-1',
          alias: 'Heart ABCD',
          displayName: 'Mina Park',
          photoBase64: 'cGhvdG8=',
          photoMime: 'image/jpeg',
          profileUpdatedAt: 5,
          profileComplete: true,
          profileScope: 'full',
          firstSeenAt: 1,
          lastSeenAt: 2,
          rssi: -50,
        },
      },
      settings: {
        sound: true,
        vibration: true,
        demoMode: false,
        backgroundAlerts: true,
        mode: 'crush',
        discoveryPaused: false,
        quietHoursEnabled: true,
        quietStart: 23 * 60,
        quietEnd: 7 * 60,
      },
    });

    await useAppStore.persist.rehydrate();

    const state = useAppStore.getState();
    expect(state.tokenSecret).toBe(secret);
    expect(state.blocked['peer-2']).toMatchObject({ alias: 'Heart WXYZ', blockedAt: 42 });
    expect(state.peers['peer-1']).toMatchObject({
      displayName: 'Mina Park',
      profileComplete: true,
      profileScope: 'full',
    });
  });
});
