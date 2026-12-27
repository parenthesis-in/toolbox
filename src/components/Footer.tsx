import Link from 'next/link';
import { getActiveCategories } from '@/lib/categories';
import { getTool, tools } from '@/lib/registry';
import { toolUrl } from '@/lib/site';
import { LogoMark } from './Logo';

const FEATURED_SLUGS = [
  'word-counter',
  'json-formatter',
  'image-compressor',
  'gst-calculator',
  'emi-calculator',
  'qr-code-generator',
];

export default function Footer() {
  const categories = getActiveCategories(tools);
  const featured = FEATURED_SLUGS.map((slug) => getTool(slug)).filter((t): t is NonNullable<typeof t> => Boolean(t));
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 bg-ink text-slate-300">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5 rounded-lg" aria-label="Toolbox — home">
            <LogoMark className="h-8 w-8" />
            <span className="text-lg font-extrabold tracking-tight text-white">
              Tool<span className="text-brand-400">box</span>
            </span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-6 text-slate-400">
            Free, privacy-first online tools that run entirely in your browser. No uploads, no accounts — and the
            core tools keep working offline once installed.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1.5 text-xs font-medium text-emerald-300 ring-1 ring-white/10">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
            100% browser-based · No upload · Works offline
          </p>
        </div>

        <nav aria-label="Categories">
          <h2 className="text-sm font-semibold text-white">Categories</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {categories.map((category) => (
              <li key={category.slug}>
                <Link href={`/tools/${category.slug}/`} className="rounded text-slate-400 transition-colors hover:text-white">
                  {category.name}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/tools/" className="rounded font-medium text-slate-200 transition-colors hover:text-white">
                All tools →
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-label="Popular tools">
          <h2 className="text-sm font-semibold text-white">Popular tools</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {featured.map((tool) => (
              <li key={tool.slug}>
                <Link
                  href={toolUrl(tool.category, tool.slug)}
                  className="rounded text-slate-400 transition-colors hover:text-white"
                >
                  {tool.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Company">
          <h2 className="text-sm font-semibold text-white">Toolbox</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/about/" className="rounded text-slate-400 transition-colors hover:text-white">
                About
              </Link>
            </li>
            <li>
              <Link href="/privacy/" className="rounded text-slate-400 transition-colors hover:text-white">
                Privacy policy
              </Link>
            </li>
            <li>
              <Link href="/terms/" className="rounded text-slate-400 transition-colors hover:text-white">
                Terms of use
              </Link>
            </li>
            <li>
              <Link href="/offline/" className="rounded text-slate-400 transition-colors hover:text-white">
                Offline &amp; install guide
              </Link>
            </li>
          </ul>
        </nav>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page safe-bottom flex flex-col items-start justify-between gap-2 py-5 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>© {year} Toolbox. Free tools for everyone.</p>
          <p>Your files never leave your device.</p>
        </div>
      </div>
    </footer>
  );
}
