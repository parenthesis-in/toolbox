import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, test, type Download, type Page } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';

/**
 * Phase 3 interaction QA: formatters, viewers, CSS/barcode generators, lookups,
 * date/time tools and timers, plus the new PDF tools — all against the built site.
 * Service workers are blocked so every test is isolated and fast.
 */
test.use({ serviceWorkers: 'block' });

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'toolbox-phase3-'));

async function openTool(page: Page, urlPath: string): Promise<void> {
  await page.goto(urlPath);
  await page.locator('.tool-panel[aria-busy="true"]').waitFor({ state: 'detached', timeout: 20_000 }).catch(() => {});
  await expect(page.locator('.tool-panel[aria-busy="true"]')).toHaveCount(0);
  // Let React finish attaching handlers before the test starts typing / uploading.
  await page.waitForTimeout(300);
}

async function firstOutput(page: Page): Promise<string> {
  return (await page.locator('.tool-panel pre').first().textContent()) ?? '';
}

async function saveDownload(download: Download, name: string): Promise<Buffer> {
  const target = path.join(TMP, name);
  await download.saveAs(target);
  return fs.readFileSync(target);
}

async function makePdf(file: string, pages: number, meta?: { title?: string; author?: string }): Promise<void> {
  const doc = await PDFDocument.create();
  if (meta?.title) doc.setTitle(meta.title);
  if (meta?.author) doc.setAuthor(meta.author);
  for (let i = 0; i < pages; i += 1) doc.addPage([300, 400]).drawText(`Page ${i + 1}`);
  fs.writeFileSync(file, await doc.save());
}

test.describe('Phase 3 formatters (js-beautify, sql-formatter, fast-xml-parser)', () => {
  test('XML, HTML, CSS, JavaScript and SQL formatters produce formatted output', async ({ page }) => {
    test.setTimeout(90_000);

    await openTool(page, '/tools/developer/xml-formatter/');
    await page.locator('.tool-panel textarea').first().fill('<root><item id="1">A</item><item>B</item></root>');
    await expect.poll(() => firstOutput(page), { timeout: 15_000 }).toMatch(/<item id="1">A<\/item>\s*\n\s*<item>B<\/item>/);

    await openTool(page, '/tools/developer/html-formatter/');
    await page.locator('.tool-panel textarea').first().fill('<div><p>Hello</p><p>World</p></div>');
    await expect.poll(() => firstOutput(page), { timeout: 15_000 }).toMatch(/<p>Hello<\/p>\s*\n\s*<p>World<\/p>/);

    await openTool(page, '/tools/developer/css-formatter/');
    await page.locator('.tool-panel textarea').first().fill('a{color:red;margin:0}');
    await expect.poll(() => firstOutput(page), { timeout: 15_000 }).toContain('color: red;');

    await openTool(page, '/tools/developer/js-formatter/');
    await page.locator('.tool-panel textarea').first().fill('const a={b:1,c:2};');
    await expect.poll(() => firstOutput(page), { timeout: 15_000 }).toContain('const a = {');

    await openTool(page, '/tools/developer/sql-formatter/');
    await page.locator('.tool-panel textarea').first().fill('select a,b from t where x=1 order by a');
    await expect.poll(() => firstOutput(page), { timeout: 15_000 }).toContain('SELECT');
    await expect.poll(() => firstOutput(page)).toContain('ORDER BY');
  });
});

test.describe('Phase 3 generators (CSS, barcode)', () => {
  test('CSS generators output valid CSS declarations', async ({ page }) => {
    await openTool(page, '/tools/developer/box-shadow-generator/');
    await expect(page.locator('.tool-panel pre').filter({ hasText: /box-shadow:/ }).first()).toBeVisible();

    await openTool(page, '/tools/developer/border-radius-generator/');
    await expect(page.locator('.tool-panel pre').filter({ hasText: /border-radius:/ }).first()).toBeVisible();

    await openTool(page, '/tools/developer/gradient-generator/');
    await expect(page.locator('.tool-panel pre').filter({ hasText: /gradient\(/ }).first()).toBeVisible();
  });

  test('Barcode Generator renders an SVG preview and downloads SVG + PNG', async ({ page }) => {
    await openTool(page, '/tools/generators/barcode-generator/');
    const preview = page.locator('.tool-panel img[alt^="Barcode"]').first();
    await expect(preview).toBeVisible({ timeout: 15_000 });
    await expect(preview).toHaveAttribute('src', /^data:image\/svg\+xml/);

    const [svgDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download SVG' }).click(),
    ]);
    const svg = (await saveDownload(svgDownload, 'barcode.svg')).toString('utf8');
    expect(svg).toContain('<svg');
    expect(svg).toMatch(/<rect|<path|<g/);

    const [pngDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download PNG' }).click(),
    ]);
    const png = await saveDownload(pngDownload, 'barcode.png');
    expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  });
});

test.describe('Phase 3 file viewers + Markdown↔HTML', () => {
  test('JSON viewer renders a tree, expands/collapses and reports invalid JSON', async ({ page }) => {
    await openTool(page, '/tools/files/json-viewer/');
    const panel = page.locator('.tool-panel');
    await expect(panel).toContainText(/Expand all/i);
    const input = panel.locator('textarea').first();
    await input.fill('{"alpha":{"beta":[1,2,3]},"gamma":true}');
    await expect(panel).toContainText('alpha');
    await expect(panel).toContainText('gamma');
    await input.fill('{bad json}');
    await expect(panel.locator('[role="alert"]').first()).toBeVisible();
  });

  test('XML viewer, CSV viewer and Markdown↔HTML converter work on real input', async ({ page }) => {
    test.setTimeout(90_000);

    await openTool(page, '/tools/files/xml-viewer/');
    await page.locator('.tool-panel textarea').first().fill('<library><book id="b1"><title>Dune</title></book></library>');
    await expect(page.locator('.tool-panel')).toContainText('library', { timeout: 15_000 });
    await expect(page.locator('.tool-panel')).toContainText('Dune');

    await openTool(page, '/tools/files/csv-viewer/');
    await page.locator('.tool-panel textarea').first().fill('name,score\nAsha,91\nRavi,78');
    const table = page.locator('.tool-panel table').first();
    await expect(table).toContainText('Asha', { timeout: 15_000 });
    await expect(table).toContainText('91');
    await expect(table).toContainText('Ravi');

    await openTool(page, '/tools/files/markdown-to-html/');
    await expect.poll(() => firstOutput(page), { timeout: 15_000 }).toMatch(/<h[1-6][ >]/);
    await page.getByRole('button', { name: 'HTML → Markdown' }).click();
    await page.locator('.tool-panel textarea').first().fill('<h1>Title</h1><p>Hello <strong>world</strong></p>');
    await expect.poll(() => firstOutput(page), { timeout: 15_000 }).toContain('# Title');
    await expect.poll(() => firstOutput(page)).toContain('**world**');
  });
});

test.describe('Phase 3 files lookups + size, converters + date/time', () => {
  test('file size, extension and MIME lookups answer real queries', async ({ page }) => {
    await openTool(page, '/tools/files/file-size-converter/');
    await expect(page.locator('.tool-panel')).toContainText('931.32257');

    await openTool(page, '/tools/files/file-extension-lookup/');
    await page.locator('#fel-query').fill('pdf');
    await expect(page.locator('.tool-panel table').first()).toContainText('application/pdf');

    await openTool(page, '/tools/files/mime-type-lookup/');
    await page.locator('#mtl-query').fill('png');
    await expect(page.locator('.tool-panel table').first()).toContainText('image/png');
  });

  test('Phase 3 converters show worked default conversions', async ({ page }) => {
    await openTool(page, '/tools/converters/pressure-converter/');
    await expect(page.locator('.tool-panel')).toContainText('14.503774');

    await openTool(page, '/tools/converters/energy-converter/');
    await expect(page.locator('.tool-panel')).toContainText('3.6');

    await openTool(page, '/tools/converters/power-converter/');
    await expect(page.locator('.tool-panel')).toContainText('1.3410221');

    await openTool(page, '/tools/converters/frequency-converter/');
    await expect(page.locator('.tool-panel')).toContainText('3,600');
  });

  test('date calculator, week numbers, time zones and durations compute correctly', async ({ page }) => {
    test.setTimeout(90_000);

    await openTool(page, '/tools/date-time/date-calculator/');
    await page.locator('#dc-start').fill('2026-01-31');
    await page.locator('#dc-months').fill('1');
    await expect(page.locator('.tool-panel')).toContainText(/(28 February 2026|February 28, 2026|2026-02-28)/, { timeout: 10_000 });

    await openTool(page, '/tools/date-time/week-number-calculator/');
    await page.locator('#wn-date').fill('2021-01-01');
    await expect(page.locator('.tool-panel')).toContainText('2020');
    await expect(page.locator('.tool-panel')).toContainText('53');

    await openTool(page, '/tools/date-time/timezone-converter/');
    await page.locator('#tz-date').fill('2026-01-15');
    await page.locator('#tz-time').fill('09:00');
    await page.locator('#tz-from').selectOption('America/New_York');
    await page.locator('#tz-to').selectOption('Asia/Kolkata');
    await expect(page.locator('.tool-panel')).toContainText(/19:30/, { timeout: 10_000 });

    await openTool(page, '/tools/date-time/time-duration-calculator/');
    await page.locator('#td-start').fill('09:00');
    await page.locator('#td-end').fill('17:30');
    await page.locator('#td-break').fill('30');
    await expect(page.locator('.tool-panel')).toContainText(/0?8:00/, { timeout: 10_000 });
  });
});

test.describe('Phase 3 timers', () => {
  test('stopwatch starts, records a lap and resets', async ({ page }) => {
    await openTool(page, '/tools/date-time/stopwatch/');
    const clock = page.locator('[aria-label="Elapsed time"]');
    await expect(clock).toHaveText('00:00.00');

    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await page.waitForTimeout(550);
    expect((await clock.innerText()).trim()).not.toBe('00:00.00');

    await page.getByRole('button', { name: 'Lap', exact: true }).click();
    await expect(page.locator('.tool-panel')).toContainText(/1 lap/i);

    await page.getByRole('button', { name: /^Reset/ }).click();
    await expect(clock).toHaveText('00:00.00');
  });

  test('pomodoro starts on focus and skips to a short break', async ({ page }) => {
    await openTool(page, '/tools/date-time/pomodoro-timer/');
    const timer = page.locator('.tool-panel [role="timer"]');
    await expect(timer).toContainText('25:00');

    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await page.getByRole('button', { name: 'Skip', exact: true }).click();
    await expect(timer).toContainText('05:00');
    await expect(page.locator('.tool-panel')).toContainText('Short break');
  });

  test('countdown timer accepts a quick preset and shows remaining time', async ({ page }) => {
    await openTool(page, '/tools/date-time/countdown-timer/');
    await page.getByRole('button', { name: '+ 10 minutes' }).click();
    const timer = page.locator('.tool-panel [role="timer"]');
    // 10:00 minus the first second already reads "9 minutes" (floor), so accept 9 or 10.
    await expect(timer).toHaveAttribute('aria-label', /Countdown remaining: (9|10) minutes/, { timeout: 10_000 });
    await expect(timer).not.toContainText('—');
  });
});

test.describe('Phase 3 advanced PDF tools', () => {
  test('PDF to Images renders pages with pdf.js and packs PNGs into a ZIP', async ({ page }) => {
    test.setTimeout(90_000);
    const source = path.join(TMP, 'qa-two-pages.pdf');
    await makePdf(source, 2);

    await openTool(page, '/tools/pdf/pdf-to-images/');
    await page.locator('input[type=file]').first().setInputFiles(source);
    await page.getByRole('button', { name: 'Convert to images' }).click();
    const zipButton = page.getByRole('button', { name: 'Download all (.zip)' });
    await expect(zipButton).toBeEnabled({ timeout: 30_000 });

    const [download] = await Promise.all([page.waitForEvent('download'), zipButton.click()]);
    const zip = await saveDownload(download, 'pdf-images.zip');
    expect(zip.subarray(0, 2).toString('ascii')).toBe('PK');
    expect(zip.includes(Buffer.from('-page-01.png', 'utf8'))).toBe(true);
    expect(zip.includes(Buffer.from('-page-02.png', 'utf8'))).toBe(true);
    // PNG signature appears inside the stored entries.
    expect(zip.includes(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe(true);
  });

  test('PDF Page Counter totals pages across several PDFs', async ({ page }) => {
    const one = path.join(TMP, 'count-one.pdf');
    const two = path.join(TMP, 'count-two.pdf');
    await makePdf(one, 1);
    await makePdf(two, 2);

    await openTool(page, '/tools/pdf/pdf-page-counter/');
    const input = page.locator('input[type=file]').first();
    await input.setInputFiles(one);
    await expect(page.getByText('count-one.pdf').first()).toBeVisible();
    await input.setInputFiles(two);
    await expect(page.getByText('count-two.pdf').first()).toBeVisible();
    await expect(page.locator('[data-stat="Total pages"]')).toContainText('3', { timeout: 15_000 });
    await expect(page.locator('[data-stat="Files counted"]')).toContainText('2');
  });

  test('PDF Metadata Viewer shows document title and author', async ({ page }) => {
    const source = path.join(TMP, 'meta-doc.pdf');
    await makePdf(source, 2, { title: 'QA Metadata Title', author: 'Toolbox QA' });

    await openTool(page, '/tools/pdf/pdf-metadata-viewer/');
    await page.locator('input[type=file]').first().setInputFiles(source);
    const panel = page.locator('.tool-panel');
    await expect(panel).toContainText('QA Metadata Title', { timeout: 15_000 });
    await expect(panel).toContainText('Toolbox QA');
    await expect(panel).toContainText('2');
  });
});
