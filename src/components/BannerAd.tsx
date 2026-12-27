import { withBase } from '@/lib/site';
import { cn } from '@/lib/utils';

/** Destination printed on both supplied creatives. */
const BANNER_HREF = 'https://nook.parenthesis.in/';

/**
 * Two supplied creatives, each shown whole — never cropped:
 *   - phones (< 640 px): the full 1176 × 864 poster  → quieter-corner-mobile.webp / .png
 *   - tablets & desktops (≥ 640 px): the wide 1009 × 260 banner → quieter-corner-desktop.webp / .png
 */
const DESKTOP = { width: 1009, height: 260 };

/**
 * Banner ad ("A quieter corner of the web") shown on every page:
 *   - homepage: under the "Popular tools" heading, below the category grid
 *   - category hubs + /tools/: below the tool grid
 *   - tool pages: below the fold, after the FAQ and related tools — never above the tool UI
 *   - About, Privacy, Terms, Offline and 404: beneath the page content
 *
 * `<picture>` swaps in the right creative for the viewport: the tall poster on
 * phones and the wide banner from 640 px up. Each option reserves its own box
 * through a CSS aspect-ratio (`aspect-[1176/864] sm:aspect-[1009/260]`), so the
 * layout never shifts when the image loads (CLS 0). Both WebP files are precached
 * by the service worker, so the banner renders offline too, including on /offline/.
 *
 * The banner is a plain server-rendered link: no scripts, no trackers, no cookies.
 * Assets live in public/banners/.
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
          {/* Phones: full 1176 × 864 poster */}
          <source media="(max-width: 639px)" srcSet={withBase('/banners/quieter-corner-mobile.webp')} type="image/webp" />
          {/* Tablets and desktops: wide 1009 × 260 banner */}
          <source srcSet={withBase('/banners/quieter-corner-desktop.webp')} type="image/webp" />
          <img
            src={withBase('/banners/quieter-corner-desktop.png')}
            alt="A quieter corner of the web — designed for deep reading, reflection, and focused spaces. Visit nook.parenthesis.in."
            width={DESKTOP.width}
            height={DESKTOP.height}
            loading="lazy"
            decoding="async"
            className="aspect-[1176/864] h-auto w-full transition-opacity duration-200 group-hover:opacity-95 sm:aspect-[1009/260]"
          />
        </picture>
      </a>
    </aside>
  );
}
