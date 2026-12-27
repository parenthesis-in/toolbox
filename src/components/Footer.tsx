import Link from 'next/link';
import { getActiveCategories } from '@/lib/categories';
import { getTool, tools } from '@/lib/registry';
import { toolUrl } from '@/lib/site';
import { LogoMark } from './Logo';

const POPULAR_SLUGS = [
  'json-formatter',
  'word-counter',
  'image-compressor',
  'gst-calculator',
  'qr-code-generator',
  'password-generator',
];

/** Light footer (reference theme): brand, popular tools, categories, about and legal columns. */
export default function Footer() {
  const categories = getActiveCategories(tools);
  const popular = POPULAR_SLUGS.map((slug) => getTool(slug)).filter((t): t is NonNullable<typeof t> => Boolean(t));
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t border-slate-200 bg-slate-50/70">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]">
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5 rounded-lg" aria-label="Toolbox — home">
            <LogoMark className="h-8 w-8" />
            <span className="text-lg font-extrabold tracking-tight text-slate-900">
              Tool<span className="text-brand-600">box</span>
            </span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-6 text-slate-600">
            Free, privacy-first online tools that run entirely in your browser. No uploads, no accounts — and the core
            tools keep working offline once installed.
          </p>
          <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            Your files never leave your device.
          </p>
        </div>

        <nav aria-label="Popular tools">
          <h2 className="text-sm font-semibold text-slate-900">Tools</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {popular.map((tool) => (
              <li key={tool.slug}>
                <Link href={toolUrl(tool.category, tool.slug)} className="rounded text-slate-600 transition-colors hover:text-brand-700">
                  {tool.name}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/tools/" className="rounded font-medium text-brand-700 transition-colors hover:text-brand-800">
                All tools →
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-label="Categories">
          <h2 className="text-sm font-semibold text-slate-900">Categories</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {categories.map((category) => (
              <li key={category.slug}>
                <Link href={`/tools/${category.slug}/`} className="rounded text-slate-600 transition-colors hover:text-brand-700">
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="About Toolbox">
          <h2 className="text-sm font-semibold text-slate-900">About</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/about/" className="rounded text-slate-600 transition-colors hover:text-brand-700">
                About Toolbox
              </Link>
            </li>
            <li>
              <Link href="/offline/" className="rounded text-slate-600 transition-colors hover:text-brand-700">
                Offline &amp; install guide
              </Link>
            </li>
            <li>
              <Link href="/tools/" className="rounded text-slate-600 transition-colors hover:text-brand-700">
                Browse all tools
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-label="Privacy and security">
          <h2 className="text-sm font-semibold text-slate-900">Privacy &amp; security</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/privacy/" className="rounded text-slate-600 transition-colors hover:text-brand-700">
                Privacy policy
              </Link>
            </li>
            <li>
              <Link href="/terms/" className="rounded text-slate-600 transition-colors hover:text-brand-700">
                Terms of use
              </Link>
            </li>
            <li>
              <Link href="/offline/" className="rounded text-slate-600 transition-colors hover:text-brand-700">
                How offline caching works
              </Link>
            </li>
          </ul>
        </nav>
      </div>

      <div className="border-t border-slate-200">
        <div className="container-page safe-bottom flex flex-col items-start justify-between gap-2 py-5 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© {year} Toolbox. Free tools for everyone.</p>
          <p>100% browser-based · No upload · Works offline</p>
        </div>
      </div>
    </footer>
  );
}
