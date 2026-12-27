'use client';

import { usePathname } from 'next/navigation';
import { getDictionary, localeFromPath } from '@/lib/i18n';
import { useOnlineStatus } from '@/lib/use-pwa';

/**
 * Small persistent pill when the device is offline (PRD §11.6).
 * Renders nothing while online, so it never affects online layout.
 */
export default function OfflineIndicator() {
  const online = useOnlineStatus();
  const pathname = usePathname() || '/';
  if (online) return null;
  const d = getDictionary(localeFromPath(pathname));

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky z-40 flex items-center justify-center gap-2 bg-amber-400 px-3 py-1.5 text-center text-sm font-semibold text-ink shadow-sm"
      style={{ top: 'calc(4rem + env(safe-area-inset-top))' }}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2 2l20 20" />
        <path d="M8.5 16.5a5 5 0 0 1 7 0" />
        <path d="M2 8.82a15 15 0 0 1 4.17-2.65" />
        <path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76" />
        <path d="M16.85 11.25a10 10 0 0 1 2.22 1.68" />
        <path d="M5 12.86a10 10 0 0 1 5.17-2.69" />
        <circle cx="12" cy="20" r="0.5" fill="currentColor" />
      </svg>
      {d.offlineIndicator}
    </div>
  );
}
