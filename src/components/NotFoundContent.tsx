import Link from 'next/link';
import BannerAd from '@/components/BannerAd';
import { getActiveCategories } from '@/lib/categories';
import { getPhase1Tools, tools } from '@/lib/registry';

/** Branded 404 body shared by the (en) segment's not-found.tsx and the global 404 document. */
export default function NotFoundContent() {
  const categories = getActiveCategories(tools);
  const popular = ['word-counter', 'json-formatter', 'image-compressor', 'gst-calculator', 'qr-code-generator']
    .map((slug) => getPhase1Tools().find((t) => t.slug === slug))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <div className="container-page py-20 sm:py-28">
      <div className="mx-auto max-w-xl text-center">
        <p className="text-6xl font-extrabold tracking-tight text-brand-600">404</p>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">This page could not be found</h1>
        <p className="mt-3 text-base leading-7 text-slate-600">
          The link may be outdated or mistyped. Every Toolbox tool lives at a stable address — start from the tool index
          instead.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/tools/" className="btn btn-primary">
            Browse all tools
          </Link>
          <Link href="/" className="btn btn-secondary">
            Go to homepage
          </Link>
        </div>
        <div className="mt-10 flex flex-wrap justify-center gap-2">
          {categories.map((c) => (
            <Link
              key={c.slug}
              href={`/tools/${c.slug}/`}
              className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 transition hover:border-brand-200 hover:text-brand-700"
            >
              {c.name}
            </Link>
          ))}
        </div>
        <p className="mt-8 text-sm text-slate-500">
          Popular:{' '}
          {popular.map((tool, i) => (
            <span key={tool.slug}>
              {i > 0 ? ' · ' : ''}
              <Link href={`/tools/${tool.category}/${tool.slug}/`} className="link">
                {tool.name}
              </Link>
            </span>
          ))}
        </p>

        <BannerAd className="mt-12 text-left" />
      </div>
    </div>
  );
}
