import { afterEach, describe, expect, it, vi } from 'vitest';

interface FakeNativeModule {
  start: () => boolean;
  stop: () => void;
  isRunning: () => boolean;
  ring: (sound: boolean, vibration: boolean) => void;
}

async function loadService(options: {
  platform: 'android' | 'ios' | 'web';
  native: FakeNativeModule | null;
}) {
  vi.resetModules();
  vi.doMock('react-native', () => ({ Platform: { OS: options.platform } }));
  vi.doMock('expo-modules-core', () => ({
    requireOptionalNativeModule: () => options.native,
  }));
  return import('@/background/backgroundService');
}

function fakeNative(overrides: Partial<FakeNativeModule> = {}): FakeNativeModule {
  return {
    start: vi.fn(() => true),
    stop: vi.fn(() => undefined),
    isRunning: vi.fn(() => true),
    ring: vi.fn(() => undefined),
    ...overrides,
  };
}

afterEach(() => {
  vi.resetModules();
});

describe('background service bridge', () => {
  it.each(['ios', 'web'] as const)('stays inert on %s', async (platform) => {
    const native = fakeNative();
    const service = await loadService({ platform, native });

    expect(service.backgroundServiceAvailable()).toBe(false);
    expect(service.startBackgroundService()).toBe(false);
    expect(service.isBackgroundServiceRunning()).toBe(false);
    service.stopBackgroundService();
    expect(native.start).not.toHaveBeenCalled();
    expect(native.stop).not.toHaveBeenCalled();
    expect(service.ringBackgroundAlert(true, true)).toBe(false);
    expect(native.ring).not.toHaveBeenCalled();
  });

  it('delegates to the Android foreground service', async () => {
    const native = fakeNative();
    const service = await loadService({ platform: 'android', native });

    expect(service.backgroundServiceAvailable()).toBe(true);
    expect(service.startBackgroundService()).toBe(true);
    expect(native.isRunning()).toBe(true);
    expect(service.isBackgroundServiceRunning()).toBe(true);

    service.stopBackgroundService();
    expect(native.stop).toHaveBeenCalledTimes(1);
  });

  it('rings the chime and vibration through the native module', async () => {
    const native = fakeNative();
    const service = await loadService({ platform: 'android', native });

    expect(service.ringBackgroundAlert(true, false)).toBe(true);
    expect(native.ring).toHaveBeenCalledWith(true, false);
  });

  it('reports a failed ring instead of throwing', async () => {
    const native = fakeNative({
      ring: () => {
        throw new Error('MediaPlayer failed');
      },
    });
    const service = await loadService({ platform: 'android', native });

    expect(service.ringBackgroundAlert(true, true)).toBe(false);
  });

  it('reports a refusal instead of throwing', async () => {
    const native = fakeNative({
      start: () => {
        throw new Error('BackgroundServiceStartNotAllowedException');
      },
      stop: () => {
        throw new Error('Service not running');
      },
      isRunning: () => {
        throw new Error('No module');
      },
    });
    const service = await loadService({ platform: 'android', native });

    expect(service.startBackgroundService()).toBe(false);
    expect(service.isBackgroundServiceRunning()).toBe(false);
    expect(() => service.stopBackgroundService()).not.toThrow();
  });

  it('degrades when the native module is not in the build', async () => {
    const service = await loadService({ platform: 'android', native: null });

    expect(service.backgroundServiceAvailable()).toBe(false);
    expect(service.startBackgroundService()).toBe(false);
    expect(service.isBackgroundServiceRunning()).toBe(false);
    expect(() => service.stopBackgroundService()).not.toThrow();
  });
});
