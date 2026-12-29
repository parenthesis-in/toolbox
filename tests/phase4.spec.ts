import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import { CATEGORIES, CATEGORY_ORDER } from '../src/lib/categories';
import { tools } from '../src/lib/registry';

/**
 * Phase 4 QA: Hindi core pages + shell, PWA share target & file handlers, Toolbox Pro
 * and the precache changes — against the built static export (out/).
 * Most tests block service workers for isolation; the share-target/service-worker
 * block explicitly enables them.
 */
test.use({ serviceWorkers: 'block' });

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'toolbox-phase4-'));
const SITE = 'https://toolbox.example';

/** Decode the HTML entities React emits inside static markup, for text comparisons. */
function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'");
}

async function waitForTool(page: Page): Promise<void> {
  await page.locator('.tool-panel[aria-busy="true"]').waitFor({ state: 'detached', timeout: 20_000 }).catch(() => {});
  await expect(page.locator('.tool-panel[aria-busy="true"]')).toHaveCount(0);
  await page.waitForTimeout(300);
}

/** hreflang <link> in Next's static HTML head: `<link rel="alternate" hrefLang="hi" href="…"/>`. */
function expectAlternate(html: string, lang: string, url: string, label = ''): void {
  expect(html, `${label} hreflang ${lang}`).toContain(`<link rel="alternate" hrefLang="${lang}" href="${url}"`);
}

async function makePng(file: string, width = 64, height = 64): Promise<void> {
  await sharp({ create: { width, height, channels: 4, background: '#4f46e5' } }).png().toFile(file);
}

async function makePdf(file: string, pages = 2): Promise<void> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i += 1) doc.addPage([300, 400]).drawText(`Page ${i + 1}`);
  fs.writeFileSync(file, await doc.save());
}

/* ------------------------------------------------------------------ */
/* Hindi core pages (/hi/)                                             */
/* ------------------------------------------------------------------ */

test.describe('Phase 4 — Hindi core pages (/hi/)', () => {
  test('/hi/ homepage is Hindi with lang, canonical, hreflang alternates, language switcher and one banner', async ({ request }) => {
    const res = await request.get('/hi/');
    expect(res.status()).toBe(200);
    const html = await res.text();

    expect(html).toContain('<html lang="hi"');
    expect(html).toContain('<title>टूलबॉक्स — मुफ़्त प्राइवेसी-फ़र्स्ट ऑनलाइन टूल्स');
    const h1 = decodeEntities((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) ?? [])[1] ?? '').replace(/<[^>]+>/g, '');
    expect(h1).toBe('मुफ़्त ऑनलाइन टूल्स जो आपकी फ़ाइलें कभी अपलोड नहीं करते — ऑफ़लाइन भी इंस्टॉल करें');
    expect(html).toContain(`<link rel="canonical" href="${SITE}/hi/"`);
    expectAlternate(html, 'hi', `${SITE}/hi/`);
    expectAlternate(html, 'en', `${SITE}/`);
    expectAlternate(html, 'x-default', `${SITE}/`);

    // Shell in Hindi + language switcher back to English.
    expect(html).toContain('श्रेणी से ब्राउज़ करें');
    expect(html).toContain('लोकप्रिय टूल्स');
    expect(html).toContain('सभी 112 टूल देखें');
    expect(html).toMatch(/<a[^>]*hrefLang="en"[^>]*href="\/"/);
    expect(html).toContain('प्राइवेसी और सुरक्षा');
    // All nine Hindi category hubs are linked.
    for (const slug of CATEGORY_ORDER) expect(html, slug).toContain(`/hi/tools/${slug}/`);
    // Exactly one banner, labelled in Hindi, with the wide creative below the fold.
    expect((html.match(/data-ad-slot=/g) ?? []).length).toBe(1);
    expect(html).toContain('aria-label="विज्ञापन"');
    expect(html).toContain('प्रायोजित');
    expect(html).toContain('/banners/quieter-corner-desktop.webp');
  });

  test('every /hi/ category hub is Hindi, lists the Hindi tool names and links to the English tool pages', async ({ request }) => {
    for (const slug of CATEGORY_ORDER) {
      const meta = CATEGORIES[slug];
      const res = await request.get(`/hi/tools/${slug}/`);
      expect(res.status(), slug).toBe(200);
      const html = await res.text();

      expect(html, slug).toContain('<html lang="hi"');
      const h1 = decodeEntities(((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) ?? [])[1] ?? '').replace(/<[^>]+>/g, ''));
      expect(h1, `${slug} H1`).toBe(meta.nameHi);
      expect(html, `${slug} intro`).toContain(meta.introHi!.slice(0, 60));
      expect(html, slug).toContain(`<link rel="canonical" href="${SITE}/hi/tools/${slug}/"`);
      expectAlternate(html, 'en', `${SITE}/tools/${slug}/`, slug);
      expectAlternate(html, 'hi', `${SITE}/hi/tools/${slug}/`, slug);
      expect(html, slug).toContain('टूल का इंटरफ़ेस फ़िलहाल अंग्रेज़ी में उपलब्ध है।');
      expect((html.match(/data-ad-slot=/g) ?? []).length, slug).toBe(1);
      expect(html, slug).toContain('aria-label="विज्ञापन"');

      const list = tools.filter((tool) => tool.category === slug);
      expect(html, `${slug} count line`).toContain(`${list.length} मुफ़्त टूल`);
      for (const tool of list) {
        const nameHi = decodeEntities(tool.nameHi!);
        expect(html, `${slug}/${tool.slug} Hindi name`).toContain(nameHi);
        expect(html, `${slug}/${tool.slug} link`).toContain(`href="/tools/${slug}/${tool.slug}/"`);
      }
      // "Other categories" link to the other Hindi hubs.
      const other = CATEGORY_ORDER.find((c) => c !== slug)!;
      expect(html, `${slug} other hub`).toContain(`href="/hi/tools/${other}/"`);
    }
  });

  test('Hindi about, privacy, terms and offline pages render in Hindi with canonical, hreflang and banner', async ({ request }) => {
    for (const page of ['about', 'privacy', 'terms', 'offline']) {
      const res = await request.get(`/hi/${page}/`);
      expect(res.status(), page).toBe(200);
      const html = await res.text();
      expect(html, page).toContain('<html lang="hi"');
      expect(html, page).toMatch(/<title>[^<]*[\u0900-\u097F][^<]*<\/title>/);
      expect(html, page).toMatch(/<h1[^>]*>[^<]*[\u0900-\u097F]/);
      expect(html, page).toContain(`<link rel="canonical" href="${SITE}/hi/${page}/"`);
      expectAlternate(html, 'en', `${SITE}/${page}/`, page);
      expectAlternate(html, 'hi', `${SITE}/hi/${page}/`, page);
      expect((html.match(/data-ad-slot=/g) ?? []).length, `${page} banner`).toBe(1);
      expect(html, page).toContain('aria-label="विज्ञापन"');
      expect(html, page).toContain('प्राइवेसी और सुरक्षा');
      expect(html, page).toContain('सभी टूल्स →');
    }
    // Terms stays out of search indexes, like the English page.
    const terms = await (await request.get('/hi/terms/')).text();
    expect(terms).toContain('noindex');
  });

  test('English core pages carry hreflang alternates and a switcher link to the Hindi page', async ({ request }) => {
    for (const p of ['/', '/tools/text/', '/about/', '/privacy/', '/terms/', '/offline/']) {
      const html = await (await request.get(p)).text();
      const hi = p === '/' ? '/hi/' : `/hi${p}`;
      expectAlternate(html, 'hi', `${SITE}${hi}`, p);
      expectAlternate(html, 'en', `${SITE}${p}`, p);
      expectAlternate(html, 'x-default', `${SITE}${p}`, p);
      expect(html, p).toMatch(new RegExp(`<a[^>]*hrefLang="hi"[^>]*href="${hi}"`));
    }
    // Tool pages stay English but the switcher points at their Hindi category hub.
    const tool = await (await request.get('/tools/text/word-counter/')).text();
    expect(tool).toContain('<html lang="en"');
    expect(tool).toMatch(/<a[^>]*hrefLang="hi"[^>]*href="\/hi\/tools\/text\/"/);
    expect(tool).not.toContain(`rel="alternate" hrefLang="hi"`);
    // /pro/ and /share-target/ fall back to the Hindi homepage.
    const pro = await (await request.get('/pro/')).text();
    expect(pro).toMatch(/<a[^>]*hrefLang="hi"[^>]*href="\/hi\/"/);
  });

  test('client-side: language switcher swaps locales and search works in Hindi', async ({ page }) => {
    await page.goto('/');
    await page.locator('header a[hrefLang="hi"]:visible').first().click();
    await expect(page).toHaveURL(/\/hi\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
    await expect(page.locator('h1')).toContainText('मुफ़्त ऑनलाइन टूल्स');

    // Hindi search: placeholder and result names come from the Hindi metadata.
    const search = page.locator('header input[role="combobox"]:visible').first();
    await expect(search).toHaveAttribute('placeholder', '112 टूल खोजें…', { timeout: 15_000 });
    await search.fill('pomodoro');
    const option = page.getByRole('option').first();
    await expect(option).toBeVisible({ timeout: 15_000 });
    await expect(option).toContainText('पोमोडोरो टाइमर');
    await option.click();
    await expect(page).toHaveURL(/\/tools\/date-time\/pomodoro-timer\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    // The tool page's switcher opens its Hindi category hub; switching back returns to English.
    await page.locator('a[hrefLang="hi"]:visible').first().click();
    await expect(page).toHaveURL(/\/hi\/tools\/date-time\/$/);
    await expect(page.locator('h1')).toHaveText(CATEGORIES['date-time'].nameHi!);
    await page.locator('a[hrefLang="en"]:visible').first().click();
    await expect(page).toHaveURL(/\/tools\/date-time\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('Hindi pages do not overflow horizontally on a 390 px phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const p of ['/hi/', '/hi/tools/developer/', '/hi/about/', '/hi/offline/', '/hi/privacy/']) {
      await page.goto(p);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), p).toBeLessThanOrEqual(1);
      expect((await page.locator('[data-ad-creative="quieter-corner"]').count()), p).toBe(1);
    }
  });
});

/* ------------------------------------------------------------------ */
/* Share target + file handlers                                        */
/* ------------------------------------------------------------------ */

test.describe('Phase 4 — share target page (manual picker + handoff)', () => {
  test('share-target page is noindex, keeps one banner and explains sharing', async ({ page, request }) => {
    const html = await (await request.get('/share-target/')).text();
    expect(html).toContain('noindex');
    expect((html.match(/data-ad-slot=/g) ?? []).length).toBe(1);
    expect(html).toContain('data-ad-creative="quieter-corner"');

    await page.goto('/share-target/');
    await expect(page.getByRole('heading', { level: 1, name: 'Shared with Toolbox' })).toBeVisible();
    await expect(page.getByText('Nothing shared yet')).toBeVisible();
    await expect(page.locator('[data-ad-creative="quieter-corner"]')).toHaveCount(1);
  });

  test('a chosen image is recommended a tool, handed off with ?shared= and loaded by FileDrop', async ({ page }) => {
    const png = path.join(TMP, 'share-photo.png');
    await makePng(png, 96, 96);

    await page.goto('/share-target/');
    await expect(page.getByText('Nothing shared yet')).toBeVisible();
    await page.locator('input[type=file]').first().setInputFiles(png);

    const panel = page.locator('.tool-panel');
    await expect(page.getByText('share-photo.png').first()).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('Image', { exact: true }).first()).toBeVisible();
    const open = page.getByRole('link', { name: 'Compress image' });
    await expect(open).toHaveAttribute('href', /^\/tools\/image\/image-compressor\/\?shared=[0-9a-z-]+$/);

    await open.click();
    await waitForTool(page);
    // The Image Compressor picked up the shared file automatically and processed it.
    await expect(panel).toContainText('share-photo.png', { timeout: 15_000 });
    await expect(panel).toContainText('Original size', { timeout: 20_000 });
    // The ?shared= handoff parameter is cleaned from the URL after consumption.
    await expect(page).not.toHaveURL(/shared=/);

    // Returning to the share page shows nothing shared: the entry was consumed once.
    await page.goto('/share-target/');
    await expect(page.getByText('Nothing shared yet')).toBeVisible();
  });

  test('a chosen PDF is handed off to PDF Page Counter and counted', async ({ page }) => {
    const pdf = path.join(TMP, 'share-doc.pdf');
    await makePdf(pdf, 2);

    await page.goto('/share-target/');
    await page.locator('input[type=file]').first().setInputFiles(pdf);
    await expect(page.getByText('share-doc.pdf').first()).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('PDF document', { exact: true }).first()).toBeVisible();
    const open = page.getByRole('link', { name: 'Count pages' });
    await expect(open).toHaveAttribute('href', /^\/tools\/pdf\/pdf-page-counter\/\?shared=/);
    await open.click();
    await waitForTool(page);
    const panel = page.locator('.tool-panel');
    await expect(panel).toContainText('share-doc.pdf', { timeout: 15_000 });
    await expect(panel.locator('[data-stat="Total pages"]')).toContainText('2', { timeout: 20_000 });
  });

  test('a text-like file is previewed with a copy action and paste-tool links', async ({ page }) => {
    const json = path.join(TMP, 'share-data.json');
    fs.writeFileSync(json, JSON.stringify({ hello: 'दुनिया', items: [1, 2, 3] }));

    await page.goto('/share-target/');
    await page.locator('input[type=file]').first().setInputFiles(json);
    await expect(page.getByText('share-data.json').first()).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('JSON data', { exact: true }).first()).toBeVisible();
    await expect(page.locator('pre').filter({ hasText: '"hello"' })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole('button', { name: /Copy contents/ })).toBeVisible();
    const view = page.getByRole('link', { name: 'View JSON tree' });
    await expect(view).toHaveAttribute('href', '/tools/files/json-viewer/');
    await expect(page.getByRole('link', { name: 'Format JSON' })).toHaveAttribute('href', '/tools/developer/json-formatter/');
    // Remove clears the inbox.
    await page.getByRole('button', { name: 'Remove' }).click();
    await expect(page.getByText('Nothing shared yet')).toBeVisible();
  });
});

test.describe('Phase 4 — share target through the service worker', () => {
  test.use({ serviceWorkers: 'allow' });

  test('POST /share-target/ is stored locally, redirected to the share page and handed off to a tool', async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto('/');
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30_000 });

    const posted = await page.evaluate(async () => {
      const fd = new FormData();
      fd.append('title', 'Shared photo');
      fd.append('text', 'Look at this');
      const bytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4]);
      fd.append('shared_files', new File([bytes], 'sw-photo.png', { type: 'image/png' }));
      const res = await fetch('/share-target/', { method: 'POST', body: fd });
      return { url: res.url, status: res.status, html: await res.text() };
    });
    expect(posted.status).toBe(200);
    expect(posted.url).toMatch(/\/share-target\/\?inbox=[^&]+$/);
    // The redirected document is the static shell; the shared item is rendered after hydration.
    expect(posted.html).toContain('Shared with Toolbox');

    const inboxId = new URL(posted.url).searchParams.get('inbox')!;
    await page.goto(`/share-target/?inbox=${inboxId}`);
    await expect(page.getByRole('heading', { name: 'Shared photo' })).toBeVisible();
    await expect(page.getByText('Look at this')).toBeVisible();
    await expect(page.getByText('sw-photo.png').first()).toBeVisible();
    await expect(page.getByText('sw-photo.png').first()).toBeVisible();
    // Shared text is offered with copy + text-tool suggestions alongside the file recommendations.
    await expect(page.getByRole('button', { name: /Copy text/ })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Resize image' })).toHaveAttribute(
      'href',
      `/tools/image/image-resizer/?shared=${inboxId}`,
    );

    // Clicking through hands the file to the tool via FileDrop.
    await page.getByRole('link', { name: 'Resize image' }).click();
    await waitForTool(page);
    await expect(page.locator('.tool-panel')).toContainText('sw-photo.png', { timeout: 15_000 });

    // Once consumed, the share page shows an empty inbox.
    await page.goto('/share-target/');
    await expect(page.getByText('Nothing shared yet')).toBeVisible();
  });

  test('shared text and URL are shown with copy actions and matching tool links', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30_000 });

    const posted = await page.evaluate(async () => {
      const fd = new FormData();
      fd.append('title', 'A useful link');
      fd.append('text', '{"a":1}');
      fd.append('url', 'https://example.com/article?x=1');
      const res = await fetch('/share-target/', { method: 'POST', body: fd });
      return { url: res.url };
    });
    expect(posted.url).toMatch(/\/share-target\/\?inbox=[^&]+$/);

    await page.goto(new URL(posted.url).pathname + new URL(posted.url).search);
    await expect(page.getByRole('heading', { name: 'A useful link' })).toBeVisible();
    await expect(page.getByText('https://example.com/article?x=1')).toBeVisible();
    await expect(page.locator('pre').filter({ hasText: '{"a":1}' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Copy link/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Copy text/ })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Parse the URL' })).toHaveAttribute('href', '/tools/developer/url-parser/');
    await expect(page.getByRole('link', { name: 'Format as JSON' })).toHaveAttribute('href', '/tools/developer/json-formatter/');
    // No file recommendations and no "open in tool" handoff buttons.
    await expect(page.getByRole('link', { name: 'Compress image' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Remove' }).click();
    await expect(page.getByText('Nothing shared yet')).toBeVisible();
  });

  test('a failed share redirect shows a friendly notice', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30_000 });
    // A POST with no share fields redirects back to the plain page.
    const res = await page.evaluate(async () => {
      const fd = new FormData();
      fd.append('unrelated', 'x');
      const r = await fetch('/share-target/', { method: 'POST', body: fd });
      return { url: r.url, status: r.status };
    });
    expect(res.status).toBe(200);
    expect(res.url).toMatch(/\/share-target\/$/);

    await page.goto('/share-target/?error=share');
    await expect(page.getByText('Something went wrong while receiving the shared item.')).toBeVisible();
  });

  test('file-handler launches via window.launchQueue are stored in the inbox and recommended a tool', async ({ page }) => {
    await page.addInitScript(() => {
      const queue = {
        setConsumer(callback: (params: unknown) => void | Promise<void>) {
          (window as unknown as { __toolboxLaunchConsumer?: unknown }).__toolboxLaunchConsumer = callback;
        },
      };
      Object.defineProperty(window, 'launchQueue', { value: queue, configurable: true });
    });
    await page.goto('/share-target/?source=file-handler');
    await expect(page.getByRole('heading', { level: 1, name: 'Shared with Toolbox' })).toBeVisible();

    await page.evaluate(async () => {
      const consumer = (window as unknown as { __toolboxLaunchConsumer?: (params: unknown) => Promise<void> }).__toolboxLaunchConsumer;
      if (!consumer) throw new Error('launchQueue consumer was not registered');
      await consumer({
        files: [
          {
            getFile: async () => new File(['%PDF-1.4'], 'launched.pdf', { type: 'application/pdf' }),
          },
        ],
      });
    });

    await expect(page.getByText('launched.pdf').first()).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('PDF document', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Count pages' })).toHaveAttribute(
      'href',
      /^\/tools\/pdf\/pdf-page-counter\/\?shared=[0-9a-z-]+$/,
    );
    await page.getByRole('button', { name: 'Remove' }).click();
    await expect(page.getByText('Nothing shared yet')).toBeVisible();
  });
});

/* ------------------------------------------------------------------ */
/* Toolbox Pro                                                         */
/* ------------------------------------------------------------------ */

test.describe('Phase 4 — Toolbox Pro page', () => {
  test('Pro page explains the licence, keeps one banner for anonymous visitors and shows the unconfigured fallback', async ({
    page,
    request,
  }) => {
    const html = await (await request.get('/pro/')).text();
    expect(html).toContain('<title>Toolbox Pro — One-Time Licence, No Banner Ads, No Account</title>');
    expect(html).toContain(`<link rel="canonical" href="${SITE}/pro/"`);
    expect((html.match(/data-ad-slot=/g) ?? []).length).toBe(1);
    expect(html).toContain('data-ad-creative="quieter-corner"');

    await page.goto('/pro/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Support Toolbox with a one-time Pro licence');
    await expect(page.locator('[data-ad-creative="quieter-corner"]')).toHaveCount(1);
    // This build has no NEXT_PUBLIC_PRO_PUBLIC_KEY / NEXT_PUBLIC_PRO_CHECKOUT_URL.
    await expect(page.getByText('Checkout is not connected in this build.')).toBeVisible();
    await expect(page.getByText('Pro activation is not configured for this build of Toolbox.')).toBeVisible();
    // Footer links to the Pro page from every page.
    await expect(page.locator('footer a[href="/pro/"]')).toContainText('Toolbox Pro');
    await expect(page.locator('footer')).toContainText('Free tools for everyone');
  });

  test('activation form rejects empty, malformed and unverifiable keys with clear messages', async ({ page }) => {
    await page.goto('/pro/');
    const input = page.locator('#pro-license-key');
    const submit = page.getByRole('button', { name: 'Activate Pro' });

    await submit.click();
    await expect(page.locator('form [role="alert"]')).toContainText('Paste your Toolbox Pro licence key first.');

    await input.fill('not-a-real-key');
    await submit.click();
    await expect(page.locator('form [role="alert"]')).toContainText('Keys start with TBX1. and contain two dots.');

    // Structurally valid TBX1 key (payload + 64-byte signature) → reaches the configured-key check.
    const validShape = await page.evaluate(() => {
      const enc = (bytes: Uint8Array) => {
        let s = '';
        for (const b of bytes) s += String.fromCharCode(b);
        return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      };
      const payload = enc(new TextEncoder().encode(JSON.stringify({ v: 1, plan: 'lifetime', sub: 'buyer@example.com', iat: 1_800_000_000 })));
      return `TBX1.${payload}.${enc(new Uint8Array(64))}`;
    });
    await input.fill(validShape);
    await submit.click();
    await expect(page.locator('form [role="alert"]')).toContainText('Pro activation is not configured for this build of Toolbox.');

    // Nothing was stored and the banner is still visible for anonymous visitors.
    expect(await page.evaluate(() => window.localStorage.getItem('toolbox:pro-license'))).toBeNull();
    await page.reload();
    await expect(page.locator('[data-ad-creative="quieter-corner"]')).toHaveCount(1);
  });
});

/* ------------------------------------------------------------------ */
/* Precache + offline (Phase 4 core pages)                             */
/* ------------------------------------------------------------------ */

test.describe('Phase 4 — precache budget and offline core pages', () => {
  test.use({ serviceWorkers: 'allow' });

  test('precache report uses the 4 MB budget and includes the Pro, share-target and Hindi core pages', async ({ request }) => {
    const report = await (await request.get('/precache-report.json')).json();
    expect(report.budgetBytes).toBe(4 * 1024 * 1024);
    expect(report.totalGzipBytes).toBeLessThanOrEqual(report.budgetBytes);
    expect(report.totalGzipKB).toBeGreaterThan(3000);
    expect(report.counts.offlineToolPages).toBe(112);
    expect(report.counts.pages).toBe(112);
    for (const url of ['/', '/tools/', '/offline/', '/pro/', '/share-target/', '/hi/', '/hi/about/', '/hi/privacy/', '/hi/terms/', '/hi/offline/']) {
      expect(report.precache.shell, url).toContain(url);
    }
    for (const slug of CATEGORY_ORDER) expect(report.precache.shell, slug).toContain(`/hi/tools/${slug}/`);
    // The persistent share inbox cache name is part of the generated service worker.
    const sw = await (await request.get('/sw.js')).text();
    expect(sw).toContain("const INBOX_CACHE = 'toolbox-inbox'");
    expect(sw).toContain('handleShareTarget');
  });

  test('Hindi home, Pro and share-target pages work offline after install', async ({ page, context }) => {
    await page.goto('/');
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30_000 });
    // Wait until the install step has written every precached shell/core page (21 files).
    const report = await (await page.request.get('/precache-report.json')).json();
    await expect
      .poll(async () => page.evaluate(async () => {
        const names = await caches.keys();
        const name = names.find((n) => n.startsWith('toolbox-shell-'));
        return name ? (await (await caches.open(name)).keys()).length : 0;
      }), { timeout: 30_000 })
      .toBeGreaterThanOrEqual(report.precache.shell.length);

    await context.setOffline(true);
    await page.goto('/hi/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
    await expect(page.locator('h1')).toContainText('मुफ़्त ऑनलाइन टूल्स');
    await expect(page.locator('[data-ad-creative="quieter-corner"]')).toHaveCount(1);

    await page.goto('/pro/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Support Toolbox with a one-time Pro licence');
    await expect(page.getByText('Checkout is not connected in this build.')).toBeVisible();

    await page.goto('/share-target/');
    await expect(page.getByRole('heading', { level: 1, name: 'Shared with Toolbox' })).toBeVisible();
    await context.setOffline(false);
  });

  test('manifest declares the share target and file handlers', async ({ request }) => {
    const manifest = await (await request.get('/manifest.webmanifest')).json();
    expect(manifest.share_target).toMatchObject({
      action: '/share-target/',
      method: 'POST',
      enctype: 'multipart/form-data',
      params: { title: 'title', text: 'text', url: 'url' },
    });
    expect(manifest.share_target.params.files[0].name).toBe('shared_files');
    expect(manifest.share_target.params.files[0].accept).toEqual(
      expect.arrayContaining(['image/png', 'image/jpeg', 'application/pdf', 'application/json', 'text/csv', 'text/markdown', 'text/plain']),
    );
    expect(manifest.file_handlers[0].action).toBe('/share-target/?source=file-handler');
    expect(manifest.file_handlers[0].accept['application/pdf']).toEqual(['.pdf']);
    expect(manifest.file_handlers[0].accept['image/*']).toEqual(expect.arrayContaining(['.png', '.jpg', '.webp', '.svg']));
    expect(manifest.file_handlers[0].accept['text/markdown']).toEqual(expect.arrayContaining(['.md']));
    expect(manifest.launch_handler).toEqual({ client_mode: 'navigate-existing' });
  });
});
