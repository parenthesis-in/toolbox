import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import CategoryIcon from '@/components/CategoryIcon';
import InstallButton from '@/components/InstallButton';
import StructuredData from '@/components/StructuredData';
import ToolCard from '@/components/ToolCard';
import ToolSearch from '@/components/ToolSearch';
import { countByCategory, getActiveCategories } from '@/lib/categories';
import { getPhase1Tools, getTool, tools } from '@/lib/registry';
import { HOME_TITLE, organizationSchema, websiteSchema } from '@/lib/seo';
import { SITE } from '@/lib/site';
import type { ToolEntry } from '@/lib/types';
import { toSummary } from '@/lib/types';

export const metadata: Metadata = {
  title: { absolute: HOME_TITLE },
  description: SITE.description,
  alternates: { canonical: '/' },
};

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

const TRUST_POINTS = ['Runs in your browser', 'No file uploads', 'No account needed', 'Works offline after install'];

function SearchFallback() {
  return (
    <div className="relative w-full max-w-2xl" aria-hidden="true">
      <div className="h-[58px] w-full rounded-2xl bg-white/95 shadow-lift" />
    </div>
  );
}

export default function HomePage() {
  const phase1 = getPhase1Tools();
  const categories = getActiveCategories(tools);
  const counts = countByCategory(phase1);
  const searchIndex = phase1.map(toSummary);
  const featured = FEATURED_SLUGS.map((slug) => getTool(slug)).filter((t): t is ToolEntry => Boolean(t));

  return (
    <>
      <StructuredData data={[websiteSchema(), organizationSchema()]} />

      {/* Hero */}
      <section className="relative overflow-hidden bg-ink hero-grid text-white">
        <div className="container-page relative pb-16 pt-14 sm:pb-20 sm:pt-20">
          <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-brand-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              {phase1.length} free tools · {categories.length} categories · 0 bytes uploaded
            </p>

            <h1 className="mt-6 text-balance text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Free Online Tools That <span className="text-brand-300">Never Upload</span> Your Files — Installable Offline
            </h1>

            <p className="mt-5 max-w-2xl text-balance text-base leading-8 text-slate-300 sm:text-lg">
              Count words, format JSON, compress images, calculate GST and EMI, generate QR codes and more — every
              tool runs entirely inside your browser. No uploads, no sign-ups, no servers touching your data.
            </p>

            <div className="mt-8 flex w-full justify-center">
              <Suspense fallback={<SearchFallback />}>
                <ToolSearch tools={searchIndex} />
              </Suspense>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link href="/tools/" className="btn btn-dark">
                Browse all {phase1.length} tools
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
              <InstallButton />
            </div>

            <p className="mt-8 text-sm font-medium text-slate-300">
              100% browser-based. No upload. No server. Works offline.
            </p>
            <ul className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-400">
              {TRUST_POINTS.map((point) => (
                <li key={point} className="flex items-center gap-1.5">
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-emerald-400" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Stats strip */}
      <section aria-label="Toolbox in numbers" className="border-b border-slate-200 bg-white">
        <div className="container-page grid grid-cols-2 gap-6 py-8 sm:grid-cols-4">
          {[
            { value: String(phase1.length), label: 'Free tools at launch' },
            { value: String(categories.length), label: 'Tool categories' },
            { value: '0', label: 'Files uploaded — ever' },
            { value: '100%', label: 'Processing on your device' },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="text-3xl font-extrabold tracking-tight text-slate-900">{stat.value}</div>
              <div className="mt-1 text-sm text-slate-500">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Category grid */}
      <section aria-labelledby="categories-heading" className="container-page pt-14 sm:pt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Browse by category</p>
            <h2 id="categories-heading" className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
              Pick a toolbox
            </h2>
          </div>
          <Link href="/tools/" className="link text-sm">
            View all tools →
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <Link
              key={category.slug}
              href={`/tools/${category.slug}/`}
              className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift"
            >
              <div className="flex items-center justify-between">
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl ring-1 ${category.accent}`}>
                  <CategoryIcon category={category.slug} className="h-5 w-5" />
                </span>
                <span className="badge bg-slate-100 text-slate-600">
                  {counts[category.slug]} {counts[category.slug] === 1 ? 'tool' : 'tools'}
                </span>
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-brand-700">{category.name}</h3>
              <p className="mt-1.5 flex-1 text-sm leading-6 text-slate-600">{category.tagline}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
                Explore {category.nav.toLowerCase()}
                <svg viewBox="0 0 24 24" className="h-4 w-4 transition group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </Link>
          ))}
        </div>
        <p className="mt-4 text-sm text-slate-500">
          PDF, converter, file and date-time tools are on the roadmap for the next releases.
        </p>
      </section>

      {/* Featured tools */}
      <section aria-labelledby="featured-heading" className="container-page pt-14 sm:pt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Most used</p>
            <h2 id="featured-heading" className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
              Featured tools
            </h2>
          </div>
          <Link href="/tools/" className="link text-sm">
            All {phase1.length} tools →
          </Link>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      </section>

      {/* Prose + offline panel */}
      <section className="container-page pt-16">
        <div className="grid gap-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-10 lg:grid-cols-[1.5fr_1fr] lg:items-center">
          <div>
            <p className="eyebrow">Why Toolbox</p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              A toolbox that respects your files — and works without a connection
            </h2>
            <div className="prose-block mt-4">
              <p>
                Most online utilities work the same way: you upload a file, wait for a server you know nothing about,
                and hope it deletes the copy afterwards. Toolbox flips that model. Every tool on this site is a static
                page that does its work locally with JavaScript, the Web Crypto API, Canvas and WebAssembly, so your
                documents, photos, tokens and numbers never leave your device.
              </p>
              <p>
                That architecture also makes Toolbox fast and dependable. Pages load as plain HTML from a CDN, there is
                no account to create, and nothing to pay. Install Toolbox as a Progressive Web App and the app shell
                plus every launch tool is cached on your device: word counters, JSON formatters, Base64 encoders, GST
                and EMI calculators and QR generators keep working on a flight, in a classroom or anywhere the signal
                drops. Free browser tools usually mean a trade-off — here, privacy, speed and offline access come
                together.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-ink p-6 text-white">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-brand-300" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3v12" />
                <path d="m7 11 5 5 5-5" />
                <path d="M5 21h14" />
              </svg>
            </span>
            <h3 className="mt-4 text-xl font-bold">Install once. Use anywhere.</h3>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              Add Toolbox to your home screen or desktop. The app shell and all {phase1.length} launch tools are cached
              for offline use — no app store, no updates to babysit.
            </p>
            <ul className="mt-4 space-y-2 text-sm text-slate-300">
              {['Works in Chrome, Edge, Safari and Firefox', 'Offline-ready after the first visit', 'No storage of your files or inputs'].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <svg viewBox="0 0 24 24" className="mt-1 h-4 w-4 shrink-0 text-emerald-400" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                  {item}
                </li>
              ))}
            </ul>
            <Link href="/offline/" className="btn btn-dark mt-5 w-full">
              How offline mode works
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
