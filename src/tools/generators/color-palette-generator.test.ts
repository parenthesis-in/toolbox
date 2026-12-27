import { describe, expect, it } from 'vitest';
import { hexToHsl, normalizeHex } from '@/lib/color';
import {
  DEFAULT_PALETTE_BASE,
  PALETTE_SCHEMES,
  PALETTE_SIZE,
  buildPaletteExport,
  generatePalette,
  paletteToCssVars,
  paletteToHexList,
  paletteToJson,
  paletteToTailwind,
  type PaletteScheme,
} from './color-palette-generator';

const HEX_RE = /^#[0-9A-F]{6}$/;
const SCHEMES: PaletteScheme[] = [
  'analogous',
  'complementary',
  'triadic',
  'split-complementary',
  'monochromatic',
  'shades',
];
const BASES = ['#2563EB', '#FF0000', '#00A86B', '#F59E0B', '#7C3AED', '#0F172A', '#FFFFFF', '#000000', '#808080', '#abc'];

function hueDistance(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return Math.min(diff, 360 - diff);
}

function huesOf(scheme: PaletteScheme, base: string): number[] {
  return generatePalette(base, scheme).map((c) => hexToHsl(c.hex)!.h);
}

describe('generatePalette', () => {
  it('always returns five valid uppercase hex colours for every scheme and base', () => {
    for (const scheme of SCHEMES) {
      for (const base of BASES) {
        const palette = generatePalette(base, scheme);
        expect(palette).toHaveLength(PALETTE_SIZE);
        for (const color of palette) {
          expect(color.hex).toMatch(HEX_RE);
          expect(color.hex).toBe(color.hex.toUpperCase());
          expect(color.name.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('is deterministic', () => {
    for (const scheme of SCHEMES) {
      expect(generatePalette('#2563EB', scheme)).toEqual(generatePalette('#2563eb', scheme));
      expect(generatePalette('#26E', scheme)).toEqual(generatePalette('#2266EE', scheme));
    }
  });

  it('falls back to the default base for invalid hex input', () => {
    expect(generatePalette('not-a-colour', 'triadic')).toEqual(generatePalette(DEFAULT_PALETTE_BASE, 'triadic'));
    expect(generatePalette('', 'analogous')).toEqual(generatePalette(DEFAULT_PALETTE_BASE, 'analogous'));
  });

  it('lists six schemes for the UI', () => {
    expect(PALETTE_SCHEMES.map((s) => s.value)).toEqual(SCHEMES);
  });
});

describe('analogous', () => {
  it('steps the hue by -30, -15, 0, +15 and +30 degrees', () => {
    const base = '#FF0000';
    const palette = generatePalette(base, 'analogous');
    expect(palette[2].hex).toBe(base);
    expect(palette.map((c) => c.hex)).toHaveLength(new Set(palette.map((c) => c.hex)).size);
    const hues = huesOf('analogous', base);
    expect(hueDistance(hues[0], 330)).toBeLessThan(2);
    expect(hueDistance(hues[1], 345)).toBeLessThan(2);
    expect(hueDistance(hues[2], 0)).toBeLessThan(2);
    expect(hueDistance(hues[3], 15)).toBeLessThan(2);
    expect(hueDistance(hues[4], 30)).toBeLessThan(2);
  });

  it('keeps saturation and lightness close to the base across the palette', () => {
    const base = '#2563EB';
    const baseHsl = hexToHsl(base)!;
    const palette = generatePalette(base, 'analogous');
    for (const color of palette) {
      const hsl = hexToHsl(color.hex)!;
      expect(Math.abs(hsl.s - baseHsl.s)).toBeLessThan(2);
      expect(Math.abs(hsl.l - baseHsl.l)).toBeLessThan(2);
    }
  });
});

describe('complementary', () => {
  it('includes the base, its opposite hue, and lighter/darker variants', () => {
    const palette = generatePalette('#FF0000', 'complementary');
    expect(palette[0].hex).toBe('#FF0000');
    expect(palette.some((c) => c.hex === '#FF0000')).toBe(true);
    const complement = hexToHsl(palette[1].hex)!;
    expect(complement.h).toBeCloseTo(180, 0);
    expect(palette[1].hex).toBe('#00FFFF');
    expect(new Set(palette.map((c) => c.hex)).size).toBe(5);

    const baseHsl = hexToHsl('#FF0000')!;
    const tintHsl = hexToHsl(palette[2].hex)!;
    const shadeHsl = hexToHsl(palette[3].hex)!;
    expect(tintHsl.l).toBeGreaterThan(baseHsl.l);
    expect(shadeHsl.l).toBeLessThan(baseHsl.l);
    expect(hueDistance(hexToHsl(palette[4].hex)!.h, 180)).toBeLessThan(2);
  });

  it('works for a non-primary base such as #2563EB', () => {
    const baseHue = hexToHsl('#2563EB')!.h;
    const hues = huesOf('complementary', '#2563EB');
    expect(hueDistance(hues[1], baseHue + 180)).toBeLessThan(2);
    expect(hueDistance(hues[4], baseHue + 180)).toBeLessThan(3);
  });
});

describe('triadic', () => {
  it('spans hues 120 and 240 degrees apart and includes the base', () => {
    const palette = generatePalette('#FF0000', 'triadic');
    expect(palette[0].hex).toBe('#FF0000');
    expect(hexToHsl(palette[1].hex)!.h).toBeCloseTo(120, 0);
    expect(hexToHsl(palette[2].hex)!.h).toBeCloseTo(240, 0);
    expect(palette[1].hex).toBe('#00FF00');
    expect(palette[2].hex).toBe('#0000FF');
    expect(new Set(palette.map((c) => c.hex)).size).toBe(5);
  });

  it('offsets relative to an arbitrary base hue', () => {
    const baseHue = hexToHsl('#2563EB')!.h;
    const hues = huesOf('triadic', '#2563EB');
    expect(hueDistance(hues[1], baseHue + 120)).toBeLessThan(2);
    expect(hueDistance(hues[2], baseHue + 240)).toBeLessThan(2);
    expect(hueDistance(hues[3], baseHue + 120)).toBeLessThan(3);
    expect(hueDistance(hues[4], baseHue + 240)).toBeLessThan(3);
  });
});

describe('split-complementary', () => {
  it('uses hues 150 and 210 degrees from the base plus variants', () => {
    const palette = generatePalette('#FF0000', 'split-complementary');
    expect(palette[0].hex).toBe('#FF0000');
    expect(hueDistance(hexToHsl(palette[1].hex)!.h, 150)).toBeLessThan(2);
    expect(hueDistance(hexToHsl(palette[2].hex)!.h, 210)).toBeLessThan(2);
    expect(new Set(palette.map((c) => c.hex)).size).toBe(5);
  });

  it('varies lightness for the tint and shade swatches', () => {
    const palette = generatePalette('#2563EB', 'split-complementary');
    const baseL = hexToHsl('#2563EB')!.l;
    expect(hexToHsl(palette[3].hex)!.l).toBeGreaterThan(baseL);
    expect(hexToHsl(palette[4].hex)!.l).toBeLessThan(baseL);
  });
});

describe('monochromatic and shades', () => {
  it('monochromatic keeps one hue and includes the base for mid-tone input', () => {
    const palette = generatePalette('#2563EB', 'monochromatic');
    const baseHue = hexToHsl('#2563EB')!.h;
    expect(palette.map((c) => c.hex)).toContain('#2563EB');
    expect(palette[2].hex).toBe('#2563EB');
    for (const color of palette) {
      expect(hueDistance(hexToHsl(color.hex)!.h, baseHue)).toBeLessThan(2);
    }
    const lightness = palette.map((c) => hexToHsl(c.hex)!.l);
    expect(lightness).toEqual([...lightness].sort((a, b) => a - b));
    expect(new Set(palette.map((c) => c.hex)).size).toBe(5);
  });

  it('monochromatic still produces five distinct swatches for black, white and grey', () => {
    for (const base of ['#000000', '#FFFFFF', '#808080']) {
      const palette = generatePalette(base, 'monochromatic');
      expect(palette).toHaveLength(5);
      expect(new Set(palette.map((c) => c.hex)).size).toBe(5);
      for (const color of palette) expect(color.hex).toMatch(HEX_RE);
    }
  });

  it('shades runs darker to lighter and always contains the exact base', () => {
    for (const base of ['#2563EB', '#FF0000', '#000000', '#FFFFFF', '#7C3AED', '#0A0A0A', '#F2F2F2', '#123456']) {
      const palette = generatePalette(base, 'shades');
      expect(palette).toHaveLength(5);
      expect(palette.map((c) => c.hex)).toContain(base);
      expect(new Set(palette.map((c) => c.hex)).size).toBe(5);
      const lightness = palette.map((c) => hexToHsl(c.hex)!.l);
      expect(lightness).toEqual([...lightness].sort((a, b) => a - b));
      expect(palette[0].name).toMatch(/^L \d+%$/);
    }
  });

  it('shades keeps the base hue for chromatic input', () => {
    const palette = generatePalette('#2563EB', 'shades');
    const baseHue = hexToHsl('#2563EB')!.h;
    for (const color of palette) {
      expect(hueDistance(hexToHsl(color.hex)!.h, baseHue)).toBeLessThan(2);
    }
  });
});

describe('export formatters', () => {
  const palette = generatePalette('#2563EB', 'complementary');
  const hexes = palette.map((c) => c.hex);

  it('paletteToCssVars emits numbered custom properties', () => {
    const css = paletteToCssVars(palette);
    expect(css.startsWith(':root {')).toBe(true);
    expect(css.trimEnd().endsWith('}')).toBe(true);
    hexes.forEach((hex, i) => expect(css).toContain(`--color-${i + 1}: ${hex};`));
  });

  it('paletteToTailwind emits a valid theme extension with 100–500 keys', () => {
    const config = paletteToTailwind(palette);
    expect(config).toContain('module.exports = {');
    expect(config).toContain('theme: {');
    expect(config).toContain('extend: {');
    expect(config).toContain('palette: {');
    hexes.forEach((hex, i) => expect(config).toContain(`${(i + 1) * 100}: '${hex}',`));
    // The object literal should evaluate in plain JavaScript.
    const evaluate = new Function('module', 'exports', config) as (m: { exports: unknown }, e: unknown) => void;
    const mod: { exports: unknown } = { exports: {} };
    evaluate(mod, mod.exports);
    expect(mod.exports).toBeTruthy();
  });

  it('paletteToJson parses back to named swatches with rgb and hsl', () => {
    const parsed = JSON.parse(paletteToJson(palette)) as {
      palette: Array<{ name: string; hex: string; rgb: string; hsl: string }>;
    };
    expect(parsed.palette).toHaveLength(5);
    parsed.palette.forEach((entry, i) => {
      expect(entry.hex).toBe(hexes[i]);
      expect(entry.name).toBe(palette[i].name);
      expect(entry.rgb).toMatch(/^rgb\(/);
      expect(entry.hsl).toMatch(/^hsl\(/);
    });
  });

  it('paletteToHexList lists one hex per line', () => {
    expect(paletteToHexList(palette)).toBe(hexes.join('\n'));
    expect(paletteToHexList(palette).split('\n')).toHaveLength(5);
  });

  it('buildPaletteExport pairs each format with a filename and MIME type', () => {
    expect(buildPaletteExport(palette, 'css')).toMatchObject({ filename: 'palette.css', mime: 'text/css;charset=utf-8' });
    expect(buildPaletteExport(palette, 'tailwind').filename).toMatch(/\.js$/);
    expect(buildPaletteExport(palette, 'json')).toMatchObject({ filename: 'palette.json', mime: 'application/json' });
    expect(buildPaletteExport(palette, 'hex')).toMatchObject({ filename: 'palette.txt' });
    for (const format of ['css', 'tailwind', 'json', 'hex'] as const) {
      const output = buildPaletteExport(palette, format);
      for (const hex of hexes) expect(output.text).toContain(hex);
    }
  });

  it('normalizes shorthand hex the same way @/lib/color does', () => {
    expect(normalizeHex('#abc')).toBe('#AABBCC');
    expect(generatePalette('#abc', 'analogous')[2].hex).toBe('#AABBCC');
  });
});
