import type { Metadata } from 'next';
import Link from 'next/link';
import BannerAd from '@/components/BannerAd';
import StructuredData from '@/components/StructuredData';
import { getActiveCategories } from '@/lib/categories';
import { getPhase1Tools, tools } from '@/lib/registry';
import { breadcrumbSchema, pageAlternates } from '@/lib/seo';
import { absUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: { absolute: 'About Toolbox — Private, Offline-Ready Browser Tools' },
  description:
    'How Toolbox works: static pages, client-side processing, no uploads, an installable offline app and localized core pages. See everything that is live today.',
  alternates: pageAlternates('/about/'),
};

const crumbs = [
  { name: 'Home', path: '/' },
  { name: 'About', path: '/about/' },
];

const PRINCIPLES = [
  {
    title: 'Runs in your browser',
    body: 'Formatting, hashing, image compression and every calculation use standard browser APIs — JavaScript, Web Crypto, Canvas, Web Workers. Your input is processed in the tab you are looking at and is gone when you close it.',
    icon: (
      <path d="M4 5h16v11H4zM2 20h20M9 16v4M15 16v4" />
    ),
  },
  {
    title: 'Static by design',
    body: 'Toolbox is pre-rendered into plain HTML, CSS and JavaScript files and served from a CDN. There is no application server, no database and no API that could receive your files — even if we wanted one.',
    icon: <path d="M12 3 3 8l9 5 9-5-9-5ZM3 13l9 5 9-5M3 17.5l9 5 9-5" />,
  },
  {
    title: 'Installable and offline',
    body: 'Add Toolbox to your home screen or desktop as a Progressive Web App. A service worker caches the app shell and all launch tools, so word counters, JSON tools, calculators and generators keep working without a connection.',
    icon: <path d="M12 3v12m-5-4 5 5 5-5M5 21h14" />,
  },
];

export default function AboutPage() {
  const phase1 = getPhase1Tools();
  const categories = getActiveCategories(tools);

  return (
    <>
      <StructuredData
        data={[
          breadcrumbSchema(crumbs),
          {
            '@context': 'https://schema.org',
            '@type': 'AboutPage',
            name: 'About Toolbox',
            url: absUrl('/about/'),
          },
        ]}
      />
      <div className="container-page py-10 sm:py-14">
        <div className="mx-auto max-w-3xl">
          <p className="eyebrow">About</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Tools that stay on your device
          </h1>
          <p className="mt-4 text-lg leading-8 text-slate-600">
            Toolbox is a free collection of {phase1.length} everyday utilities — word counters, developer helpers,
            image tools, calculators and generators — built on one simple rule: your files and inputs never leave your
            browser.
          </p>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {PRINCIPLES.map((item) => (
              <div key={item.title} className="card p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {item.icon}
                  </svg>
                </span>
                <h2 className="mt-4 text-base font-bold text-slate-900">{item.title}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">{item.body}</p>
              </div>
            ))}
          </div>

          <div className="prose-block mt-12">
            <h2 className="mb-4 text-2xl font-bold tracking-tight text-slate-900">Why privacy-first?</h2>
            <p>
              Most “free online tools” pay for themselves by watching what you paste into them. A resume, a JSON
              payload with API keys, a passport scan or a salary sheet all end up on a server you cannot audit. We
              think everyday utilities should not require that trade. When processing happens inside your browser,
              there is nothing to leak, nothing to retain and nothing to sell.
            </p>
            <p>
              The same architecture makes Toolbox fast. Pages are pre-rendered at build time, so content is visible
              immediately and every tool page is readable by search engines without executing JavaScript. Install the
              app and the launch tools are cached on your device — useful when the Wi-Fi drops or you would rather
              not connect at all.
            </p>

            <h2 className="mb-4 mt-10 text-2xl font-bold tracking-tight text-slate-900">What is available today</h2>
            <p>
              Toolbox includes {phase1.length} tools across {categories.length} categories:{' '}
              {categories.map((c) => c.name).join(', ')}. Every one of them works offline after install. Alongside the
              original launch set you will find PDF merging, splitting, rotation and page-to-image conversion, unit and
              data converters, date and time utilities, CSS generators, a barcode generator, JSON, XML and CSV viewers,
              file lookups and code formatters — each built to the same browser-only standard. The homepage, category
              hubs and guides are also available in Hindi, and an installed app can receive shared files from your
              device’s share menu. You can pin favourite tools and see a recently used list, both kept only in your
              browser.
            </p>

            <h2 className="mb-4 mt-10 text-2xl font-bold tracking-tight text-slate-900">How Toolbox stays free</h2>
            <p>
              Toolbox has near-zero running costs because it is a set of static files on a CDN. A single house banner
              (the supplied “quieter corner” creative) appears on every page; on tool pages it sits below the FAQ and
              related tools, never above the tool’s interface, and no ad network receives your data or file contents.
              An optional one-time{' '}
              <Link href="/pro/" className="link">
                Toolbox Pro licence
              </Link>{' '}
              hides the house banner for supporters, but every tool stays free.
            </p>
          </div>

          <div className="mt-12 flex flex-wrap gap-3">
            <Link href="/tools/" className="btn btn-primary">
              Browse all {phase1.length} tools
            </Link>
            <Link href="/offline/" className="btn btn-secondary">
              Install &amp; offline guide
            </Link>
            <Link href="/privacy/" className="btn btn-secondary">
              Read the privacy policy
            </Link>
            <Link href="/pro/" className="btn btn-secondary">
              Toolbox Pro
            </Link>
          </div>

          <BannerAd className="mt-12" />
        </div>
      </div>
    </>
  );
}
