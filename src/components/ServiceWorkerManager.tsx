'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getDictionary, localeFromPath } from '@/lib/i18n';
import { SW_SCOPE, SW_URL } from '@/lib/pwa';
import { trackEvent } from '@/lib/analytics';

type Toast = 'offline-ready' | 'update' | null;

const SW_UPDATED_FLAG = 'toolbox:sw-updated';
const OFFLINE_READY_FLAG = 'toolbox:offline-ready-toast';

/**
 * Registers the service worker (production only) and drives the update flow:
 *  - new SW installs and waits → non-blocking "New version available" toast
 *  - user clicks Refresh → SKIP_WAITING → controllerchange → single reload
 *  - first install → one-time "ready to work offline" toast
 */
export default function ServiceWorkerManager() {
  const pathname = usePathname() || '/';
  const d = getDictionary(localeFromPath(pathname));
  const [toast, setToast] = useState<Toast>(null);
  const waitingRef = useRef<ServiceWorker | null>(null);
  const acceptedRef = useRef(false);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    try {
      if (sessionStorage.getItem(SW_UPDATED_FLAG) === '1') {
        sessionStorage.removeItem(SW_UPDATED_FLAG);
        trackEvent('sw_updated');
      }
    } catch {
      /* ignore */
    }

    let cancelled = false;

    const onControllerChange = () => {
      if (!acceptedRef.current) return;
      acceptedRef.current = false;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    const showOfflineReadyOnce = () => {
      try {
        if (sessionStorage.getItem(OFFLINE_READY_FLAG) === '1') return;
        sessionStorage.setItem(OFFLINE_READY_FLAG, '1');
      } catch {
        return;
      }
      setToast('offline-ready');
      window.setTimeout(() => setToast((t) => (t === 'offline-ready' ? null : t)), 5000);
    };

    navigator.serviceWorker
      .register(SW_URL, { scope: SW_SCOPE })
      .then((reg) => {
        if (cancelled) return;

        const markWaiting = (worker: ServiceWorker) => {
          waitingRef.current = worker;
          setToast('update');
        };

        if (reg.waiting && navigator.serviceWorker.controller) markWaiting(reg.waiting);

        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state !== 'installed') return;
            if (navigator.serviceWorker.controller) markWaiting(installing);
            else showOfflineReadyOnce();
          });
        });

        const checkForUpdate = () => {
          if (document.visibilityState === 'visible') reg.update().catch(() => {});
        };
        document.addEventListener('visibilitychange', checkForUpdate);
        const interval = window.setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);

        cleanupRef.current = () => {
          document.removeEventListener('visibilitychange', checkForUpdate);
          window.clearInterval(interval);
        };
      })
      .catch(() => {
        /* SW is an enhancement — the site works without it */
      });

    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      cleanupRef.current?.();
    };
  }, []);

  const acceptUpdate = useCallback(() => {
    const worker = waitingRef.current;
    if (!worker) {
      window.location.reload();
      return;
    }
    acceptedRef.current = true;
    try {
      sessionStorage.setItem(SW_UPDATED_FLAG, '1');
    } catch {
      /* ignore */
    }
    worker.postMessage({ type: 'SKIP_WAITING' });
    // Safety net: if controllerchange never fires, reload after a short delay.
    window.setTimeout(() => {
      if (acceptedRef.current) window.location.reload();
    }, 2500);
  }, []);

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-[70] flex justify-center px-4"
    >
      <div className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border border-white/10 bg-ink px-4 py-3 text-sm text-white shadow-lift animate-slide-up">
        {toast === 'update' ? (
          <>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-500/20 text-brand-300" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                <path d="M21 3v6h-6" />
              </svg>
            </span>
            <p className="flex-1 font-medium">{d.sw.updateAvailable}</p>
            <button type="button" onClick={acceptUpdate} className="btn btn-sm btn-dark">
              {d.sw.refresh}
            </button>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label={d.sw.dismissUpdate}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </>
        ) : (
          <>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </span>
            <p className="flex-1 font-medium">{d.sw.offlineReady}</p>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label={d.sw.dismissOffline}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
