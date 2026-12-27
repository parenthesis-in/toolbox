/** Pure helpers for the QR Code Generator. No DOM, no React. */
import { contrastRatio, hexToRgb, normalizeHex, relativeLuminance } from '@/lib/color';

export type QrErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

/** Byte-mode capacity of a version-40 QR symbol (the largest size) per level. */
export const QR_BYTE_CAPACITIES: Record<QrErrorCorrectionLevel, number> = {
  L: 2953,
  M: 2331,
  Q: 1663,
  H: 1273,
};

/** UI options for the error correction segmented control. */
export const QR_LEVEL_OPTIONS: Array<{ value: QrErrorCorrectionLevel; label: string }> = [
  { value: 'L', label: 'L' },
  { value: 'M', label: 'M' },
  { value: 'Q', label: 'Q' },
  { value: 'H', label: 'H' },
];

/** Approximate share of damaged modules each level can recover (informational). */
export const QR_RECOVERY_PERCENT: Record<QrErrorCorrectionLevel, string> = {
  L: '7%',
  M: '15%',
  Q: '25%',
  H: '30%',
};

export const QR_DEFAULT_TEXT = 'https://toolbox.example';
export const QR_DEFAULT_FOREGROUND = '#000000';
export const QR_DEFAULT_BACKGROUND = '#FFFFFF';

export function qrByteCapacity(level: QrErrorCorrectionLevel): number {
  return QR_BYTE_CAPACITIES[level];
}

/** UTF-8 byte length, which is what a QR byte-mode segment actually stores. */
export function utf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

export interface QrInputValidation {
  ok: boolean;
  bytes: number;
  capacity: number;
  /** Bytes still available before the byte-mode ceiling is reached. */
  remaining: number;
  error: string | null;
}

/**
 * Cheap pre-flight check before invoking the encoder. The capacities are
 * conservative byte-mode limits, so anything that passes always fits.
 */
export function validateQrInput(text: string, level: QrErrorCorrectionLevel): QrInputValidation {
  const capacity = qrByteCapacity(level);
  const bytes = utf8ByteLength(text);
  const remaining = Math.max(0, capacity - bytes);

  if (!text.trim()) {
    return { ok: false, bytes, capacity, remaining, error: 'Enter a link or some text to encode.' };
  }
  if (bytes > capacity) {
    return {
      ok: false,
      bytes,
      capacity,
      remaining,
      error:
        `This text needs ${bytes.toLocaleString('en-US')} bytes, but level ${level} holds at most ` +
        `${capacity.toLocaleString('en-US')} bytes. Remove ${(bytes - capacity).toLocaleString('en-US')} bytes ` +
        'or choose a lower error correction level.',
    };
  }
  return { ok: true, bytes, capacity, remaining, error: null };
}

/** File name for the downloaded PNG, derived from the content when possible. */
export function qrDownloadFilename(text: string): string {
  let source = text.trim();
  try {
    const url = new URL(source);
    if (url.hostname) source = url.hostname;
  } catch {
    /* not a URL — slugify the raw text instead */
  }
  const slug = source
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '');
  return slug ? `qr-${slug}.png` : 'qr-code.png';
}

/** Normalise any accepted hex colour (#RGB / #RRGGBB) to "#RRGGBB", or use the fallback. */
export function normalizeQrColor(value: string, fallback: string): string {
  return normalizeHex(value) ?? normalizeHex(fallback) ?? '#000000';
}

/** WCAG contrast ratio between the two rendered colours, or null if either is not a hex colour. */
export function qrContrastRatio(foreground: string, background: string): number | null {
  const fg = hexToRgb(normalizeQrColor(foreground, QR_DEFAULT_FOREGROUND));
  const bg = hexToRgb(normalizeQrColor(background, QR_DEFAULT_BACKGROUND));
  if (!fg || !bg) return null;
  return contrastRatio(fg, bg);
}

/**
 * Human warning when a colour pair is likely to scan badly.
 * Identical colours, low contrast, and inverted (light-on-dark) pairs are flagged.
 */
export function qrReadabilityWarning(foreground: string, background: string): string | null {
  const fgHex = normalizeQrColor(foreground, QR_DEFAULT_FOREGROUND);
  const bgHex = normalizeQrColor(background, QR_DEFAULT_BACKGROUND);
  const fg = hexToRgb(fgHex);
  const bg = hexToRgb(bgHex);
  if (!fg || !bg) return null;

  if (fgHex === bgHex) {
    return 'Foreground and background are the same colour, so the code would be invisible.';
  }
  const ratio = contrastRatio(fg, bg);
  if (ratio < 3) {
    return (
      `Contrast is only ${ratio.toFixed(1)}:1. Scanners read QR codes reliably with dark modules on a light ` +
      'background and a contrast ratio of at least 4.5:1.'
    );
  }
  if (relativeLuminance(fg) > relativeLuminance(bg)) {
    return (
      'The foreground is lighter than the background, which creates an inverted code. ' +
      'Many phone cameras cannot read inverted QR codes, so swap the colours if scanning fails.'
    );
  }
  return null;
}
