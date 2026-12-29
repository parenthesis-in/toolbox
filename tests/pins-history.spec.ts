import { expect, test, type Page } from '@playwright/test';

/**
 * Pin Tools + Tool History (local-only, stored in localStorage).
 * Each Playwright test gets a fresh browser context, so storage starts empty.
 */
test.use({ serviceWorkers: 'block' });

async function openTool(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await page.locator('.tool-panel[aria-busy="true"]').waitFor({ state: 'detached', timeout: 20_000 }).catch(() => {});
  await expect(page.locator('.tool-panel[aria-busy="true"]')).toHaveCount(0);
  await page.waitForTimeout(300);
}

test.describe('Pin tools', () => {
  test('pins from the explorer, shows Pinned tools on /tools/ and /, persists after reload and unpins', async ({ page }) => {
    await page.goto('/tools/');
    const pinButton = page.getByRole('button', { name: 'Pin Word Counter' }).first();
    await expect(pinButton).toBeVisible();
    await expect(pinButton).toHaveAttribute('aria-pressed', 'false');
    await pinButton.click();
    await expect(page.getByRole('button', { name: 'Unpin Word Counter' }).first()).toHaveAttribute('aria-pressed', 'true');

    // Stored locally, under toolbox:pinned-tools only.
    expect(await page.evaluate(() => localStorage.getItem('toolbox:pinned-tools'))).toBe('["word-counter"]');

    // The Pinned tools section appears on /tools/ above the explorer grid.
    const pinned = page.locator('[data-personal-section="pinned"]');
    await expect(pinned).toBeVisible();
    await expect(pinned.getByRole('heading', { name: 'Pinned tools' })).toBeVisible();
    await expect(pinned.getByRole('link', { name: /Word Counter/ })).toBeVisible();

    // Persists after reload.
    await page.reload();
    await expect(page.locator('[data-personal-section="pinned"]').getByRole('link', { name: /Word Counter/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Unpin Word Counter' }).first()).toHaveAttribute('aria-pressed', 'true');

    // Homepage shows the same pinned card between the hero and the categories.
    await page.goto('/');
    const homePinned = page.locator('[data-personal-section="pinned"]');
    await expect(homePinned).toBeVisible();
    await expect(homePinned.getByRole('heading', { name: 'Pinned tools' })).toBeVisible();
    await expect(homePinned.getByRole('link', { name: /Word Counter/ })).toBeVisible();
    const categoriesTop = await page.locator('#categories-heading').evaluate((el) => el.getBoundingClientRect().top);
    const pinnedTop = await homePinned.evaluate((el) => el.getBoundingClientRect().top);
    expect(pinnedTop).toBeLessThan(categoriesTop);

    // Unpin from the pinned card: section disappears and storage is cleaned up.
    await homePinned.getByRole('button', { name: 'Unpin Word Counter' }).click();
    await expect(page.locator('[data-personal-section="pinned"]')).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('toolbox:pinned-tools'))).toBeNull();
  });

  test('pins from a tool page header and a category hub card; newest pin comes first', async ({ page }) => {
    await openTool(page, '/tools/developer/json-formatter/');
    const pin = page.getByRole('button', { name: 'Pin tool', exact: true });
    await expect(pin).toBeVisible();
    await expect(pin).toHaveAttribute('aria-pressed', 'false');
    await expect(pin).toHaveAttribute('title', 'Pin JSON Formatter');
    await pin.click();
    const unpin = page.getByRole('button', { name: 'Unpin tool', exact: true });
    await expect(unpin).toBeVisible();
    await expect(unpin).toHaveAttribute('aria-pressed', 'true');
    await expect(unpin).toContainText('Pinned');

    await page.goto('/tools/text/');
    await page.getByRole('button', { name: 'Pin Word Counter' }).first().click();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('toolbox:pinned-tools') || '[]'))).toEqual([
      'word-counter',
      'json-formatter',
    ]);

    await page.goto('/');
    const pinned = page.locator('[data-personal-section="pinned"]');
    await expect(pinned).toBeVisible();
    const titles = (await pinned.locator('h3').allInnerTexts()).map((t) => t.trim());
    expect(titles.slice(0, 2)).toEqual(['Word Counter', 'JSON Formatter']);
    await expect(pinned.locator('h3')).toHaveCount(2);
  });
});

test.describe('Tool history', () => {
  test('records tools when they produce a result, lists Recently used on home and /tools/, newest first, and clears', async ({ page }) => {
    await openTool(page, '/tools/text/word-counter/');
    await page.locator('.tool-panel textarea').first().fill('one two three');
    await expect
      .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('toolbox:tool-history') || '[]')), { timeout: 5000 })
      .toMatchObject([{ slug: 'word-counter' }]);

    await openTool(page, '/tools/developer/json-formatter/');
    await page.locator('.tool-panel textarea').first().fill('{"a":1}');
    await expect
      .poll(async () => {
        const raw = await page.evaluate(() => localStorage.getItem('toolbox:tool-history') || '[]');
        return JSON.parse(raw).map((entry: { slug: string }) => entry.slug).slice(0, 2);
      }, { timeout: 5000 })
      .toEqual(['json-formatter', 'word-counter']);

    await page.goto('/');
    const recent = page.locator('[data-personal-section="history"]');
    await expect(recent).toBeVisible();
    await expect(recent.getByRole('heading', { name: 'Recently used' })).toBeVisible();
    expect((await recent.locator('ul a').allInnerTexts()).map((t) => t.trim())).toEqual(['JSON Formatter', 'Word Counter']);
    await expect(recent.getByRole('link', { name: 'Word Counter' })).toHaveAttribute('href', '/tools/text/word-counter/');

    // The /tools/ page shows the same recent row and its Clear history button.
    await page.goto('/tools/');
    const toolsRecent = page.locator('[data-personal-section="history"]');
    await expect(toolsRecent).toBeVisible();
    expect((await toolsRecent.locator('ul a').allInnerTexts()).map((t) => t.trim())).toEqual(['JSON Formatter', 'Word Counter']);
    await toolsRecent.getByRole('button', { name: 'Clear history' }).click();
    await expect(page.locator('[data-personal-section="history"]')).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('toolbox:tool-history'))).toBeNull();

    // Reload: stays cleared.
    await page.reload();
    await expect(page.locator('[data-personal-section="history"]')).toHaveCount(0);
  });

  test('using the same tool again moves it to the front without duplicating it', async ({ page }) => {
    await openTool(page, '/tools/text/word-counter/');
    await page.locator('.tool-panel textarea').first().fill('alpha');
    await expect.poll(() => page.evaluate(() => localStorage.getItem('toolbox:tool-history')), { timeout: 5000 }).toContain('word-counter');

    await openTool(page, '/tools/developer/base64-encoder-decoder/');
    await page.locator('.tool-panel textarea').first().fill('hello');
    await expect.poll(() => page.evaluate(() => localStorage.getItem('toolbox:tool-history')), { timeout: 5000 }).toContain('base64-encoder-decoder');

    await openTool(page, '/tools/text/word-counter/');
    await page.locator('.tool-panel textarea').first().fill('beta');
    await expect
      .poll(async () => {
        const raw = await page.evaluate(() => localStorage.getItem('toolbox:tool-history') || '[]');
        return JSON.parse(raw).map((entry: { slug: string }) => entry.slug);
      }, { timeout: 5000 })
      .toEqual(['word-counter', 'base64-encoder-decoder']);

    await page.goto('/');
    const recent = page.locator('[data-personal-section="history"]');
    await expect(recent).toBeVisible();
    const pills = (await recent.locator('ul a').allInnerTexts()).map((t) => t.trim());
    expect(pills).toEqual(['Word Counter', 'Base64 Encoder & Decoder']);
  });

  test('simply opening a tool page does not add it to history', async ({ page }) => {
    await openTool(page, '/tools/text/character-counter/');
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => localStorage.getItem('toolbox:tool-history'))).toBeNull();
    await page.goto('/');
    await expect(page.locator('[data-personal-section="history"]')).toHaveCount(0);
  });
});

test.describe('Local-only behaviour, Hindi labels and mobile layout', () => {
  test('Hindi pages localise the pinned and recent sections', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('toolbox:pinned-tools', JSON.stringify(['word-counter']));
      localStorage.setItem('toolbox:tool-history', JSON.stringify([{ slug: 'json-formatter', at: Date.now() }]));
    });
    await page.goto('/hi/');
    const pinned = page.locator('[data-personal-section="pinned"]');
    await expect(pinned.getByRole('heading', { name: 'पिन किए गए टूल्स' })).toBeVisible();
    await expect(pinned.getByRole('link', { name: /वर्ड काउंटर/ })).toBeVisible();
    await expect(pinned.getByRole('button', { name: 'वर्ड काउंटर अनपिन करें' })).toBeVisible();
    const history = page.locator('[data-personal-section="history"]');
    await expect(history.getByRole('heading', { name: 'हाल में इस्तेमाल किए गए टूल्स' })).toBeVisible();
    await expect(history.getByRole('button', { name: 'इतिहास साफ़ करें' })).toBeVisible();
  });

  test('mobile layout with pins, history and the tool-page pin button does not overflow', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.addInitScript(() => {
      localStorage.setItem('toolbox:pinned-tools', JSON.stringify(['word-counter', 'json-formatter']));
      localStorage.setItem(
        'toolbox:tool-history',
        JSON.stringify([
          { slug: 'word-counter', at: Date.now() },
          { slug: 'json-formatter', at: Date.now() - 1000 },
        ]),
      );
    });
    for (const path of ['/', '/tools/']) {
      await page.goto(path);
      await expect(page.locator('[data-personal-section="pinned"]')).toBeVisible();
      await expect(page.locator('[data-personal-section="history"]')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(1);
    }
    await openTool(page, '/tools/text/word-counter/');
    await expect(page.getByRole('button', { name: 'Unpin tool', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  });

  test('privacy pages document the new local storage keys (English + Hindi)', async ({ request }) => {
    for (const path of ['/privacy/', '/hi/privacy/']) {
      const html = await (await request.get(path)).text();
      expect(html, path).toContain('toolbox:pinned-tools');
      expect(html, path).toContain('toolbox:tool-history');
    }
  });

  test('pins and history sync instantly across open tabs (storage event)', async ({ context, page }) => {
    const other = await context.newPage();
    await page.goto('/');
    await other.goto('/tools/');
    await other.getByRole('button', { name: 'Pin GST Calculator' }).first().click();
    await expect(other.locator('[data-personal-section="pinned"]').getByRole('link', { name: /GST Calculator/ })).toBeVisible();

    // The first tab (already open on the homepage) picks up the change without a reload.
    await expect(page.locator('[data-personal-section="pinned"]').getByRole('link', { name: /GST Calculator/ })).toBeVisible();

    // Using a tool in one tab updates the recent list in the other.
    await other.goto('/tools/text/word-counter/');
    await other.locator('.tool-panel[aria-busy="true"]').waitFor({ state: 'detached', timeout: 20_000 }).catch(() => {});
    await other.locator('.tool-panel textarea').first().fill('sync me');
    await expect(other.locator('[data-personal-section="history"]')).toHaveCount(0); // tool pages do not render the sections
    await expect(page.locator('[data-personal-section="history"]').getByRole('link', { name: 'Word Counter' })).toBeVisible();
    await other.close();
  });

  test('a fresh browser gets no personal sections in the static HTML', async ({ request }) => {
    for (const path of ['/', '/tools/', '/privacy/']) {
      const html = await (await request.get(path)).text();
      expect(html, path).not.toContain('data-personal-section');
      if (path !== '/privacy/') expect(html, path).not.toContain('Pinned tools');
    }
  });
});
