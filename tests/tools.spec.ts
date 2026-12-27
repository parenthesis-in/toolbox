import { expect, test } from '@playwright/test';
import { tools } from '../src/lib/registry';

/**
 * Mount smoke test for every tool UI at a phone-width viewport:
 * the lazy chunk loads, the interface renders, nothing overflows horizontally
 * and no runtime errors are logged. Service workers are blocked so each test is
 * isolated from the precache.
 */
test.describe('every tool page mounts cleanly online (mobile viewport)', () => {
  test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });

  for (const tool of tools) {
    test(`${tool.category}/${tool.slug}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(`console: ${message.text()}`);
      });

      await page.goto(`/tools/${tool.category}/${tool.slug}/`, { waitUntil: 'load' });
      await expect(page.getByRole('heading', { level: 1, name: tool.name })).toBeVisible();

      // Tool UI: skeleton placeholder has aria-busy and is replaced when the chunk mounts.
      await expect(page.locator('.tool-panel').first()).toBeVisible();
      await expect(page.locator('.tool-panel[aria-busy="true"]')).toHaveCount(0, { timeout: 20_000 });
      await expect(page.locator('main')).not.toContainText('could not be loaded');

      // The page copy below the tool is still present (static HTML + hydration succeeded).
      await expect(page.getByRole('heading', { name: 'How to use ' + tool.name })).toBeVisible();
      await expect(page.locator('#faq')).toBeVisible();

      // No horizontal scrolling on a 390 px wide phone.
      const overflowPx = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflowPx, 'horizontal overflow in px').toBeLessThanOrEqual(1);

      // No runtime or console errors while mounting and idling briefly.
      await page.waitForTimeout(150);
      expect(errors).toEqual([]);
    });
  }
});
