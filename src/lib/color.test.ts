import { describe, expect, it } from 'vitest';
import {
  contrastRatio,
  formatHsl,
  formatRgb,
  hexToHsl,
  hexToRgb,
  hslToHex,
  hslToRgb,
  normalizeHex,
  parseRgb,
  readableTextColor,
  relativeLuminance,
  rgbToHex,
  rgbToHsl,
} from './color';

describe('normalizeHex / hexToRgb / rgbToHex', () => {
  it('normalizes short and long hex values', () => {
    expect(normalizeHex('#abc')).toBe('#AABBCC');
    expect(normalizeHex(' 0f172a ')).toBe('#0F172A');
    expect(normalizeHex('#12345')).toBeNull();
    expect(normalizeHex('nope')).toBeNull();
  });

  it('converts hex to rgb and back', () => {
    expect(hexToRgb('#FF8800')).toEqual({ r: 255, g: 136, b: 0 });
    expect(rgbToHex({ r: 255, g: 136, b: 0 })).toBe('#FF8800');
    expect(hexToRgb('zzz')).toBeNull();
    expect(rgbToHex({ r: 300, g: -5, b: 15.4 })).toBe('#FF000F');
  });
});

describe('rgbToHsl / hslToRgb', () => {
  it('converts primaries and greys', () => {
    expect(rgbToHsl({ r: 255, g: 0, b: 0 })).toEqual({ h: 0, s: 100, l: 50 });
    expect(rgbToHsl({ r: 0, g: 255, b: 0 })).toEqual({ h: 120, s: 100, l: 50 });
    expect(rgbToHsl({ r: 0, g: 0, b: 255 })).toEqual({ h: 240, s: 100, l: 50 });
    expect(rgbToHsl({ r: 128, g: 128, b: 128 })).toEqual({ h: 0, s: 0, l: (128 / 255) * 100 });
    expect(formatHsl(rgbToHsl({ r: 128, g: 128, b: 128 }))).toBe('hsl(0, 0%, 50%)');
  });

  it('round-trips hex → hsl → hex', () => {
    for (const hex of ['#4F46E5', '#0F172A', '#FFFFFF', '#000000', '#F59E0B', '#10B981']) {
      const hsl = hexToHsl(hex);
      expect(hsl).not.toBeNull();
      expect(hslToHex(hsl!)).toBe(hex);
    }
  });

  it('handles hue wrapping', () => {
    expect(hslToRgb({ h: 360, s: 100, l: 50 })).toEqual({ r: 255, g: 0, b: 0 });
    expect(hslToRgb({ h: -60, s: 100, l: 50 })).toEqual({ r: 255, g: 0, b: 255 });
  });
});

describe('parseRgb / formatters', () => {
  it('parses rgb() strings and bare triples', () => {
    expect(parseRgb('rgb(15, 23, 42)')).toEqual({ r: 15, g: 23, b: 42 });
    expect(parseRgb('rgba(15,23,42,0.5)')).toEqual({ r: 15, g: 23, b: 42 });
    expect(parseRgb('15 23 42')).toEqual({ r: 15, g: 23, b: 42 });
    expect(parseRgb('300, 0, 0')).toBeNull();
    expect(parseRgb('#0f172a')).toBeNull();
  });

  it('formats rgb and hsl', () => {
    expect(formatRgb({ r: 15, g: 23, b: 42 })).toBe('rgb(15, 23, 42)');
    expect(formatHsl({ h: 222, s: 47, l: 11 })).toBe('hsl(222, 47%, 11%)');
  });
});

describe('contrast helpers', () => {
  it('computes WCAG luminance and contrast', () => {
    expect(relativeLuminance({ r: 255, g: 255, b: 255 })).toBeCloseTo(1);
    expect(relativeLuminance({ r: 0, g: 0, b: 0 })).toBeCloseTo(0);
    expect(contrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 })).toBeCloseTo(21);
    expect(contrastRatio({ r: 255, g: 255, b: 255 }, { r: 255, g: 255, b: 255 })).toBeCloseTo(1);
  });

  it('picks a readable text colour', () => {
    expect(readableTextColor({ r: 255, g: 255, b: 255 })).toBe('#0F172A');
    expect(readableTextColor({ r: 15, g: 23, b: 42 })).toBe('#FFFFFF');
  });
});
