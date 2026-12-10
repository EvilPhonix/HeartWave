import { useSyncExternalStore } from 'react';

import { useAppStore } from '@/store/appStore';

/** AsyncStorage rehydration is asynchronous; gate screens that need saved likes. */
export function useStoreHydrated(): boolean {
  return useSyncExternalStore(
    (onStoreChange) => useAppStore.persist.onFinishHydration(onStoreChange),
    () => useAppStore.persist.hasHydrated(),
    () => false
  );
}
