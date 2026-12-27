import { describe, expect, it } from 'vitest';
import {
  BOX_SHADOW_DEFAULT,
  BOX_SHADOW_LIMITS,
  BOX_SHADOW_PRESETS,
  buildBoxShadow,
  formatAlpha,
  hexToRgba,
} from './box-shadow-generator';

describe('formatAlpha', () => {
  it('converts opacity percentages into compact alpha strings', () => {
    expect(formatAlpha(100)).toBe('1');
    expect(formatAlpha(50)).toBe('0.5');
    expect(formatAlpha(25)).toBe('0.25');
    expect(formatAlpha(10)).toBe('0.1');
    expect(formatAlpha(7)).toBe('0.07');
    expect(formatAlpha(0)).toBe('0');
  });

  it('rounds to two decimals and clamps out-of-range or non-finite values', () => {
    expect(formatAlpha(33.33)).toBe('0.33');
    expect(formatAlpha(250)).toBe('1');
    expect(formatAlpha(-40)).toBe('0');
    expect(formatAlpha(Number.NaN)).toBe('1');
  });
});

describe('hexToRgba', () => {
  it('builds rgba strings from long and shorthand hex colours', () => {
    expect(hexToRgba('#FF0000', 50)).toBe('rgba(255, 0, 0, 0.5)');
    expect(hexToRgba('#abc', 25)).toBe('rgba(170, 187, 204, 0.25)');
    expect(hexToRgba('0f172a', 100)).toBe('rgba(15, 23, 42, 1)');
    expect(hexToRgba('#ffffff', 0)).toBe('rgba(255, 255, 255, 0)');
  });

  it('falls back to black for invalid colours and defaults to full opacity', () => {
    expect(hexToRgba('nope', 40)).toBe('rgba(0, 0, 0, 0.4)');
    expect(hexToRgba('#123456')).toBe('rgba(18, 52, 86, 1)');
  });
});

describe('buildBoxShadow', () => {
  it('builds the default soft shadow as CSS, Tailwind and rgba', () => {
    const result = buildBoxShadow(BOX_SHADOW_DEFAULT);
    expect(result.rgba).toBe('rgba(15, 23, 42, 0.1)');
    expect(result.value).toBe('0px 4px 12px 0px rgba(15, 23, 42, 0.1)');
    expect(result.css).toBe('box-shadow: 0px 4px 12px 0px rgba(15, 23, 42, 0.1);');
    expect(result.tailwind).toBe('shadow-[0px_4px_12px_0px_rgba(15,23,42,0.1)]');
  });

  it('supports negative offsets and spread plus the inset keyword', () => {
    const result = buildBoxShadow({
      x: -8,
      y: 12,
      blur: 24,
      spread: -4,
      color: '#2563EB',
      opacity: 35,
      inset: true,
    });
    expect(result.value).toBe('inset -8px 12px 24px -4px rgba(37, 99, 235, 0.35)');
    expect(result.css).toBe('box-shadow: inset -8px 12px 24px -4px rgba(37, 99, 235, 0.35);');
    expect(result.tailwind).toBe('shadow-[inset_-8px_12px_24px_-4px_rgba(37,99,235,0.35)]');
  });

  it('clamps offsets and spread to ±50 px, blur to 0–100 px and opacity to 0–100 %', () => {
    const high = buildBoxShadow({ x: 999, y: 999, blur: 999, spread: 999, color: '#000000', opacity: 999, inset: false });
    expect(high.value).toBe('50px 50px 100px 50px rgba(0, 0, 0, 1)');

    const low = buildBoxShadow({ x: -999, y: -999, blur: -50, spread: -999, color: '#000000', opacity: -10, inset: false });
    expect(low.value).toBe('-50px -50px 0px -50px rgba(0, 0, 0, 0)');
  });

  it('rounds fractional lengths and treats non-finite numbers as zero', () => {
    const rounded = buildBoxShadow({ x: 4.6, y: -2.5, blur: 10.4, spread: 1.5, color: '#000000', opacity: 20, inset: false });
    expect(rounded.value).toBe('5px -2px 10px 2px rgba(0, 0, 0, 0.2)');

    const broken = buildBoxShadow({
      x: Number.NaN,
      y: Number.POSITIVE_INFINITY,
      blur: Number.NaN,
      spread: Number.NaN,
      color: 'not-a-colour',
      opacity: Number.NaN,
      inset: false,
    });
    expect(broken.value).toBe('0px 0px 0px 0px rgba(0, 0, 0, 1)');
  });

  it('exposes limits that match the clamping rules', () => {
    expect(BOX_SHADOW_LIMITS).toEqual({
      x: { min: -50, max: 50 },
      y: { min: -50, max: 50 },
      blur: { min: 0, max: 100 },
      spread: { min: -50, max: 50 },
      opacity: { min: 0, max: 100 },
    });
  });
});

describe('BOX_SHADOW_PRESETS', () => {
  it('provides Soft, Elevated, Sharp and Inset presets that build valid CSS', () => {
    expect(BOX_SHADOW_PRESETS.map((preset) => preset.label)).toEqual(['Soft', 'Elevated', 'Sharp', 'Inset']);
    for (const preset of BOX_SHADOW_PRESETS) {
      const result = buildBoxShadow(preset);
      expect(result.css.startsWith('box-shadow: ')).toBe(true);
      expect(result.css.endsWith(';')).toBe(true);
      expect(result.tailwind.startsWith('shadow-[')).toBe(true);
      expect(result.tailwind.endsWith(']')).toBe(true);
      expect(result.tailwind).not.toContain(' ');
    }
  });

  it('produces the expected signatures for Sharp and Inset', () => {
    const sharp = BOX_SHADOW_PRESETS.find((preset) => preset.id === 'sharp');
    const inset = BOX_SHADOW_PRESETS.find((preset) => preset.id === 'inset');
    expect(sharp && buildBoxShadow(sharp).css).toBe('box-shadow: 4px 4px 0px 0px rgba(0, 0, 0, 1);');
    expect(inset && buildBoxShadow(inset).value.startsWith('inset ')).toBe(true);
    expect(inset && buildBoxShadow(inset).tailwind.startsWith('shadow-[inset_')).toBe(true);
  });

  it('starts from the Soft preset as the default', () => {
    expect(BOX_SHADOW_PRESETS[0]).toMatchObject(BOX_SHADOW_DEFAULT);
  });
});
