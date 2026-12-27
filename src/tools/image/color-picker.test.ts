import { describe, expect, it } from 'vitest';
import { formatHsl, hexToRgb, hslToHex, hslToRgb, rgbToHsl } from '@/lib/color';
import { contrastReport, formatColorTriplet, parseColorInput, randomHex, wcagLevel } from './color-picker';

describe('parseColorInput', () => {
  it('parses 6-digit hex with or without a leading #', () => {
    expect(parseColorInput('#4f46e5')).toEqual({
      hex: '#4F46E5',
      rgb: { r: 79, g: 70, b: 229 },
      hsl: rgbToHsl({ r: 79, g: 70, b: 229 }),
    });
    expect(parseColorInput(' 4F46E5 ')?.hex).toBe('#4F46E5');
    expect(parseColorInput('4f46e5')?.rgb).toEqual({ r: 79, g: 70, b: 229 });
  });

  it('expands 3-digit shorthand hex', () => {
    const parsed = parseColorInput('abc');
    expect(parsed?.hex).toBe('#AABBCC');
    expect(parsed?.rgb).toEqual({ r: 170, g: 187, b: 204 });
    expect(parsed && formatHsl(parsed.hsl)).toBe('hsl(210, 25%, 73%)');
  });

  it('parses rgb() and rgba() strings', () => {
    expect(parseColorInput('rgb(255, 0, 128)')).toMatchObject({
      hex: '#FF0080',
      rgb: { r: 255, g: 0, b: 128 },
    });
    expect(parseColorInput('rgb(255, 0, 128)') && formatHsl(parseColorInput('rgb(255, 0, 128)')!.hsl)).toBe(
      'hsl(330, 100%, 50%)',
    );
    expect(parseColorInput('rgba(15, 23, 42, 0.5)')?.hex).toBe('#0F172A');
  });

  it('parses hsl() and hsla() strings, including space syntax', () => {
    const grey = parseColorInput('hsl(0, 0%, 50%)');
    expect(grey?.hex).toBe('#808080');
    expect(grey?.rgb).toEqual({ r: 128, g: 128, b: 128 });
    expect(grey && formatHsl(grey.hsl)).toBe('hsl(0, 0%, 50%)');
    expect(parseColorInput('hsla(0, 100%, 50%, 0.5)')?.hex).toBe('#FF0000');
    expect(parseColorInput('hsl(120 100% 50%)')?.hex).toBe('#00FF00');
    expect(parseColorInput('hsl(0 100% 50% / 50%)')?.hex).toBe('#FF0000');
    expect(parseColorInput('hsl(243deg, 75%, 59%)')?.hex).toBe(hslToHex({ h: 243, s: 75, l: 59 }));
  });

  it('wraps hue angles outside 0–360', () => {
    expect(parseColorInput('hsl(360, 100%, 50%)')?.hex).toBe('#FF0000');
    expect(parseColorInput('hsl(-120, 100%, 50%)')?.hex).toBe('#0000FF');
  });

  it('returns consistent rgb/hsl values derived from the normalised hex', () => {
    const parsed = parseColorInput('hsl(243, 75%, 59%)');
    expect(parsed).not.toBeNull();
    if (!parsed) return;
    expect(parsed.rgb).toEqual(hslToRgb({ h: 243, s: 75, l: 59 }));
    expect(parsed.rgb).toEqual(hexToRgb(parsed.hex));
    expect(parsed.hsl).toEqual(rgbToHsl(parsed.rgb));
  });

  it('rejects empty or malformed values', () => {
    for (const value of ['', '   ', 'nope', '#12345', '#GGGGGG', 'rgb(300, 0, 0)', 'hsl(10, 120%, 50%)', 'hsl(10, 50, 50)']) {
      expect(parseColorInput(value)).toBeNull();
    }
  });
});

describe('formatColorTriplet', () => {
  it('formats hex, rgb() and hsl() strings together', () => {
    const parsed = parseColorInput('#4F46E5');
    expect(parsed).not.toBeNull();
    if (!parsed) return;
    expect(formatColorTriplet(parsed)).toEqual({
      hex: '#4F46E5',
      cssRgb: 'rgb(79, 70, 229)',
      cssHsl: 'hsl(243, 75%, 59%)',
    });
  });
});

describe('randomHex', () => {
  it('maps injected random values to hex channels', () => {
    expect(randomHex(() => 0)).toBe('#000000');
    expect(randomHex(() => 0.999999)).toBe('#FFFFFF');
    const sequence = [0, 0.5, 0.25];
    let index = 0;
    expect(randomHex(() => sequence[index++] ?? 0)).toBe('#008040');
  });

  it('clamps out-of-range random values', () => {
    expect(randomHex(() => 5)).toBe('#FFFFFF');
    expect(randomHex(() => -1)).toBe('#000000');
    expect(randomHex(() => Number.NaN)).toBe('#000000');
  });

  it('produces a valid #RRGGBB colour by default', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 20; i += 1) {
      const hex = randomHex();
      expect(hex).toMatch(/^#[0-9A-F]{6}$/);
      seen.add(hex);
    }
    expect(seen.size).toBeGreaterThan(1);
  });
});

describe('wcagLevel', () => {
  it('grades contrast ratios against WCAG thresholds', () => {
    expect(wcagLevel(21)).toBe('AAA');
    expect(wcagLevel(7)).toBe('AAA');
    expect(wcagLevel(6.99)).toBe('AA');
    expect(wcagLevel(4.5)).toBe('AA');
    expect(wcagLevel(4.49)).toBe('AA Large');
    expect(wcagLevel(3)).toBe('AA Large');
    expect(wcagLevel(2.99)).toBe('Fail');
    expect(wcagLevel(1)).toBe('Fail');
    expect(wcagLevel(Number.NaN)).toBe('Fail');
  });
});

describe('contrastReport', () => {
  it('reports maximum contrast for black and white', () => {
    expect(contrastReport('#000000')).toEqual({
      againstWhite: 21,
      againstBlack: 1,
      readableText: '#FFFFFF',
      levelOnWhite: 'AAA',
      levelOnBlack: 'Fail',
    });
    expect(contrastReport('#ffffff')).toEqual({
      againstWhite: 1,
      againstBlack: 21,
      readableText: '#0F172A',
      levelOnWhite: 'Fail',
      levelOnBlack: 'AAA',
    });
  });

  it('rounds ratios to two decimals and grades mid-tones correctly', () => {
    expect(contrastReport('#777777')).toEqual({
      againstWhite: 4.48,
      againstBlack: 4.69,
      readableText: '#FFFFFF',
      levelOnWhite: 'AA Large',
      levelOnBlack: 'AA',
    });
  });

  it('accepts shorthand hex and rejects invalid values', () => {
    expect(contrastReport('#fff')?.againstBlack).toBe(21);
    expect(contrastReport('not-a-colour')).toBeNull();
  });
});
