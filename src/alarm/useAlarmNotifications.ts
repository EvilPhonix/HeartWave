import * as Notifications from 'expo-notifications';
import { useRouter, type Href } from 'expo-router';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import {
  dismissAlarmNotifications,
  installAlarmNotificationHandler,
  postAlarmNotification,
  prepareAlarmNotifications,
} from '@/alarm/notifications';
import { useStoreHydrated } from '@/hooks/useStoreHydrated';
import { useAppStore } from '@/store/appStore';

function targetFrom(response: Notifications.NotificationResponse | null): Href | null {
  const url = response?.notification.request.content.data?.url;
  return typeof url === 'string' ? (url as Href) : null;
}

/**
 * Bridges the in-app alarm queue to the operating system: a like that lands
 * while the app is not visible becomes a notification, and tapping it opens
 * the Likes screen. The in-app overlay stays the way the alarm is shown while
 * the app is in front.
 */
export function useAlarmNotifications(): void {
  const router = useRouter();
  const hydrated = useStoreHydrated();

  // Pocket mode is on by default, but the alarm notification (and the ongoing
  // "listening" notice) needs Android 13's notification permission. New people
  // are asked at onboarding; ask once here for installs that predate that.
  useEffect(() => {
    if (Platform.OS !== 'android' || !hydrated) {
      return;
    }
    const { profile, settings } = useAppStore.getState();
    if (!profile || !settings.backgroundAlerts) {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const current = await Notifications.getPermissionsAsync();
        if (cancelled || current.granted || !current.canAskAgain) {
          return;
        }
        if (current.status !== 'undetermined') {
          return;
        }
        await prepareAlarmNotifications();
      } catch {
        // A denied permission must not break the app; Settings can retry.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      return;
    }
    installAlarmNotificationHandler();

    const openTarget = (target: Href | null) => {
      if (!target) {
        return;
      }
      // The notification replaces the overlay, so clear the alarm the overlay
      // is showing before navigating to the Likes screen.
      useAppStore.getState().dismissAlarm();
      router.navigate(target);
    };

    void Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (response) {
          openTarget(targetFrom(response));
        }
      })
      .catch(() => undefined);

    const responseSubscription = Notifications.addNotificationResponseReceivedListener((response) => {
      openTarget(targetFrom(response));
      void Notifications.clearLastNotificationResponseAsync().catch(() => undefined);
    });

    // Only a *new* alarm is notified; a dismissal that reveals a queued alarm
    // counts as new because the id changes.
    let lastAlarmId = useAppStore.getState().activeAlarm?.id ?? null;
    const unsubscribe = useAppStore.subscribe((state) => {
      const alarm = state.activeAlarm;
      if (!alarm || alarm.id === lastAlarmId) {
        return;
      }
      lastAlarmId = alarm.id;
      if (AppState.currentState === 'active') {
        return;
      }
      void postAlarmNotification(alarm, state.settings);
    });

    const appStateSubscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        void dismissAlarmNotifications();
        return;
      }
      // The overlay's own sound stops when the app leaves the foreground, so an
      // alarm that was already on screen is handed to the notification.
      const { activeAlarm, settings } = useAppStore.getState();
      if (activeAlarm) {
        void postAlarmNotification(activeAlarm, settings);
      }
    });

    return () => {
      unsubscribe();
      responseSubscription.remove();
      appStateSubscription.remove();
    };
  }, [router]);
}
