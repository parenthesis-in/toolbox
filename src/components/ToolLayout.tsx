import Link from 'next/link';
import ToolMount from '@/content/registry';
import { CATEGORIES } from '@/lib/categories';
import { getToolsByCategory, toolBySlug } from '@/lib/registry';
import {
  breadcrumbSchema,
  faqSchema,
  howToSchema,
  softwareApplicationSchema,
  type Crumb,
} from '@/lib/seo';
import { toolUrl } from '@/lib/site';
import type { ToolEntry } from '@/lib/types';
import { formatDisplayDate } from '@/lib/utils';
import Breadcrumbs from './Breadcrumbs';
import CategoryIcon from './CategoryIcon';
import FaqSection from './FaqSection';
import PrivacyBadge from './PrivacyBadge';
import RelatedTools from './RelatedTools';
import StructuredData from './StructuredData';

/**
 * Generic tool page template (PRD §8.3). Order:
 * Breadcrumb → H1 → Intro → Tool UI → Privacy note → How-to → Features → About → FAQ → Related → Last updated.
 * Emits SoftwareApplication + FAQPage + HowTo + BreadcrumbList JSON-LD.
 */
export default function ToolLayout({ tool }: { tool: ToolEntry }) {
  const meta = CATEGORIES[tool.category];
  const path = toolUrl(tool.category, tool.slug);
  const related = tool.related
    .map((slug) => toolBySlug.get(slug))
    .filter((t): t is ToolEntry => Boolean(t) && t!.slug !== tool.slug);
  const siblings = getToolsByCategory(tool.category).filter((t) => t.slug !== tool.slug);

  const crumbs: Crumb[] = [
    { name: 'Home', path: '/' },
    { name: 'Tools', path: '/tools/' },
    { name: meta.name, path: `/tools/${tool.category}/` },
    { name: tool.name, path },
  ];

  return (
    <>
      <StructuredData
        data={[
          softwareApplicationSchema(tool),
          faqSchema(tool),
          howToSchema(tool),
          breadcrumbSchema(crumbs),
        ]}
      />

      <div className="container-page py-6 sm:py-8">
        <Breadcrumbs items={crumbs} />

        <header className="mt-5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className={`badge ring-1 ${meta.accent}`}>
              <CategoryIcon category={tool.category} className="h-3.5 w-3.5" />
              {meta.label}
            </span>
            {tool.offlineCapable ? (
              <span className="badge bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                Works offline
              </span>
            ) : null}
            <span className="badge bg-white text-slate-600 ring-1 ring-slate-200">Free · No sign-up</span>
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{tool.name}</h1>
          <p className="mt-3 text-lg leading-8 text-slate-600">{tool.intro}</p>
        </header>

        {/* Tool UI — above the fold, no ads or banners before it. */}
        <div className="mt-6">
          <ToolMount slug={tool.slug} name={tool.name} />
        </div>

        <div className="mt-6">
          <PrivacyBadge />
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_290px]">
          <div className="min-w-0">
            <section id="how-to" aria-labelledby="how-to-heading">
              <h2 id="how-to-heading" className="text-2xl font-bold tracking-tight text-slate-900">
                How to use {tool.name}
              </h2>
              <ol className="mt-5 space-y-4">
                {tool.howTo.map((step, index) => (
                  <li key={index} className="flex gap-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white" aria-hidden="true">
                      {index + 1}
                    </span>
                    <span className="pt-0.5 leading-7 text-slate-700">{step}</span>
                  </li>
                ))}
              </ol>
            </section>

            <section id="features" aria-labelledby="features-heading" className="mt-10">
              <h2 id="features-heading" className="text-2xl font-bold tracking-tight text-slate-900">
                Features
              </h2>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {tool.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-700">
                    <svg viewBox="0 0 24 24" className="mt-1 h-4 w-4 shrink-0 text-brand-600" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section id="about" aria-labelledby="about-heading" className="mt-10">
              <h2 id="about-heading" className="text-2xl font-bold tracking-tight text-slate-900">
                About {tool.name}
              </h2>
              <div className="prose-block mt-4">
                {tool.about.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
              {tool.fileSupport?.length || tool.maxFileSizeMB ? (
                <dl className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm sm:grid-cols-2">
                  {tool.fileSupport?.length ? (
                    <div>
                      <dt className="font-semibold text-slate-900">Supported files</dt>
                      <dd className="mt-1 text-slate-600">{tool.fileSupport.join(', ')}</dd>
                    </div>
                  ) : null}
                  {tool.maxFileSizeMB ? (
                    <div>
                      <dt className="font-semibold text-slate-900">File size limit</dt>
                      <dd className="mt-1 text-slate-600">Up to {tool.maxFileSizeMB} MB per file</dd>
                    </div>
                  ) : null}
                </dl>
              ) : null}
            </section>

            <FaqSection items={tool.faq} />
          </div>

          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start" aria-label="Tool information">
            <div className="card p-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">At a glance</h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-slate-500">Category</dt>
                  <dd>
                    <Link href={`/tools/${tool.category}/`} className="link">
                      {meta.name}
                    </Link>
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-slate-500">Price</dt>
                  <dd className="font-medium text-slate-800">Free forever</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-slate-500">Works offline</dt>
                  <dd className="font-medium text-slate-800">{tool.offlineCapable ? 'Yes, after install' : 'Online only'}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-slate-500">Processing</dt>
                  <dd className="font-medium text-slate-800">On your device</dd>
                </div>
                {tool.maxFileSizeMB ? (
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-slate-500">Max file size</dt>
                    <dd className="font-medium text-slate-800">{tool.maxFileSizeMB} MB</dd>
                  </div>
                ) : null}
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-slate-500">Updated</dt>
                  <dd>
                    <time dateTime={tool.lastUpdated} className="font-medium text-slate-800">
                      {formatDisplayDate(tool.lastUpdated)}
                    </time>
                  </dd>
                </div>
              </dl>
            </div>

            {siblings.length > 0 ? (
              <div className="card p-5">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">More {meta.label.toLowerCase()} tools</h2>
                <ul className="mt-3 space-y-1">
                  {siblings.map((sibling) => (
                    <li key={sibling.slug}>
                      <Link
                        href={toolUrl(sibling.category, sibling.slug)}
                        className="flex items-center justify-between gap-2 rounded-lg px-2 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-brand-700"
                      >
                        {sibling.name}
                        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0 text-slate-300" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="m9 6 6 6-6 6" />
                        </svg>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link href={`/tools/${tool.category}/`} className="link mt-3 inline-block text-sm">
                  View all {meta.name.toLowerCase()} →
                </Link>
              </div>
            ) : null}
          </aside>
        </div>

        <div className="mt-12">
          <RelatedTools tools={related} />
        </div>

        <p className="mt-10 border-t border-slate-200 pt-5 text-xs text-slate-500">
          Last updated:{' '}
          <time dateTime={tool.lastUpdated}>{formatDisplayDate(tool.lastUpdated)}</time> · Written and maintained by the
          Toolbox team.
        </p>
      </div>
    </>
  );
}
