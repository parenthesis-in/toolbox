import Link from 'next/link';
import CategoryIcon from '@/components/CategoryIcon';
import BannerAd from '@/components/BannerAd';
import InstallButton from '@/components/InstallButton';
import PersonalTools from '@/components/PersonalTools';
import StructuredData from '@/components/StructuredData';
import ToolCard from '@/components/ToolCard';
import { CATEGORIES, CATEGORY_ORDER, countByCategory } from '@/lib/categories';
import { getDictionary, type Locale } from '@/lib/i18n';
import { getPhase1Tools, getTool } from '@/lib/registry';
import { organizationSchema, websiteSchema } from '@/lib/seo';
import { toolUrl } from '@/lib/site';
import type { Category, ToolEntry } from '@/lib/types';

/** "Popular right now" pills under the hero. */
const POPULAR_NOW = ['json-formatter', 'word-counter', 'image-compressor', 'gst-calculator', 'qr-code-generator', 'password-generator'];

/** Featured cards in the "Popular tools" section. */
const FEATURED_SLUGS = [
  'word-counter',
  'json-formatter',
  'image-compressor',
  'gst-calculator',
  'emi-calculator',
  'qr-code-generator',
  'password-generator',
  'base64-encoder-decoder',
];

const CATEGORY_TITLES: Record<Category, string> = {
  text: 'Text',
  developer: 'Developer',
  image: 'Image',
  pdf: 'PDF',
  calculators: 'Calculators',
  converters: 'Converters',
  generators: 'Generators',
  files: 'Files',
  'date-time': 'Date & Time',
};

/** Short category blurbs for the homepage grid (English; Hindi uses CATEGORIES[slug].blurbHi). */
const CATEGORY_BLURBS: Partial<Record<Category, string>> = {
  text: 'Format, clean, count and convert text',
  developer: 'Format, validate, encode, hash and decode',
  image: 'Compress, resize and convert images locally',
  calculators: 'GST, EMI, salary, BMI and everyday maths',
  generators: 'QR codes, passwords and colour palettes',
  pdf: 'Merge, split, rotate, extract and convert PDF pages',
  converters: 'Length, weight, temperature, data and more units',
  files: 'Sizes, extensions, MIME types, data viewers and Markdown',
  'date-time': 'Time zones, date maths, formatting and timers',
};

const FEATURE_ICONS = [
  <>
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </>,
  <>
    <circle cx="12" cy="13" r="8" />
    <path d="M12 9v4l2.5 1.5" />
    <path d="M9 2h6" />
  </>,
  <>
    <path d="M12 3v12" />
    <path d="m7 11 5 5 5-5" />
    <path d="M5 21h14" />
  </>,
];

/**
 * Homepage body shared by the English (`/`) and Hindi (`/hi/`) routes (Phase 4).
 * The English output is unchanged; Hindi pulls its copy from the dictionary and the
 * Hindi category metadata while linking to the same (English) tool pages.
 */
export default function HomeContent({ locale = 'en' }: { locale?: Locale }) {
  const d = getDictionary(locale);
  const phase1 = getPhase1Tools();
  const counts = countByCategory(phase1);
  const featured = FEATURED_SLUGS.map((slug) => getTool(slug)).filter((t): t is ToolEntry => Boolean(t));
  const popularNow = POPULAR_NOW.map((slug) => getTool(slug)).filter((t): t is ToolEntry => Boolean(t));
  const categoryHref = (slug: Category) => (locale === 'hi' ? `/hi/tools/${slug}/` : `/tools/${slug}/`);
  const browseHref = d.home.browseAllHref;

  return (
    <>
      <StructuredData data={[websiteSchema(locale), organizationSchema()]} />

      {/* Hero — light, centred (reference theme) */}
      <section className="hero-soft border-b border-slate-200/80">
        <div className="container-page pb-12 pt-12 text-center sm:pb-16 sm:pt-16">
          <h1 className="mx-auto max-w-3xl text-balance text-3xl font-extrabold leading-[1.14] tracking-tight text-slate-900 sm:text-[42px] sm:leading-[1.1] lg:text-[46px]">
            {d.home.heroTitleBefore}
            <span className="text-brand-600">{d.home.heroTitleHighlight}</span>
            {d.home.heroTitleAfter}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-balance text-[15px] leading-7 text-slate-600 sm:text-base">
            {d.home.heroSubtitle}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <InstallButton variant="hero" locale={locale} />
            <Link href={browseHref} className="btn btn-secondary btn-lg">
              {d.home.browseAll}
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          </div>

          <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 text-[13px] text-slate-500 sm:gap-x-2.5">
            {d.home.trustLine.map((item, index) => (
              <li key={item} className="flex items-center gap-2.5">
                {/* Dots only from sm up, so a wrapped mobile line never starts with a stray separator. */}
                {index > 0 ? <span className="hidden h-1 w-1 rounded-full bg-slate-300 sm:inline-block" aria-hidden="true" /> : null}
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-2 gap-y-2 text-[13px]">
            <span className="mr-1 font-semibold text-slate-900">{d.home.popularNow}</span>
            {popularNow.map((tool) => (
              <Link
                key={tool.slug}
                href={toolUrl(tool.category, tool.slug)}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm transition hover:border-brand-300 hover:text-brand-700"
              >
                {locale === 'hi' ? tool.nameHi ?? tool.name : tool.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Pinned tools + recently used tools (rendered only when this browser has data) */}
      <PersonalTools locale={locale} className="container-page pt-10 sm:pt-12" />

      {/* Browse by category — all nine fixed hubs are live */}
      <section id="categories" aria-labelledby="categories-heading" className="container-page scroll-mt-24 pt-12 sm:pt-14">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="categories-heading" className="text-xl font-bold tracking-tight text-slate-900">
            {d.home.categoriesHeading}
          </h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
            {d.home.categoriesCount(CATEGORY_ORDER.length)}
          </span>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORY_ORDER.map((slug) => {
            const meta = CATEGORIES[slug];
            const count = counts[slug];
            const title = locale === 'hi' ? meta.labelHi ?? meta.nameHi ?? meta.name : CATEGORY_TITLES[slug];
            const blurb =
              locale === 'hi' ? meta.blurbHi ?? meta.taglineHi ?? meta.tagline : CATEGORY_BLURBS[slug] ?? meta.tagline;

            if (count > 0) {
              return (
                <Link
                  key={slug}
                  href={categoryHref(slug)}
                  className="group flex items-start gap-3.5 rounded-xl border border-slate-200 bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift"
                >
                  <span className="mt-0.5 shrink-0 text-brand-600">
                    <CategoryIcon category={slug} className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[15px] font-bold leading-tight text-slate-900 group-hover:text-brand-700">{title}</span>
                    <span className="mt-1 block text-[13px] leading-5 text-slate-600">{blurb}</span>
                    <span className="mt-1.5 block text-xs text-slate-500">{d.home.toolCount(count)}</span>
                  </span>
                </Link>
              );
            }

            return (
              <div key={slug} className="flex items-start gap-3.5 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-4">
                <span className="mt-0.5 shrink-0 text-slate-400">
                  <CategoryIcon category={slug} className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-bold leading-tight text-slate-700">{title}</span>
                  <span className="mt-1 block text-[13px] leading-5 text-slate-500">{meta.tagline}</span>
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Popular tools — the leaderboard banner sits directly below the heading (below the fold) */}
      <section aria-labelledby="featured-heading" className="container-page pt-12 sm:pt-14">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="featured-heading" className="text-xl font-bold tracking-tight text-slate-900">
            {d.home.featuredHeading}
          </h2>
          <Link href={browseHref} className="link text-sm">
            {d.home.viewAllTools(phase1.length)}
          </Link>
        </div>

        <BannerAd className="mt-5" locale={locale} />

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} locale={locale} />
          ))}
        </div>
      </section>

      {/* Trust features */}
      <section aria-label={d.home.whyAria} className="container-page pt-14 sm:pt-16">
        <div className="grid gap-8 border-t border-slate-200 pt-10 sm:grid-cols-3">
          {d.home.features.map((item, index) => (
            <div key={item.title} className="flex items-start gap-3.5">
              <span className="mt-0.5 shrink-0 text-slate-700">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {FEATURE_ICONS[index]}
                </svg>
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                <p className="mt-1.5 text-[13px] leading-6 text-slate-600">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Homepage prose (~150 words, keyword-rich, kept visually quiet) */}
      <section className="container-page pt-12 sm:pt-14">
        <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-slate-50/60 p-6 sm:p-8">
          <h2 className="text-lg font-bold tracking-tight text-slate-900">{d.home.proseHeading}</h2>
          <div className="prose-block mt-3 text-[15px]">
            {d.home.prose.map((paragraph) => (
              <p key={paragraph.slice(0, 32)}>{paragraph}</p>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
