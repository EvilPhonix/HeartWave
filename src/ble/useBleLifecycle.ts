import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { setPocketMode, startBle, stopBle } from '@/ble/bleEngine';
import { useStoreHydrated } from '@/hooks/useStoreHydrated';
import { useAppStore } from '@/store/appStore';

/**
 * Without pocket mode the radio work only runs while HeartWave is visible. With
 * it on (Android), a foreground service owned by the app keeps the process, the
 * advertisement, the GATT server and the scan alive even after the app is closed.
 */
export function useBleLifecycle(): void {
  const hydrated = useStoreHydrated();
  const profileId = useAppStore((state) => state.profile?.userId ?? null);
  const demoMode = useAppStore((state) => state.settings.demoMode);
  const backgroundAlerts = useAppStore((state) => state.settings.backgroundAlerts);
  const discoveryPaused = useAppStore((state) => state.settings.discoveryPaused);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');

  const pocketEnabled =
    backgroundAlerts &&
    Platform.OS === 'android' &&
    Boolean(profileId) &&
    !demoMode &&
    !discoveryPaused;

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

    if (!profileId || demoMode || discoveryPaused) {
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
  }, [appActive, demoMode, discoveryPaused, hydrated, pocketEnabled, profileId]);
}
