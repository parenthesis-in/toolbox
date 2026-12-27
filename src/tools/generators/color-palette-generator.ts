/**
 * Pure colour-harmony logic for the Color Palette Generator.
 * All conversion maths lives in `@/lib/color`; no DOM, no React.
 */
import {
  formatHsl,
  formatRgb,
  hexToHsl,
  hexToRgb,
  hslToHex,
  normalizeHex,
  type HSL,
} from '@/lib/color';
import { clamp } from '@/lib/utils';

export type PaletteScheme =
  | 'analogous'
  | 'complementary'
  | 'triadic'
  | 'split-complementary'
  | 'monochromatic'
  | 'shades';

export interface PaletteColor {
  /** "#RRGGBB" (uppercase). */
  hex: string;
  /** Short role label, e.g. "Base" or "Complement tint". */
  name: string;
}

export const PALETTE_SCHEMES: Array<{ value: PaletteScheme; label: string }> = [
  { value: 'analogous', label: 'Analogous' },
  { value: 'complementary', label: 'Complementary' },
  { value: 'triadic', label: 'Triadic' },
  { value: 'split-complementary', label: 'Split-complementary' },
  { value: 'monochromatic', label: 'Monochromatic' },
  { value: 'shades', label: 'Shades' },
];

export const DEFAULT_PALETTE_BASE = '#2563EB';
export const PALETTE_SIZE = 5;

export type PaletteExportFormat = 'css' | 'tailwind' | 'json' | 'hex';

export const PALETTE_EXPORT_OPTIONS: Array<{ value: PaletteExportFormat; label: string }> = [
  { value: 'css', label: 'CSS variables' },
  { value: 'tailwind', label: 'Tailwind config' },
  { value: 'json', label: 'JSON' },
  { value: 'hex', label: 'Plain hex list' },
];

function wrapHue(hue: number): number {
  return ((hue % 360) + 360) % 360;
}

/** Same saturation and lightness, hue rotated by `offset` degrees. */
function rotate(base: HSL, offset: number): HSL {
  return { h: wrapHue(base.h + offset), s: base.s, l: base.l };
}

/** Mix towards white by `amount` (0–1), optionally rotating the hue first. */
function tint(base: HSL, amount: number, hueOffset = 0): HSL {
  return { h: wrapHue(base.h + hueOffset), s: base.s, l: base.l + (100 - base.l) * amount };
}

/** Mix towards black by `amount` (0–1), optionally rotating the hue first. */
function shade(base: HSL, amount: number, hueOffset = 0): HSL {
  return { h: wrapHue(base.h + hueOffset), s: base.s, l: base.l * (1 - amount) };
}

function swatch(name: string, hsl: HSL): PaletteColor {
  return { hex: hslToHex(hsl), name };
}

/** Degrees label using a typographic minus, e.g. "Analogous −30°". */
function analogName(offset: number): string {
  if (offset === 0) return 'Base';
  return `Analogous ${offset > 0 ? '+' : '−'}${Math.abs(offset)}°`;
}

function buildPalette(base: HSL, scheme: PaletteScheme): PaletteColor[] {
  switch (scheme) {
    case 'analogous':
      return [-30, -15, 0, 15, 30].map((offset) => swatch(analogName(offset), rotate(base, offset)));

    case 'complementary':
      return [
        swatch('Base', base),
        swatch('Complement', rotate(base, 180)),
        swatch('Base tint', tint(base, 0.35)),
        swatch('Base shade', shade(base, 0.4)),
        swatch('Complement tint', tint(base, 0.35, 180)),
      ];

    case 'triadic':
      return [
        swatch('Base', base),
        swatch('Triad +120°', rotate(base, 120)),
        swatch('Triad +240°', rotate(base, 240)),
        swatch('Triad +120° tint', tint(base, 0.35, 120)),
        swatch('Triad +240° shade', shade(base, 0.35, 240)),
      ];

    case 'split-complementary':
      return [
        swatch('Base', base),
        swatch('Split +150°', rotate(base, 150)),
        swatch('Split +210°', rotate(base, 210)),
        swatch('Split +150° tint', tint(base, 0.35, 150)),
        swatch('Split +210° shade', shade(base, 0.35, 210)),
      ];

    case 'monochromatic': {
      // Anchor mid-tone inside 8–92% lightness so all five steps stay distinct,
      // even for pure black or pure white input.
      const anchor: HSL = { h: base.h, s: base.s, l: clamp(base.l, 8, 92) };
      return [
        swatch('Darkest', shade(anchor, 0.55)),
        swatch('Dark', shade(anchor, 0.28)),
        swatch('Mid', anchor),
        swatch('Light', tint(anchor, 0.38)),
        swatch('Lightest', tint(anchor, 0.68)),
      ];
    }

    case 'shades': {
      // Wide dark-to-light ladder with the exact base colour slotted in and
      // sorted by lightness. A ladder step that lands within 4% of the base is
      // nudged away so no two swatches collide.
      const level = clamp(base.l, 0, 100);
      const steps = [12, 30, 70, 88].map((step) =>
        Math.abs(step - level) < 4 ? clamp(step <= level ? step - 6 : step + 6, 2, 98) : step,
      );
      const levels = [...steps, level].sort((a, b) => a - b);
      return levels.map((l) => swatch(`L ${Math.round(l)}%`, { h: base.h, s: base.s, l }));
    }

    default:
      return buildPalette(base, 'analogous');
  }
}

/**
 * Build five swatches from a base hex colour. Deterministic for a given
 * (baseHex, scheme) pair. Invalid hex input falls back to the default indigo.
 */
export function generatePalette(baseHex: string, scheme: PaletteScheme): PaletteColor[] {
  const normalized = normalizeHex(baseHex) ?? DEFAULT_PALETTE_BASE;
  const base = hexToHsl(normalized);
  if (!base) return buildPalette({ h: 0, s: 0, l: 50 }, 'analogous');
  return buildPalette(base, scheme);
}

/** `:root { --color-1: #...; … }` custom properties. */
export function paletteToCssVars(colors: PaletteColor[]): string {
  const lines = colors.map((color, index) => `  --color-${index + 1}: ${color.hex};`);
  return `:root {\n${lines.join('\n')}\n}`;
}

/** A drop-in `theme.extend.colors.palette` block for tailwind.config.js. */
export function paletteToTailwind(colors: PaletteColor[]): string {
  const entries = colors.map((color, index) => `          ${(index + 1) * 100}: '${color.hex}',`);
  return [
    '/** @type {import(\'tailwindcss\').Config} */',
    'module.exports = {',
    '  theme: {',
    '    extend: {',
    '      colors: {',
    '        palette: {',
    ...entries,
    '        },',
    '      },',
    '    },',
    '  },',
    '};',
  ].join('\n');
}

/** Named swatches with HEX, RGB and HSL strings. */
export function paletteToJson(colors: PaletteColor[]): string {
  const payload = {
    palette: colors.map((color) => {
      const rgb = hexToRgb(color.hex);
      const hsl = hexToHsl(color.hex);
      return {
        name: color.name,
        hex: color.hex,
        rgb: rgb ? formatRgb(rgb) : null,
        hsl: hsl ? formatHsl(hsl) : null,
      };
    }),
  };
  return JSON.stringify(payload, null, 2);
}

/** One uppercase hex value per line. */
export function paletteToHexList(colors: PaletteColor[]): string {
  return colors.map((color) => color.hex).join('\n');
}

export interface PaletteExport {
  text: string;
  filename: string;
  mime: string;
}

/** Formatter, filename and MIME type for the selected export format. */
export function buildPaletteExport(colors: PaletteColor[], format: PaletteExportFormat): PaletteExport {
  switch (format) {
    case 'css':
      return { text: paletteToCssVars(colors), filename: 'palette.css', mime: 'text/css;charset=utf-8' };
    case 'tailwind':
      return {
        text: paletteToTailwind(colors),
        filename: 'tailwind.palette.config.js',
        mime: 'text/javascript;charset=utf-8',
      };
    case 'json':
      return { text: paletteToJson(colors), filename: 'palette.json', mime: 'application/json' };
    case 'hex':
    default:
      return { text: paletteToHexList(colors), filename: 'palette.txt', mime: 'text/plain;charset=utf-8' };
  }
}
