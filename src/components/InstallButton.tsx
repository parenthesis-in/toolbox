'use client';

import Link from 'next/link';
import { getDictionary, hindiPathFor, type Locale } from '@/lib/i18n';
import { usePwaState } from '@/lib/use-pwa';
import { promptInstall } from '@/lib/pwa';
import { cn } from '@/lib/utils';

interface InstallButtonProps {
  /** `header` = compact "Install app" button; `hero` = larger "Install Toolbox" call to action. */
  variant?: 'header' | 'hero';
  className?: string;
  /** Shell language (Phase 4): Hindi buttons label and link to the Hindi install guide. */
  locale?: Locale;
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
export default function InstallButton({ variant = 'header', className, locale = 'en' }: InstallButtonProps) {
  const pwa = usePwaState();
  if (pwa.isStandalone || pwa.installed) return null;

  const d = getDictionary(locale);
  const label = variant === 'hero' ? d.install.heroCta : d.install.headerCta;
  const classes = cn('btn btn-primary', variant === 'hero' ? 'btn-lg' : 'btn-sm', className);
  const canPrompt = pwa.canInstall && !pwa.dismissed;
  const guideHref = locale === 'hi' ? hindiPathFor('/offline/') ?? '/offline/' : '/offline/';

  if (!canPrompt) {
    return (
      <Link href={guideHref} className={classes} title={d.install.linkTitle}>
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
