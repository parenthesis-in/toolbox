/**
 * Verifies a sub-path deployment — the shape used by GitHub Pages project sites
 * (https://<owner>.github.io/<repo>/):
 *
 *   1. builds the export with NEXT_PUBLIC_BASE_PATH=/toolbox
 *      and NEXT_PUBLIC_SITE_URL=https://example.github.io/toolbox
 *   2. serves out/ under /toolbox/ (scripts/serve.ts with SERVE_BASE_PATH)
 *   3. drives the real site in Chromium: manifest, canonical URLs, sitemap/robots/llms.txt,
 *      internal links, banner, header search, pdf.js worker, service-worker scope,
 *      precache keys and offline behaviour
 *   4. rebuilds the default root export into out/ so later commands see a normal build
 *
 * Run: npm run test:basepath   (needs Playwright Chromium installed)
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium, type Browser } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';

const ROOT = process.cwd();
const PORT = 4174;
const BASE = '/toolbox';
const ORIGIN = `http://localhost:${PORT}`;
const SITE_URL = 'https://example.github.io/toolbox';

const failures: string[] = [];
function check(condition: boolean, message: string): void {
  if (!condition) failures.push(message);
}

function build(env: Record<string, string>): void {
  const result = spawnSync('npm', ['run', 'build'], {
    cwd: ROOT,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  if (result.status !== 0) throw new Error(`build failed with exit code ${result.status}`);
}

async function waitForServer(): Promise<void> {
  for (let i = 0; i < 80; i += 1) {
    try {
      const response = await fetch(`${ORIGIN}${BASE}/`);
      if (response.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('preview server did not start');
}

async function main(): Promise<void> {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'toolbox-basepath-'));
  let server: ReturnType<typeof spawn> | undefined;
  let browser: Browser | undefined;

  try {
    console.log(`\n▸ Building the export for a project site: ${SITE_URL}/ (base path ${BASE}) …`);
    build({ NEXT_PUBLIC_BASE_PATH: BASE, NEXT_PUBLIC_SITE_URL: SITE_URL });

    server = spawn(path.join(ROOT, 'node_modules', '.bin', 'tsx'), ['scripts/serve.ts', String(PORT)], {
      cwd: ROOT,
      env: { ...process.env, SERVE_BASE_PATH: BASE },
      stdio: 'ignore',
    });
    await waitForServer();

    // ---- URL-level checks -------------------------------------------------
    check((await fetch(`${ORIGIN}/`)).status === 404, 'GET / (outside the base path) should be 404');

    const manifestResponse = await fetch(`${ORIGIN}${BASE}/manifest.webmanifest`);
    const manifest = await manifestResponse.json();
    check(manifest.start_url === `${BASE}/?source=pwa`, `manifest.start_url is "${manifest.start_url}"`);
    check(manifest.scope === `${BASE}/`, `manifest.scope is "${manifest.scope}"`);
    check(manifest.id === `${BASE}/?source=pwa`, `manifest.id is "${manifest.id}"`);
    check(manifest.icons.every((icon: { src: string }) => icon.src.startsWith(`${BASE}/`)), 'manifest icons are missing the base path');
    check(manifest.shortcuts.every((shortcut: { url: string }) => shortcut.url.startsWith(`${BASE}/tools/`)), 'manifest shortcut URLs are missing the base path');
    check((await fetch(`${ORIGIN}${manifest.icons[0].src}`)).ok, 'manifest icon is not reachable under the base path');

    const sitemap = await (await fetch(`${ORIGIN}${BASE}/sitemap.xml`)).text();
    check(sitemap.includes(`${SITE_URL}/tools/text/word-counter/<`), 'sitemap URL for word-counter is missing the sub-path');
    check(!sitemap.includes('https://example.github.io/tools/'), 'sitemap contains a URL without the sub-path');

    const robots = await (await fetch(`${ORIGIN}${BASE}/robots.txt`)).text();
    check(robots.includes(`Sitemap: ${SITE_URL}/sitemap.xml`), 'robots.txt sitemap URL is missing the sub-path');
    check(robots.includes(`Disallow: ${BASE}/404.html`), 'robots.txt disallow is missing the sub-path');

    const llms = await (await fetch(`${ORIGIN}${BASE}/llms.txt`)).text();
    check(llms.includes(`${SITE_URL}/tools/pdf/pdf-merge/`), 'llms.txt URLs are missing the sub-path');

    check((await fetch(`${ORIGIN}${BASE}/pdf.worker.min.mjs`)).ok, 'pdf.js worker is not reachable under the base path');

    // ---- Browser checks ---------------------------------------------------
    browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await page.goto(`${ORIGIN}${BASE}/`);
    await page.locator('h1').first().waitFor({ timeout: 15_000 });

    const home = await page.evaluate(() => ({
      canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '',
      manifest: document.querySelector('link[rel="manifest"]')?.getAttribute('href') ?? '',
      toolsLinks: [...document.querySelectorAll('a[href]')]
        .map((a) => a.getAttribute('href') ?? '')
        .filter((href) => href.includes('/tools/')),
      ogImage: document.querySelector('meta[property="og:image"]')?.getAttribute('content') ?? '',
    }));
    check(home.canonical === `${SITE_URL}/`, `homepage canonical is "${home.canonical}"`);
    check(home.manifest === `${BASE}/manifest.webmanifest`, `manifest link is "${home.manifest}"`);
    check(home.ogImage.startsWith(`${SITE_URL}/`), `og:image is "${home.ogImage}"`);
    check(
      home.toolsLinks.length > 0 && home.toolsLinks.every((href) => href.startsWith(`${BASE}/tools/`) || href.startsWith('http')),
      `internal tool links are missing the base path (e.g. ${home.toolsLinks.slice(0, 3).join(', ')})`,
    );

    // Banner creative loads from the prefixed path.
    const banner = page.locator('[data-ad-creative="quieter-corner"] img').first();
    await banner.scrollIntoViewIfNeeded();
    await page
      .waitForFunction(
        () => {
          const img = document.querySelector('[data-ad-creative="quieter-corner"] img');
          return img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0;
        },
        undefined,
        { timeout: 10_000 },
      )
      .catch(() => {});
    const bannerInfo = await banner.evaluate((el) => ({ src: (el as HTMLImageElement).currentSrc, width: (el as HTMLImageElement).naturalWidth }));
    check(bannerInfo.src.endsWith(`${BASE}/banners/quieter-corner-desktop.webp`), `banner image src is "${bannerInfo.src}"`);
    check(bannerInfo.width === 1009, `banner natural width is ${bannerInfo.width}`);

    // Header search: fetches /toolbox/search-index.json and navigates under the base path.
    const search = page.locator('header input[role="combobox"]').first();
    await search.scrollIntoViewIfNeeded();
    await search.click();
    await search.fill('gst');
    await page.locator('header [role="listbox"]').first().waitFor({ timeout: 10_000 });
    const firstResult = (await page.locator('header [role="listbox"] [role="option"]').first().innerText()).replace(/\s+/g, ' ');
    check(firstResult.includes('GST Calculator'), `search result is "${firstResult.slice(0, 60)}"`);
    await search.press('Enter');
    await page.waitForURL(`**${BASE}/tools/calculators/gst-calculator/`, { timeout: 10_000 }).catch(() => {});
    check(page.url().endsWith(`${BASE}/tools/calculators/gst-calculator/`), `search navigated to "${page.url()}"`);
    await page.locator('.tool-panel[aria-busy="true"]').waitFor({ state: 'detached', timeout: 15_000 }).catch(() => {});
    const toolCanonical = await page.evaluate(() => document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '');
    check(toolCanonical === `${SITE_URL}/tools/calculators/gst-calculator/`, `tool canonical is "${toolCanonical}"`);

    // PDF tool: pdf.js must load its worker from /toolbox/pdf.worker.min.mjs and render previews.
    const pdfFile = path.join(tmp, 'qa-two-pages.pdf');
    const pdfDoc = await PDFDocument.create();
    pdfDoc.addPage([300, 400]);
    pdfDoc.addPage([300, 400]);
    fs.writeFileSync(pdfFile, await pdfDoc.save());
    await page.goto(`${ORIGIN}${BASE}/tools/pdf/pdf-split/`);
    await page.locator('.tool-panel[aria-busy="true"]').waitFor({ state: 'detached', timeout: 15_000 }).catch(() => {});
    const workerRequests: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('pdf.worker')) workerRequests.push(request.url());
    });
    await page.locator('input[type=file]').first().setInputFiles(pdfFile);
    await page.locator('img[alt="Page 1 preview"]').waitFor({ timeout: 20_000 }).catch(() => {});
    check((await page.locator('img[alt="Page 1 preview"]').count()) === 1, 'pdf.js page preview did not render under the base path');
    check(
      workerRequests.length === 0 || workerRequests.every((url) => url.includes(`${BASE}/pdf.worker.min.mjs`)),
      `pdf.js worker requested from ${workerRequests.join(', ')}`,
    );

    // Service worker: scope, precache contents and offline behaviour under /toolbox/.
    await page.goto(`${ORIGIN}${BASE}/`);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), undefined, { timeout: 20_000 });
    // NOTE: no named helper functions inside evaluate callbacks — tsx/esbuild's keepNames
    // helper (__name) is not available in the page context.
    const sw = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      const names = await caches.keys();
      const shellName = names.find((n) => n.startsWith('toolbox-shell-'));
      const pagesName = names.find((n) => n.startsWith('toolbox-pages-'));
      const imgName = names.find((n) => n.startsWith('toolbox-img-'));
      const shellKeys = shellName ? await (await caches.open(shellName)).keys() : [];
      const pagesKeys = pagesName ? await (await caches.open(pagesName)).keys() : [];
      const imgKeys = imgName ? await (await caches.open(imgName)).keys() : [];
      return {
        scope: registration?.scope ?? '',
        shell: shellKeys.map((request) => new URL(request.url).pathname),
        pages: pagesKeys.map((request) => new URL(request.url).pathname),
        img: imgKeys.map((request) => new URL(request.url).pathname),
      };
    });
    check(sw.scope.endsWith(`${BASE}/`), `service worker scope is "${sw.scope}"`);
    check(sw.shell.includes(`${BASE}/`) && sw.shell.includes(`${BASE}/search-index.json`), `shell cache keys: ${sw.shell.slice(0, 4).join(', ')}`);
    check(
      sw.pages.includes(`${BASE}/tools/text/word-counter/`) && sw.pages.every((p) => p === BASE || p.startsWith(`${BASE}/`)),
      `pages cache keys are missing the base path (first: ${sw.pages[0]}, n=${sw.pages.length})`,
    );
    check(sw.img.includes(`${BASE}/banners/quieter-corner-desktop.webp`), 'banner creative is not precached under the base path');

    // Offline: cached tool page hydrates, computes, and the banner + search index come from cache.
    await context.setOffline(true);
    await page.goto(`${ORIGIN}${BASE}/tools/text/word-counter/`);
    await page.locator('#wc-input').waitFor({ timeout: 15_000 });
    await page.locator('#wc-input').fill('Base path offline check works fine');
    const wordsStat = (await page.locator('[data-stat="Words"]').innerText()).replace(/\s+/g, ' ');
    check(/\b6\b/.test(wordsStat), `offline word counter shows "${wordsStat}"`);

    const offlineBanner = page.locator('[data-ad-creative="quieter-corner"] img').first();
    await offlineBanner.scrollIntoViewIfNeeded();
    await page
      .waitForFunction(
        () => {
          const img = document.querySelector('[data-ad-creative="quieter-corner"] img');
          return img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0;
        },
        undefined,
        { timeout: 10_000 },
      )
      .catch(() => {});
    check((await offlineBanner.evaluate((el) => (el as HTMLImageElement).naturalWidth)) === 1009, 'banner does not render offline under the base path');

    await page.goto(`${ORIGIN}${BASE}/`);
    const offlineHomeHeading = await page.locator('h1').first().innerText();
    check(offlineHomeHeading.includes('Free Online Tools'), 'homepage does not render offline under the base path');

    const offlineSearch = page.locator('header input[role="combobox"]').first();
    await offlineSearch.fill('json');
    await page.locator('header [role="listbox"]').first().waitFor({ timeout: 10_000 }).catch(() => {});
    check((await page.locator('header [role="listbox"] [role="option"]').count()) > 0, 'offline search returns no results under the base path');

    check(pageErrors.length === 0, `page errors: ${pageErrors.slice(0, 2).join(' | ')}`);
    await context.close();
  } finally {
    await browser?.close().catch(() => {});
    server?.kill();
  }

  if (failures.length > 0) {
    console.error(`\n✖ Base-path deployment checks failed (${failures.length}):\n  - ${failures.join('\n  - ')}\n`);
    process.exitCode = 1;
  } else {
    console.log('\n✔ Base-path deployment checks passed: /toolbox URLs, manifest, canonical/OG URLs, sitemap, robots, llms.txt,');
    console.log('  banner, header search, pdf.js worker, service-worker scope, precache keys and offline behaviour.\n');
  }

  // Leave out/ as the default root build for whatever runs next.
  console.log('▸ Restoring the default root build (out/) …');
  build({ NEXT_PUBLIC_BASE_PATH: '', NEXT_PUBLIC_SITE_URL: '' });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
