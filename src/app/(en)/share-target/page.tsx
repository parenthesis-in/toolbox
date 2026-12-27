import type { Metadata } from 'next';
import BannerAd from '@/components/BannerAd';
import ShareTargetClient from '@/components/ShareTargetClient';

export const metadata: Metadata = {
  title: 'Shared with Toolbox',
  description: 'Open files and text shared with Toolbox in a matching browser tool — everything stays on your device.',
  robots: { index: false, follow: false },
};

/**
 * Static landing page for the PWA share target and file handlers (Phase 4).
 * POSTed share payloads are intercepted by the service worker (scripts/sw-template.js),
 * stored in the local inbox cache and redirected here as /share-target/?inbox=<id>.
 * Noindexed: it is an app utility page, not search content.
 */
export default function ShareTargetPage() {
  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow">Share target</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Shared with Toolbox</h1>
        <p className="mt-4 text-lg leading-8 text-slate-600">
          Files and text shared to Toolbox from your device’s share menu or “Open with” menu stay right here in this
          browser. Pick a tool to work on them — nothing is uploaded.
        </p>
        <ShareTargetClient />
      </div>
      <BannerAd className="mx-auto mt-12 max-w-4xl" />
    </div>
  );
}
