import type { MetadataRoute } from 'next';
import { getActiveCategories } from '@/lib/categories';
import { hindiPathFor } from '@/lib/i18n';
import { getPhase1Tools, tools } from '@/lib/registry';
import { SITE, absUrl, toolUrl } from '@/lib/site';

export const dynamic = 'force-static';

const iso = (date: string) => new Date(`${date}T00:00:00.000Z`);

/** hreflang alternates for a core page that has a Hindi counterpart. */
function alternates(englishPath: string) {
  const hi = hindiPathFor(englishPath);
  if (!hi) return undefined;
  return {
    languages: {
      en: absUrl(englishPath),
      hi: absUrl(hi),
      'x-default': absUrl(englishPath),
    },
  };
}

/**
 * Generated at build time from the registry (PRD §5.3).
 * Includes: homepage, /tools/, active category hubs, tool pages, /about/, /privacy/,
 * /pro/ and the Hindi core pages (/hi/, /hi/tools/<category>/, /hi/about/, /hi/privacy/)
 * with en/hi/x-default hreflang alternates (Phase 4).
 * Excludes: /terms/, /offline/, /share-target/, /404.html and their /hi/ equivalents.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const phase1 = getPhase1Tools();
  // Core pages (home, /tools/, about, privacy, /pro/, Hindi pages) use the latest site-wide
  // update date; tool pages and hubs keep each tool's own lastUpdated.
  const latest = [SITE.lastUpdated, ...phase1.map((t) => t.lastUpdated)].sort().at(-1) ?? SITE.lastUpdated;
  const categories = getActiveCategories(tools);

  const categoryLastmod = (slug: string) => {
    const dates = phase1
      .filter((t) => t.category === slug)
      .map((t) => t.lastUpdated)
      .sort();
    return iso(dates.at(-1) ?? latest);
  };

  const categoryEntries: MetadataRoute.Sitemap = categories.map((category) => ({
    url: absUrl(`/tools/${category.slug}/`),
    lastModified: categoryLastmod(category.slug),
    changeFrequency: 'weekly',
    priority: 0.8,
    alternates: alternates(`/tools/${category.slug}/`),
  }));

  const toolEntries: MetadataRoute.Sitemap = phase1.map((tool) => ({
    url: absUrl(toolUrl(tool.category, tool.slug)),
    lastModified: iso(tool.lastUpdated),
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  const hindiEntries: MetadataRoute.Sitemap = [
    {
      url: absUrl('/hi/'),
      lastModified: iso(latest),
      changeFrequency: 'weekly',
      priority: 0.9,
      alternates: alternates('/'),
    },
    ...categories.map((category) => ({
      url: absUrl(`/hi/tools/${category.slug}/`),
      lastModified: categoryLastmod(category.slug),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
      alternates: alternates(`/tools/${category.slug}/`),
    })),
    {
      url: absUrl('/hi/about/'),
      lastModified: iso(latest),
      changeFrequency: 'monthly',
      priority: 0.3,
      alternates: alternates('/about/'),
    },
    {
      url: absUrl('/hi/privacy/'),
      lastModified: iso(latest),
      changeFrequency: 'yearly',
      priority: 0.2,
      alternates: alternates('/privacy/'),
    },
  ];

  return [
    {
      url: absUrl('/'),
      lastModified: iso(latest),
      changeFrequency: 'weekly',
      priority: 1,
      alternates: alternates('/'),
    },
    { url: absUrl('/tools/'), lastModified: iso(latest), changeFrequency: 'weekly', priority: 0.9 },
    ...categoryEntries,
    ...toolEntries,
    {
      url: absUrl('/about/'),
      lastModified: iso(latest),
      changeFrequency: 'monthly',
      priority: 0.4,
      alternates: alternates('/about/'),
    },
    {
      url: absUrl('/privacy/'),
      lastModified: iso(latest),
      changeFrequency: 'yearly',
      priority: 0.3,
      alternates: alternates('/privacy/'),
    },
    { url: absUrl('/pro/'), lastModified: iso(latest), changeFrequency: 'monthly', priority: 0.3 },
    ...hindiEntries,
  ];
}
