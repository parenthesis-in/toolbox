import Link from 'next/link';
import { CATEGORIES } from '@/lib/categories';
import type { Locale } from '@/lib/i18n';
import { toolUrl } from '@/lib/site';
import type { Category, ToolSummary } from '@/lib/types';
import CategoryIcon from './CategoryIcon';
import PinButton from './PinButton';

export interface ToolCardTool {
  slug: string;
  name: string;
  category: Category;
  description: string;
  nameHi?: string;
  descriptionHi?: string;
}

/**
 * Card linking to a tool. Used on the homepage, category hubs, /tools/ explorer,
 * related-tool sections and the personal "Pinned tools" grid. On /hi/ hubs
 * (`locale="hi"`) the card shows the Hindi name/description and category label while
 * still linking to the (English) tool page. A local-only PinButton sits in the top-right
 * corner (as a sibling of the link, never nested inside it).
 */
export default function ToolCard({
  tool,
  headingLevel = 'h3',
  showCategory = true,
  locale = 'en',
}: {
  tool: ToolSummary | ToolCardTool;
  headingLevel?: 'h2' | 'h3';
  showCategory?: boolean;
  locale?: Locale;
}) {
  const meta = CATEGORIES[tool.category];
  const Heading = headingLevel;
  const name = locale === 'hi' ? tool.nameHi ?? tool.name : tool.name;
  const description = locale === 'hi' ? tool.descriptionHi ?? tool.description : tool.description;
  const categoryLabel = locale === 'hi' ? meta.labelHi ?? meta.label : meta.label;
  return (
    <div className="relative h-full">
      <Link
        href={toolUrl(tool.category, tool.slug)}
        className="group flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift focus-visible:-translate-y-0.5"
      >
        <div className="flex items-start justify-between gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-100">
            <CategoryIcon category={tool.category} className="h-[18px] w-[18px]" />
          </span>
          {/* Space reserved for the pin button overlay (sibling of the link). */}
          <span className="h-7 w-7 shrink-0" aria-hidden="true" />
        </div>
        <Heading className="mt-3.5 text-[15px] font-bold leading-snug text-slate-900 group-hover:text-brand-700">
          {name}
        </Heading>
        <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600">{description}</p>
        {showCategory ? (
          <span className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{categoryLabel}</span>
        ) : null}
      </Link>
      <PinButton slug={tool.slug} name={name} locale={locale} className="absolute right-3 top-3" />
    </div>
  );
}
