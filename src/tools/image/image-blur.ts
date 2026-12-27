/** Pure radius, format, filename and size helpers for the Blur Image tool (no DOM, no React). */

export const MIN_BLUR_RADIUS = 0;
export const MAX_BLUR_RADIUS = 40;
export const DEFAULT_BLUR_RADIUS = 8;
export const MIN_BLUR_QUALITY = 0.5;
export const MAX_BLUR_QUALITY = 0.95;

export type BlurFormat = 'png' | 'jpeg' | 'webp';

export interface BlurFormatMeta {
  value: BlurFormat;
  label: string;
  mime: 'image/png' | 'image/jpeg' | 'image/webp';
  extension: 'png' | 'jpg' | 'webp';
  lossy: boolean;
}

export const BLUR_FORMATS: ReadonlyArray<BlurFormatMeta> = [
  { value: 'png', label: 'PNG', mime: 'image/png', extension: 'png', lossy: false },
  { value: 'jpeg', label: 'JPEG', mime: 'image/jpeg', extension: 'jpg', lossy: true },
  { value: 'webp', label: 'WebP', mime: 'image/webp', extension: 'webp', lossy: true },
];

const MIME_TO_FORMAT: Record<string, BlurFormat> = {
  'image/png': 'png',
  'image/jpeg': 'jpeg',
  'image/jpg': 'jpeg',
  'image/webp': 'webp',
};

/** Detect a supported PNG/JPEG/WebP source type; returns null for anything else. */
export function blurFormatFromMime(mime: string): BlurFormat | null {
  return MIME_TO_FORMAT[mime.trim().toLowerCase()] ?? null;
}

/** Metadata (label, MIME type, extension, lossy flag) for an output format. */
export function blurFormatMeta(format: BlurFormat): BlurFormatMeta {
  return BLUR_FORMATS.find((item) => item.value === format) ?? BLUR_FORMATS[0];
}

/** Round to a whole pixel and keep the blur radius inside 0–40 px. Non-finite input becomes 0. */
export function clampBlurRadius(px: number): number {
  if (typeof px !== 'number' || !Number.isFinite(px)) return MIN_BLUR_RADIUS;
  const rounded = Math.round(px);
  return Math.min(MAX_BLUR_RADIUS, Math.max(MIN_BLUR_RADIUS, rounded));
}

/** CSS canvas filter string for a radius, e.g. 8 → "blur(8px)". */
export function blurFilterValue(px: number): string {
  return `blur(${clampBlurRadius(px)}px)`;
}

function stripExtension(name: string): string {
  const trimmed = name.trim();
  const dot = trimmed.lastIndexOf('.');
  const base = dot > 0 ? trimmed.slice(0, dot) : dot === 0 ? '' : trimmed;
  return base.trim() || 'image';
}

/** "photo.JPG" + "image/jpeg" → "photo-blurred.jpg". Unknown MIME types fall back to PNG. */
export function blurOutputName(name: string, mime: string): string {
  const format = blurFormatFromMime(mime) ?? 'png';
  const meta = blurFormatMeta(format);
  return `${stripExtension(name)}-blurred.${meta.extension}`;
}

export interface SizeDelta {
  /** Output bytes minus source bytes (negative when the output is smaller). */
  bytes: number;
  /** Absolute percentage change relative to the source, rounded to one decimal place. */
  percent: number;
  direction: 'smaller' | 'larger' | 'same';
}

/** Compare the blurred output size with the original file size. */
export function blurSizeDelta(originalBytes: number, outputBytes: number): SizeDelta {
  if (!Number.isFinite(originalBytes) || originalBytes <= 0 || !Number.isFinite(outputBytes)) {
    return { bytes: 0, percent: 0, direction: 'same' };
  }
  const bytes = outputBytes - originalBytes;
  const percent = Math.round((Math.abs(bytes) / originalBytes) * 1000) / 10;
  const direction = bytes < 0 ? 'smaller' : bytes > 0 ? 'larger' : 'same';
  return { bytes, percent, direction };
}
