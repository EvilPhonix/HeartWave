import { describe, expect, it, vi } from 'vitest';

import { useAppStore } from '@/store/appStore';

vi.mock('expo-crypto', () => ({
  randomUUID: () => 'me',
}));

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (key: string) => {
      if (key !== 'lovealarm-store-v1') {
        return null;
      }
      // A 1.1.0 install: pocket mode was opt-in, so it is saved as off.
      return JSON.stringify({
        state: {
          settings: {
            sound: true,
            vibration: true,
            demoMode: false,
            backgroundAlerts: false,
          },
        },
        version: 1,
      });
    },
    setItem: async () => undefined,
    removeItem: async () => undefined,
  },
}));

describe('persisted settings migration', () => {
  it('turns pocket mode on for installs that saved it as off', async () => {
    await useAppStore.persist.rehydrate();

    // Without the background service the phone disappears from other phones as
    // soon as the app is closed, so older installs are moved to the new default.
    expect(useAppStore.getState().settings.backgroundAlerts).toBe(true);
  });
});
