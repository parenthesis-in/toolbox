import Link from 'next/link';
import BannerAd from '@/components/BannerAd';
import Breadcrumbs from '@/components/Breadcrumbs';
import CategoryIcon from '@/components/CategoryIcon';
import StructuredData from '@/components/StructuredData';
import ToolCard from '@/components/ToolCard';
import { getActiveCategories, type CategoryMeta } from '@/lib/categories';
import { getDictionary, type Locale } from '@/lib/i18n';
import { getToolsByCategory, tools } from '@/lib/registry';
import { breadcrumbSchema, collectionPageSchema, type Crumb } from '@/lib/seo';
import { toolUrl } from '@/lib/site';

/**
 * Category hub body shared by the English `/tools/<category>/` and Hindi
 * `/hi/tools/<category>/` pages (Phase 4). English output is identical to Phase 3;
 * Hindi uses the translated category metadata and tool names/descriptions, and every
 * card still opens the same (English) tool page.
 */
export default function CategoryHubContent({ meta, locale = 'en' }: { meta: CategoryMeta; locale?: Locale }) {
  const hi = locale === 'hi';
  const list = getToolsByCategory(meta.slug);
  const d = getDictionary(locale);
  const otherCategories = getActiveCategories(tools).filter((c) => c.slug !== meta.slug);
  const name = hi ? meta.nameHi ?? meta.name : meta.name;
  const intro = hi ? meta.introHi ?? meta.intro : meta.intro;
  const hubPath = hi ? `/hi/tools/${meta.slug}/` : `/tools/${meta.slug}/`;
  const categoryHref = (slug: string) => (hi ? `/hi/tools/${slug}/` : `/tools/${slug}/`);
  const categoryName = (c: CategoryMeta) => (hi ? c.nameHi ?? c.name : c.name);

  const crumbs: Crumb[] = hi
    ? [
        { name: d.hub.home, path: '/hi/' },
        { name, path: hubPath },
      ]
    : [
        { name: d.hub.home, path: '/' },
        { name: d.hub.tools, path: '/tools/' },
        { name, path: hubPath },
      ];

  return (
    <>
      <StructuredData data={[collectionPageSchema(meta, list, locale), breadcrumbSchema(crumbs)]} />
      <div className="container-page py-6 sm:py-8">
        <Breadcrumbs items={crumbs} />

        <header className="mt-5 max-w-3xl">
          <div className="flex items-center gap-3">
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${meta.accent}`}>
              <CategoryIcon category={meta.slug} className="h-5 w-5" />
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{name}</h1>
          </div>
          <p className="mt-4 text-[17px] leading-8 text-slate-600">{intro}</p>
          <p className="mt-4 text-sm text-slate-500">{d.hub.toolCountLine(list.length)}</p>
          {hi && d.hub.interfaceNote ? <p className="mt-1.5 text-xs text-slate-500">{d.hub.interfaceNote}</p> : null}
        </header>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} headingLevel="h2" showCategory={false} locale={locale} />
          ))}
        </div>

        {/* Leaderboard banner — below the tool grid */}
        <BannerAd className="mt-10" locale={locale} />

        <section aria-labelledby="other-categories" className="mt-12 border-t border-slate-200 pt-8">
          <h2 id="other-categories" className="text-lg font-bold text-slate-900">
            {d.hub.exploreOther}
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {otherCategories.map((c) => (
              <Link
                key={c.slug}
                href={categoryHref(c.slug)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-brand-200 hover:text-brand-700"
              >
                <CategoryIcon category={c.slug} className="h-4 w-4 text-brand-600" />
                {categoryName(c)}
              </Link>
            ))}
            <Link
              href={d.hub.allToolsHref}
              className="inline-flex items-center gap-2 rounded-lg border border-dashed border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:border-brand-300 hover:text-brand-700"
            >
              {d.hub.allTools}
            </Link>
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-bold text-slate-900">{d.hub.popularIn(name)}</h2>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {list.slice(0, 5).map((tool) => (
              <li key={tool.slug}>
                <Link href={toolUrl(tool.category, tool.slug)} className="link">
                  {hi ? tool.nameHi ?? tool.name : tool.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
