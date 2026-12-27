import { cn } from '@/lib/utils';

/** Destination printed on the supplied creative. */
const BANNER_HREF = 'https://nook.parenthesis.in/';

/** Natural size of the supplied creative (public/banners/quieter-corner.png). */
const BANNER_WIDTH = 1176;
const BANNER_HEIGHT = 864;

/**
 * Banner ad ("A quieter corner of the web") shown on every page:
 *   - homepage: under the "Popular tools" heading, below the category grid
 *   - category hubs + /tools/: below the tool grid
 *   - tool pages: below the fold, after the FAQ and related tools — never above the tool UI
 *   - About, Privacy, Terms, Offline and 404: beneath the page content
 *
 * Creative: the supplied 1176 × 864 artwork is always shown whole — never cropped
 * and never swapped for a cut-down variant. It is served as WebP (58 KB) with an
 * optimised PNG fallback and scaled to the slot width at its natural 1176:864
 * aspect ratio, so the box is fully reserved before the image loads (zero CLS).
 * The banner is a plain server-rendered link: no scripts, no trackers, no cookies.
 * The WebP file is precached by the service worker so the banner also renders
 * offline, including on the /offline/ page.
 *
 * Assets live in public/banners/ (source: quieter-corner.png, 1176 × 864).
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
          <source srcSet="/banners/quieter-corner.webp" type="image/webp" />
          <img
            src="/banners/quieter-corner.png"
            alt="A quieter corner of the web — designed for deep reading, reflection, and focused spaces. Visit nook.parenthesis.in."
            width={BANNER_WIDTH}
            height={BANNER_HEIGHT}
            loading="lazy"
            decoding="async"
            className="aspect-[1176/864] h-auto w-full transition-opacity duration-200 group-hover:opacity-95"
          />
        </picture>
      </a>
    </aside>
  );
}
