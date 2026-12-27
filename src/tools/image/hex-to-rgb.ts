/** Pure hex → RGB/HSL conversion for the HEX to RGB Converter tool. */
import { formatHsl, formatRgb, hexToRgb, normalizeHex, rgbToHsl, type HSL, type RGB } from '@/lib/color';

export interface HexConversion {
  ok: true;
  /** Uppercase #RRGGBB. */
  hex: string;
  rgb: RGB;
  hsl: HSL;
  /** CSS rgb() notation, e.g. "rgb(79, 70, 229)". */
  cssRgb: string;
  /** CSS hsl() notation, e.g. "hsl(243, 75%, 59%)". */
  cssHsl: string;
}

export interface HexConversionError {
  ok: false;
  error: string;
}

export type HexConversionResult = HexConversion | HexConversionError;

export const HEX_EMPTY_ERROR = 'Type a hex colour such as #4F46E5 or #ABC to see its RGB and HSL values.';
export const HEX_INVALID_HINT = 'Use 3 or 6 hex digits (0–9 and A–F), with or without a leading #.';

/**
 * Convert a 3- or 6-digit hex colour (with or without "#") into HEX, RGB and HSL.
 * Invalid or empty input returns a helpful error message instead of throwing.
 */
export function convertHex(value: string): HexConversionResult {
  const trimmed = value.trim();
  if (!trimmed) return { ok: false, error: HEX_EMPTY_ERROR };

  const hex = normalizeHex(trimmed);
  const rgb = hex ? hexToRgb(hex) : null;
  if (!hex || !rgb) {
    const shown = trimmed.length > 24 ? `${trimmed.slice(0, 21)}…` : trimmed;
    return { ok: false, error: `“${shown}” is not a valid hex colour. ${HEX_INVALID_HINT}` };
  }

  const hsl = rgbToHsl(rgb);
  return {
    ok: true,
    hex,
    rgb,
    hsl,
    cssRgb: formatRgb(rgb),
    cssHsl: formatHsl(hsl),
  };
}
