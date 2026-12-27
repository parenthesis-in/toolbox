import type { MetadataRoute } from 'next';
import { SITE, withBase } from '@/lib/site';

export const dynamic = 'force-static';

/**
 * Allow everything except /404.html. /offline/ is intentionally crawlable but
 * excluded from the sitemap (PRD §7.5).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [withBase('/404.html')],
      },
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
