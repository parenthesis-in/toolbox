'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { getPwaState, getServerPwaState, initPwa, subscribePwa, type PwaState } from './pwa';

/**
 * Subscribe to PWA install state. Returns the server snapshot during SSR and the
 * first hydration render, so markup is always consistent.
 */
export function usePwaState(): PwaState {
  useEffect(() => {
    initPwa();
  }, []);
  return useSyncExternalStore(subscribePwa, getPwaState, getServerPwaState);
}

/** Subscribe to online/offline status. `online` is true during SSR. */
export function useOnlineStatus(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener('online', onChange);
      window.addEventListener('offline', onChange);
      return () => {
        window.removeEventListener('online', onChange);
        window.removeEventListener('offline', onChange);
      };
    },
    () => (typeof navigator === 'undefined' ? true : navigator.onLine),
    () => true,
  );
}
