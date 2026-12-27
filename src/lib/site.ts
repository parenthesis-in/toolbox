/**
 * Global site configuration.
 *
 *   NEXT_PUBLIC_SITE_URL   absolute base for canonicals, sitemap, JSON-LD, llms.txt.
 *                          May include a sub-path when the site lives under one,
 *                          e.g. https://<owner>.github.io/toolbox (GitHub Pages project site).
 *   NEXT_PUBLIC_BASE_PATH  sub-path the app is served from, e.g. "/toolbox" (empty = domain root).
 *                          Passed to Next's `basePath` (routing + /_next assets). Every hand-written
 *                          root-relative URL (manifest, service worker, banner, search index,
 *                          pdf.js worker) goes through withBase() below.
 */

const rawUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://toolbox.example').replace(/\/+$/, '');
const rawBase = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** "" or "/segment" (leading slash, no trailing slash). */
export function normalizeBasePath(value: string): string {
  const trimmed = value.trim().replace(/\/+$/, '');
  if (!trimmed || trimmed === '/') return '';
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

export const BASE_PATH = normalizeBasePath(rawBase);

export const SITE = {
  name: 'Toolbox',
  url: rawUrl,
  basePath: BASE_PATH,
  tagline: 'Free privacy-first online tools. No upload. Works offline.',
  description:
    '104 free browser-based tools for text, code, images, PDF, files and everyday maths. No uploads, no sign-up — your files stay on your device, and it works offline.',
  locale: 'en',
  themeColor: '#0f172a',
  backgroundColor: '#ffffff',
  twitterHandle: '@toolbox',
  /** Bump when manifest identity or icon set changes. */
  lastUpdated: '2026-12-27',
} as const;

/**
 * Prefix an app-relative path with the deployment sub-path.
 *   BASE_PATH ""         → withBase('/sw.js')        = '/sw.js'
 *   BASE_PATH "/toolbox" → withBase('/sw.js')        = '/toolbox/sw.js'
 *                        → withBase('/')             = '/toolbox/'
 * Use this for any URL that Next.js does not rewrite itself (raw <img>/<source>,
 * fetch(), service worker registration, manifest entries, pdf.js workerSrc).
 */
export function withBase(path = '/'): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  if (!BASE_PATH) return p;
  return p === '/' ? `${BASE_PATH}/` : `${BASE_PATH}${p}`;
}

/** Strip the deployment sub-path from a URL pathname (for the service worker / build scripts). */
export function stripBase(pathname: string): string {
  if (!BASE_PATH) return pathname;
  if (pathname === BASE_PATH) return '/';
  if (pathname.startsWith(`${BASE_PATH}/`)) return pathname.slice(BASE_PATH.length);
  return pathname;
}

/**
 * Absolute URL for a site-relative path. SITE.url already includes any sub-path the
 * site is served under, so absUrl('/tools/') → https://host/toolbox/tools/ on Pages
 * project sites and https://host/tools/ on a custom domain.
 */
export function absUrl(path = '/'): string {
  if (!path.startsWith('/')) path = '/' + path;
  return SITE.url + path;
}

/** App-relative URL for a tool page (always trailing slash; Next <Link> adds basePath). */
export function toolUrl(category: string, slug: string): string {
  return `/tools/${category}/${slug}/`;
}
