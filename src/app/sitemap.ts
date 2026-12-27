import type { MetadataRoute } from 'next';
import { getActiveCategories } from '@/lib/categories';
import { getPhase1Tools, tools } from '@/lib/registry';
import { absUrl, toolUrl } from '@/lib/site';

export const dynamic = 'force-static';

const iso = (date: string) => new Date(`${date}T00:00:00.000Z`);

/**
 * Generated at build time from the registry (PRD §5.3).
 * Includes: homepage, /tools/, active category hubs, tool pages, /about/, /privacy/.
 * Excludes: /terms/, /404.html, /offline/.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const phase1 = getPhase1Tools();
  const latest = [...phase1.map((t) => t.lastUpdated)].sort().at(-1) ?? '2026-12-27';

  const categoryEntries: MetadataRoute.Sitemap = getActiveCategories(tools).map((category) => {
    const dates = phase1
      .filter((t) => t.category === category.slug)
      .map((t) => t.lastUpdated)
      .sort();
    return {
      url: absUrl(`/tools/${category.slug}/`),
      lastModified: iso(dates.at(-1) ?? latest),
      changeFrequency: 'weekly',
      priority: 0.8,
    };
  });

  const toolEntries: MetadataRoute.Sitemap = phase1.map((tool) => ({
    url: absUrl(toolUrl(tool.category, tool.slug)),
    lastModified: iso(tool.lastUpdated),
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  return [
    { url: absUrl('/'), lastModified: iso(latest), changeFrequency: 'weekly', priority: 1 },
    { url: absUrl('/tools/'), lastModified: iso(latest), changeFrequency: 'weekly', priority: 0.9 },
    ...categoryEntries,
    ...toolEntries,
    { url: absUrl('/about/'), lastModified: iso(latest), changeFrequency: 'monthly', priority: 0.4 },
    { url: absUrl('/privacy/'), lastModified: iso(latest), changeFrequency: 'yearly', priority: 0.3 },
  ];
}
