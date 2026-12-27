import Link from 'next/link';
import { Suspense } from 'react';
import InstallButton from '@/components/InstallButton';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import ToolSearch from '@/components/ToolSearch';
import { getActiveCategories } from '@/lib/categories';
import { getDictionary, hindiPathFor, type Locale } from '@/lib/i18n';
import { tools } from '@/lib/registry';
import Logo from './Logo';

function SearchPlaceholder() {
  return <div aria-hidden="true" className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/80" />;
}

/**
 * Sticky site header (reference theme): logo left · search centre · language,
 * "Install app" + "Tools" right. Search lives in the header, so the homepage hero
 * stays clean. Server-rendered; the mobile menu is a native <details> disclosure.
 * `locale` switches the labels and core links (Phase 4 Hindi shell).
 */
export default function Header({ locale = 'en' }: { locale?: Locale }) {
  const categories = getActiveCategories(tools);
  const d = getDictionary(locale);
  const core = (path: string) => (locale === 'hi' ? hindiPathFor(path) ?? path : path);
  const toolsHref = locale === 'hi' ? '/hi/#categories' : '/tools/';
  const categoryHref = (slug: string) => (locale === 'hi' ? `/hi/tools/${slug}/` : `/tools/${slug}/`);
  const categoryName = (category: (typeof categories)[number]) =>
    locale === 'hi' ? category.nameHi ?? category.name : category.name;

  return (
    <header
      className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="container-page relative flex h-16 items-center gap-3 lg:gap-6">
        <Logo href={locale === 'hi' ? '/hi/' : '/'} ariaLabel={d.footer.homeAria} />

        {/* Desktop/tablet search — absolutely centred on the page from md up, so the search text
            lines up with the centred hero below. Slightly narrower at md to clear the controls. */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 hidden w-full max-w-[22rem] -translate-x-1/2 -translate-y-1/2 md:flex lg:max-w-md">
          <div className="pointer-events-auto w-full">
            <Suspense fallback={<SearchPlaceholder />}>
              <ToolSearch locale={locale} />
            </Suspense>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2.5">
          <LanguageSwitcher variant="button" className="hidden sm:inline-flex" />
          <InstallButton variant="header" locale={locale} />
          <Link
            href={toolsHref}
            className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 hover:text-brand-700 lg:inline-flex"
          >
            {d.nav.tools}
          </Link>

          <details className="group relative lg:hidden">
            <summary className="btn btn-secondary btn-sm cursor-pointer list-none" aria-label={d.nav.openMenu}>
              <svg viewBox="0 0 24 24" className="h-4 w-4 group-open:hidden" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
              <svg viewBox="0 0 24 24" className="hidden h-4 w-4 group-open:block" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
              <span className="sr-only">{d.nav.menu}</span>
            </summary>
            <nav aria-label={d.nav.mobile} className="absolute right-0 z-50 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-lift">
              <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{d.nav.categories}</p>
              {categories.map((category) => (
                <Link key={category.slug} href={categoryHref(category.slug)} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-700">
                  {categoryName(category)}
                </Link>
              ))}
              <div className="my-1.5 border-t border-slate-100" />
              <Link href={toolsHref} className="block rounded-lg px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50">{d.nav.allTools}</Link>
              <Link href={core('/about/')} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">{d.nav.about}</Link>
              <Link href={core('/privacy/')} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">{d.nav.privacy}</Link>
              <Link href={core('/offline/')} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">{d.nav.offlineGuide}</Link>
              <Link href="/pro/" className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">{d.nav.pro}</Link>
              <div className="my-1.5 border-t border-slate-100" />
              <LanguageSwitcher variant="menu" className="sm:hidden" />
            </nav>
          </details>
        </div>
      </div>

      {/* Mobile search row */}
      <div className="container-page pb-3 md:hidden">
        <Suspense fallback={<SearchPlaceholder />}>
          <ToolSearch locale={locale} />
        </Suspense>
      </div>
    </header>
  );
}
