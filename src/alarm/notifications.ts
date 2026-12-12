import * as Notifications from 'expo-notifications';
import { AppState, Platform } from 'react-native';

import { alarmNotificationCopy } from '@/alarm/notificationContent';
import type { AlarmItem } from '@/core/types';

/** Android 8+ plays notification sound from the channel, not the notification. */
export const ALARM_CHANNEL_ID = 'love-alarm';
/** Used when the app's own Sound setting is off; Android channels cannot be muted per notification. */
export const QUIET_ALARM_CHANNEL_ID = 'love-alarm-quiet';
export const ALARM_SOUND = 'love_alarm.mp3';
export const ALARM_NOTIFICATION_URL = '/likes';

let handlerInstalled = false;

function notificationsSupported(): boolean {
  return Platform.OS !== 'web';
}

/**
 * The in-app overlay already owns the screen while the app is in front, so the
 * notification is muted there and allowed to ring once the app is not visible.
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
        vibrationPattern: [0, 250, 200, 250],
        lightColor: '#FF5C8A',
      });
      await Notifications.setNotificationChannelAsync(QUIET_ALARM_CHANNEL_ID, {
        name: 'Nearby alarms (silent)',
        description: 'Shows nearby likes without the chime.',
        // eslint-disable-next-line import/namespace
        importance: Notifications.AndroidImportance.HIGH,
        sound: null,
        vibrationPattern: [0, 250, 200, 250],
        lightColor: '#FF5C8A',
      });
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

/** Immediately shows the alarm in the notification shade. */
export async function postAlarmNotification(
  alarm: AlarmItem,
  { sound = true, vibration = true }: { sound?: boolean; vibration?: boolean } = {}
): Promise<void> {
  if (!notificationsSupported()) {
    return;
  }
  const copy = alarmNotificationCopy(alarm);
  try {
    await Notifications.scheduleNotificationAsync({
      // A fresh id per alarm: reusing the peer id would silently replace the
      // previous notification and skip its sound when a like returns.
      identifier: `love-alarm-${alarm.id}`,
      content: {
        title: copy.title,
        body: copy.body,
        sound: sound ? ALARM_SOUND : undefined,
        color: '#FF5C8A',
        vibrate: vibration ? [0, 250, 200, 250] : [],
        priority: Notifications.AndroidNotificationPriority.MAX,
        data: { url: ALARM_NOTIFICATION_URL },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 1,
        channelId: sound ? ALARM_CHANNEL_ID : QUIET_ALARM_CHANNEL_ID,
      },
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
