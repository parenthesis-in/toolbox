import { describe, expect, it } from 'vitest';
import {
  BLUR_FORMATS,
  DEFAULT_BLUR_RADIUS,
  MAX_BLUR_RADIUS,
  MIN_BLUR_RADIUS,
  blurFilterValue,
  blurFormatFromMime,
  blurFormatMeta,
  blurOutputName,
  blurSizeDelta,
  clampBlurRadius,
} from './image-blur';

describe('blur radius constants', () => {
  it('exposes the 0–40 px range with a default of 8 px', () => {
    expect(MIN_BLUR_RADIUS).toBe(0);
    expect(MAX_BLUR_RADIUS).toBe(40);
    expect(DEFAULT_BLUR_RADIUS).toBe(8);
  });
});

describe('clampBlurRadius', () => {
  it('keeps whole pixels inside 0–40', () => {
    expect(clampBlurRadius(0)).toBe(0);
    expect(clampBlurRadius(8)).toBe(8);
    expect(clampBlurRadius(40)).toBe(40);
  });

  it('rounds fractional radii to the nearest pixel', () => {
    expect(clampBlurRadius(4.4)).toBe(4);
    expect(clampBlurRadius(4.5)).toBe(5);
    expect(clampBlurRadius(12.6)).toBe(13);
  });

  it('clamps out-of-range values', () => {
    expect(clampBlurRadius(-5)).toBe(0);
    expect(clampBlurRadius(-0.4)).toBe(0);
    expect(clampBlurRadius(41)).toBe(40);
    expect(clampBlurRadius(999)).toBe(40);
  });

  it('treats non-finite input as 0', () => {
    expect(clampBlurRadius(Number.NaN)).toBe(0);
    expect(clampBlurRadius(Number.POSITIVE_INFINITY)).toBe(0);
    expect(clampBlurRadius(Number.NEGATIVE_INFINITY)).toBe(0);
  });

  it('never returns negative zero', () => {
    expect(Object.is(clampBlurRadius(-0.2), 0)).toBe(true);
  });
});

describe('blurFilterValue', () => {
  it('builds a CSS blur() filter string from a clamped radius', () => {
    expect(blurFilterValue(0)).toBe('blur(0px)');
    expect(blurFilterValue(8)).toBe('blur(8px)');
    expect(blurFilterValue(40)).toBe('blur(40px)');
  });

  it('clamps and rounds the radius before formatting', () => {
    expect(blurFilterValue(-3)).toBe('blur(0px)');
    expect(blurFilterValue(99)).toBe('blur(40px)');
    expect(blurFilterValue(4.4)).toBe('blur(4px)');
    expect(blurFilterValue(4.6)).toBe('blur(5px)');
    expect(blurFilterValue(Number.NaN)).toBe('blur(0px)');
  });
});

describe('blur format helpers', () => {
  it('lists PNG, JPEG and WebP with MIME types, extensions and lossy flags', () => {
    expect(BLUR_FORMATS.map((item) => item.label)).toEqual(['PNG', 'JPEG', 'WebP']);
    expect(BLUR_FORMATS.map((item) => item.mime)).toEqual(['image/png', 'image/jpeg', 'image/webp']);
    expect(BLUR_FORMATS.map((item) => item.extension)).toEqual(['png', 'jpg', 'webp']);
    expect(BLUR_FORMATS.map((item) => item.lossy)).toEqual([false, true, true]);
  });

  it('maps source MIME types to formats', () => {
    expect(blurFormatFromMime('image/png')).toBe('png');
    expect(blurFormatFromMime('image/jpeg')).toBe('jpeg');
    expect(blurFormatFromMime('image/jpg')).toBe('jpeg');
    expect(blurFormatFromMime('IMAGE/WEBP')).toBe('webp');
    expect(blurFormatFromMime(' image/png ')).toBe('png');
    expect(blurFormatFromMime('image/gif')).toBeNull();
    expect(blurFormatFromMime('')).toBeNull();
  });

  it('returns the metadata for a format', () => {
    expect(blurFormatMeta('jpeg')).toMatchObject({ label: 'JPEG', mime: 'image/jpeg', lossy: true });
    expect(blurFormatMeta('png').lossy).toBe(false);
    expect(blurFormatMeta('webp').extension).toBe('webp');
  });
});

describe('blurOutputName', () => {
  it('appends -blurred and the extension that matches the output MIME type', () => {
    expect(blurOutputName('photo.JPG', 'image/jpeg')).toBe('photo-blurred.jpg');
    expect(blurOutputName('my.trip.png', 'image/png')).toBe('my.trip-blurred.png');
    expect(blurOutputName('banner', 'image/webp')).toBe('banner-blurred.webp');
    expect(blurOutputName('scan.jpeg', 'image/jpg')).toBe('scan-blurred.jpg');
  });

  it('falls back to image-blurred.png for blank names and unknown types', () => {
    expect(blurOutputName('', 'image/jpeg')).toBe('image-blurred.jpg');
    expect(blurOutputName('.png', 'image/png')).toBe('image-blurred.png');
    expect(blurOutputName('   ', 'image/png')).toBe('image-blurred.png');
    expect(blurOutputName('photo.png', 'image/gif')).toBe('photo-blurred.png');
    expect(blurOutputName('photo.png', '')).toBe('photo-blurred.png');
  });

  it('keeps dots that belong to the base name', () => {
    expect(blurOutputName('archive.tar.gz', 'image/webp')).toBe('archive.tar-blurred.webp');
  });
});

describe('blurSizeDelta', () => {
  it('reports a smaller output as a negative byte change with a percentage', () => {
    expect(blurSizeDelta(1000, 600)).toEqual({ bytes: -400, percent: 40, direction: 'smaller' });
    expect(blurSizeDelta(2_000_000, 1_000_000)).toEqual({
      bytes: -1_000_000,
      percent: 50,
      direction: 'smaller',
    });
  });

  it('reports a larger output as positive', () => {
    expect(blurSizeDelta(1000, 1250)).toEqual({ bytes: 250, percent: 25, direction: 'larger' });
  });

  it('rounds the percentage to one decimal place', () => {
    expect(blurSizeDelta(3, 2)).toEqual({ bytes: -1, percent: 33.3, direction: 'smaller' });
    expect(blurSizeDelta(3, 4)).toEqual({ bytes: 1, percent: 33.3, direction: 'larger' });
  });

  it('reports identical sizes as unchanged', () => {
    expect(blurSizeDelta(2048, 2048)).toEqual({ bytes: 0, percent: 0, direction: 'same' });
  });

  it('is neutral for invalid source sizes', () => {
    expect(blurSizeDelta(0, 500)).toEqual({ bytes: 0, percent: 0, direction: 'same' });
    expect(blurSizeDelta(-10, 500)).toEqual({ bytes: 0, percent: 0, direction: 'same' });
    expect(blurSizeDelta(Number.NaN, 500)).toEqual({ bytes: 0, percent: 0, direction: 'same' });
    expect(blurSizeDelta(500, Number.NaN)).toEqual({ bytes: 0, percent: 0, direction: 'same' });
  });
});
