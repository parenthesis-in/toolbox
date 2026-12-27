import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import AdSlot from '@/components/AdSlot';
import Breadcrumbs from '@/components/Breadcrumbs';
import CategoryIcon from '@/components/CategoryIcon';
import StructuredData from '@/components/StructuredData';
import ToolCard from '@/components/ToolCard';
import { CATEGORIES, getActiveCategories, isCategory } from '@/lib/categories';
import { getToolsByCategory, tools } from '@/lib/registry';
import { breadcrumbSchema, categoryMetadata, collectionPageSchema, type Crumb } from '@/lib/seo';
import type { Category } from '@/lib/types';
import { toolUrl } from '@/lib/site';

export const dynamicParams = false;

export function generateStaticParams() {
  return getActiveCategories(tools).map((category) => ({ category: category.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category } = await params;
  if (!isCategory(category)) return {};
  const list = getToolsByCategory(category);
  if (list.length === 0) return {};
  return categoryMetadata(CATEGORIES[category], list);
}

export default async function CategoryHubPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  if (!isCategory(category)) notFound();
  const meta = CATEGORIES[category as Category];
  const list = getToolsByCategory(meta.slug);
  if (list.length === 0) notFound();

  const otherCategories = getActiveCategories(tools).filter((c) => c.slug !== meta.slug);
  const crumbs: Crumb[] = [
    { name: 'Home', path: '/' },
    { name: 'Tools', path: '/tools/' },
    { name: meta.name, path: `/tools/${meta.slug}/` },
  ];

  return (
    <>
      <StructuredData data={[collectionPageSchema(meta, list), breadcrumbSchema(crumbs)]} />
      <div className="container-page py-6 sm:py-8">
        <Breadcrumbs items={crumbs} />

        <header className="mt-5 max-w-3xl">
          <div className="flex items-center gap-3">
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${meta.accent}`}>
              <CategoryIcon category={meta.slug} className="h-5 w-5" />
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{meta.name}</h1>
          </div>
          <p className="mt-4 text-[17px] leading-8 text-slate-600">{meta.intro}</p>
          <p className="mt-4 text-sm text-slate-500">
            {list.length} free {list.length === 1 ? 'tool' : 'tools'} · works offline · nothing uploaded
          </p>
        </header>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} headingLevel="h2" showCategory={false} />
          ))}
        </div>

        {/* Reserved ad space — below the tool grid */}
        <AdSlot format="leaderboard" className="mt-10" />

        <section aria-labelledby="other-categories" className="mt-12 border-t border-slate-200 pt-8">
          <h2 id="other-categories" className="text-lg font-bold text-slate-900">
            Explore other categories
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {otherCategories.map((c) => (
              <Link
                key={c.slug}
                href={`/tools/${c.slug}/`}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-brand-200 hover:text-brand-700"
              >
                <CategoryIcon category={c.slug} className="h-4 w-4 text-brand-600" />
                {c.name}
              </Link>
            ))}
            <Link
              href="/tools/"
              className="inline-flex items-center gap-2 rounded-lg border border-dashed border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:border-brand-300 hover:text-brand-700"
            >
              All tools →
            </Link>
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-bold text-slate-900">Popular in {meta.name}</h2>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {list.slice(0, 5).map((tool) => (
              <li key={tool.slug}>
                <Link href={toolUrl(tool.category, tool.slug)} className="link">
                  {tool.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
