import { expect, test } from '@playwright/test';

/**
 * Header search (compact typeahead) and the /tools/ explorer.
 * Service workers are blocked so each test starts from a clean page.
 */
test.describe('header search and tool explorer', () => {
  test.use({ serviceWorkers: 'block' });

  test('header search is a keyboard-driven typeahead that opens tools', async ({ page }) => {
    await page.goto('/');
    const input = page.locator('header input[role="combobox"]').first();
    await expect(input).toBeVisible();
    // The slim search index is fetched after load, then the placeholder shows the live tool count.
    await expect(input).toHaveAttribute('placeholder', /Search 104 tools…/);

    await input.fill('gst');
    const listbox = page.locator('header [role="listbox"]').first();
    await expect(listbox).toBeVisible();
    await expect(listbox.getByRole('option').first()).toContainText('GST Calculator');

    await input.press('Enter');
    await expect(page).toHaveURL(/\/tools\/calculators\/gst-calculator\/$/);
    await expect(page.getByRole('heading', { level: 1, name: 'GST Calculator' })).toBeVisible();
  });

  test('header search supports arrow keys, escape and a no-results state', async ({ page }) => {
    await page.goto('/');
    const input = page.locator('header input[role="combobox"]').first();
    await input.fill('json');
    const listbox = page.locator('header [role="listbox"]').first();
    const firstOption = listbox.getByRole('option').first();
    await expect(firstOption).toContainText('JSON Formatter');
    await expect(firstOption).toHaveAttribute('aria-selected', 'true');

    await input.press('ArrowDown');
    await expect(listbox.getByRole('option').nth(1)).toHaveAttribute('aria-selected', 'true');

    await input.press('Escape');
    await expect(listbox).toHaveCount(0);

    await input.fill('zzzznotatool');
    await expect(page.locator('header').getByText('No tools match')).toBeVisible();
    await input.press('Enter');
    await expect(page).toHaveURL(/\/tools\/\?q=zzzznotatool$/);
  });

  test('/?q= prefills the search box (SearchAction deep link)', async ({ page }) => {
    await page.goto('/?q=json');
    const input = page.locator('header input[role="combobox"]').first();
    await expect(input).toHaveValue('json');
    const first = page.locator('header [role="listbox"] [role="option"]').first();
    await expect(first).toContainText('JSON Formatter');
  });

  test('mobile header exposes its own search row', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const visibleCombobox = page.locator('header input[role="combobox"]:visible');
    await expect(visibleCombobox).toHaveCount(1);
    await visibleCombobox.fill('qr');
    await expect(page.locator('header [role="listbox"]:visible').getByRole('option').first()).toContainText('QR Code Generator');
  });

  test('tools explorer filters by search text and category chips', async ({ page }) => {
    await page.goto('/tools/');
    await expect(page.getByRole('heading', { level: 1, name: 'All Tools' })).toBeVisible();

    const main = page.locator('main');

    await page.locator('#tools-explorer-search').fill('compress image');
    await expect(main.getByRole('link', { name: /Image Compressor/ }).first()).toBeVisible();
    await expect(main.getByRole('link', { name: /Word Counter/ })).toHaveCount(0);

    await page.locator('#tools-explorer-search').fill('');
    await page.getByRole('button', { name: /^Generators/ }).click();
    await expect(page.getByText('5 tools in this category')).toBeVisible();
    await expect(main.getByRole('link', { name: /Password Generator/ })).toBeVisible();
    await expect(main.getByRole('link', { name: /Word Counter/ })).toHaveCount(0);
  });
});
