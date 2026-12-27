import Link from 'next/link';
import { Suspense } from 'react';
import InstallButton from '@/components/InstallButton';
import ToolSearch from '@/components/ToolSearch';
import { getActiveCategories } from '@/lib/categories';
import { getPhase1Tools, tools } from '@/lib/registry';
import { toSummary } from '@/lib/types';
import Logo from './Logo';

function SearchPlaceholder() {
  return <div aria-hidden="true" className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/80" />;
}

/**
 * Sticky site header (reference theme): logo left · search centre · "Install app"
 * + "Tools" right. Search lives in the header, so the homepage hero stays clean.
 * Server-rendered; the mobile menu is a native <details> disclosure.
 */
export default function Header() {
  const categories = getActiveCategories(tools);
  const searchIndex = getPhase1Tools().map(toSummary);

  return (
    <header
      className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="container-page relative flex h-16 items-center gap-3 lg:gap-6">
        <Logo />

        {/* Desktop/tablet search — absolutely centred on the page from md up, so the search text
            lines up with the centred hero below. Slightly narrower at md to clear the controls. */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 hidden w-full max-w-[22rem] -translate-x-1/2 -translate-y-1/2 md:flex lg:max-w-md">
          <div className="pointer-events-auto w-full">
            <Suspense fallback={<SearchPlaceholder />}>
              <ToolSearch tools={searchIndex} />
            </Suspense>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2.5">
          <InstallButton variant="header" />
          <Link
            href="/tools/"
            className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 hover:text-brand-700 lg:inline-flex"
          >
            Tools
          </Link>

          <details className="group relative lg:hidden">
            <summary className="btn btn-secondary btn-sm cursor-pointer list-none" aria-label="Open navigation menu">
              <svg viewBox="0 0 24 24" className="h-4 w-4 group-open:hidden" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
              <svg viewBox="0 0 24 24" className="hidden h-4 w-4 group-open:block" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
              <span className="sr-only">Menu</span>
            </summary>
            <nav aria-label="Mobile" className="absolute right-0 z-50 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-lift">
              <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Categories</p>
              {categories.map((category) => (
                <Link key={category.slug} href={`/tools/${category.slug}/`} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-700">
                  {category.name}
                </Link>
              ))}
              <div className="my-1.5 border-t border-slate-100" />
              <Link href="/tools/" className="block rounded-lg px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50">All tools</Link>
              <Link href="/about/" className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">About</Link>
              <Link href="/privacy/" className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Privacy</Link>
              <Link href="/offline/" className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Offline &amp; install guide</Link>
            </nav>
          </details>
        </div>
      </div>

      {/* Mobile search row */}
      <div className="container-page pb-3 md:hidden">
        <Suspense fallback={<SearchPlaceholder />}>
          <ToolSearch tools={searchIndex} />
        </Suspense>
      </div>
    </header>
  );
}
