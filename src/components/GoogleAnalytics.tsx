'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { gaScriptUrl, shouldSkipAnalytics, type GaWindow } from '@/lib/ga';

/**
 * Optional Google Analytics 4 loader (gtag.js).
 *
 * - Renders nothing and requests nothing unless a valid measurement ID was baked in
 *   at build time (NEXT_PUBLIC_GA_MEASUREMENT_ID ← GitHub secret GA_MEASUREMENT_ID).
 * - The script is injected on the client after mount, never in the static HTML, so
 *   pages stay free of third-party script tags until analytics is actually enabled.
 *   The deploy build with the secret set will load it; the default build and CI
 *   (no secret) never do.
 * - Page views are sent manually on every route change (`send_page_view: false` on
 *   config) so client-side navigations in the App Router are counted exactly once.
 *   Product events are forwarded by `lib/analytics.ts` through the same `gtag` stub.
 * - Global Privacy Control and Do Not Track are honoured: when either is set the
 *   script is not loaded at all.
 */
export default function GoogleAnalytics({ measurementId }: { measurementId: string }) {
  const pathname = usePathname() || '/';
  const enabledRef = useRef(false);

  useEffect(() => {
    if (!measurementId) return;
    const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { globalPrivacyControl?: boolean }) : null;
    if (shouldSkipAnalytics(nav)) {
      enabledRef.current = false;
      (window as GaWindow).__toolboxGaSkipped = true;
      return;
    }

    const w = window as GaWindow;
    if (!w.gtag) {
      w.dataLayer = w.dataLayer || [];
      // gtag.js expects the `arguments` object pushed to dataLayer (not an array).
      w.gtag = function gtag() {
        // eslint-disable-next-line prefer-rest-params
        w.dataLayer!.push(arguments);
      };
      w.gtag('js', new Date());
      w.gtag('config', measurementId, { send_page_view: false });
    }

    if (!w.__toolboxGaLoaded) {
      w.__toolboxGaLoaded = true;
      const script = document.createElement('script');
      script.async = true;
      script.src = gaScriptUrl(measurementId);
      script.dataset.toolboxGa = '1';
      document.head.appendChild(script);
    }
    enabledRef.current = true;
  }, [measurementId]);

  // Send one page_view per route (initial load + App Router client navigations).
  useEffect(() => {
    if (!measurementId || !enabledRef.current) return;
    const w = window as GaWindow;
    if (typeof w.gtag !== 'function') return;
    w.gtag('event', 'page_view', {
      page_path: pathname,
      page_location: window.location.href,
      page_title: document.title,
    });
  }, [pathname, measurementId]);

  return null;
}
