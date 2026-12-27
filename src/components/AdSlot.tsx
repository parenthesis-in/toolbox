import { cn } from '@/lib/utils';

type AdFormat = 'leaderboard' | 'inline';

const FORMAT_HINT: Record<AdFormat, string> = {
  leaderboard: '970 × 250 leaderboard',
  inline: '728 × 90 inline',
};

/**
 * Reserved advertising space (PRD §14).
 *
 * Renders a fixed-height, layout-shift-safe placeholder with zero third-party
 * scripts. Placement rules:
 *   - homepage: below the fold (after "Popular tools" heading)
 *   - category hubs: below the tool grid
 *   - tool pages: strictly below the fold, after the FAQ / related tools — never above the tool UI
 *
 * To go live, paste your ad network's snippet inside the element carrying
 * `data-ad-slot` (keep the min-height so CLS stays at zero) and allow the
 * network's origins in the CSP in `public/_headers`.
 */
export default function AdSlot({
  format = 'leaderboard',
  className,
  note,
}: {
  format?: AdFormat;
  className?: string;
  /** Optional custom caption shown in the placeholder. */
  note?: string;
}) {
  return (
    <aside
      aria-label="Advertisement"
      data-ad-slot={format}
      className={cn(
        'relative flex w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50/70',
        format === 'leaderboard' ? 'min-h-[170px] sm:min-h-[200px] lg:min-h-[230px]' : 'min-h-[104px]',
        className,
      )}
    >
      <span className="absolute left-3 top-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
        Advertisement
      </span>
      <div className="flex flex-col items-center gap-1.5 px-4 py-8 text-center" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="h-6 w-6 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <path d="M3 10h18M8 5v14" />
        </svg>
        <span className="text-sm font-medium text-slate-500">{note ?? 'Ad space'}</span>
        <span className="font-mono text-[11px] text-slate-500">{FORMAT_HINT[format]}</span>
      </div>
    </aside>
  );
}
