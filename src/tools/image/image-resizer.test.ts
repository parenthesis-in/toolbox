import { describe, expect, it } from 'vitest';
import {
  OUTPUT_FORMATS,
  SCALE_PRESETS,
  clampDimension,
  fitDimensions,
  formatFromSourceMime,
  isLossyFormat,
  outputMimeForFormat,
  parseDimensionInput,
  resizedFileName,
  scaleDimensions,
} from './image-resizer';

describe('clampDimension', () => {
  it('rounds and clamps to 1–10000 px', () => {
    expect(clampDimension(800)).toBe(800);
    expect(clampDimension(12.4)).toBe(12);
    expect(clampDimension(12.5)).toBe(13);
    expect(clampDimension(0)).toBe(1);
    expect(clampDimension(-40)).toBe(1);
    expect(clampDimension(25000)).toBe(10000);
    expect(clampDimension(Number.NaN)).toBe(1);
    expect(clampDimension(Number.POSITIVE_INFINITY)).toBe(1);
  });
});

describe('fitDimensions', () => {
  it('returns the original size when nothing is specified', () => {
    expect(fitDimensions(4000, 3000, { lockAspect: true })).toEqual({ width: 4000, height: 3000 });
    expect(fitDimensions(4000, 3000, { lockAspect: false })).toEqual({ width: 4000, height: 3000 });
  });

  it('derives the missing side when the aspect ratio is locked', () => {
    expect(fitDimensions(4000, 3000, { width: 2000, lockAspect: true })).toEqual({ width: 2000, height: 1500 });
    expect(fitDimensions(4000, 3000, { height: 600, lockAspect: true })).toEqual({ width: 800, height: 600 });
    expect(fitDimensions(1920, 1080, { width: 1280, lockAspect: true })).toEqual({ width: 1280, height: 720 });
    expect(fitDimensions(1080, 1920, { width: 540, lockAspect: true })).toEqual({ width: 540, height: 960 });
  });

  it('fits inside the box without distortion when both sides are given and locked', () => {
    expect(fitDimensions(4000, 3000, { width: 800, height: 800, lockAspect: true })).toEqual({ width: 800, height: 600 });
    expect(fitDimensions(4000, 3000, { width: 2000, height: 500, lockAspect: true })).toEqual({ width: 667, height: 500 });
  });

  it('stretches independently when the aspect ratio is unlocked', () => {
    expect(fitDimensions(4000, 3000, { width: 2000, height: 500, lockAspect: false })).toEqual({ width: 2000, height: 500 });
    expect(fitDimensions(4000, 3000, { width: 1000, lockAspect: false })).toEqual({ width: 1000, height: 3000 });
    expect(fitDimensions(4000, 3000, { height: 900, lockAspect: false })).toEqual({ width: 4000, height: 900 });
  });

  it('rounds, keeps a minimum of 1 px and caps at 10000 px', () => {
    expect(fitDimensions(1000, 667, { width: 500, lockAspect: true })).toEqual({ width: 500, height: 334 });
    expect(fitDimensions(4000, 3000, { width: 0, lockAspect: true })).toEqual({ width: 1, height: 1 });
    expect(fitDimensions(100, 100, { width: 50000, lockAspect: true })).toEqual({ width: 10000, height: 10000 });
    expect(fitDimensions(4000, 3000, { width: 99999, lockAspect: false })).toEqual({ width: 10000, height: 3000 });
  });
});

describe('scaleDimensions', () => {
  it('scales both sides by a percentage', () => {
    expect(scaleDimensions(1920, 1080, 50)).toEqual({ width: 960, height: 540 });
    expect(scaleDimensions(1920, 1080, 25)).toEqual({ width: 480, height: 270 });
    expect(scaleDimensions(1920, 1080, 75)).toEqual({ width: 1440, height: 810 });
    expect(scaleDimensions(1920, 1080, 100)).toEqual({ width: 1920, height: 1080 });
  });

  it('rounds halves up and never goes below 1 px', () => {
    expect(scaleDimensions(101, 51, 25)).toEqual({ width: 25, height: 13 });
    expect(scaleDimensions(1920, 1080, 0)).toEqual({ width: 1, height: 1 });
    expect(scaleDimensions(1920, 1080, -50)).toEqual({ width: 1, height: 1 });
  });

  it('caps large results at 10000 px', () => {
    expect(scaleDimensions(4000, 3000, 400)).toEqual({ width: 10000, height: 10000 });
  });

  it('exposes the standard presets', () => {
    expect([...SCALE_PRESETS]).toEqual([25, 50, 75, 100]);
  });
});

describe('parseDimensionInput', () => {
  it('accepts whole numbers between 1 and 10000', () => {
    expect(parseDimensionInput('800')).toBe(800);
    expect(parseDimensionInput(' 1200 ')).toBe(1200);
    expect(parseDimensionInput('1')).toBe(1);
    expect(parseDimensionInput('10000')).toBe(10000);
  });

  it('rejects empty, fractional, negative and out-of-range input', () => {
    for (const raw of ['', '  ', '0', '10001', '10.5', '-5', 'abc', '1e3']) {
      expect(parseDimensionInput(raw)).toBeNull();
    }
  });
});

describe('format helpers', () => {
  it('maps source MIME types to output formats', () => {
    expect(formatFromSourceMime('image/png')).toBe('png');
    expect(formatFromSourceMime('image/jpeg')).toBe('jpeg');
    expect(formatFromSourceMime('image/jpg')).toBe('jpeg');
    expect(formatFromSourceMime('IMAGE/WEBP')).toBe('webp');
    expect(formatFromSourceMime('image/gif')).toBeNull();
    expect(formatFromSourceMime('')).toBeNull();
  });

  it('describes output formats', () => {
    expect(OUTPUT_FORMATS.map((f) => f.label)).toEqual(['PNG', 'JPEG', 'WebP']);
    expect(outputMimeForFormat('png')).toBe('image/png');
    expect(outputMimeForFormat('jpeg')).toBe('image/jpeg');
    expect(outputMimeForFormat('webp')).toBe('image/webp');
    expect(isLossyFormat('png')).toBe(false);
    expect(isLossyFormat('jpeg')).toBe(true);
    expect(isLossyFormat('webp')).toBe(true);
  });

  it('builds a download name with the new extension', () => {
    expect(resizedFileName('photo.JPG', 'webp')).toBe('photo-resized.webp');
    expect(resizedFileName('my.trip.png', 'jpeg')).toBe('my.trip-resized.jpg');
    expect(resizedFileName('scan', 'png')).toBe('scan-resized.png');
    expect(resizedFileName('', 'png')).toBe('image-resized.png');
    expect(resizedFileName('.png', 'png')).toBe('image-resized.png');
  });
});
