'use client';

import type { MouseEvent } from 'react';
import { getDictionary, type Locale } from '@/lib/i18n';
import { togglePinned } from '@/lib/personal-tools';
import { usePinnedTools } from '@/lib/use-personal-tools';
import { cn } from '@/lib/utils';

function StarIcon({ filled, className }: { filled: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" />
    </svg>
  );
}

/**
 * Pin / unpin toggle (local-only, stored in localStorage under toolbox:pinned-tools).
 *  - `icon`    compact star on tool cards; its accessible name includes the tool
 *              ("Pin Word Counter" / "Unpin Word Counter").
 *  - `labeled` "Pin tool" / "Pinned" button in the tool page header. Its accessible name
 *              stays generic ("Pin tool" / "Unpin tool" with aria-pressed) so it never
 *              collides with a tool's own action button (e.g. "Rotate PDF"); the tooltip
 *              carries the full "Pin <tool>" phrase.
 */
export default function PinButton({
  slug,
  name,
  locale = 'en',
  variant = 'icon',
  className,
}: {
  slug: string;
  name: string;
  locale?: Locale;
  variant?: 'icon' | 'labeled';
  className?: string;
}) {
  const pinned = usePinnedTools().includes(slug);
  const d = getDictionary(locale).personal;
  const fullLabel = pinned ? d.unpinTool(name) : d.pinTool(name);

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    // The button sits next to (never inside) a card link, but guard anyway.
    event.preventDefault();
    event.stopPropagation();
    togglePinned(slug);
  }

  if (variant === 'labeled') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={pinned}
        aria-label={pinned ? d.unpinLabel : d.pinLabel}
        title={fullLabel}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2',
          pinned
            ? 'border-brand-200 bg-brand-50 text-brand-700 hover:border-brand-300'
            : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300 hover:text-brand-700',
          className,
        )}
      >
        <StarIcon filled={pinned} className="h-4 w-4" />
        {pinned ? d.pinnedLabel : d.pinLabel}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={pinned}
      aria-label={fullLabel}
      title={fullLabel}
      className={cn(
        'inline-flex h-7 w-7 items-center justify-center rounded-lg border bg-white/95 shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-1',
        pinned
          ? 'border-brand-200 text-brand-600 hover:border-brand-300'
          : 'border-slate-200 text-slate-500 hover:border-brand-300 hover:text-brand-700',
        className,
      )}
    >
      <StarIcon filled={pinned} className="h-3.5 w-3.5" />
    </button>
  );
}
