import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

/**
 * PWA release-gate tests (PRD §11.9) against the exported site.
 * Requires `npm run build` first (out/sw.js, out/precache-report.json).
 */

const OUT = path.join(process.cwd(), 'out');
const BASE = 'http://localhost:4173';

/**
 * Headless Chromium never fires beforeinstallprompt, so dispatch a faithful stub.
 * It repeats a few times because a real browser only offers the prompt after the
 * page is interactive (and our listener may not be attached yet at 300 ms).
 * The delays are passed as an argument because init scripts are serialized and
 * cannot capture closures.
 */
async function stubInstallPrompt(page: Page, delaysMs: number[] = [300, 1000, 2000, 3500]): Promise<void> {
  await page.addInitScript((delays: number[]) => {
    for (const delayMs of delays) {
      window.setTimeout(() => {
        const event = new Event('beforeinstallprompt') as Event & {
          prompt: () => Promise<void>;
          userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
        };
        let resolveChoice: (value: { outcome: 'accepted' | 'dismissed'; platform: string }) => void = () => {};
        event.userChoice = new Promise((resolve) => {
          resolveChoice = resolve;
        });
        event.prompt = async () => {
          resolveChoice({ outcome: 'accepted', platform: 'web' });
        };
        window.dispatchEvent(event);
      }, delayMs);
    }
  }, delaysMs);
}

async function waitForServiceWorkerControl(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    if (navigator.serviceWorker.controller) return;
    await new Promise<void>((resolve) => {
      navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true });
      setTimeout(resolve, 10_000);
    });
    void reg;
  });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), undefined, { timeout: 15_000 });
}

test.describe('PWA installability', () => {
  test('manifest is linked, valid, and every declared icon/screenshot/shortcut exists', async ({ page, request }) => {
    await page.goto('/');
    expect(await page.locator('link[rel="manifest"]').getAttribute('href')).toBe('/manifest.webmanifest');

    const res = await request.get('/manifest.webmanifest');
    expect(res.ok()).toBeTruthy();
    const manifest = await res.json();
    expect(manifest.id).toBe('/?source=pwa');
    expect(manifest.start_url).toBe('/?source=pwa');
    expect(manifest.scope).toBe('/');
    expect(manifest.display).toBe('standalone');
    expect(manifest.name).toBeTruthy();
    expect(manifest.short_name).toBeTruthy();
    expect(manifest.theme_color).toBe('#0f172a');
    expect(manifest.background_color).toBeTruthy();
    expect(manifest.description).toBeTruthy();

    const sizes = manifest.icons.map((i: { sizes: string; purpose?: string }) => `${i.sizes}:${i.purpose}`);
    expect(sizes).toEqual(expect.arrayContaining(['192x192:any', '512x512:any']));
    expect(manifest.icons.some((i: { purpose?: string }) => (i.purpose ?? '').includes('maskable'))).toBe(true);
    for (const icon of manifest.icons) {
      const r = await request.get(icon.src);
      expect(r.ok(), `icon ${icon.src}`).toBeTruthy();
      expect(r.headers()['content-type']).toContain('image/png');
    }
    expect(manifest.screenshots.length).toBeGreaterThanOrEqual(2);
    for (const shot of manifest.screenshots) expect((await request.get(shot.src)).ok(), shot.src).toBeTruthy();
    for (const shortcut of manifest.shortcuts) expect((await request.get(shortcut.url)).ok(), shortcut.url).toBeTruthy();

    // iOS / theme meta tags
    expect(await page.locator('meta[name="theme-color"]').first().getAttribute('content')).toBe('#0f172a');
    expect(await page.locator('link[rel="apple-touch-icon"]').count()).toBeGreaterThan(0);
    expect((await request.get('/icons/apple-touch-icon.png')).ok()).toBeTruthy();
  });

  test('service worker, manifest and crawler files are served no-cache', async ({ request }) => {
    for (const url of ['/sw.js', '/manifest.webmanifest']) {
      const res = await request.get(url);
      expect(res.ok(), url).toBeTruthy();
      expect(res.headers()['cache-control'] ?? '', url).toContain('no-cache');
    }
    const headers = await request.get('/_headers');
    expect(headers.ok()).toBeTruthy();
    const text = await headers.text();
    expect(text).toMatch(/\/sw\.js\s*\n\s*Cache-Control:\s*no-cache/i);
    expect(text).toContain('Content-Security-Policy');
  });

  test('service worker registers, claims the page and precaches shell, pages, static assets and images', async ({ page }) => {
    await page.goto('/');
    await waitForServiceWorkerControl(page);

    const state = await page.evaluate(async () => {
      const names = await caches.keys();
      const open = async (prefix: string) => {
        const name = names.find((n) => n.startsWith(prefix));
        if (!name) return [] as string[];
        const cache = await caches.open(name);
        return (await cache.keys()).map((request) => new URL(request.url).pathname);
      };
      const report = await (await fetch('/precache-report.json')).json();
      return {
        names,
        shell: await open('toolbox-shell-'),
        pages: await open('toolbox-pages-'),
        static: await open('toolbox-static-'),
        img: await open('toolbox-img-'),
        report,
      };
    });

    const { report } = state;
    // Phase 4 raised the precache budget from 3 MB to 4 MB gzip (104 tools + Hindi core pages).
    expect(report.budgetBytes).toBe(4 * 1024 * 1024);
    expect(report.totalGzipBytes).toBeLessThanOrEqual(report.budgetBytes);
    expect(report.counts.offlineToolPages).toBeGreaterThanOrEqual(40);
    expect(report.precache.pages.length).toBe(state.pages.length);
    expect(report.precache.static.length).toBe(state.static.length);

    // Cache names are versioned consistently with the report.
    for (const prefix of ['shell', 'pages', 'static', 'chunks', 'img']) {
      expect(state.names).toContain(`toolbox-${prefix}-${report.version}`);
    }
    for (const url of report.precache.pages) expect(state.pages, `precached page ${url}`).toContain(url);
    for (const url of ['/', '/tools/', '/offline/', '/offline.html', '/search-index.json']) expect(state.shell).toContain(url);
    for (const url of [
      '/icons/icon-192.png',
      '/icons/icon-512.png',
      '/icons/maskable-512.png',
      '/favicon.svg',
      '/banners/quieter-corner-desktop.webp',
      '/banners/quieter-corner-mobile.webp',
    ]) {
      expect(state.img, `precached image ${url}`).toContain(url);
    }
    // Every offline tool's HTML and its lazily loaded UI chunk are in the precache.
    expect(state.static.some((p) => /\/_next\/static\/chunks\/.+\.js$/.test(p))).toBe(true);
  });

  test('offline: seven sampled tools load from cache, hydrate and produce output with the network disabled', async ({ page, context }) => {
    test.setTimeout(120_000);
    await page.goto('/');
    await waitForServiceWorkerControl(page);
    // Give the install event time to finish writing every precache bucket.
    await page.waitForFunction(async () => {
      const report = await (await fetch('/precache-report.json')).json();
      const names = await caches.keys();
      const name = names.find((n) => n.startsWith('toolbox-pages-'));
      if (!name) return false;
      const cache = await caches.open(name);
      const keys = await cache.keys();
      return keys.length >= report.precache.pages.length;
    });

    // Warm the runtime ("offline after first use") cache for two heavy-library tools while online.
    await page.goto('/tools/generators/qr-code-generator/');
    await expect(page.locator('img[alt^="QR code for"]')).toBeVisible({ timeout: 25_000 });
    await page.goto('/tools/developer/markdown-previewer/');
    await page.locator('#md-input').fill('## Offline heading\n\nThis preview is rendered **without a network**.');
    const preview = page.getByRole('region', { name: 'Rendered Markdown preview' });
    await expect(preview.getByRole('heading', { name: 'Offline heading' })).toBeVisible({ timeout: 25_000 });
    // Give the service worker's stale-while-revalidate handler a moment to store the library chunks.
    await page.waitForTimeout(1500);

    await context.setOffline(true);

    // 1. Word Counter (text) — precached, pure JS
    await page.goto('/tools/text/word-counter/');
    await expect(page.getByRole('heading', { level: 1, name: 'Word Counter' })).toBeVisible();
    await page.locator('#wc-input').fill('Offline tools keep working without a network connection.');
    await expect(page.locator('[data-stat="Words"]')).toContainText('8');

    // Header search works offline too: the slim index is precached and fetched on focus.
    const offlineSearch = page.locator('header input[role="combobox"]').first();
    await offlineSearch.fill('json');
    const offlineResults = page.locator('header [role="listbox"]').first();
    await expect(offlineResults).toBeVisible();
    await expect(offlineResults).toContainText('JSON Formatter');
    await offlineSearch.fill('');

    // The banner ad sits below the fold on tool pages and its precached creative renders offline too.
    const bannerImg = page.locator('[data-ad-creative="quieter-corner"] img');
    await bannerImg.scrollIntoViewIfNeeded();
    await expect.poll(() => bannerImg.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
    expect((await bannerImg.getAttribute('src')) ?? '').toContain('/banners/quieter-corner');
    // Default desktop viewport (1280 px) gets the wide 1009 × 260 creative, served from cache and shown whole.
    expect(await bannerImg.evaluate((el: HTMLImageElement) => el.currentSrc)).toContain('/banners/quieter-corner-desktop.webp');
    expect(await bannerImg.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(1009);
    expect(await bannerImg.evaluate((el: HTMLImageElement) => el.naturalHeight)).toBe(260);

    // 2. Character Counter (text)
    await page.goto('/tools/text/character-counter/');
    await expect(page.getByRole('heading', { level: 1, name: 'Character Counter' })).toBeVisible();
    await page.locator('#cc-input').fill('Hello world');
    await expect(page.locator('[data-stat="Characters"]')).toContainText('11');
    await expect(page.locator('[data-stat="Words"]')).toContainText('2');

    // 3. JSON Formatter (developer)
    await page.goto('/tools/developer/json-formatter/');
    await expect(page.getByRole('heading', { level: 1, name: 'JSON Formatter' })).toBeVisible();
    await page.locator('#jf-input').fill('{"b":1,"a":[1,2]}');
    await expect(page.locator('.tool-panel pre').first()).toContainText('"a": [');

    // 4. Base64 Encoder & Decoder (developer)
    await page.goto('/tools/developer/base64-encoder-decoder/');
    await expect(page.getByRole('heading', { level: 1, name: 'Base64 Encoder & Decoder' })).toBeVisible();
    await page.locator('#b64-input').fill('Toolbox');
    await expect(page.locator('.tool-panel pre').first()).toContainText('VG9vbGJveA==');

    // 5. GST Calculator (calculators) — default ₹1,000 + 18% = ₹1,180.00
    await page.goto('/tools/calculators/gst-calculator/');
    await expect(page.getByRole('heading', { level: 1, name: 'GST Calculator' })).toBeVisible();
    await expect(page.locator('[data-stat="Invoice total"]')).toContainText('1,180.00');

    // 6. Password Generator (generators) — generated on mount, regenerates offline
    await page.goto('/tools/generators/password-generator/');
    await expect(page.getByRole('heading', { level: 1, name: 'Password Generator' })).toBeVisible();
    const passwordBox = page.locator('.tool-panel pre').first();
    await expect(passwordBox).not.toHaveText('');
    const firstPassword = (await passwordBox.innerText()).trim();
    expect(firstPassword.length).toBeGreaterThanOrEqual(8);
    await page.getByRole('button', { name: 'Generate new' }).click();
    await expect(passwordBox).not.toHaveText(firstPassword);

    // 7. QR Code Generator — offline after first online use (qrcode lib served from chunks cache)
    await page.goto('/tools/generators/qr-code-generator/');
    await expect(page.getByRole('heading', { level: 1, name: 'QR Code Generator' })).toBeVisible();
    await expect(page.locator('img[alt^="QR code for"]')).toBeVisible({ timeout: 20_000 });

    // 8. Markdown Previewer — offline after first online use (marked + DOMPurify from chunks cache)
    await page.goto('/tools/developer/markdown-previewer/');
    await expect(page.getByRole('heading', { level: 1, name: 'Markdown Previewer' })).toBeVisible();
    await page.locator('#md-input').fill('### Still rendering offline\n\n- one\n- two');
    const previewOffline = page.getByRole('region', { name: 'Rendered Markdown preview' });
    await expect(previewOffline.getByRole('heading', { name: 'Still rendering offline' })).toBeVisible({ timeout: 20_000 });
    await expect(previewOffline.locator('li')).toHaveCount(2);
  });
});

test.describe('install UX (PRD §11.5)', () => {
  test('homepage: install banner appears after a delay, installs, and stays dismissed after reload', async ({ page }) => {
    await stubInstallPrompt(page);
    await page.goto('/');
    const banner = page.getByRole('region', { name: 'Install Toolbox app' });

    // Never on first paint.
    await expect(banner).toHaveCount(0);
    await expect(banner).toBeVisible({ timeout: 9_000 });
    await expect(banner).toContainText('Install Toolbox');

    await banner.getByRole('button', { name: 'Install', exact: true }).click();
    await expect(banner).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem('toolbox:install-dismissed'))).toBe('1');

    // Privacy-safe analytics events were buffered locally.
    const events = await page.evaluate(
      () => (JSON.parse(sessionStorage.getItem('toolbox:events') || '[]') as Array<{ e: string }>).map((entry) => entry.e),
    );
    expect(events).toEqual(expect.arrayContaining(['pwa_install_prompt_shown', 'pwa_install_accepted']));

    // A later visit never shows the banner again, even if the browser offers the prompt.
    await page.reload();
    await page.waitForTimeout(4_500);
    await expect(page.getByRole('region', { name: 'Install Toolbox app' })).toHaveCount(0);
  });

  test('tool page: banner waits for the first successful tool use and can be dismissed', async ({ page }) => {
    await stubInstallPrompt(page);
    await page.goto('/tools/text/word-counter/');
    const banner = page.getByRole('region', { name: 'Install Toolbox app' });

    await page.waitForTimeout(1_800);
    await expect(banner).toHaveCount(0); // offered, but not shown on first paint

    await page.locator('#wc-input').fill('hello world');
    await expect(banner).toBeVisible({ timeout: 6_000 });
    await banner.getByRole('button', { name: 'Not now' }).click();
    await expect(banner).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem('toolbox:install-dismissed'))).toBe('1');
  });

  test('standalone mode hides every install affordance', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.addInitScript(() => {
      const original = window.matchMedia.bind(window);
      window.matchMedia = ((query: string) => {
        if (query.includes('display-mode: standalone')) {
          return {
            matches: true,
            media: query,
            onchange: null,
            addListener: () => {},
            removeListener: () => {},
            addEventListener: () => {},
            removeEventListener: () => {},
            dispatchEvent: () => false,
          } as MediaQueryList;
        }
        return original(query);
      }) as typeof window.matchMedia;
    });
    await stubInstallPrompt(page, [200, 1200]);
    await page.goto(`${BASE}/`);
    const banner = page.getByRole('region', { name: 'Install Toolbox app' });
    await page.waitForTimeout(4_600);
    await expect(banner).toHaveCount(0);
    await context.close();
  });

  test('iOS Safari shows a one-time Share-sheet hint instead of a native prompt', async ({ browser }) => {
    const context = await browser.newContext({
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();
    await page.goto(`${BASE}/`);
    const hint = page.getByRole('region', { name: 'Install Toolbox app' });
    await expect(hint).toBeVisible({ timeout: 10_000 });
    await expect(hint).toContainText('Add Toolbox to your Home Screen');
    await expect(hint).toContainText('Share');

    await hint.getByRole('button', { name: 'Dismiss install hint' }).click();
    await expect(hint).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem('toolbox:ios-hint-dismissed'))).toBe('1');

    await page.reload();
    await page.waitForTimeout(5_200);
    await expect(page.getByRole('region', { name: 'Install Toolbox app' })).toHaveCount(0);
    await context.close();
  });
});

test.describe('service worker update flow', () => {
  test('a new worker waits, shows the refresh toast, takes over on click and prunes old caches', async ({ page, context }) => {
    test.setTimeout(120_000);
    await page.goto('/');
    await waitForServiceWorkerControl(page);
    await page.waitForFunction(async () => {
      const names = await caches.keys();
      const name = names.find((n) => n.startsWith('toolbox-pages-'));
      if (!name) return false;
      const keys = await (await caches.open(name)).keys();
      return keys.length > 0;
    });

    const swFile = path.join(OUT, 'sw.js');
    const original = fs.readFileSync(swFile, 'utf8');
    const oldVersion = /const VERSION = '([^']+)'/.exec(original)?.[1] ?? '';
    const newVersion = `${oldVersion.slice(0, 6)}ff`;
    expect(oldVersion).not.toBe('');

    try {
      // Simulate deploying a new build: same worker code with a new version hash.
      fs.writeFileSync(swFile, original.replace(`const VERSION = '${oldVersion}'`, `const VERSION = '${newVersion}'`), 'utf8');

      await page.evaluate(async () => {
        const reg = await navigator.serviceWorker.getRegistration();
        await reg?.update();
      });

      const toast = page.getByRole('status').filter({ hasText: 'New version available' });
      await expect(toast).toBeVisible({ timeout: 20_000 });

      await Promise.all([page.waitForEvent('load'), toast.getByRole('button', { name: 'Refresh' }).click()]);
      await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));

      // The active worker reports the new version.
      await expect
        .poll(async () =>
          page.evaluate(async () => {
            const reg = await navigator.serviceWorker.getRegistration();
            const worker = reg?.active;
            if (!worker) return '';
            return await new Promise<string>((resolve) => {
              const channel = new MessageChannel();
              channel.port1.onmessage = (event) => resolve(String((event.data as { version?: string })?.version ?? ''));
              worker.postMessage({ type: 'GET_VERSION' }, [channel.port2]);
              setTimeout(() => resolve(''), 5000);
            });
          }),
        )
        .toBe(newVersion);

      const cachesAfter = await page.evaluate(async (version) => {
        const keys = (await caches.keys()).filter((k) => k.startsWith('toolbox-'));
        return { keys, hasNew: keys.includes(`toolbox-shell-${version}`) };
      }, newVersion);
      expect(cachesAfter.hasNew).toBe(true);
      // Old version caches are gone: every remaining toolbox cache belongs to the new version
      // (the persistent share inbox, toolbox-inbox, is deliberately unversioned).
      for (const key of cachesAfter.keys) {
        expect(key === 'toolbox-inbox' || key.endsWith(`-${newVersion}`), key).toBe(true);
      }
    } finally {
      fs.writeFileSync(swFile, original, 'utf8');
      void context;
    }
  });
});
