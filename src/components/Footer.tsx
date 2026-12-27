import Link from 'next/link';
import { getActiveCategories } from '@/lib/categories';
import { getDictionary, hindiPathFor, type Locale } from '@/lib/i18n';
import { LOGO_COLORS } from '@/lib/logo';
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
export default function Footer({ locale = 'en' }: { locale?: Locale }) {
  const categories = getActiveCategories(tools);
  const popular = POPULAR_SLUGS.map((slug) => getTool(slug)).filter((t): t is NonNullable<typeof t> => Boolean(t));
  const year = new Date().getFullYear();
  const d = getDictionary(locale);
  const core = (path: string) => (locale === 'hi' ? hindiPathFor(path) ?? path : path);
  const toolsHref = locale === 'hi' ? '/hi/#categories' : '/tools/';

  return (
    <footer className="mt-20 border-t border-slate-200 bg-slate-50/70">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]">
        <div>
          <Link href={locale === 'hi' ? '/hi/' : '/'} className="inline-flex items-center gap-2 rounded-lg" aria-label={d.footer.homeAria}>
            <LogoMark className="h-9 w-9 shrink-0" idPrefix="tb-logo-footer" />
            <span className="text-xl font-extrabold leading-none tracking-tight">
              <span style={{ color: LOGO_COLORS.navy }}>Tool</span>
              <span style={{ color: LOGO_COLORS.teal }}>box</span>
            </span>
          </Link>
          <p className="mt-2 text-xs font-semibold tracking-wide text-slate-500">{d.footer.tagline}</p>
          <p className="mt-4 max-w-xs text-sm leading-6 text-slate-600">{d.footer.blurb}</p>
          <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            {d.footer.privacyNote}
          </p>
        </div>

        <nav aria-label={d.footer.toolsAria}>
          <h2 className="text-sm font-semibold text-slate-900">{d.footer.toolsHeading}</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {popular.map((tool) => (
              <li key={tool.slug}>
                <Link href={toolUrl(tool.category, tool.slug)} className="rounded text-slate-600 transition-colors hover:text-brand-700">
                  {locale === 'hi' ? tool.nameHi ?? tool.name : tool.name}
                </Link>
              </li>
            ))}
            <li>
              <Link href={toolsHref} className="rounded font-medium text-brand-700 transition-colors hover:text-brand-800">
                {d.footer.allTools}
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-label={d.footer.categoriesAria}>
          <h2 className="text-sm font-semibold text-slate-900">{d.footer.categoriesHeading}</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {categories.map((category) => (
              <li key={category.slug}>
                <Link
                  href={locale === 'hi' ? `/hi/tools/${category.slug}/` : `/tools/${category.slug}/`}
                  className="rounded text-slate-600 transition-colors hover:text-brand-700"
                >
                  {locale === 'hi' ? category.nameHi ?? category.name : category.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label={d.footer.aboutAria}>
          <h2 className="text-sm font-semibold text-slate-900">{d.footer.aboutHeading}</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href={core('/about/')} className="rounded text-slate-600 transition-colors hover:text-brand-700">
                {d.footer.about}
              </Link>
            </li>
            <li>
              <Link href={core('/offline/')} className="rounded text-slate-600 transition-colors hover:text-brand-700">
                {d.footer.offlineGuide}
              </Link>
            </li>
            <li>
              <Link href="/pro/" className="rounded text-slate-600 transition-colors hover:text-brand-700">
                {d.footer.pro}
              </Link>
            </li>
            <li>
              <Link href={toolsHref} className="rounded text-slate-600 transition-colors hover:text-brand-700">
                {d.footer.browseAll}
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-label={d.footer.privacyAria}>
          <h2 className="text-sm font-semibold text-slate-900">{d.footer.privacyHeading}</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href={core('/privacy/')} className="rounded text-slate-600 transition-colors hover:text-brand-700">
                {d.footer.privacy}
              </Link>
            </li>
            <li>
              <Link href={core('/terms/')} className="rounded text-slate-600 transition-colors hover:text-brand-700">
                {d.footer.terms}
              </Link>
            </li>
            <li>
              <Link href={core('/offline/')} className="rounded text-slate-600 transition-colors hover:text-brand-700">
                {d.footer.offlineHow}
              </Link>
            </li>
          </ul>
        </nav>
      </div>

      <div className="border-t border-slate-200">
        <div className="container-page safe-bottom flex flex-col items-start justify-between gap-2 py-5 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>{d.footer.copyright(year)}</p>
          <p>{d.footer.bottomTagline}</p>
        </div>
      </div>
    </footer>
  );
}
