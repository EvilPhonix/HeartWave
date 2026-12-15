import { requireOptionalNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';

const NATIVE_MODULE_NAME = 'LoveAlarmBackground';

interface LoveAlarmBackgroundNativeModule {
  /** Starts the keep-alive foreground service. False when Android refused. */
  start(): boolean;
  /** Stops the service. Safe to call when it is not running. */
  stop(): void;
  isRunning(): boolean;
  /** Plays the bundled chime once and/or vibrates, even with the app closed. */
  ring(sound: boolean, vibration: boolean): void;
}

let resolved: LoveAlarmBackgroundNativeModule | null | undefined;

function getNativeModule(): LoveAlarmBackgroundNativeModule | null {
  if (resolved !== undefined) {
    return resolved;
  }
  if (Platform.OS !== 'android') {
    resolved = null;
    return null;
  }
  resolved =
    requireOptionalNativeModule<LoveAlarmBackgroundNativeModule>(NATIVE_MODULE_NAME) ?? null;
  return resolved;
}

/** True when this build embeds the native keep-alive service. */
export function backgroundServiceAvailable(): boolean {
  return getNativeModule() !== null;
}

/**
 * Starts the Android foreground service that keeps the process, and with it the
 * BLE radio work, alive after the app is closed or swiped away. Android only
 * allows the start while the app is in the foreground, so call it when the app
 * is visible. Returns false when the service could not be started.
 */
export function startBackgroundService(): boolean {
  const native = getNativeModule();
  if (!native) {
    return false;
  }
  try {
    return native.start() === true;
  } catch {
    return false;
  }
}

/** Stops the keep-alive service. No-op off Android or without the native module. */
export function stopBackgroundService(): void {
  const native = getNativeModule();
  if (!native) {
    return;
  }
  try {
    native.stop();
  } catch {
    // The service is already gone.
  }
}

export function isBackgroundServiceRunning(): boolean {
  const native = getNativeModule();
  if (!native) {
    return false;
  }
  try {
    return native.isRunning() === true;
  } catch {
    return false;
  }
}

/**
 * Rings the alarm once from native code (Android): the bundled chime on the
 * alarm stream plus a vibration. This is the pocket path — it does not depend on
 * a notification channel, which Android freezes at creation and can be muted by
 * the user, and it does not go through AlarmManager, which Doze defers.
 *
 * Returns false when the native module is not in the build (web, Expo Go), so
 * the caller can fall back to the JS player.
 */
export function ringBackgroundAlert(sound: boolean, vibration: boolean): boolean {
  const native = getNativeModule();
  if (!native) {
    return false;
  }
  try {
    native.ring(sound, vibration);
    return true;
  } catch {
    return false;
  }
}
