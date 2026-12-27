'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getDictionary, localeFromPath, switchLocaleHref } from '@/lib/i18n';
import { cn } from '@/lib/utils';

/**
 * Language switcher (Phase 4). On English pages it links to the Hindi counterpart
 * (or the nearest Hindi page — a tool page links to its category hub); on /hi/ pages
 * it links back to the matching English page. The href is computed from the current
 * pathname, so it is correct in the static HTML as well.
 */
export default function LanguageSwitcher({
  variant = 'button',
  className,
}: {
  variant?: 'button' | 'menu';
  className?: string;
}) {
  const pathname = usePathname() || '/';
  const locale = localeFromPath(pathname);
  const target = locale === 'en' ? 'hi' : 'en';
  const d = getDictionary(locale);
  const href = switchLocaleHref(pathname, target);
  const label = d.languageNames[target];

  if (variant === 'menu') {
    return (
      <Link
        href={href}
        hrefLang={target}
        lang={target}
        className={cn(
          'flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-700',
          className,
        )}
      >
        <span>{d.languageLabel}</span>
        <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
          </svg>
          {label}
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={href}
      hrefLang={target}
      lang={target}
      aria-label={`${d.languageLabel}: ${label}`}
      title={`${d.languageLabel}: ${label}`}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:border-brand-300 hover:text-brand-700',
        className,
      )}
    >
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </svg>
      {label}
    </Link>
  );
}
