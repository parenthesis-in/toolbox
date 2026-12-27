/** Pure format, MIME and filename helpers for the Image Format Converter tool. */

export type ImageFormat = 'png' | 'jpeg' | 'webp';
export type ImageMime = 'image/png' | 'image/jpeg' | 'image/webp';

interface FormatMeta {
  label: string;
  mime: ImageMime;
  extension: string;
  lossy: boolean;
}

const FORMAT_META: Record<ImageFormat, FormatMeta> = {
  png: { label: 'PNG', mime: 'image/png', extension: 'png', lossy: false },
  jpeg: { label: 'JPEG', mime: 'image/jpeg', extension: 'jpg', lossy: true },
  webp: { label: 'WebP', mime: 'image/webp', extension: 'webp', lossy: true },
};

export const IMAGE_FORMATS: ReadonlyArray<{ value: ImageFormat } & FormatMeta> = (
  Object.keys(FORMAT_META) as ImageFormat[]
).map((value) => ({ value, ...FORMAT_META[value] }));

const EXTENSION_BY_MIME: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'image/bmp': 'bmp',
  'image/avif': 'avif',
  'image/tiff': 'tiff',
  'image/x-icon': 'ico',
  'image/vnd.microsoft.icon': 'ico',
};

/** Target format identifier → MIME type. */
export function mimeFromFormat(format: ImageFormat): ImageMime {
  return FORMAT_META[format].mime;
}

/** MIME type → lowercase file extension (without the dot); unknown types become "bin". */
export function extensionForMime(mime: string): string {
  return EXTENSION_BY_MIME[mime.trim().toLowerCase()] ?? 'bin';
}

/** Accept only the three source types this converter can decode, normalising image/jpg. */
export function normalizeSourceMime(mime: string): ImageMime | null {
  const normalized = mime.trim().toLowerCase();
  if (normalized === 'image/jpg') return 'image/jpeg';
  if (normalized === 'image/png' || normalized === 'image/jpeg' || normalized === 'image/webp') {
    return normalized;
  }
  return null;
}

export interface ConversionTarget {
  sourceMime: string;
  format: ImageFormat;
  label: string;
  mime: ImageMime;
  extension: string;
  lossy: boolean;
  sameAsSource: boolean;
}

/** Resolve everything the canvas exporter needs for a chosen target format. */
export function convertTargetFormat(currentMime: string, target: ImageFormat): ConversionTarget {
  const raw = currentMime.trim().toLowerCase();
  const sourceMime = raw === 'image/jpg' ? 'image/jpeg' : raw;
  const meta = FORMAT_META[target];
  return {
    sourceMime,
    format: target,
    label: meta.label,
    mime: meta.mime,
    extension: meta.extension,
    lossy: meta.lossy,
    sameAsSource: sourceMime === meta.mime,
  };
}

/** Replace the original extension with the one that matches the output MIME type. */
export function outputFilenameForFormat(originalName: string, mime: string): string {
  const trimmed = originalName.trim();
  const dot = trimmed.lastIndexOf('.');
  const base = dot > 0 ? trimmed.slice(0, dot) : dot === 0 ? '' : trimmed;
  const stem = base.trim() || 'image';
  return `${stem}.${extensionForMime(mime)}`;
}
