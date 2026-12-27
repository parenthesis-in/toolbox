/** Pure helpers for the Image Compressor tool (no DOM, no React). */

export const ALLOWED_COMPRESSION_MIMES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export type CompressionMime = (typeof ALLOWED_COMPRESSION_MIMES)[number];

export const MIN_QUALITY = 0.3;
export const MAX_QUALITY = 0.95;
export const MIN_DIMENSION = 1;
export const MAX_DIMENSION = 10000;

const EXTENSION_BY_MIME: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'image/bmp': 'bmp',
  'image/avif': 'avif',
};

/** Map a MIME type to a file extension, falling back to "img" for unknown types. */
export function mimeToExtension(mime: string): string {
  return EXTENSION_BY_MIME[mime.trim().toLowerCase()] ?? 'img';
}

/** Normalise a dropped file's MIME type, accepting the legacy image/jpg alias. */
export function normalizeCompressionMime(mime: string): CompressionMime | null {
  const normalized = mime.trim().toLowerCase();
  if (normalized === 'image/jpg') return 'image/jpeg';
  if (normalized === 'image/png' || normalized === 'image/jpeg' || normalized === 'image/webp') {
    return normalized;
  }
  return null;
}

/** "photo.PNG" + "image/jpeg" → "photo-compressed.jpg". */
export function compressedFileName(name: string, mime: string): string {
  const trimmed = name.trim();
  const dot = trimmed.lastIndexOf('.');
  const base = dot > 0 ? trimmed.slice(0, dot) : dot === 0 ? '' : trimmed;
  const stem = base.trim() || 'image';
  return `${stem}-compressed.${mimeToExtension(mime)}`;
}

export interface CompressionSavings {
  originalBytes: number;
  compressedBytes: number;
  /** Bytes removed by compression; negative when the output grew. */
  savedBytes: number;
  /** Percentage saved, rounded to one decimal; negative when the output grew. */
  percent: number;
  /** True when the recompressed copy is strictly larger than the original. */
  isLarger: boolean;
  /** True when the original is the smaller (or equal) file and should be kept. */
  keepOriginal: boolean;
}

export function compressionSavings(originalBytes: number, compressedBytes: number): CompressionSavings {
  const original = Math.max(0, Math.round(Number.isFinite(originalBytes) ? originalBytes : 0));
  const compressed = Math.max(0, Math.round(Number.isFinite(compressedBytes) ? compressedBytes : 0));
  const savedBytes = original - compressed;
  const percent = original > 0 ? Math.round((savedBytes / original) * 1000) / 10 : 0;
  return {
    originalBytes: original,
    compressedBytes: compressed,
    savedBytes,
    percent,
    isLarger: original > 0 && compressed > original,
    keepOriginal: original > 0 && compressed >= original,
  };
}

export type DimensionParse = { ok: true; value: number | undefined } | { ok: false; error: string };

/** Parse the optional "max width or height" field. Empty input means "keep original size". */
export function parseMaxDimension(raw: string): DimensionParse {
  const trimmed = raw.trim();
  if (trimmed === '') return { ok: true, value: undefined };
  if (!/^\d+$/.test(trimmed)) {
    return { ok: false, error: 'Enter a whole number of pixels, or leave the field empty to keep the original size.' };
  }
  const value = Number(trimmed);
  if (value < MIN_DIMENSION || value > MAX_DIMENSION) {
    return { ok: false, error: `Use a value between ${MIN_DIMENSION} and ${MAX_DIMENSION} px, or leave the field empty.` };
  }
  return { ok: true, value };
}
