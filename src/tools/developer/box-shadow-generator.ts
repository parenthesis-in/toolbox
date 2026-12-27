/** Pure helpers for the Box Shadow Generator. No DOM, no React. */
import { hexToRgb, normalizeHex } from '@/lib/color';

export interface BoxShadowInput {
  /** Horizontal offset in px, −50…50. */
  x: number;
  /** Vertical offset in px, −50…50. */
  y: number;
  /** Blur radius in px, 0…100. */
  blur: number;
  /** Spread radius in px, −50…50. */
  spread: number;
  /** Shadow colour as a hex string (#RGB or #RRGGBB). */
  color: string;
  /** Opacity as a percentage, 0…100. */
  opacity: number;
  /** Draw the shadow inside the element instead of outside. */
  inset: boolean;
}

export interface BoxShadowResult {
  /** Value for the CSS `box-shadow` property, without the property name. */
  value: string;
  /** Complete CSS declaration, ending with a semicolon. */
  css: string;
  /** Tailwind arbitrary shadow utility, e.g. `shadow-[0_4px_12px_0px_rgba(15,23,42,0.1)]`. */
  tailwind: string;
  /** Shadow colour as an `rgba()` string. */
  rgba: string;
}

export interface BoxShadowPreset extends BoxShadowInput {
  id: 'soft' | 'elevated' | 'sharp' | 'inset';
  label: string;
}

/** Slider bounds shared by the UI and the builder. */
export const BOX_SHADOW_LIMITS = {
  x: { min: -50, max: 50 },
  y: { min: -50, max: 50 },
  blur: { min: 0, max: 100 },
  spread: { min: -50, max: 50 },
  opacity: { min: 0, max: 100 },
} as const;

export const BOX_SHADOW_DEFAULT: BoxShadowInput = {
  x: 0,
  y: 4,
  blur: 12,
  spread: 0,
  color: '#0F172A',
  opacity: 10,
  inset: false,
};

export const BOX_SHADOW_PRESETS: BoxShadowPreset[] = [
  { id: 'soft', label: 'Soft', ...BOX_SHADOW_DEFAULT },
  {
    id: 'elevated',
    label: 'Elevated',
    x: 0,
    y: 12,
    blur: 28,
    spread: -6,
    color: '#0F172A',
    opacity: 20,
    inset: false,
  },
  {
    id: 'sharp',
    label: 'Sharp',
    x: 4,
    y: 4,
    blur: 0,
    spread: 0,
    color: '#000000',
    opacity: 100,
    inset: false,
  },
  {
    id: 'inset',
    label: 'Inset',
    x: 0,
    y: 2,
    blur: 8,
    spread: 0,
    color: '#0F172A',
    opacity: 18,
    inset: true,
  },
];

/** Clamp a numeric value to an integer inside [min, max]; non-finite input uses the fallback. */
function clampInteger(value: number, min: number, max: number, fallback = 0): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

/**
 * Convert a 0–100 opacity percentage into a compact alpha string with at most
 * two decimals: 100 → "1", 25 → "0.25", 10 → "0.1", 0 → "0".
 */
export function formatAlpha(opacity: number): string {
  const percent = clampInteger(opacity, BOX_SHADOW_LIMITS.opacity.min, BOX_SHADOW_LIMITS.opacity.max, 100);
  const alpha = Math.round((percent / 100) * 100) / 100;
  return String(alpha);
}

/**
 * Build an `rgba(r, g, b, a)` colour from a hex colour and a 0–100 opacity
 * percentage. Invalid hex values fall back to black.
 */
export function hexToRgba(hex: string, opacity = 100): string {
  const rgb = hexToRgb(normalizeHex(hex) ?? '#000000') ?? { r: 0, g: 0, b: 0 };
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${formatAlpha(opacity)})`;
}

/**
 * Build the CSS declaration, Tailwind arbitrary utility and rgba colour for a
 * single-layer box shadow. Offsets and spread are clamped to ±50 px, blur to
 * 0–100 px, opacity to 0–100 %, and all lengths are rounded to whole pixels.
 */
export function buildBoxShadow(input: BoxShadowInput): BoxShadowResult {
  const x = clampInteger(input.x, BOX_SHADOW_LIMITS.x.min, BOX_SHADOW_LIMITS.x.max);
  const y = clampInteger(input.y, BOX_SHADOW_LIMITS.y.min, BOX_SHADOW_LIMITS.y.max);
  const blur = clampInteger(input.blur, BOX_SHADOW_LIMITS.blur.min, BOX_SHADOW_LIMITS.blur.max);
  const spread = clampInteger(input.spread, BOX_SHADOW_LIMITS.spread.min, BOX_SHADOW_LIMITS.spread.max);
  const rgba = hexToRgba(input.color, input.opacity);

  const prefix = input.inset ? 'inset ' : '';
  const value = `${prefix}${x}px ${y}px ${blur}px ${spread}px ${rgba}`;
  const css = `box-shadow: ${value};`;
  // Tailwind arbitrary values cannot contain spaces: commas stay, spaces become underscores.
  const tailwindValue = value.replace(/,\s+/g, ',').replace(/\s+/g, '_');
  const tailwind = `shadow-[${tailwindValue}]`;

  return { value, css, tailwind, rgba };
}
