'use client';

import Link from 'next/link';
import CategoryIcon from '@/components/CategoryIcon';
import ToolCard from '@/components/ToolCard';
import { getDictionary, type Locale } from '@/lib/i18n';
import { clearToolHistory } from '@/lib/personal-tools';
import { toolUrl } from '@/lib/site';
import { useToolIndex } from '@/lib/tool-index-client';
import { usePinnedTools, useToolHistory } from '@/lib/use-personal-tools';
import { cn } from '@/lib/utils';

/**
 * On-device personal sections: "Pinned tools" and "Recently used".
 *
 * Both lists live in localStorage (see lib/personal-tools.ts) and store only tool
 * slugs; the slim /search-index.json resolves them to names, descriptions and Hindi
 * names. Renders nothing on a first visit (or in static HTML), so pages without
 * pins/history are unchanged; pinned/unpinned and history changes update instantly
 * here and in other open tabs.
 */
export default function PersonalTools({ locale = 'en', className }: { locale?: Locale; className?: string }) {
  const d = getDictionary(locale).personal;
  const pinnedSlugs = usePinnedTools();
  const history = useToolHistory();
  const index = useToolIndex();

  if (!index) return null;
  const bySlug = new Map(index.map((tool) => [tool.slug, tool]));
  const pinnedTools = pinnedSlugs.map((slug) => bySlug.get(slug)).filter((tool): tool is NonNullable<typeof tool> => Boolean(tool));
  const recentTools = history.map((entry) => bySlug.get(entry.slug)).filter((tool): tool is NonNullable<typeof tool> => Boolean(tool));
  if (pinnedTools.length === 0 && recentTools.length === 0) return null;

  return (
    <div className={cn('space-y-8', className)}>
      {pinnedTools.length > 0 ? (
        <section aria-labelledby="pinned-tools-heading" data-personal-section="pinned">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="pinned-tools-heading" className="text-xl font-bold tracking-tight text-slate-900">
              {d.pinnedHeading}
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">{pinnedTools.length}</span>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {pinnedTools.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} locale={locale} />
            ))}
          </div>
        </section>
      ) : null}

      {recentTools.length > 0 ? (
        <section aria-labelledby="recent-tools-heading" data-personal-section="history">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="recent-tools-heading" className="text-xl font-bold tracking-tight text-slate-900">
              {d.recentHeading}
            </h2>
            <button
              type="button"
              onClick={() => clearToolHistory()}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-1"
            >
              {d.clearHistory}
            </button>
          </div>
          <ul className="mt-3 flex flex-wrap gap-2">
            {recentTools.map((tool) => {
              const name = locale === 'hi' ? tool.nameHi ?? tool.name : tool.name;
              return (
                <li key={tool.slug}>
                  <Link
                    href={toolUrl(tool.category, tool.slug)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:border-brand-300 hover:text-brand-700"
                  >
                    <CategoryIcon category={tool.category} className="h-3.5 w-3.5 text-brand-600" />
                    {name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
