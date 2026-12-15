import * as Notifications from 'expo-notifications';
import { AppState, Platform } from 'react-native';

import { alarmNotificationCopy } from '@/alarm/notificationContent';
import type { AlarmItem } from '@/core/types';

/** Android 8+ plays notification sound from the channel, not the notification. */
export const ALARM_CHANNEL_ID = 'love-alarm-v2';
/** Used when the app's own Sound setting is off but vibration is on; Android channels cannot be muted per notification. */
export const QUIET_ALARM_CHANNEL_ID = 'love-alarm-quiet-v2';
/** Used when the native chime and vibration already ran: the notification is only visual. */
export const SILENT_ALARM_CHANNEL_ID = 'love-alarm-silent-v2';
export const ALARM_SOUND = 'love_alarm.mp3';
export const ALARM_NOTIFICATION_URL = '/likes';

/**
 * Channel settings are frozen by Android after the first creation, which is why
 * the ids carry a version: 1.1.x created `love-alarm` / `love-alarm-quiet`, and
 * an upgrade could never change their sound or vibration. A new id gets the
 * settings this version actually needs, and the old channels are removed so the
 * system settings list does not grow duplicates.
 */
const LEGACY_CHANNEL_IDS = ['love-alarm', 'love-alarm-quiet'];
const VIBRATION_PATTERN = [0, 260, 180, 260, 180, 420];

let handlerInstalled = false;
/** Shared creation promise, so two alarms racing in do not create channels twice. */
let channelsTask: Promise<void> | null = null;

function notificationsSupported(): boolean {
  return Platform.OS !== 'web';
}

/**
 * Creates (or keeps) the alarm channels. Called on every alarm because a user
 * can install this version and never open Settings first; the call is cheap and
 * idempotent once the promise is cached.
 *
 * `enableVibrate` and the vibration pattern are explicit: on Android 8+ the
 * channel owns vibration, and a channel created without them would never buzz.
 */
function ensureAlarmChannels(): Promise<void> {
  if (Platform.OS !== 'android') {
    return Promise.resolve();
  }
  if (!channelsTask) {
    channelsTask = createAlarmChannels().catch(() => {
      // Try again on the next alarm; a missing channel must not block the ring.
      channelsTask = null;
    });
  }
  return channelsTask;
}

async function createAlarmChannels(): Promise<void> {
  await Notifications.setNotificationChannelAsync(ALARM_CHANNEL_ID, {
    name: 'Nearby alarms',
    description: 'Rings when someone nearby likes you.',
    // eslint-disable-next-line import/namespace
    importance: Notifications.AndroidImportance.MAX,
    sound: ALARM_SOUND,
    // Play on the alarm stream at alarm volume: a notification stream would
    // follow the (often low) notification volume and stay quiet in a pocket.
    audioAttributes: {
      // eslint-disable-next-line import/namespace
      usage: Notifications.AndroidAudioUsage.ALARM,
      // eslint-disable-next-line import/namespace
      contentType: Notifications.AndroidAudioContentType.SONIFICATION,
      flags: { enforceAudibility: true, requestHardwareAudioVideoSynchronization: false },
    },
    vibrationPattern: VIBRATION_PATTERN,
    enableVibrate: true,
    lightColor: '#FF5C8A',
  });
  await Notifications.setNotificationChannelAsync(QUIET_ALARM_CHANNEL_ID, {
    name: 'Nearby alarms (vibrate only)',
    description: 'Buzzes when someone nearby likes you, without the chime.',
    // eslint-disable-next-line import/namespace
    importance: Notifications.AndroidImportance.HIGH,
    sound: null,
    vibrationPattern: VIBRATION_PATTERN,
    enableVibrate: true,
    lightColor: '#FF5C8A',
  });
  await Notifications.setNotificationChannelAsync(SILENT_ALARM_CHANNEL_ID, {
    name: 'Nearby alarms (visual)',
    description: 'Shows nearby likes after the chime has already played.',
    // eslint-disable-next-line import/namespace
    importance: Notifications.AndroidImportance.HIGH,
    sound: null,
    enableVibrate: false,
    lightColor: '#FF5C8A',
  });
  // Clean up the channels 1.1.x created so the user's settings list does not
  // keep two dead entries. Deleting a missing channel throws on some systems.
  await Promise.all(
    LEGACY_CHANNEL_IDS.map((id) =>
      Notifications.deleteNotificationChannelAsync(id).catch(() => undefined)
    )
  );
}

/**
 * The app's chime and vibration are owned by `useAlarmAlerts`, so a notification
 * is shown only when LoveAlarm is not in front.
 */
export function installAlarmNotificationHandler(): void {
  if (!notificationsSupported() || handlerInstalled) {
    return;
  }
  handlerInstalled = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => {
      const appActive = AppState.currentState === 'active';
      return {
        shouldShowBanner: !appActive,
        shouldShowList: !appActive,
        shouldPlaySound: !appActive,
        shouldSetBadge: false,
      };
    },
  });
}

function permissionGranted(status: Notifications.NotificationPermissionsStatus): boolean {
  return (
    status.granted ||
    // expo-notifications re-exports its enums through `export *`, which this rule cannot follow.
    // eslint-disable-next-line import/namespace
    status.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL ||
    // eslint-disable-next-line import/namespace
    status.ios?.status === Notifications.IosAuthorizationStatus.EPHEMERAL
  );
}

/**
 * Creates the loud channel and asks for the Android 13+ notification
 * permission. Call this from a deliberate user action, never on launch.
 */
export async function prepareAlarmNotifications(): Promise<
  'granted' | 'denied' | 'unsupported'
> {
  if (!notificationsSupported()) {
    return 'unsupported';
  }

  try {
    if (Platform.OS === 'android') {
      await ensureAlarmChannels();
    }

    const current = await Notifications.getPermissionsAsync();
    if (permissionGranted(current)) {
      return 'granted';
    }

    const asked = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: false, allowSound: true },
    });
    return permissionGranted(asked) ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

/**
 * Immediately shows the alarm in the notification shade.
 *
 * The trigger is a channel-aware trigger, not a one-second interval: an interval
 * goes through AlarmManager, and Android defers inexact alarms while the phone is
 * dozing in a pocket, so the alert could arrive minutes late. A channel trigger
 * presents synchronously and still lets us pick the loud or quiet channel.
 */
export async function postAlarmNotification(
  alarm: AlarmItem,
  { sound = true, vibration = true }: { sound?: boolean; vibration?: boolean } = {}
): Promise<void> {
  if (!notificationsSupported()) {
    return;
  }
  const copy = alarmNotificationCopy(alarm);
  try {
    if (Platform.OS === 'android') {
      await ensureAlarmChannels();
    }
    const channelId = sound
      ? ALARM_CHANNEL_ID
      : vibration
        ? QUIET_ALARM_CHANNEL_ID
        : SILENT_ALARM_CHANNEL_ID;
    await Notifications.scheduleNotificationAsync({
      // A fresh id per alarm: reusing the peer id would silently replace the
      // previous notification and skip its sound when a like returns.
      identifier: `love-alarm-${alarm.id}`,
      content: {
        title: copy.title,
        body: copy.body,
        sound: sound ? ALARM_SOUND : undefined,
        color: '#FF5C8A',
        vibrate: vibration ? VIBRATION_PATTERN : undefined,
        priority: Notifications.AndroidNotificationPriority.MAX,
        data: { url: ALARM_NOTIFICATION_URL },
      },
      trigger: { channelId },
    });
  } catch {
    // A missing permission or channel must never break the alarm path.
  }
}

export async function dismissAlarmNotifications(): Promise<void> {
  if (!notificationsSupported()) {
    return;
  }
  try {
    // Only the app's own alarm notifications are cleared. `dismissAll` would
    // also cancel the "LoveAlarm is listening" foreground-service notice.
    const presented = await Notifications.getPresentedNotificationsAsync();
    await Promise.all(
      presented
        .filter(
          (notification) =>
            notification.request.content.data?.url === ALARM_NOTIFICATION_URL
        )
        .map((notification) =>
          Notifications.dismissNotificationAsync(notification.request.identifier).catch(
            () => undefined
          )
        )
    );
  } catch {
    // Nothing presented, nothing to dismiss.
  }
}
