/** Pure rotation maths, format and filename helpers for the Rotate Image tool (no DOM, no React). */

export const MIN_ROTATE_ANGLE = 0;
export const MAX_ROTATE_ANGLE = 360;
/** Quick-rotation buttons: anticlockwise 90°, clockwise 90° and a half turn. */
export const QUICK_ROTATIONS = [-90, 90, 180] as const;
export const MIN_ROTATE_QUALITY = 0.5;
export const MAX_ROTATE_QUALITY = 0.95;

export type RotateFormat = 'png' | 'jpeg' | 'webp';

export interface RotateFormatMeta {
  value: RotateFormat;
  label: string;
  mime: 'image/png' | 'image/jpeg' | 'image/webp';
  extension: 'png' | 'jpg' | 'webp';
  lossy: boolean;
}

export const ROTATE_FORMATS: ReadonlyArray<RotateFormatMeta> = [
  { value: 'png', label: 'PNG', mime: 'image/png', extension: 'png', lossy: false },
  { value: 'jpeg', label: 'JPEG', mime: 'image/jpeg', extension: 'jpg', lossy: true },
  { value: 'webp', label: 'WebP', mime: 'image/webp', extension: 'webp', lossy: true },
];

const MIME_TO_FORMAT: Record<string, RotateFormat> = {
  'image/png': 'png',
  'image/jpeg': 'jpeg',
  'image/jpg': 'jpeg',
  'image/webp': 'webp',
};

/** Detect a supported PNG/JPEG/WebP source type; returns null for anything else. */
export function rotateFormatFromMime(mime: string): RotateFormat | null {
  return MIME_TO_FORMAT[mime.trim().toLowerCase()] ?? null;
}

/** Metadata (label, MIME type, extension, lossy flag) for an output format. */
export function rotateFormatMeta(format: RotateFormat): RotateFormatMeta {
  return ROTATE_FORMATS.find((item) => item.value === format) ?? ROTATE_FORMATS[0];
}

/**
 * Wrap an angle into the half-open range [0, 360). Negative angles turn
 * anticlockwise (so −90 becomes 270) and 360 collapses to 0. Non-finite input becomes 0.
 */
export function normalizeAngle(deg: number): number {
  if (typeof deg !== 'number' || !Number.isFinite(deg)) return 0;
  const wrapped = ((deg % 360) + 360) % 360;
  const rounded = Math.round(wrapped * 1000) / 1000;
  return rounded >= 360 ? 0 : rounded;
}

/** Add a quick-turn delta (for example −90 or 90) to the current angle and wrap the result. */
export function totalRotation(currentDeg: number, deltaDeg: number): number {
  const current = normalizeAngle(currentDeg);
  const delta = typeof deltaDeg === 'number' && Number.isFinite(deltaDeg) ? deltaDeg : 0;
  const sum = current + delta;
  return normalizeAngle(sum);
}

export interface RotatedDimensions {
  width: number;
  height: number;
}

function toWholePixels(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.round(value));
}

/**
 * Bounding box of the source rectangle after rotation, rounded to whole pixels.
 * Multiples of 90° swap or keep the sides exactly; any other angle uses
 * W = |w·cos θ| + |h·sin θ| and H = |w·sin θ| + |h·cos θ|.
 */
export function rotateDimensions(width: number, height: number, angleDeg: number): RotatedDimensions {
  const w = toWholePixels(width);
  const h = toWholePixels(height);
  const angle = normalizeAngle(angleDeg);
  if (angle === 0 || angle === 180) return { width: w, height: h };
  if (angle === 90 || angle === 270) return { width: h, height: w };
  const radians = (angle * Math.PI) / 180;
  const cos = Math.abs(Math.cos(radians));
  const sin = Math.abs(Math.sin(radians));
  return {
    width: Math.max(1, Math.round(w * cos + h * sin)),
    height: Math.max(1, Math.round(w * sin + h * cos)),
  };
}

/** "photo.JPG" + "image/jpeg" → "photo-rotated.jpg". Unknown MIME types fall back to PNG. */
export function rotatedOutputName(name: string, mime: string): string {
  const trimmed = name.trim();
  const dot = trimmed.lastIndexOf('.');
  const base = dot > 0 ? trimmed.slice(0, dot) : dot === 0 ? '' : trimmed;
  const stem = base.trim() || 'image';
  const format = rotateFormatFromMime(mime) ?? 'png';
  const meta = rotateFormatMeta(format);
  return `${stem}-rotated.${meta.extension}`;
}
