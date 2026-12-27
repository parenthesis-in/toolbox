/** Pure helpers for the Images to PDF Converter tool (no DOM, React or pdf-lib imports). */

/** A4 in PostScript points at 72 pt per inch (210 × 297 mm). */
export const A4_PORTRAIT = { width: 595.28, height: 841.89 } as const;

export const MAX_IMAGES = 50;
export const MIN_MARGIN_PT = 0;
export const MAX_MARGIN_PT = 96;
export const DEFAULT_MARGIN_PT = 36;

export type ImagePageMode = 'fit' | 'a4';

export interface ImagePageInput {
  /** Image width in pixels (also treated as points in "fit" mode). */
  imageWidth: number;
  /** Image height in pixels (also treated as points in "fit" mode). */
  imageHeight: number;
  /** "fit": page matches the image box exactly. "a4": A4 page with margins. */
  mode: ImagePageMode;
  /** Margin in points, used only in "a4" mode. */
  margin: number;
}

export interface ImagePagePlan {
  pageWidth: number;
  pageHeight: number;
  drawX: number;
  drawY: number;
  drawWidth: number;
  drawHeight: number;
}

export type SupportedImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

const EXTENSION_MIME: Record<string, SupportedImageMime> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/**
 * Work out the PDF page box and where the image sits on it.
 *
 * - "fit": the page is exactly the image's pixel box (1 px = 1 pt) and the image fills it.
 * - "a4": the page is A4 portrait, or landscape when the image is wider than tall. The image
 *   is scaled to fit inside the margins without cropping or stretching and centred on the page.
 */
export function planImagePage({ imageWidth, imageHeight, mode, margin }: ImagePageInput): ImagePagePlan {
  if (
    !Number.isFinite(imageWidth) ||
    !Number.isFinite(imageHeight) ||
    imageWidth <= 0 ||
    imageHeight <= 0
  ) {
    throw new RangeError('Image dimensions must be positive numbers.');
  }

  if (mode === 'fit') {
    return {
      pageWidth: imageWidth,
      pageHeight: imageHeight,
      drawX: 0,
      drawY: 0,
      drawWidth: imageWidth,
      drawHeight: imageHeight,
    };
  }

  const landscape = imageWidth > imageHeight;
  const pageWidth = landscape ? A4_PORTRAIT.height : A4_PORTRAIT.width;
  const pageHeight = landscape ? A4_PORTRAIT.width : A4_PORTRAIT.height;

  const shortestSide = Math.min(pageWidth, pageHeight);
  const rawMargin = Number.isFinite(margin) ? margin : 0;
  // Never let margins collapse the printable area to nothing.
  const safeMargin = Math.min(Math.max(rawMargin, MIN_MARGIN_PT), shortestSide / 2 - 1);

  const innerWidth = pageWidth - 2 * safeMargin;
  const innerHeight = pageHeight - 2 * safeMargin;
  const scale = Math.min(innerWidth / imageWidth, innerHeight / imageHeight);

  const drawWidth = round3(imageWidth * scale);
  const drawHeight = round3(imageHeight * scale);
  const drawX = round3((pageWidth - drawWidth) / 2);
  const drawY = round3((pageHeight - drawHeight) / 2);

  return { pageWidth, pageHeight, drawX, drawY, drawWidth, drawHeight };
}

/** Convert points to millimetres (1 pt = 25.4 / 72 mm), rounded to one decimal for display. */
export function pointsToMillimetres(points: number): number {
  if (!Number.isFinite(points)) return 0;
  return Math.round(((points * 25.4) / 72) * 10) / 10;
}

/** Download name for the generated PDF. Every export uses one predictable name. */
export function suggestedPdfName(_count: number): string {
  return 'images.pdf';
}

/**
 * Return a new array with the item at `from` moved to `to`. Out-of-range or non-integer
 * indices return a shallow copy of the original order.
 */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const next = items.slice();
  if (!Number.isInteger(from) || !Number.isInteger(to)) return next;
  if (from < 0 || from >= next.length || to < 0 || to >= next.length || from === to) return next;
  const moved = next.splice(from, 1)[0] as T;
  next.splice(to, 0, moved);
  return next;
}

/**
 * Normalise a picked file's type to one of the supported image MIME types.
 * Falls back to the file extension when the browser reports no usable MIME type.
 */
export function normalizeImageMime(type: string, name = ''): SupportedImageMime | null {
  const mime = type.trim().toLowerCase();
  if (mime === 'image/jpeg' || mime === 'image/jpg' || mime === 'image/pjpeg') return 'image/jpeg';
  if (mime === 'image/png') return 'image/png';
  if (mime === 'image/webp') return 'image/webp';
  if (mime && mime !== 'application/octet-stream') return null;

  const extension = /\.([a-z0-9]+)$/i.exec(name.trim())?.[1]?.toLowerCase() ?? '';
  return EXTENSION_MIME[extension] ?? null;
}

/** Duplicate guard for the image list: same file name and same byte size. */
export function isDuplicateImage(
  existing: readonly { name: string; size: number }[],
  candidate: { name: string; size: number },
): boolean {
  return existing.some((item) => item.name === candidate.name && item.size === candidate.size);
}
