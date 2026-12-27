import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import sharp from 'sharp';

/**
 * 2026 logo refresh: new toolbox mark (navy/blue/teal) in the header and footer,
 * matching favicon/app icons, tagline and the Nook · Parenthesis copyright line.
 */
test.use({ serviceWorkers: 'block' });

const ROOT = process.cwd();

test.describe('brand logo, favicons and copyright', () => {
  test('header and footer render the new toolbox mark and navy/teal wordmark', async ({ request }) => {
    const html = await (await request.get('/')).text();
    // New mark gradient ids (unique per location) and brand colours, no old indigo tile.
    expect(html).toContain('tb-logo-header-body');
    expect(html).toContain('tb-logo-footer-body');
    expect(html).toContain('#0B1B3B');
    expect(html).toContain('#0DB9A8');
    expect(html).toContain('#1B45E8');
    expect(html).toContain('#1D4FF5');
    expect(html).not.toContain('tb-logo-grad');
    // Tagline under the footer brand.
    expect(html).toContain('Simple Tools. Big Productivity.');
    // Exact legal copyright line.
    expect(html).toContain('© 2026 Nook · Parenthesis India Tech Solutions. Free tools for everyone.');
    // Hindi pages keep the legal name and localise the trailing phrase + tagline.
    const hi = await (await request.get('/hi/')).text();
    expect(hi).toContain('© 2026 Nook · Parenthesis India Tech Solutions. सभी के लिए मुफ़्त टूल्स।');
    expect(hi).toContain('सरल टूल्स। बड़ी प्रोडक्टिविटी।');
  });

  test('favicon.svg and the PWA icons use the new toolbox artwork', async ({ request }) => {
    const favicon = await (await request.get('/favicon.svg')).text();
    expect(favicon).toContain('tb-favicon-tile');
    expect(favicon).toContain('tb-favicon-body');
    expect(favicon).toContain('#0B1B3B');
    expect(favicon).toContain('#1AC8B9');
    expect(favicon).not.toContain('#6366f1');
    expect(favicon).not.toContain('#4338ca');

    // icon-512.png: rounded ice-blue tile (light corners) with the blue toolbox in the middle.
    const icon = path.join(ROOT, 'public', 'icons', 'icon-512.png');
    const { data, info } = await sharp(icon).raw().toBuffer({ resolveWithObject: true });
    const px = (x: number, y: number) => {
      const i = (y * info.width + x) * info.channels;
      return [data[i], data[i + 1], data[i + 2]];
    };
    // Corner: soft ice-blue tile (not the old indigo gradient).
    const corner = px(40, 40);
    expect(corner[0]).toBeGreaterThan(200);
    expect(corner[2]).toBeGreaterThan(230);
    // Centre: the toolbox body is a saturated blue.
    const body = px(256, 390);
    expect(body[2]).toBeGreaterThan(180);
    expect(body[2] - body[0]).toBeGreaterThan(80);
    // Top-right spark area has teal pixels.
    let teal = 0;
    for (let y = 60; y < 220; y += 2) {
      for (let x = 300; x < 470; x += 2) {
        const [r, g, b] = px(x, y);
        if (g > 170 && b > 150 && r < 120) teal += 1;
      }
    }
    expect(teal, 'teal sparks in icon-512.png').toBeGreaterThan(20);

    // All manifest icons are present and non-empty.
    const manifest = await (await request.get('/manifest.webmanifest')).json();
    for (const entry of manifest.icons) {
      const res = await request.get(entry.src);
      expect(res.ok(), entry.src).toBeTruthy();
      expect((await res.body()).length, entry.src).toBeGreaterThan(500);
    }
  });

  test('OG card and mobile header show the new mark (visual smoke)', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto('/');
    const header = page.locator('header').first();
    await expect(header.locator('svg[viewBox="0 0 64 64"]').first()).toBeVisible();
    await expect(header).toContainText('Tool');
    await expect(header).toContainText('box');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    expect(fs.statSync(path.join(ROOT, 'public', 'og', 'default.png')).size).toBeGreaterThan(10_000);
  });
});
