import Link from 'next/link';
import { CATEGORIES } from '@/lib/categories';
import { toolUrl } from '@/lib/site';
import type { Category, ToolSummary } from '@/lib/types';
import CategoryIcon from './CategoryIcon';

export interface ToolCardTool {
  slug: string;
  name: string;
  category: Category;
  description: string;
}

/**
 * Card linking to a tool. Used on the homepage, category hubs, /tools/ explorer
 * and related-tool sections.
 */
export default function ToolCard({
  tool,
  headingLevel = 'h3',
  showCategory = true,
}: {
  tool: ToolSummary | ToolCardTool;
  headingLevel?: 'h2' | 'h3';
  showCategory?: boolean;
}) {
  const meta = CATEGORIES[tool.category];
  const Heading = headingLevel;
  return (
    <Link
      href={toolUrl(tool.category, tool.slug)}
      className="group flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift focus-visible:-translate-y-0.5"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-100">
          <CategoryIcon category={tool.category} className="h-[18px] w-[18px]" />
        </span>
        <svg
          viewBox="0 0 24 24"
          className="mt-1 h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </div>
      <Heading className="mt-3.5 text-[15px] font-bold leading-snug text-slate-900 group-hover:text-brand-700">
        {tool.name}
      </Heading>
      <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600">{tool.description}</p>
      {showCategory ? (
        <span className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{meta.label}</span>
      ) : null}
    </Link>
  );
}
