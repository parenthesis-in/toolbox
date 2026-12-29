import { expect, test } from '@playwright/test';
import { CATEGORIES, getActiveCategories } from '../src/lib/categories';
import { getToolsByCategory, tools } from '../src/lib/registry';

/**
 * Static-HTML SEO checks against the exported site (PRD §7, §18).
 * These verify what a crawler sees WITHOUT executing JavaScript.
 */

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://toolbox.example').replace(/\/+$/, '');

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function attr(html: string, pattern: RegExp): string | null {
  const match = pattern.exec(html);
  return match ? decodeEntities(match[1]) : null;
}

function jsonLdBlocks(html: string): Array<Record<string, any>> {
  const blocks: Array<Record<string, any>> = [];
  const re = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) blocks.push(JSON.parse(match[1]));
  return blocks;
}

test.describe('tool pages — static HTML, metadata and structured data', () => {
  for (const tool of tools) {
    test(`${tool.category}/${tool.slug}`, async ({ request }) => {
      const path = `/tools/${tool.category}/${tool.slug}/`;
      const res = await request.get(path);
      expect(res.status(), `${path} status`).toBe(200);
      const html = await res.text();

      // Title + meta description (crawler-visible, within limits)
      const title = attr(html, /<title>([^<]*)<\/title>/);
      expect(title).toBe(tool.title);
      expect(title!.length).toBeLessThanOrEqual(60);
      const description = attr(html, /<meta name="description" content="([^"]*)"/);
      expect(description).toBe(tool.description);
      expect(description!.length).toBeGreaterThanOrEqual(140);
      expect(description!.length).toBeLessThanOrEqual(160);
      expect(description!.toLowerCase()).toContain(tool.primaryKeyword.toLowerCase());

      // Canonical, robots, Open Graph, Twitter
      expect(attr(html, /<link rel="canonical" href="([^"]*)"/)).toBe(`${SITE}${path}`);
      expect(attr(html, /<meta name="robots" content="([^"]*)"/)).toContain('index, follow');
      expect(attr(html, /<meta property="og:url" content="([^"]*)"/)).toBe(`${SITE}${path}`);
      expect(attr(html, /<meta property="og:image" content="([^"]*)"/)).toBe(`${SITE}/og/${tool.slug}.png`);
      expect(attr(html, /<meta name="twitter:card" content="([^"]*)"/)).toBe('summary_large_image');
      expect(html).toContain('rel="manifest"');

      // Exactly one H1, containing the tool name
      const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').trim());
      expect(h1s).toHaveLength(1);
      expect(decodeEntities(h1s[0])).toBe(tool.name);

      // Copy + FAQ answers are present in the raw HTML (no JS needed)
      expect(html).toContain(tool.intro.slice(0, 60).replace(/&/g, '&amp;').replace(/</g, '&lt;').slice(0, 40));
      const firstAnswerStart = tool.faq[0].a.slice(0, 40).replace(/&/g, '&amp;').replace(/'/g, '&#x27;');
      expect(html).toMatch(new RegExp(firstAnswerStart.slice(0, 25).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
      expect(html).toContain('Runs entirely in your browser. Works offline after install. No file is uploaded.');
      expect(html).toContain('How to use');
      expect(html).toContain('Frequently asked questions');
      expect(html).toMatch(/<time dateTime="\d{4}-\d{2}-\d{2}">/);

      // Internal links: category hub, breadcrumbs, related tools
      expect(html).toContain(`href="/tools/${tool.category}/"`);
      expect(html).toContain('aria-label="Breadcrumb"');
      for (const related of tool.related) {
        const target = tools.find((t) => t.slug === related)!;
        expect(html, `related link ${related}`).toContain(`href="/tools/${target.category}/${target.slug}/"`);
      }

      // Structured data: SoftwareApplication, FAQPage, HowTo, BreadcrumbList
      const blocks = jsonLdBlocks(html);
      const types = blocks.map((b) => b['@type']);
      expect(types).toEqual(expect.arrayContaining(['SoftwareApplication', 'FAQPage', 'HowTo', 'BreadcrumbList']));
      const app = blocks.find((b) => b['@type'] === 'SoftwareApplication')!;
      expect(app.offers).toMatchObject({ price: '0' });
      expect(app.url).toBe(`${SITE}${path}`);
      expect(blocks.find((b) => b['@type'] === 'FAQPage')!.mainEntity).toHaveLength(tool.faq.length);
      expect(blocks.find((b) => b['@type'] === 'HowTo')!.step).toHaveLength(tool.howTo.length);
      const crumbs = blocks.find((b) => b['@type'] === 'BreadcrumbList')!.itemListElement;
      expect(crumbs.map((c: any) => c.item)).toEqual([
        `${SITE}/`,
        `${SITE}/tools/`,
        `${SITE}/tools/${tool.category}/`,
        `${SITE}${path}`,
      ]);

      // Banner ad: exactly one, below the fold — after the tool content and FAQ, never above the tool UI
      expect((html.match(/data-ad-slot=/g) ?? []).length, 'exactly one ad slot per tool page').toBe(1);
      const adIndex = html.indexOf('data-ad-slot="leaderboard"');
      expect(adIndex).toBeGreaterThan(-1);
      expect(html).toContain('aria-label="Advertisement"');
      expect(adIndex, 'ad after the tool UI').toBeGreaterThan(html.indexOf('id="how-to"'));
      expect(adIndex, 'ad after the FAQ (below the fold)').toBeGreaterThan(html.indexOf('id="faq"'));
      expect(adIndex, 'ad after related tools').toBeGreaterThan(html.indexOf('id="related-heading"'));
      // Banner creative on tool pages too (still below the fold): phones get the full 1176 × 864 poster,
      // 640 px+ gets the wide 1009 × 260 banner — two supplied assets, each shown whole, never cropped.
      expect(html).toContain('data-ad-creative="quieter-corner"');
      const adStart = html.indexOf('data-ad-creative="quieter-corner"');
      const toolBanner = html.slice(adStart, html.indexOf('</picture>', adStart) + 10);
      expect(toolBanner).toMatch(/<source[^>]+media="\(max-width: 639px\)"[^>]+quieter-corner-mobile\.webp/);
      expect(toolBanner).toContain('/banners/quieter-corner-desktop.webp');
      expect(toolBanner).toContain('src="/banners/quieter-corner-desktop.png"');
      expect(toolBanner).toMatch(/<img[^>]+alt="A quieter corner of the web[^"]*"/);
      expect(toolBanner).toMatch(/<img[^>]+width="1009"[^>]+height="260"/);
      expect(toolBanner).toContain('aspect-[1176/864]');
      expect(toolBanner).toContain('sm:aspect-[1009/260]');
      expect(toolBanner, 'banner image is never cropped with object-cover').not.toContain('object-cover');
      expect(toolBanner).toMatch(
        /<a(?=[^>]*href="https:\/\/nook\.parenthesis\.in\/")(?=[^>]*target="_blank")(?=[^>]*rel="noopener noreferrer")[^>]*>/,
      );

      // No third-party script origins (privacy claim + CSP)
      const scriptSrcs = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]);
      for (const src of scriptSrcs) expect(src.startsWith('/'), `third-party script ${src}`).toBe(true);
    });
  }
});

test.describe('homepage, hubs and generated SEO files', () => {
  test('homepage has the PRD H1, title, WebSite/Organization schema and category links', async ({ request }) => {
    const res = await request.get('/');
    expect(res.status()).toBe(200);
    const html = await res.text();
    expect(attr(html, /<title>([^<]*)<\/title>/)).toBe('Toolbox — Free Privacy-First Online Tools (Installable, No Upload)');
    expect(html).toMatch(/<h1[^>]*>[\s\S]*Free Online Tools That[\s\S]*Never Upload[\s\S]*Your Files — Installable Offline[\s\S]*<\/h1>/);
    for (const claim of ['100% browser-based', 'No uploads', 'Works offline', 'Free forever']) {
      expect(html, `trust line: ${claim}`).toContain(claim);
    }
    expect(attr(html, /<link rel="canonical" href="([^"]*)"/)).toBe(`${SITE}/`);
    // Reserved ad slot: exactly one on the homepage, placed below the category grid (below the fold)
    expect((html.match(/data-ad-slot=/g) ?? []).length, 'exactly one ad slot on the homepage').toBe(1);
    const adIndex = html.indexOf('data-ad-slot="leaderboard"');
    expect(adIndex).toBeGreaterThan(-1);
    expect(html).toContain('aria-label="Advertisement"');
    expect(adIndex, 'ad below the category grid').toBeGreaterThan(html.indexOf('id="categories-heading"'));

    // Homepage slot renders the two supplied creatives whole: tall poster on phones, wide banner from 640 px up.
    expect(html).toContain('data-ad-creative="quieter-corner"');
    expect(html).toContain('/banners/quieter-corner-desktop.webp');
    expect(html).toContain('/banners/quieter-corner-mobile.webp');
    expect(html).toContain('src="/banners/quieter-corner-desktop.png"');
    expect(html).toMatch(/<img[^>]+alt="A quieter corner of the web[^"]*"/);
    expect(html).toMatch(/<img[^>]+width="1009"[^>]+height="260"/);
    expect(html).toMatch(/<img[^>]+loading="lazy"/);
    expect(html).toContain('aspect-[1176/864]');
    expect(html).toContain('sm:aspect-[1009/260]');
    const homeBanner = html.slice(adIndex, html.indexOf('</picture>', adIndex) + 10);
    expect(homeBanner).toMatch(/<source[^>]+media="\(max-width: 639px\)"[^>]+quieter-corner-mobile\.webp/);
    expect(homeBanner, 'banner image is never cropped with object-cover').not.toContain('object-cover');
    expect(html).toMatch(
      /<a(?=[^>]*href="https:\/\/nook\.parenthesis\.in\/")(?=[^>]*target="_blank")(?=[^>]*rel="noopener noreferrer")[^>]*>/,
    );

    // Theme: trust features are present and all nine category hubs are live links (nothing left as "coming soon")
    for (const feature of ['Private by design', 'Instant', 'Installable and offline']) expect(html).toContain(feature);
    for (const slug of ['text', 'developer', 'image', 'pdf', 'calculators', 'converters', 'generators', 'files', 'date-time']) {
      expect(html, `homepage category ${slug}`).toContain(`href="/tools/${slug}/"`);
    }
    expect(html).not.toContain('Coming soon');
    const blocks = jsonLdBlocks(html);
    const types = blocks.map((b) => b['@type']);
    expect(types).toEqual(expect.arrayContaining(['WebSite', 'Organization']));
    const website = blocks.find((b) => b['@type'] === 'WebSite')!;
    expect(website.potentialAction.target.urlTemplate).toBe(`${SITE}/?q={search_term_string}`);
    for (const category of getActiveCategories(tools)) expect(html).toContain(`href="/tools/${category.slug}/"`);
    // Featured tool cards link to tool pages directly from the static HTML
    for (const slug of ['word-counter', 'json-formatter', 'image-compressor', 'gst-calculator', 'emi-calculator', 'qr-code-generator']) {
      const tool = tools.find((t) => t.slug === slug)!;
      expect(html, `featured card ${slug}`).toContain(`/tools/${tool.category}/${tool.slug}/`);
    }
  });

  test('category hubs emit CollectionPage + ItemList + BreadcrumbList and list all their tools', async ({ request }) => {
    for (const category of getActiveCategories(tools)) {
      const list = getToolsByCategory(category.slug);
      const res = await request.get(`/tools/${category.slug}/`);
      expect(res.status(), category.slug).toBe(200);
      const html = await res.text();
      const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)];
      expect(h1s).toHaveLength(1);
      expect(decodeEntities(h1s[0][1])).toBe(category.name);
      expect(attr(html, /<link rel="canonical" href="([^"]*)"/)).toBe(`${SITE}/tools/${category.slug}/`);
      const blocks = jsonLdBlocks(html);
      const types = blocks.map((b) => b['@type']);
      expect(types).toEqual(expect.arrayContaining(['CollectionPage', 'BreadcrumbList']));
      const collection = blocks.find((b) => b['@type'] === 'CollectionPage')!;
      expect(collection.mainEntity['@type']).toBe('ItemList');
      expect(collection.mainEntity.numberOfItems).toBe(list.length);
      for (const tool of list) expect(html).toContain(`/tools/${tool.category}/${tool.slug}/`);

      // Banner ad: exactly one, below the tool grid, with the "quieter corner" creative
      expect((html.match(/data-ad-slot=/g) ?? []).length, `${category.slug} ad slots`).toBe(1);
      const adIndex = html.indexOf('data-ad-slot="leaderboard"');
      expect(adIndex, `${category.slug} ad below the tool grid`).toBeGreaterThan(html.indexOf(`/tools/${list[0].category}/${list[0].slug}/`));
      expect(html).toContain('aria-label="Advertisement"');
      expect(html).toContain('data-ad-creative="quieter-corner"');
      expect(html).toContain('/banners/quieter-corner-desktop.webp');
      expect(html).toContain('/banners/quieter-corner-mobile.webp');
    }
  });

  test('/tools/ index, informational pages and 404 all render the banner once, beneath their content', async ({ request }) => {
    const index = await (await request.get('/tools/')).text();
    expect((index.match(/data-ad-slot=/g) ?? []).length).toBe(1);
    expect(index).toContain('data-ad-creative="quieter-corner"');
    expect(index.indexOf('data-ad-slot'), 'index ad below the tool grid').toBeGreaterThan(index.indexOf('/tools/text/word-counter/'));

    for (const path of ['/about/', '/privacy/', '/terms/', '/offline/']) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
      const html = await res.text();
      expect((html.match(/data-ad-slot=/g) ?? []).length, `${path} ad slots`).toBe(1);
      expect(html, `${path} creative`).toContain('data-ad-creative="quieter-corner"');
      expect(html, `${path} webp`).toContain('/banners/quieter-corner-desktop.webp');
      expect(html, `${path} label`).toContain('aria-label="Advertisement"');
      expect(html.indexOf('data-ad-slot'), `${path} ad inside main`).toBeGreaterThan(html.indexOf('<main'));
      expect(html.indexOf('data-ad-slot'), `${path} ad before footer`).toBeLessThan(html.indexOf('<footer'));
    }

    const notFound = await request.get('/this-page-does-not-exist/');
    expect(notFound.status()).toBe(404);
    const notFoundHtml = await notFound.text();
    expect((notFoundHtml.match(/data-ad-slot=/g) ?? []).length).toBe(1);
    expect(notFoundHtml).toContain('data-ad-creative="quieter-corner"');
  });

  test('/tools/ index lists every tool', async ({ request }) => {
    const res = await request.get('/tools/');
    expect(res.status()).toBe(200);
    const html = await res.text();
    for (const tool of tools) expect(html).toContain(`/tools/${tool.category}/${tool.slug}/`);
  });

  test('sitemap.xml lists every tool, hub, about and privacy — and excludes /offline/, /terms/, 404', async ({ request }) => {
    const res = await request.get('/sitemap.xml');
    expect(res.status()).toBe(200);
    const xml = await res.text();
    expect(xml).toContain('<?xml');
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(new Set(locs).size).toBe(locs.length);
    expect(locs).toContain(`${SITE}/`);
    expect(locs).toContain(`${SITE}/tools/`);
    expect(locs).toContain(`${SITE}/about/`);
    expect(locs).toContain(`${SITE}/privacy/`);
    for (const category of getActiveCategories(tools)) expect(locs).toContain(`${SITE}/tools/${category.slug}/`);
    for (const tool of tools) expect(locs).toContain(`${SITE}/tools/${tool.category}/${tool.slug}/`);
    // Phase 4 adds /pro/, the Hindi core pages (/hi/, 9 hubs, about, privacy) and hreflang alternates.
    const categories = getActiveCategories(tools);
    expect(locs).toHaveLength(2 + categories.length + tools.length + 2 + 1 + (1 + categories.length + 2));
    expect(locs).toContain(`${SITE}/pro/`);
    expect(locs).toContain(`${SITE}/hi/`);
    expect(locs).toContain(`${SITE}/hi/about/`);
    expect(locs).toContain(`${SITE}/hi/privacy/`);
    for (const category of categories) expect(locs).toContain(`${SITE}/hi/tools/${category.slug}/`);
    expect(xml).toContain(`hreflang="hi" href="https://toolbox.example/hi/"`);
    expect(xml).toContain(`hreflang="x-default" href="https://toolbox.example/"`);
    expect(xml).not.toContain('/offline/');
    expect(xml).not.toContain('/terms/');
    expect(xml).not.toContain('/share-target/');
    expect(xml).not.toContain('/404');
    expect(xml).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}/);
    // Core pages carry the latest site-wide update date (2026-12-29); tool pages keep 2026-12-27.
    expect(xml).toMatch(new RegExp(`<loc>${SITE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/</loc>\\s*<xhtml:link[^>]*/>\\s*<xhtml:link[^>]*/>\\s*<xhtml:link[^>]*/>\\s*<lastmod>2026-12-29T00:00:00\\.000Z</lastmod>`));
    expect(xml).toContain('<lastmod>2026-12-27T00:00:00.000Z</lastmod>');
  });

  test('robots.txt allows crawling, disallows /404.html and points to the sitemap', async ({ request }) => {
    const res = await request.get('/robots.txt');
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toContain('User-Agent: *');
    expect(body).toContain('Allow: /');
    expect(body).toContain('Disallow: /404.html');
    expect(body).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  });

  test('llms.txt indexes every tool with its canonical URL and description', async ({ request }) => {
    const res = await request.get('/llms.txt');
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('text/plain');
    const body = await res.text();
    expect(body.startsWith('# Toolbox')).toBe(true);
    for (const tool of tools) {
      expect(body).toContain(`${SITE}/tools/${tool.category}/${tool.slug}/`);
      expect(body).toContain(tool.name);
    }
    expect(body).toContain('Personal tools');
    expect(body).toContain('localStorage');
  });

  test('both supplied banner creatives are served as images and the old cropped asset is gone', async ({ request }) => {
    for (const asset of [
      '/banners/quieter-corner-desktop.webp',
      '/banners/quieter-corner-desktop.png',
      '/banners/quieter-corner-mobile.webp',
      '/banners/quieter-corner-mobile.png',
    ]) {
      const res = await request.get(asset);
      expect(res.ok(), asset).toBeTruthy();
      expect(res.headers()['content-type'], asset).toMatch(/^image\//);
    }
    // The earlier cropped mobile variant was removed in favour of the full poster.
    expect((await request.get('/banners/quieter-corner-mobile-crop.webp')).status()).toBe(404);
  });

  test('unknown URLs return a real 404 page', async ({ request }) => {
    const res = await request.get('/tools/text/not-a-real-tool/');
    expect(res.status()).toBe(404);
    expect(await res.text()).toContain('This page could not be found');
  });

  test('category list is fixed and each hub uses a unique intro', () => {
    const intros = getActiveCategories(tools).map((c) => CATEGORIES[c.slug].intro);
    expect(new Set(intros).size).toBe(intros.length);
    for (const intro of intros) expect(intro.split(/\s+/).length).toBeGreaterThanOrEqual(90);
  });
});
