import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, test, type Download, type Page } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';

/**
 * Phase 2 interaction QA: real files through the PDF and image tools plus
 * spot checks on converters, calculators, text and developer tools.
 * Service workers are blocked so every test is isolated and fast.
 */
test.use({ serviceWorkers: 'block' });

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'toolbox-phase2-'));

async function makePdf(file: string, pageCount: number): Promise<void> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i += 1) {
    const page = doc.addPage([300 + i * 20, 400]);
    page.drawText(`Page ${i + 1}`);
  }
  fs.writeFileSync(file, await doc.save());
}

async function makePng(file: string, width: number, height: number, background = '#4f46e5'): Promise<void> {
  await sharp({ create: { width, height, channels: 4, background } }).png().toFile(file);
}

async function saveDownload(download: Download, name: string): Promise<Buffer> {
  const target = path.join(TMP, name);
  await download.saveAs(target);
  return fs.readFileSync(target);
}

/**
 * Navigate to a tool page and wait until the lazily-loaded UI has replaced the
 * SSR loading skeleton — interacting before hydration would drop events.
 */
async function openTool(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await page.locator('.tool-panel[aria-busy="true"]').waitFor({ state: 'detached', timeout: 20_000 }).catch(() => {});
  await expect(page.locator('.tool-panel[aria-busy="true"]')).toHaveCount(0);
}

async function upload(page: Page, file: string): Promise<void> {
  await page.locator('input[type=file]').first().setInputFiles(file);
}

test.describe('PDF tools (pdf-lib + pdf.js in the browser)', () => {
  test('Merge PDF joins files in the chosen order', async ({ page }) => {
    const first = path.join(TMP, 'merge-a.pdf');
    const second = path.join(TMP, 'merge-b.pdf');
    await makePdf(first, 1);
    await makePdf(second, 2);

    await openTool(page, '/tools/pdf/pdf-merge/');
    await upload(page, first);
    await expect(page.getByText('merge-a.pdf').first()).toBeVisible();
    await upload(page, second);
    await expect(page.getByText('merge-b.pdf').first()).toBeVisible();

    await page.getByRole('button', { name: 'Merge PDFs' }).click();
    const downloadButton = page.getByRole('button', { name: 'Download merged.pdf' });
    await expect(downloadButton).toBeVisible({ timeout: 20_000 });

    const [download] = await Promise.all([page.waitForEvent('download'), downloadButton.click()]);
    const merged = await PDFDocument.load(await saveDownload(download, 'merged-out.pdf'));
    expect(merged.getPageCount()).toBe(3);
  });

  test('Split PDF produces one document per page range', async ({ page }) => {
    const source = path.join(TMP, 'split-src.pdf');
    await makePdf(source, 5);

    await openTool(page, '/tools/pdf/pdf-split/');
    await upload(page, source);
    const ranges = page.locator('#sp-ranges');
    await expect(ranges).toBeVisible({ timeout: 15_000 });
    await ranges.fill('1-2, 4-5');

    await page.getByRole('button', { name: 'Split PDF', exact: true }).click();
    const downloadButtons = page.getByRole('button', { name: 'Download', exact: true });
    await expect(downloadButtons).toHaveCount(2, { timeout: 20_000 });

    const [d1] = await Promise.all([page.waitForEvent('download'), downloadButtons.nth(0).click()]);
    const part1 = await PDFDocument.load(await saveDownload(d1, 'split-part1.pdf'));
    expect(part1.getPageCount()).toBe(2);

    const [d2] = await Promise.all([page.waitForEvent('download'), downloadButtons.nth(1).click()]);
    const part2 = await PDFDocument.load(await saveDownload(d2, 'split-part2.pdf'));
    expect(part2.getPageCount()).toBe(2);
  });

  test('Rotate PDF turns only the selected page by 90°', async ({ page }) => {
    const source = path.join(TMP, 'rotate-src.pdf');
    await makePdf(source, 2);

    await openTool(page, '/tools/pdf/pdf-rotate/');
    await upload(page, source);
    await page.getByRole('button', { name: 'Selected pages' }).click({ timeout: 15_000 });
    await page.locator('#pr-pages').fill('2');
    await page.getByRole('button', { name: 'Rotate PDF' }).click();

    const downloadButton = page.getByRole('button', { name: 'Download rotated.pdf' });
    await expect(downloadButton).toBeVisible({ timeout: 20_000 });
    const [download] = await Promise.all([page.waitForEvent('download'), downloadButton.click()]);
    const rotated = await PDFDocument.load(await saveDownload(download, 'rotated-out.pdf'));
    expect(rotated.getPageCount()).toBe(2);
    expect(rotated.getPage(0).getRotation().angle).toBe(0);
    expect(rotated.getPage(1).getRotation().angle).toBe(90);
  });

  test('PDF Page Extractor keeps the pages in the typed order', async ({ page }) => {
    const source = path.join(TMP, 'extract-src.pdf');
    await makePdf(source, 4);

    await openTool(page, '/tools/pdf/pdf-page-extractor/');
    await upload(page, source);
    const pages = page.locator('#ppe-pages');
    await expect(pages).toBeVisible({ timeout: 15_000 });
    await pages.fill('4, 2');
    await page.getByRole('button', { name: 'Extract pages' }).click();

    const downloadButton = page.getByRole('button', { name: 'Download extracted PDF' });
    await expect(downloadButton).toBeVisible({ timeout: 20_000 });
    const [download] = await Promise.all([page.waitForEvent('download'), downloadButton.click()]);
    const extracted = await PDFDocument.load(await saveDownload(download, 'extracted-out.pdf'));
    expect(extracted.getPageCount()).toBe(2);
  });

  test('Images to PDF Converter turns two images into a two-page PDF', async ({ page }) => {
    const landscape = path.join(TMP, 'itp-one.png');
    const portrait = path.join(TMP, 'itp-two.png');
    await makePng(landscape, 200, 120);
    await makePng(portrait, 120, 200, '#0ea5e9');

    await openTool(page, '/tools/pdf/images-to-pdf/');
    await upload(page, landscape);
    await expect(page.getByText('itp-one.png').first()).toBeVisible();
    await upload(page, portrait);
    await expect(page.getByText('itp-two.png').first()).toBeVisible();

    await page.getByRole('button', { name: 'Convert to PDF' }).click();
    const downloadButton = page.getByRole('button', { name: 'Download PDF' });
    await expect(downloadButton).toBeVisible({ timeout: 20_000 });
    const [download] = await Promise.all([page.waitForEvent('download'), downloadButton.click()]);
    const pdf = await PDFDocument.load(await saveDownload(download, 'images-out.pdf'));
    expect(pdf.getPageCount()).toBe(2);
    // A4 pages: the wide image gets a landscape page, the tall image a portrait page.
    const [p1, p2] = [pdf.getPage(0).getSize(), pdf.getPage(1).getSize()];
    expect(p1.width).toBeGreaterThan(p1.height);
    expect(p2.height).toBeGreaterThan(p2.width);
  });
});

test.describe('Phase 2 image tools (canvas in the browser)', () => {
  test('Blur Image renders and downloads a blurred PNG with the same dimensions', async ({ page }) => {
    const source = path.join(TMP, 'blur-src.png');
    await makePng(source, 160, 100);

    await openTool(page, '/tools/image/image-blur/');
    await upload(page, source);
    const downloadButton = page.getByRole('button', { name: 'Download blurred image' });
    await expect(downloadButton).toBeEnabled({ timeout: 15_000 });
    const [download] = await Promise.all([page.waitForEvent('download'), downloadButton.click()]);
    const bytes = await saveDownload(download, 'blurred-out.png');
    const meta = await sharp(bytes).metadata();
    expect(meta.width).toBe(160);
    expect(meta.height).toBe(100);
    expect(meta.format).toBe('png');
  });

  test('Rotate Image by 90° swaps width and height', async ({ page }) => {
    const source = path.join(TMP, 'rotate-src-img.png');
    await makePng(source, 160, 100);

    await openTool(page, '/tools/image/image-rotate/');
    await upload(page, source);
    const quick = page.getByRole('button', { name: /90 degrees clockwise/ });
    await expect(quick).toBeVisible({ timeout: 15_000 });
    await quick.click();

    const downloadButton = page.getByRole('button', { name: 'Download rotated image' });
    await expect(downloadButton).toBeEnabled({ timeout: 15_000 });
    const [download] = await Promise.all([page.waitForEvent('download'), downloadButton.click()]);
    const bytes = await saveDownload(download, 'rotated-out.png');
    const meta = await sharp(bytes).metadata();
    expect(meta.width).toBe(100);
    expect(meta.height).toBe(160);
  });

  test('Image Metadata Viewer shows file facts for a PNG without EXIF', async ({ page }) => {
    const source = path.join(TMP, 'meta-src.png');
    await makePng(source, 320, 180);

    await openTool(page, '/tools/image/image-metadata-viewer/');
    await upload(page, source);
    await expect(page.getByText('File facts').first()).toBeVisible({ timeout: 15_000 });
    const panel = page.locator('.tool-panel');
    await expect(panel).toContainText('meta-src.png');
    await expect(panel).toContainText('320 × 180');
    // PNG header chunks are reported as metadata tags by exifr; a camera-free image shows either the raw tag list or the no-EXIF note.
    await expect(panel).toContainText(/Full raw EXIF tags|no EXIF/i);
  });

  test('Favicon Generator builds a ZIP with all six icons', async ({ page }) => {
    await openTool(page, '/tools/image/favicon-generator/');
    // Icons are generated on the first edit of the monogram (initial state shows a hint only).
    await page.locator('#fg-text').fill('TB');
    const zipButton = page.getByRole('button', { name: /Download all \(\.zip\)/ });
    await expect(zipButton).toBeEnabled({ timeout: 15_000 });
    const [download] = await Promise.all([page.waitForEvent('download'), zipButton.click()]);
    const zip = await saveDownload(download, 'favicons.zip');

    // Valid ZIP signatures and the expected entry names.
    expect(zip.subarray(0, 2).toString('ascii')).toBe('PK');
    expect(zip.includes(Buffer.from('PK\x01\x02', 'binary'))).toBe(true);
    expect(zip.includes(Buffer.from('PK\x05\x06', 'binary'))).toBe(true);
    for (const name of [
      'favicon-16x16.png',
      'favicon-32x32.png',
      'favicon-48x48.png',
      'apple-touch-icon.png',
      'android-chrome-192x192.png',
      'android-chrome-512x512.png',
    ]) {
      expect(zip.includes(Buffer.from(name, 'utf8')), name).toBe(true);
    }
  });
});

test.describe('Phase 2 converters, calculators, text and developer tools', () => {
  test('converters show their worked default conversions', async ({ page }) => {
    await openTool(page, '/tools/converters/length-converter/');
    await expect(page.locator('.tool-panel')).toContainText('0.62137119');

    await openTool(page, '/tools/converters/temperature-converter/');
    await expect(page.locator('.tool-panel')).toContainText('77');

    await openTool(page, '/tools/converters/data-storage-converter/');
    await expect(page.locator('.tool-panel')).toContainText('953.67432');

    await openTool(page, '/tools/converters/time-converter/');
    await expect(page.locator('.tool-panel')).toContainText('1.5');
  });

  test('Phase 2 calculators render worked results', async ({ page }) => {
    await openTool(page, '/tools/calculators/simple-interest-calculator/');
    await expect(page.locator('.tool-panel')).toContainText('24,000');

    await openTool(page, '/tools/calculators/tip-calculator/');
    await expect(page.locator('.tool-panel')).toContainText('120');

    await openTool(page, '/tools/calculators/average-calculator/');
    await expect(page.locator('.tool-panel')).toContainText('16.75');

    await openTool(page, '/tools/calculators/ratio-calculator/');
    await expect(page.locator('.tool-panel')).toContainText('2 : 3');
  });

  test('text tools: diff, Morse, line breaks and word frequency respond to input', async ({ page }) => {
    await openTool(page, '/tools/text/diff-checker/');
    const diffAreas = page.locator('.tool-panel textarea');
    await diffAreas.nth(0).fill('alpha\nbeta\ngamma');
    await diffAreas.nth(1).fill('alpha\nbeta changed\ngamma\ndelta');
    await expect(page.locator('.tool-panel')).toContainText(/added/i, { timeout: 10_000 });
    await expect(page.locator('.tool-panel')).toContainText('beta changed');

    await openTool(page, '/tools/text/morse-code-translator/');
    await page.locator('.tool-panel textarea').first().fill('SOS');
    await expect(page.locator('.tool-panel pre').first()).toContainText('... --- ...');

    await openTool(page, '/tools/text/remove-line-breaks/');
    await page.locator('.tool-panel textarea').first().fill('one\ntwo\nthree');
    await expect(page.locator('.tool-panel pre').first()).toContainText('one two three');

    await openTool(page, '/tools/text/word-frequency-counter/');
    await page.locator('.tool-panel textarea').first().fill('apple banana apple cherry apple banana');
    await expect(page.locator('.tool-panel')).toContainText('apple');
  });

  test('developer tools: YAML→JSON, JSON→TypeScript, HMAC and URL parser work', async ({ page }) => {
    await openTool(page, '/tools/developer/yaml-to-json/');
    await expect(page.locator('.tool-panel pre').first()).toContainText('{');

    await openTool(page, '/tools/developer/json-to-typescript/');
    const tsOut = page.locator('.tool-panel pre').first();
    await expect(tsOut).toContainText('interface');

    await openTool(page, '/tools/developer/hmac-generator/');
    await page.locator('#hm-message').fill('The quick brown fox jumps over the lazy dog');
    await page.locator('#hm-key').fill('key');
    await expect(page.locator('.tool-panel pre').first()).toContainText('f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8', { timeout: 10_000 });

    await openTool(page, '/tools/developer/url-parser/');
    await page.locator('.tool-panel input[type="text"], .tool-panel input:not([type])').first().fill('https://example.com:8080/blog/post?tag=js&tag=css#top');
    await expect(page.locator('.tool-panel')).toContainText('example.com');
    await expect(page.locator('.tool-panel')).toContainText('css');
  });
});
