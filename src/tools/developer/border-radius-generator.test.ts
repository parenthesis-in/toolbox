import { describe, expect, it } from 'vitest';
import {
  BORDER_RADIUS_DEFAULT,
  BORDER_RADIUS_MAX,
  BORDER_RADIUS_MIN,
  BORDER_RADIUS_PRESETS,
  buildBorderRadius,
  normaliseCorner,
} from './border-radius-generator';

describe('normaliseCorner', () => {
  it('clamps to 0–150 px and rounds to whole pixels', () => {
    expect(normaliseCorner(-12)).toBe(0);
    expect(normaliseCorner(0)).toBe(0);
    expect(normaliseCorner(16.6)).toBe(17);
    expect(normaliseCorner(150)).toBe(150);
    expect(normaliseCorner(999)).toBe(150);
  });

  it('treats non-finite values as zero', () => {
    expect(normaliseCorner(Number.NaN)).toBe(0);
    expect(normaliseCorner(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe('buildBorderRadius', () => {
  it('uses a single value when all four corners match', () => {
    const result = buildBorderRadius({ tl: 16, tr: 16, br: 16, bl: 16 });
    expect(result.corners).toEqual([16, 16, 16, 16]);
    expect(result.value).toBe('16px 16px 16px 16px');
    expect(result.shorthand).toBe('16px');
    expect(result.css).toBe('border-radius: 16px;');
    expect(result.tailwind).toBe('rounded-[16px]');
  });

  it('collapses to two values when opposite corners pair up', () => {
    const result = buildBorderRadius({ tl: 16, tr: 8, br: 16, bl: 8 });
    expect(result.shorthand).toBe('16px 8px');
    expect(result.value).toBe('16px 8px 16px 8px');
    expect(result.css).toBe('border-radius: 16px 8px;');
    expect(result.tailwind).toBe('rounded-[16px_8px]');
  });

  it('collapses to three values when only top-right equals bottom-left', () => {
    const result = buildBorderRadius({ tl: 24, tr: 12, br: 20, bl: 12 });
    expect(result.shorthand).toBe('24px 12px 20px');
    expect(result.value).toBe('24px 12px 20px 12px');
    expect(result.css).toBe('border-radius: 24px 12px 20px;');
    expect(result.tailwind).toBe('rounded-[24px_12px_20px]');
  });

  it('keeps four values when every corner differs', () => {
    const result = buildBorderRadius({ tl: 16, tr: 8, br: 4, bl: 2 });
    expect(result.shorthand).toBe('16px 8px 4px 2px');
    expect(result.value).toBe('16px 8px 4px 2px');
    expect(result.css).toBe('border-radius: 16px 8px 4px 2px;');
    expect(result.tailwind).toBe('rounded-[16px_8px_4px_2px]');
  });

  it('does not use the two-value form when top-left equals bottom-right but top-right differs from bottom-left', () => {
    const result = buildBorderRadius({ tl: 16, tr: 8, br: 16, bl: 4 });
    expect(result.shorthand).toBe('16px 8px 16px 4px');
  });

  it('uses rounded-none when every corner is zero', () => {
    const result = buildBorderRadius({ tl: 0, tr: 0, br: 0, bl: 0 });
    expect(result.shorthand).toBe('0px');
    expect(result.css).toBe('border-radius: 0px;');
    expect(result.tailwind).toBe('rounded-none');
  });

  it('clamps, rounds and normalises out-of-range corners', () => {
    const result = buildBorderRadius({ tl: -20, tr: 200, br: 32.4, bl: Number.NaN });
    expect(result.corners).toEqual([0, 150, 32, 0]);
    expect(result.shorthand).toBe('0px 150px 32px 0px');
    expect(result.tailwind).toBe('rounded-[0px_150px_32px_0px]');
  });

  it('exposes the slider bounds used for clamping', () => {
    expect(BORDER_RADIUS_MIN).toBe(0);
    expect(BORDER_RADIUS_MAX).toBe(150);
  });
});

describe('BORDER_RADIUS_PRESETS', () => {
  it('offers Card, Pill, Blob, Squircle and Bubble presets', () => {
    expect(BORDER_RADIUS_PRESETS.map((preset) => preset.label)).toEqual([
      'Card',
      'Pill',
      'Blob',
      'Squircle',
      'Bubble',
    ]);
  });

  it('keeps every preset within range and builds distinct shorthands', () => {
    for (const preset of BORDER_RADIUS_PRESETS) {
      const result = buildBorderRadius(preset);
      for (const corner of result.corners) {
        expect(corner).toBeGreaterThanOrEqual(BORDER_RADIUS_MIN);
        expect(corner).toBeLessThanOrEqual(BORDER_RADIUS_MAX);
      }
      expect(result.css.endsWith(';')).toBe(true);
      expect(result.tailwind.startsWith('rounded-[')).toBe(true);
    }
    expect(buildBorderRadius(BORDER_RADIUS_DEFAULT).shorthand).toBe('16px');
    expect(buildBorderRadius(BORDER_RADIUS_PRESETS[2]).shorthand).toBe('64px 24px');
    expect(buildBorderRadius(BORDER_RADIUS_PRESETS[4]).shorthand).toBe('32px 32px 32px 8px');
  });
});
