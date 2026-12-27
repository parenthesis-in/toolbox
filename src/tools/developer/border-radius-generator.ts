/** Pure helpers for the Border Radius Generator. No DOM, no React. */
import { clamp } from '@/lib/utils';

export interface BorderRadiusInput {
  /** Top-left corner radius in px, 0…150. */
  tl: number;
  /** Top-right corner radius in px, 0…150. */
  tr: number;
  /** Bottom-right corner radius in px, 0…150. */
  br: number;
  /** Bottom-left corner radius in px, 0…150. */
  bl: number;
}

export interface BorderRadiusResult {
  /** Normalised, clamped corners in CSS order: [top-left, top-right, bottom-right, bottom-left]. */
  corners: [number, number, number, number];
  /** Explicit four-value CSS value, e.g. "16px 8px 16px 8px". */
  value: string;
  /** Shortest valid CSS shorthand: 1, 2, 3 or 4 values. */
  shorthand: string;
  /** Full CSS declaration, e.g. "border-radius: 16px 8px;". */
  css: string;
  /** Tailwind arbitrary utility, e.g. "rounded-[16px_8px]", or "rounded-none" when every corner is 0. */
  tailwind: string;
}

export interface BorderRadiusPreset extends BorderRadiusInput {
  id: 'card' | 'pill' | 'blob' | 'squircle' | 'bubble';
  label: string;
}

export const BORDER_RADIUS_MIN = 0;
export const BORDER_RADIUS_MAX = 150;

export const BORDER_RADIUS_DEFAULT: BorderRadiusInput = { tl: 16, tr: 16, br: 16, bl: 16 };

export const BORDER_RADIUS_PRESETS: BorderRadiusPreset[] = [
  { id: 'card', label: 'Card', ...BORDER_RADIUS_DEFAULT },
  { id: 'pill', label: 'Pill', tl: 64, tr: 64, br: 64, bl: 64 },
  { id: 'blob', label: 'Blob', tl: 64, tr: 24, br: 64, bl: 24 },
  { id: 'squircle', label: 'Squircle', tl: 44, tr: 44, br: 44, bl: 44 },
  { id: 'bubble', label: 'Bubble', tl: 32, tr: 32, br: 32, bl: 8 },
];

/** Clamp a corner radius to 0–150 px, round it, and treat non-finite input as 0. */
export function normaliseCorner(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(clamp(value, BORDER_RADIUS_MIN, BORDER_RADIUS_MAX));
}

/**
 * Build the CSS declaration and Tailwind utility for four corner radii.
 * Corners are clamped to 0–150 px and rounded to whole pixels.
 *
 * Shorthand follows the CSS `border-radius` grammar: all equal → one value;
 * top-left = bottom-right and top-right = bottom-left → two values; only
 * top-right = bottom-left → three values; otherwise four values.
 */
export function buildBorderRadius(input: BorderRadiusInput): BorderRadiusResult {
  const tl = normaliseCorner(input.tl);
  const tr = normaliseCorner(input.tr);
  const br = normaliseCorner(input.br);
  const bl = normaliseCorner(input.bl);
  const corners: [number, number, number, number] = [tl, tr, br, bl];
  const value = `${tl}px ${tr}px ${br}px ${bl}px`;

  let shorthand: string;
  if (tl === tr && tr === br && br === bl) {
    shorthand = `${tl}px`;
  } else if (tl === br && tr === bl) {
    shorthand = `${tl}px ${tr}px`;
  } else if (tr === bl) {
    shorthand = `${tl}px ${tr}px ${br}px`;
  } else {
    shorthand = value;
  }

  const css = `border-radius: ${shorthand};`;
  const tailwind =
    tl === 0 && tr === 0 && br === 0 && bl === 0
      ? 'rounded-none'
      : `rounded-[${shorthand.replace(/\s+/g, '_')}]`;

  return { corners, value, shorthand, css, tailwind };
}
