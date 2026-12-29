import type { ReactNode } from 'react';
import Footer from '@/components/Footer';
import GoogleAnalytics from '@/components/GoogleAnalytics';
import Header from '@/components/Header';
import InstallPrompt from '@/components/InstallPrompt';
import OfflineIndicator from '@/components/OfflineIndicator';
import ServiceWorkerManager from '@/components/ServiceWorkerManager';
import ToolHistoryRecorder from '@/components/ToolHistoryRecorder';
import { getGaMeasurementId } from '@/lib/ga';
import { HTML_LANG, getDictionary, type Locale } from '@/lib/i18n';

/**
 * Shared document chrome for both root layouts (Phase 4 i18n).
 * `src/app/(en)/layout.tsx` renders it with locale "en" (<html lang="en">),
 * `src/app/(hi)/layout.tsx` with locale "hi" (<html lang="hi">) for the /hi/ pages.
 */
export default function RootDocument({ locale, children }: { locale: Locale; children: ReactNode }) {
  const d = getDictionary(locale);
  // Empty unless NEXT_PUBLIC_GA_MEASUREMENT_ID (GitHub secret GA_MEASUREMENT_ID) was set at build time.
  const gaMeasurementId = getGaMeasurementId();
  return (
    <html lang={HTML_LANG[locale]} className="h-full">
      <body className="flex min-h-full flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand-700 focus:shadow-lift"
        >
          {d.skipToContent}
        </a>
        <Header locale={locale} />
        <OfflineIndicator />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <Footer locale={locale} />
        <InstallPrompt />
        <ServiceWorkerManager />
        <ToolHistoryRecorder />
        {gaMeasurementId ? <GoogleAnalytics measurementId={gaMeasurementId} /> : null}
      </body>
    </html>
  );
}
