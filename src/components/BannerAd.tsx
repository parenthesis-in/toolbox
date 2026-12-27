import { cn } from '@/lib/utils';

/** Destination printed on the supplied creative. */
const BANNER_HREF = 'https://nook.parenthesis.in/';

/**
 * Leaderboard banner ad ("A quieter corner of the web") shown on every page:
 *   - homepage: under the "Popular tools" heading, below the category grid
 *   - category hubs + /tools/: below the tool grid
 *   - tool pages: below the fold, after the FAQ and related tools — never above the tool UI
 *   - About, Privacy, Terms, Offline and 404: beneath the page content
 *
 * Creative: the supplied 1009 × 260 banner, served as WebP with a PNG fallback
 * and a pre-cropped 354 × 260 mobile variant (headline, copy and button stay
 * legible on a phone). Every variant reserves its box through a CSS
 * aspect-ratio, so loading the image causes zero layout shift. The banner is a
 * plain server-rendered link: no scripts, no trackers, no cookies. Both WebP
 * files are precached by the service worker so the banner also renders offline.
 *
 * Assets live in public/banners/ (source: quieter-corner.png, 1009 × 260).
 */
export default function BannerAd({ className }: { className?: string }) {
  return (
    <aside aria-label="Advertisement" data-ad-slot="leaderboard" data-ad-creative="quieter-corner" className={cn('w-full', className)}>
      <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
        <span>Advertisement</span>
        <span className="font-normal normal-case tracking-normal">Sponsored</span>
      </div>

      <a
        href={BANNER_HREF}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Advertisement: A quieter corner of the web — designed for deep reading, reflection, and focused spaces. Visit nook.parenthesis.in (opens in a new tab)"
        className="group block overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card transition duration-200 hover:border-slate-300 hover:shadow-lift focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
      >
        <picture>
          <source media="(max-width: 639px)" srcSet="/banners/quieter-corner-mobile.webp" type="image/webp" />
          <source srcSet="/banners/quieter-corner.webp" type="image/webp" />
          <img
            src="/banners/quieter-corner.png"
            alt="A quieter corner of the web — designed for deep reading, reflection, and focused spaces. Visit nook.parenthesis.in."
            width={1009}
            height={260}
            loading="lazy"
            decoding="async"
            className="aspect-[354/260] h-auto w-full object-cover transition-opacity duration-200 group-hover:opacity-95 sm:aspect-[1009/260]"
          />
        </picture>
      </a>
    </aside>
  );
}
