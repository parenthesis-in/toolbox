import Link from 'next/link';
import { getActiveCategories } from '@/lib/categories';
import { tools } from '@/lib/registry';
import Logo from './Logo';

/**
 * Sticky site header. Server-rendered, no JavaScript required — the mobile menu
 * is a native <details> disclosure so it works even before hydration.
 */
export default function Header() {
  const categories = getActiveCategories(tools);

  return (
    <header
      className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/75"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <Logo />

        <nav aria-label="Primary" className="hidden items-center gap-0.5 lg:flex">
          {categories.map((category) => (
            <Link
              key={category.slug}
              href={`/tools/${category.slug}/`}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              {category.nav}
            </Link>
          ))}
          <Link
            href="/about/"
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            About
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 xl:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
            Works offline
          </span>
          <Link href="/tools/" className="btn btn-secondary btn-sm hidden sm:inline-flex">
            All tools
          </Link>

          <details className="group relative lg:hidden">
            <summary
              className="btn btn-secondary btn-sm cursor-pointer list-none"
              aria-label="Open navigation menu"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 group-open:hidden" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
              <svg viewBox="0 0 24 24" className="hidden h-4 w-4 group-open:block" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
              <span className="sr-only sm:not-sr-only">Menu</span>
            </summary>
            <nav
              aria-label="Mobile"
              className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-lift"
            >
              <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Categories
              </p>
              {categories.map((category) => (
                <Link
                  key={category.slug}
                  href={`/tools/${category.slug}/`}
                  className="block rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-700"
                >
                  {category.name}
                </Link>
              ))}
              <div className="my-1.5 border-t border-slate-100" />
              <Link href="/tools/" className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-50">
                All tools
              </Link>
              <Link href="/about/" className="block rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
                About
              </Link>
              <Link href="/privacy/" className="block rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
                Privacy
              </Link>
              <Link href="/offline/" className="block rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
                Offline help
              </Link>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
