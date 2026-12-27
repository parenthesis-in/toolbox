/** Pure dimension, format and filename helpers for the Image Resizer tool. */

export const MIN_DIMENSION = 1;
export const MAX_DIMENSION = 10000;
export const SCALE_PRESETS = [25, 50, 75, 100] as const;

export type OutputFormat = 'png' | 'jpeg' | 'webp';
export type OutputMime = 'image/png' | 'image/jpeg' | 'image/webp';

interface FormatMeta {
  label: string;
  mime: OutputMime;
  extension: string;
  lossy: boolean;
}

const FORMAT_META: Record<OutputFormat, FormatMeta> = {
  png: { label: 'PNG', mime: 'image/png', extension: 'png', lossy: false },
  jpeg: { label: 'JPEG', mime: 'image/jpeg', extension: 'jpg', lossy: true },
  webp: { label: 'WebP', mime: 'image/webp', extension: 'webp', lossy: true },
};

export const OUTPUT_FORMATS: ReadonlyArray<{ value: OutputFormat } & FormatMeta> = (
  Object.keys(FORMAT_META) as OutputFormat[]
).map((value) => ({ value, ...FORMAT_META[value] }));

export function outputMimeForFormat(format: OutputFormat): OutputMime {
  return FORMAT_META[format].mime;
}

export function isLossyFormat(format: OutputFormat): boolean {
  return FORMAT_META[format].lossy;
}

/** Detect a supported source image and return the output format that matches it. */
export function formatFromSourceMime(mime: string): OutputFormat | null {
  const normalized = mime.trim().toLowerCase();
  if (normalized === 'image/png') return 'png';
  if (normalized === 'image/jpeg' || normalized === 'image/jpg') return 'jpeg';
  if (normalized === 'image/webp') return 'webp';
  return null;
}

/** Round to a whole pixel and keep the value within 1–10000 px. */
export function clampDimension(value: number): number {
  if (!Number.isFinite(value)) return MIN_DIMENSION;
  return Math.min(MAX_DIMENSION, Math.max(MIN_DIMENSION, Math.round(value)));
}

export interface Dimensions {
  width: number;
  height: number;
}

export interface FitOptions {
  width?: number;
  height?: number;
  lockAspect: boolean;
}

/**
 * Work out output dimensions from optional width/height targets.
 * With lockAspect: one side follows the other; if both are given the image is
 * fitted inside the box without distortion. Without it, each side is taken
 * independently. Results are rounded and clamped to 1–10000 px.
 */
export function fitDimensions(originalWidth: number, originalHeight: number, options: FitOptions): Dimensions {
  const origW = clampDimension(originalWidth);
  const origH = clampDimension(originalHeight);
  const hasW = options.width !== undefined && Number.isFinite(options.width);
  const hasH = options.height !== undefined && Number.isFinite(options.height);

  if (!options.lockAspect) {
    return {
      width: hasW ? clampDimension(options.width as number) : origW,
      height: hasH ? clampDimension(options.height as number) : origH,
    };
  }
  if (hasW && hasH) {
    const scale = Math.min(clampDimension(options.width as number) / origW, clampDimension(options.height as number) / origH);
    return { width: clampDimension(origW * scale), height: clampDimension(origH * scale) };
  }
  if (hasW) {
    const width = clampDimension(options.width as number);
    return { width, height: clampDimension((width * origH) / origW) };
  }
  if (hasH) {
    const height = clampDimension(options.height as number);
    return { width: clampDimension((height * origW) / origH), height };
  }
  return { width: origW, height: origH };
}

/** Scale both sides by a percentage (25, 50, 75, 100…), clamped to 1–10000 px. */
export function scaleDimensions(width: number, height: number, percent: number): Dimensions {
  const factor = Number.isFinite(percent) ? Math.max(0, percent) / 100 : 1;
  return {
    width: clampDimension(width * factor),
    height: clampDimension(height * factor),
  };
}

/** Parse a width/height text field: whole pixels from 1 to 10000, otherwise null. */
export function parseDimensionInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  if (value < MIN_DIMENSION || value > MAX_DIMENSION) return null;
  return value;
}

/** "photo.JPG" + "webp" → "photo-resized.webp". */
export function resizedFileName(name: string, format: OutputFormat): string {
  const trimmed = name.trim();
  const dot = trimmed.lastIndexOf('.');
  const base = dot > 0 ? trimmed.slice(0, dot) : dot === 0 ? '' : trimmed;
  const stem = base.trim() || 'image';
  return `${stem}-resized.${FORMAT_META[format].extension}`;
}
