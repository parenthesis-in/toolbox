import { expect, test } from '@playwright/test';

/**
 * Responsive banner creatives: phones get the full 1176 × 864 poster, viewports
 * from 640 px up get the wide 1009 × 260 banner. Each asset is shown whole —
 * never stretched, never cropped — and both are precached for offline use.
 */
const BANNER = '[data-ad-creative="quieter-corner"]';

test.describe('responsive banner creatives (different asset per breakpoint, never cropped)', () => {
  test.use({ serviceWorkers: 'block' });

  test('desktop (≥ 640 px) shows the wide 1009 × 260 banner, whole', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    const img = page.locator(`${BANNER} img`);
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBe(1009);
    expect(await img.evaluate((el: HTMLImageElement) => el.naturalHeight)).toBe(260);
    expect(await img.evaluate((el: HTMLImageElement) => el.currentSrc)).toMatch(/\/banners\/quieter-corner-desktop\.webp$/);

    const box = (await img.boundingBox())!;
    expect(Math.abs(box.width / box.height - 1009 / 260), 'rendered aspect matches the wide creative').toBeLessThan(0.02);
    expect(await img.evaluate((el) => getComputedStyle(el).objectFit)).not.toBe('cover');

    const aside = page.locator(BANNER);
    await expect(aside).toContainText('Advertisement');
    await expect(aside).toContainText('Sponsored');
    const link = aside.locator('a');
    await expect(link).toHaveAttribute('href', 'https://nook.parenthesis.in/');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  test('mobile (< 640 px) shows the full 1176 × 864 poster, whole', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const img = page.locator(`${BANNER} img`);
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBe(1176);
    expect(await img.evaluate((el: HTMLImageElement) => el.naturalHeight)).toBe(864);
    expect(await img.evaluate((el: HTMLImageElement) => el.currentSrc)).toMatch(/\/banners\/quieter-corner-mobile\.webp$/);

    const box = (await img.boundingBox())!;
    expect(Math.abs(box.width / box.height - 1176 / 864), 'rendered aspect matches the tall poster').toBeLessThan(0.02);
    expect(box.width).toBeGreaterThan(300);
    expect(await img.evaluate((el) => getComputedStyle(el).objectFit)).not.toBe('cover');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  });

  test('resizing across the 640 px breakpoint swaps the creative and its reserved box', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await page.goto('/');
    const img = page.locator(`${BANNER} img`);
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.currentSrc)).toMatch(/quieter-corner-desktop\.webp$/);
    const desktopBox = (await img.boundingBox())!;

    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.currentSrc)).toMatch(/quieter-corner-mobile\.webp$/);
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(1176);
    const mobileBox = (await img.boundingBox())!;
    expect(mobileBox.width).toBeLessThan(desktopBox.width);
    expect(Math.abs(mobileBox.width / mobileBox.height - 1176 / 864)).toBeLessThan(0.02);
  });

  test('every page template uses the same responsive banner on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ['/tools/', '/tools/text/', '/tools/text/word-counter/', '/about/', '/privacy/', '/offline/']) {
      await page.goto(path);
      const img = page.locator(`${BANNER} img`);
      await img.scrollIntoViewIfNeeded();
      await expect
        .poll(() => img.evaluate((el: HTMLImageElement) => el.currentSrc), { message: path })
        .toMatch(/\/banners\/quieter-corner-mobile\.webp$/);
      await expect(page.locator(BANNER), path).toHaveCount(1);
    }
  });
});
