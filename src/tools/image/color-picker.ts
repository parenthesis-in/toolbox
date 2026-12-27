/** Pure colour parsing, random colour and contrast helpers for the Color Picker tool. */
import {
  contrastRatio,
  formatHsl,
  formatRgb,
  hexToRgb,
  hslToRgb,
  normalizeHex,
  parseRgb,
  readableTextColor,
  rgbToHex,
  rgbToHsl,
  type HSL,
  type RGB,
} from '@/lib/color';

export interface ParsedColor {
  /** Normalised uppercase #RRGGBB. */
  hex: string;
  rgb: RGB;
  hsl: HSL;
}

const HSL_RE =
  /^\s*hsla?\(\s*(-?\d+(?:\.\d+)?)(?:deg)?\s*(?:,|\s)\s*(\d+(?:\.\d+)?)%\s*(?:,|\s)\s*(\d+(?:\.\d+)?)%\s*(?:\s*[,/]\s*[\d.]+%?\s*)?\)\s*$/i;

function parseHslString(value: string): HSL | null {
  const match = HSL_RE.exec(value);
  if (!match) return null;
  const h = Number(match[1]);
  const s = Number(match[2]);
  const l = Number(match[3]);
  if (!Number.isFinite(h) || !Number.isFinite(s) || !Number.isFinite(l)) return null;
  if (s < 0 || s > 100 || l < 0 || l > 100) return null;
  return { h: ((h % 360) + 360) % 360, s, l };
}

/**
 * Parse a colour written as hex (#abc, abc, #AABBCC), rgb()/rgba() or hsl()/hsla().
 * Returns the normalised hex plus matching RGB and HSL values, or null if unreadable.
 */
export function parseColorInput(value: string): ParsedColor | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const hex = normalizeHex(trimmed);
  if (hex) {
    const rgb = hexToRgb(hex);
    return rgb ? { hex, rgb, hsl: rgbToHsl(rgb) } : null;
  }

  const parsedHsl = parseHslString(trimmed);
  if (parsedHsl) {
    const rgb = hslToRgb(parsedHsl);
    const hexFromHsl = rgbToHex(rgb);
    return { hex: hexFromHsl, rgb, hsl: rgbToHsl(rgb) };
  }

  const parsedRgb = parseRgb(trimmed);
  if (parsedRgb) {
    const hexFromRgb = rgbToHex(parsedRgb);
    return { hex: hexFromRgb, rgb: parsedRgb, hsl: rgbToHsl(parsedRgb) };
  }

  return null;
}

function defaultRandom(): number {
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const buffer = new Uint32Array(1);
    cryptoObj.getRandomValues(buffer);
    return buffer[0] / 4294967296;
  }
  return Math.random();
}

/** Random opaque colour as #RRGGBB, using crypto randomness when available. */
export function randomHex(rand: () => number = defaultRandom): string {
  const channel = () => {
    const value = rand();
    const safe = Number.isFinite(value) ? Math.min(Math.max(value, 0), 0.999999999) : 0;
    return Math.floor(safe * 256);
  };
  return rgbToHex({ r: channel(), g: channel(), b: channel() });
}

export type WcagLevel = 'AAA' | 'AA' | 'AA Large' | 'Fail';

/** WCAG 2 contrast grade for normal and large text: AAA ≥ 7, AA ≥ 4.5, AA Large ≥ 3. */
export function wcagLevel(ratio: number): WcagLevel {
  if (!Number.isFinite(ratio)) return 'Fail';
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3) return 'AA Large';
  return 'Fail';
}

export interface ContrastReport {
  /** Contrast ratio between the colour and pure white (1–21, two decimals). */
  againstWhite: number;
  /** Contrast ratio between the colour and pure black (1–21, two decimals). */
  againstBlack: number;
  /** Text colour (#FFFFFF or #0F172A) that contrasts more strongly on this background. */
  readableText: '#0F172A' | '#FFFFFF';
  /** WCAG grade for white text placed on this colour. */
  levelOnWhite: WcagLevel;
  /** WCAG grade for black text placed on this colour. */
  levelOnBlack: WcagLevel;
}

export function contrastReport(hex: string): ContrastReport | null {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const round = (n: number) => Math.round(n * 100) / 100;
  const againstWhite = contrastRatio(rgb, { r: 255, g: 255, b: 255 });
  const againstBlack = contrastRatio(rgb, { r: 0, g: 0, b: 0 });
  return {
    againstWhite: round(againstWhite),
    againstBlack: round(againstBlack),
    readableText: readableTextColor(rgb),
    levelOnWhite: wcagLevel(againstWhite),
    levelOnBlack: wcagLevel(againstBlack),
  };
}

/** Convenience formatter for the three equivalent CSS notations of a colour. */
export function formatColorTriplet(parsed: ParsedColor): { hex: string; cssRgb: string; cssHsl: string } {
  return { hex: parsed.hex, cssRgb: formatRgb(parsed.rgb), cssHsl: formatHsl(parsed.hsl) };
}
