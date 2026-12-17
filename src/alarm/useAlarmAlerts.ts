import * as Notifications from 'expo-notifications';
import { useRouter, type Href } from 'expo-router';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import {
  dismissAlarmNotifications,
  installAlarmNotificationHandler,
  postAlarmNotification,
  prepareAlarmNotifications,
} from '@/alarm/notifications';
import { ringBackgroundAlert } from '@/background/backgroundService';
import { isQuietHours } from '@/core/likes';
import { useStoreHydrated } from '@/hooks/useStoreHydrated';
import { useAppStore } from '@/store/appStore';

function targetFrom(response: Notifications.NotificationResponse | null): Href | null {
  const url = response?.notification.request.content.data?.url;
  return typeof url === 'string' ? (url as Href) : null;
}

/**
 * Owns the alert side of a like: one chime and one vibration per like, plus a
 * notification when HeartWave is not in front.
 *
 * The chime comes from the native module on Android so it rings while the app is
 * closed or the phone is in a pocket. It is a single play, not a loop; the store's
 * 75-second re-entry gap decides when the same person may ring again. The
 * notification is only there to be seen and tapped, so when the native chime
 * already rang it is posted silently to avoid a double alert.
 */
export function useAlarmAlerts(): void {
  const router = useRouter();
  const hydrated = useStoreHydrated();
  // Official release soft 3-second chime master, encoded by
  // scripts/build-alarm.py; also played natively on Android.
  const player = useAudioPlayer(require('../../assets/sounds/heartwave_alarm.mp3'));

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
      // The notification is a pointer to the Admirers tab; clear the matching
      // alarm so opening the app does not leave a stale "latest like" behind.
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

    const responseSubscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        openTarget(targetFrom(response));
        void Notifications.clearLastNotificationResponseAsync().catch(() => undefined);
      }
    );

    // Returning to the app clears the shade entry; the next like will post a new
    // one. An alarm that rang while the app was open already had its chime.
    const appStateSubscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        void dismissAlarmNotifications();
      }
    });

    return () => {
      responseSubscription.remove();
      appStateSubscription.remove();
    };
  }, [router]);

  useEffect(() => {
    let lastSignal = useAppStore.getState().ringSignal;

    const unsubscribe = useAppStore.subscribe((state) => {
      if (state.ringSignal === lastSignal) {
        return;
      }
      lastSignal = state.ringSignal;

      const { activeAlarm, settings } = state;
      const quiet = isQuietHours(Date.now(), settings);
      const soundEnabled = settings.sound && !quiet;
      const vibrationEnabled = settings.vibration && !quiet;
      const wantsAlert = soundEnabled || vibrationEnabled;
      const appActive = AppState.currentState === 'active';

      // Native first: it rings from the process the foreground service keeps
      // alive, so a locked phone or a closed task still chimes and buzzes.
      // In front of the app it plays the chime and the short buzz; the Nearby
      // screen shows the matching heart burst without a pop-up page.
      const rangNatively = wantsAlert
        ? ringBackgroundAlert(soundEnabled, vibrationEnabled)
        : false;

      if (!rangNatively && appActive && soundEnabled) {
        void setAudioModeAsync({
          playsInSilentMode: false,
          interruptionMode: 'duckOthers',
          shouldPlayInBackground: false,
          allowsRecording: false,
        })
          .then(() => player.seekTo(0))
          .then(() => player.play())
          .catch(() => undefined);
      }

      if (!appActive && activeAlarm) {
        void postAlarmNotification(activeAlarm, {
          // Without the native module the notification has to own the alert.
          sound: !rangNatively && soundEnabled,
          vibration: !rangNatively && vibrationEnabled,
        });
      }
    });

    return unsubscribe;
  }, [player]);
}
