'use client';

import { usePwaState } from '@/lib/use-pwa';
import { promptInstall } from '@/lib/pwa';
import { cn } from '@/lib/utils';

interface InstallButtonProps {
  className?: string;
  /** "dark" for use on the dark hero, "light" elsewhere. */
  tone?: 'dark' | 'light';
}

/**
 * "Install app" button shown only when the browser has offered a native install
 * prompt and the app is not already installed. Renders nothing otherwise.
 */
export default function InstallButton({ className, tone = 'dark' }: InstallButtonProps) {
  const pwa = usePwaState();
  if (!pwa.canInstall || pwa.dismissed || pwa.isStandalone || pwa.installed) return null;

  return (
    <button
      type="button"
      onClick={() => void promptInstall()}
      className={cn('btn', tone === 'dark' ? 'border border-white/20 bg-white/10 text-white hover:bg-white/20' : 'btn-secondary', className)}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3v12" />
        <path d="m7 11 5 5 5-5" />
        <path d="M5 21h14" />
      </svg>
      Install app
    </button>
  );
}
