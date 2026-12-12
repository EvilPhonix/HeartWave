import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { setPocketMode, startBle, stopBle } from '@/ble/bleEngine';
import { useStoreHydrated } from '@/hooks/useStoreHydrated';
import { useAppStore } from '@/store/appStore';

/**
 * Without pocket mode the radio work only runs while LoveAlarm is open in the
 * foreground. With it on (Android), an anchored connection keeps a foreground
 * service alive so the scan and the alarm survive a locked screen.
 */
export function useBleLifecycle(): void {
  const hydrated = useStoreHydrated();
  const profileId = useAppStore((state) => state.profile?.userId ?? null);
  const demoMode = useAppStore((state) => state.settings.demoMode);
  const backgroundAlerts = useAppStore((state) => state.settings.backgroundAlerts);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');

  const pocketEnabled =
    backgroundAlerts && Platform.OS === 'android' && Boolean(profileId) && !demoMode;

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      setAppActive(nextState === 'active');
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    setPocketMode(pocketEnabled);

    if (!profileId || demoMode) {
      void stopBle();
      return;
    }

    if (!appActive && !pocketEnabled) {
      void stopBle();
      return;
    }

    void startBle().catch(() => {
      // startBle already publishes a user-facing status; no unhandled rejection.
    });
  }, [appActive, demoMode, hydrated, pocketEnabled, profileId]);
}
