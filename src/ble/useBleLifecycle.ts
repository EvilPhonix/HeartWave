import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { startBle, stopBle } from '@/ble/bleEngine';
import { useStoreHydrated } from '@/hooks/useStoreHydrated';
import { useAppStore } from '@/store/appStore';

/**
 * The MVP only discovers people while LoveAlarm is open and in the foreground.
 * Leaving the app stops the radio work instead of pretending to scan in the
 * background.
 */
export function useBleLifecycle(): void {
  const hydrated = useStoreHydrated();
  const profileId = useAppStore((state) => state.profile?.userId ?? null);
  const demoMode = useAppStore((state) => state.settings.demoMode);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');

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

    if (!appActive || !profileId || demoMode) {
      void stopBle();
      return;
    }

    void startBle().catch(() => {
      // startBle already publishes a user-facing status; no unhandled rejection.
    });
  }, [appActive, demoMode, hydrated, profileId]);
}
