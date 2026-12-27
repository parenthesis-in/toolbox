import { describe, expect, it } from 'vitest';
import { rgbToHsl } from '@/lib/color';
import { HEX_EMPTY_ERROR, HEX_INVALID_HINT, convertHex } from './hex-to-rgb';

describe('convertHex', () => {
  it('converts a 6-digit hex colour with a leading #', () => {
    const result = convertHex('#4f46e5');
    expect(result).toEqual({
      ok: true,
      hex: '#4F46E5',
      rgb: { r: 79, g: 70, b: 229 },
      hsl: rgbToHsl({ r: 79, g: 70, b: 229 }),
      cssRgb: 'rgb(79, 70, 229)',
      cssHsl: 'hsl(243, 75%, 59%)',
    });
  });

  it('accepts input without # and with surrounding whitespace', () => {
    const result = convertHex('  0f172a  ');
    expect(result).toMatchObject({
      ok: true,
      hex: '#0F172A',
      rgb: { r: 15, g: 23, b: 42 },
      cssRgb: 'rgb(15, 23, 42)',
      cssHsl: 'hsl(222, 47%, 11%)',
    });
  });

  it('expands 3-digit shorthand with or without #, in any case', () => {
    const short = convertHex('#abc');
    expect(short).toMatchObject({
      ok: true,
      hex: '#AABBCC',
      rgb: { r: 170, g: 187, b: 204 },
      cssRgb: 'rgb(170, 187, 204)',
      cssHsl: 'hsl(210, 25%, 73%)',
    });
    expect(convertHex('abc')).toEqual(short);
    expect(convertHex('#ABC')).toEqual(short);
    expect(convertHex('fff')).toMatchObject({
      ok: true,
      hex: '#FFFFFF',
      rgb: { r: 255, g: 255, b: 255 },
      cssRgb: 'rgb(255, 255, 255)',
      cssHsl: 'hsl(0, 0%, 100%)',
    });
    expect(convertHex('#000')).toMatchObject({
      ok: true,
      hex: '#000000',
      rgb: { r: 0, g: 0, b: 0 },
      cssRgb: 'rgb(0, 0, 0)',
      cssHsl: 'hsl(0, 0%, 0%)',
    });
  });

  it('returns the empty-input error for blank values', () => {
    expect(convertHex('')).toEqual({ ok: false, error: HEX_EMPTY_ERROR });
    expect(convertHex('   ')).toEqual({ ok: false, error: HEX_EMPTY_ERROR });
  });

  it('explains invalid input with a helpful message', () => {
    for (const bad of ['xyz', '#12345', '#GGGGGG', '1234567', 'rgb(1, 2, 3)', '##fff', '#12 34 56']) {
      const result = convertHex(bad);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error).toContain('is not a valid hex colour');
        expect(result.error).toContain(HEX_INVALID_HINT);
      }
    }
  });

  it('quotes and truncates very long invalid input in the error message', () => {
    const long = `#${'Z'.repeat(40)}`;
    const result = convertHex(long);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain(`“${long.slice(0, 21)}…”`);
      expect(result.error.length).toBeLessThan(200);
    }
  });
});
