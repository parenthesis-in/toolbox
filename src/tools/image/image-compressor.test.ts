import { describe, expect, it } from 'vitest';
import {
  compressionSavings,
  compressedFileName,
  mimeToExtension,
  normalizeCompressionMime,
  parseMaxDimension,
} from './image-compressor';

describe('mimeToExtension / normalizeCompressionMime', () => {
  it('maps MIME types to extensions', () => {
    expect(mimeToExtension('image/png')).toBe('png');
    expect(mimeToExtension('image/jpeg')).toBe('jpg');
    expect(mimeToExtension('image/webp')).toBe('webp');
    expect(mimeToExtension(' IMAGE/SVG+XML ')).toBe('svg');
    expect(mimeToExtension('application/pdf')).toBe('img');
  });

  it('accepts only PNG, JPEG and WebP (with the image/jpg alias)', () => {
    expect(normalizeCompressionMime('image/png')).toBe('image/png');
    expect(normalizeCompressionMime('image/jpeg')).toBe('image/jpeg');
    expect(normalizeCompressionMime('image/jpg')).toBe('image/jpeg');
    expect(normalizeCompressionMime('IMAGE/WEBP')).toBe('image/webp');
    expect(normalizeCompressionMime('image/gif')).toBeNull();
    expect(normalizeCompressionMime('')).toBeNull();
  });
});

describe('compressedFileName', () => {
  it('adds a -compressed suffix using the output MIME type', () => {
    expect(compressedFileName('photo.PNG', 'image/jpeg')).toBe('photo-compressed.jpg');
    expect(compressedFileName('holiday.photo.webp', 'image/webp')).toBe('holiday.photo-compressed.webp');
    expect(compressedFileName('scan', 'image/png')).toBe('scan-compressed.png');
  });

  it('falls back to "image" for empty or extension-only names', () => {
    expect(compressedFileName('', 'image/png')).toBe('image-compressed.png');
    expect(compressedFileName('   ', 'image/webp')).toBe('image-compressed.webp');
    expect(compressedFileName('.png', 'image/png')).toBe('image-compressed.png');
  });
});

describe('compressionSavings', () => {
  it('reports positive savings when the file shrinks', () => {
    expect(compressionSavings(1000, 400)).toEqual({
      originalBytes: 1000,
      compressedBytes: 400,
      savedBytes: 600,
      percent: 60,
      isLarger: false,
      keepOriginal: false,
    });
    expect(compressionSavings(3_000_000, 1_000_000).percent).toBe(66.7);
  });

  it('flags a larger compressed copy and recommends keeping the original', () => {
    const result = compressionSavings(1000, 1200);
    expect(result.savedBytes).toBe(-200);
    expect(result.percent).toBe(-20);
    expect(result.isLarger).toBe(true);
    expect(result.keepOriginal).toBe(true);
  });

  it('keeps the original when sizes are equal', () => {
    const result = compressionSavings(2048, 2048);
    expect(result.savedBytes).toBe(0);
    expect(result.isLarger).toBe(false);
    expect(result.keepOriginal).toBe(true);
  });

  it('handles zero and invalid byte counts safely', () => {
    expect(compressionSavings(0, 500)).toMatchObject({ savedBytes: -500, percent: 0, isLarger: false, keepOriginal: false });
    expect(compressionSavings(Number.NaN, 500)).toMatchObject({ originalBytes: 0, compressedBytes: 500, percent: 0 });
    expect(compressionSavings(900, -10)).toMatchObject({ compressedBytes: 0, savedBytes: 900, percent: 100 });
  });
});

describe('parseMaxDimension', () => {
  it('treats empty input as "keep original dimensions"', () => {
    expect(parseMaxDimension('')).toEqual({ ok: true, value: undefined });
    expect(parseMaxDimension('   ')).toEqual({ ok: true, value: undefined });
  });

  it('accepts whole numbers from 1 to 10000', () => {
    expect(parseMaxDimension('1600')).toEqual({ ok: true, value: 1600 });
    expect(parseMaxDimension(' 1 ')).toEqual({ ok: true, value: 1 });
    expect(parseMaxDimension('10000')).toEqual({ ok: true, value: 10000 });
  });

  it('rejects fractions, text and out-of-range values with a helpful message', () => {
    for (const raw of ['0', '10001', '12.5', 'abc', '-800', '1e3']) {
      const result = parseMaxDimension(raw);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.length).toBeGreaterThan(20);
    }
    const tooBig = parseMaxDimension('20000');
    expect(tooBig.ok).toBe(false);
    if (!tooBig.ok) expect(tooBig.error).toContain('10000');
    const notNumber = parseMaxDimension('wide');
    expect(notNumber.ok).toBe(false);
    if (!notNumber.ok) expect(notNumber.error).toContain('whole number');
  });
});
