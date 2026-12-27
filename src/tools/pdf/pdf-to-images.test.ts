import { describe, expect, it } from 'vitest';
import {
  BASE_DPI,
  MAX_CANVAS_PIXELS,
  MAX_CANVAS_SIDE,
  MAX_RENDER_PAGES,
  capPageSelection,
  dpiToScale,
  dpiToScaleLabel,
  fitScaleToCanvas,
  imageNameForPage,
  outputMime,
  zipNameFor,
} from './pdf-to-images';

describe('dpiToScale', () => {
  it('maps 72 DPI to 1× and divides other resolutions by 72', () => {
    expect(BASE_DPI).toBe(72);
    expect(dpiToScale(72)).toBe(1);
    expect(dpiToScale(36)).toBe(0.5);
    expect(dpiToScale(144)).toBe(2);
    expect(dpiToScale(150)).toBeCloseTo(2.083333, 5);
    expect(dpiToScale(300)).toBeCloseTo(4.166667, 5);
    expect(dpiToScale(96)).toBeCloseTo(1.333333, 5);
  });

  it('falls back to 1 for zero, negative or non-finite values', () => {
    expect(dpiToScale(0)).toBe(1);
    expect(dpiToScale(-150)).toBe(1);
    expect(dpiToScale(Number.NaN)).toBe(1);
    expect(dpiToScale(Number.POSITIVE_INFINITY)).toBe(1);
  });
});

describe('dpiToScaleLabel', () => {
  it('formats the scale rounded to two decimals', () => {
    expect(dpiToScaleLabel(72)).toBe('1×');
    expect(dpiToScaleLabel(144)).toBe('2×');
    expect(dpiToScaleLabel(150)).toBe('2.08×');
    expect(dpiToScaleLabel(300)).toBe('4.17×');
    expect(dpiToScaleLabel(96)).toBe('1.33×');
    expect(dpiToScaleLabel(36)).toBe('0.5×');
  });

  it('uses the same fallback as dpiToScale for invalid input', () => {
    expect(dpiToScaleLabel(0)).toBe('1×');
    expect(dpiToScaleLabel(Number.NaN)).toBe('1×');
  });
});

describe('outputMime', () => {
  it('returns the MIME type for each supported image format', () => {
    expect(outputMime('png')).toBe('image/png');
    expect(outputMime('jpeg')).toBe('image/jpeg');
    expect(outputMime('webp')).toBe('image/webp');
  });
});

describe('imageNameForPage', () => {
  it('builds originalName-page-NN.ext names with a two-digit page number', () => {
    expect(imageNameForPage('report.pdf', 1, 'image/png')).toBe('report-page-01.png');
    expect(imageNameForPage('report.pdf', 12, 'image/jpeg')).toBe('report-page-12.jpg');
    expect(imageNameForPage('Annual Report.PDF', 7, 'image/webp')).toBe('Annual Report-page-07.webp');
    expect(imageNameForPage('scan', 3, 'image/png')).toBe('scan-page-03.png');
  });

  it('keeps extra digits for page numbers of 100 and more', () => {
    expect(imageNameForPage('book.pdf', 100, 'image/jpeg')).toBe('book-page-100.jpg');
    expect(imageNameForPage('draft.v2.pdf', 105, 'image/webp')).toBe('draft.v2-page-105.webp');
  });

  it('falls back to "document" when the original name has no usable base', () => {
    expect(imageNameForPage('', 2, 'image/jpeg')).toBe('document-page-02.jpg');
    expect(imageNameForPage('   ', 1, 'image/png')).toBe('document-page-01.png');
    expect(imageNameForPage('.pdf', 1, 'image/png')).toBe('document-page-01.png');
  });

  it('leaves non-.pdf extensions in the base name', () => {
    expect(imageNameForPage('notes.txt', 4, 'image/png')).toBe('notes.txt-page-04.png');
  });

  it('maps unknown or differently cased MIME types sensibly', () => {
    expect(imageNameForPage('a.pdf', 1, 'IMAGE/WEBP')).toBe('a-page-01.webp');
    expect(imageNameForPage('a.pdf', 1, 'image/jpg')).toBe('a-page-01.jpg');
    expect(imageNameForPage('a.pdf', 1, 'image/gif')).toBe('a-page-01.png');
  });

  it('clamps invalid page numbers to page 01', () => {
    expect(imageNameForPage('a.pdf', 0, 'image/png')).toBe('a-page-01.png');
    expect(imageNameForPage('a.pdf', -4, 'image/png')).toBe('a-page-01.png');
    expect(imageNameForPage('a.pdf', Number.NaN, 'image/png')).toBe('a-page-01.png');
  });
});

describe('zipNameFor', () => {
  it('replaces the .pdf extension with -images.zip', () => {
    expect(zipNameFor('report.pdf')).toBe('report-images.zip');
    expect(zipNameFor('Annual Report.PDF')).toBe('Annual Report-images.zip');
    expect(zipNameFor('draft.v2.pdf')).toBe('draft.v2-images.zip');
  });

  it('falls back to "document" for empty or extension-only names', () => {
    expect(zipNameFor('')).toBe('document-images.zip');
    expect(zipNameFor('   ')).toBe('document-images.zip');
    expect(zipNameFor('.pdf')).toBe('document-images.zip');
  });

  it('keeps non-.pdf names as the base', () => {
    expect(zipNameFor('notes.txt')).toBe('notes.txt-images.zip');
    expect(zipNameFor('scan')).toBe('scan-images.zip');
  });
});

describe('capPageSelection', () => {
  it('exposes a 50-page cap', () => {
    expect(MAX_RENDER_PAGES).toBe(50);
  });

  it('keeps the first pages in order and reports how many were dropped', () => {
    const requested = Array.from({ length: 63 }, (_, index) => index + 1);
    const result = capPageSelection(requested, MAX_RENDER_PAGES);
    expect(result.pages).toHaveLength(50);
    expect(result.pages[0]).toBe(1);
    expect(result.pages[49]).toBe(50);
    expect(result.dropped).toBe(13);
  });

  it('leaves selections at or below the cap untouched', () => {
    expect(capPageSelection([5, 1, 3], 50)).toEqual({ pages: [5, 1, 3], dropped: 0 });
    const fifty = Array.from({ length: 50 }, (_, index) => index + 1);
    expect(capPageSelection(fifty, 50)).toEqual({ pages: fifty, dropped: 0 });
  });

  it('removes duplicate pages before applying the cap', () => {
    expect(capPageSelection([3, 1, 3, 2, 1], 2)).toEqual({ pages: [3, 1], dropped: 1 });
    expect(capPageSelection([4, 4, 4], 5)).toEqual({ pages: [4], dropped: 0 });
  });

  it('does not mutate the input array', () => {
    const input = [3, 2, 1];
    capPageSelection(input, 2);
    expect(input).toEqual([3, 2, 1]);
  });

  it('handles zero, negative, fractional and non-finite caps', () => {
    expect(capPageSelection([1, 2, 3], 0)).toEqual({ pages: [], dropped: 3 });
    expect(capPageSelection([1, 2, 3], -5)).toEqual({ pages: [], dropped: 3 });
    expect(capPageSelection([1, 2, 3], 2.9)).toEqual({ pages: [1, 2], dropped: 1 });
    expect(capPageSelection([1, 2, 3], Number.NaN)).toEqual({ pages: [], dropped: 3 });
    expect(capPageSelection([], 50)).toEqual({ pages: [], dropped: 0 });
  });
});

describe('fitScaleToCanvas', () => {
  it('keeps the requested scale for ordinary pages at 300 DPI', () => {
    const scale300 = 300 / 72;
    expect(fitScaleToCanvas(595.28, 841.89, scale300)).toBe(scale300);
    expect(fitScaleToCanvas(612, 792, scale300)).toBe(scale300);
  });

  it('reduces the scale when a page would exceed the side or pixel limits', () => {
    const limited = fitScaleToCanvas(5000, 5000, 4);
    expect(limited).toBeLessThan(4);
    expect(limited).toBeCloseTo(Math.sqrt(MAX_CANVAS_PIXELS / 25_000_000), 10);
    expect(Math.sqrt(MAX_CANVAS_PIXELS / 25_000_000)).toBeLessThan(MAX_CANVAS_SIDE / 5000);

    const tall = fitScaleToCanvas(1000, 6000, 4);
    expect(tall).toBe(2);
    expect(Math.max(1000, 6000) * tall).toBe(MAX_CANVAS_SIDE);
  });

  it('handles invalid page sizes and scales sanely', () => {
    expect(fitScaleToCanvas(0, 800, 2)).toBe(2);
    expect(fitScaleToCanvas(600, Number.NaN, 3)).toBe(3);
    expect(fitScaleToCanvas(-10, -10, 2)).toBe(2);
    expect(fitScaleToCanvas(600, 800, 0)).toBe(1);
    expect(fitScaleToCanvas(600, 800, Number.NaN)).toBe(1);
  });
});
