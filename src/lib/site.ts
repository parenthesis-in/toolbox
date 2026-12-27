/** Global site configuration. Set NEXT_PUBLIC_SITE_URL at build time for production. */

const rawUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://toolbox.example';

export const SITE = {
  name: 'Toolbox',
  url: rawUrl.replace(/\/+$/, ''),
  tagline: 'Free privacy-first online tools. No upload. Works offline.',
  description:
    '40+ free browser-based tools for text, code, images and everyday maths. No uploads, no sign-up — your files stay on your device, and it works offline.',
  locale: 'en',
  themeColor: '#0f172a',
  backgroundColor: '#ffffff',
  twitterHandle: '@toolbox',
  /** Bump when manifest identity or icon set changes. */
  lastUpdated: '2026-12-27',
} as const;

/** Absolute URL for a site-relative path (always starts with "/"). */
export function absUrl(path = '/'): string {
  if (!path.startsWith('/')) path = '/' + path;
  return SITE.url + path;
}

/** Canonical URL for a tool page (always trailing slash). */
export function toolUrl(category: string, slug: string): string {
  return `/tools/${category}/${slug}/`;
}
