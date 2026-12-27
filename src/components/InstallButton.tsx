'use client';

import Link from 'next/link';
import { usePwaState } from '@/lib/use-pwa';
import { promptInstall } from '@/lib/pwa';
import { cn } from '@/lib/utils';

interface InstallButtonProps {
  /** `header` = compact "Install app" button; `hero` = larger "Install Toolbox" call to action. */
  variant?: 'header' | 'hero';
  className?: string;
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12" />
      <path d="m7 11 5 5 5-5" />
      <path d="M5 21h14" />
    </svg>
  );
}

/**
 * Install call to action.
 *  - Native install prompt available → opens it on click.
 *  - No prompt available (Firefox, desktop Safari, already dismissed…) → links to
 *    the install guide at /offline/ so the button is never a dead end.
 *  - Installed / running standalone → hidden entirely (PRD §11.5).
 */
export default function InstallButton({ variant = 'header', className }: InstallButtonProps) {
  const pwa = usePwaState();
  if (pwa.isStandalone || pwa.installed) return null;

  const label = variant === 'hero' ? 'Install Toolbox' : 'Install app';
  const classes = cn('btn btn-primary', variant === 'hero' ? 'btn-lg' : 'btn-sm', className);
  const canPrompt = pwa.canInstall && !pwa.dismissed;

  if (!canPrompt) {
    return (
      <Link href="/offline/" className={classes} title="How to install Toolbox on your device">
        <DownloadIcon />
        {label}
      </Link>
    );
  }

  return (
    <button type="button" onClick={() => void promptInstall()} className={classes}>
      <DownloadIcon />
      {label}
    </button>
  );
}
