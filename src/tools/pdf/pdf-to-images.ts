/** Pure helpers for the PDF to Images Converter tool (no DOM, React, pdf.js or pdf-lib imports). */

export type ImageFormat = 'png' | 'jpeg' | 'webp';

/** Hard cap on how many pages one run may render. */
export const MAX_RENDER_PAGES = 50;

/** PDF user-space units are 72 per inch, so scale = DPI / 72. */
export const BASE_DPI = 72;

/** Guard rails so a poster-sized page at 300 DPI cannot exhaust browser canvas memory. */
export const MAX_CANVAS_SIDE = 12000;
export const MAX_CANVAS_PIXELS = 40_000_000;

const MIME_BY_FORMAT: Record<ImageFormat, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

const EXTENSION_BY_MIME: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
};

/**
 * Convert a print resolution in dots per inch into a pdf.js viewport scale.
 * 72 DPI maps to 1×, 150 DPI to 2.083× and 300 DPI to 4.167×.
 */
export function dpiToScale(dpi: number): number {
  if (!Number.isFinite(dpi) || dpi <= 0) return 1;
  return dpi / BASE_DPI;
}

/** Short label for a DPI preset, e.g. 72 → "1×", 150 → "2.08×", 300 → "4.17×". */
export function dpiToScaleLabel(dpi: number): string {
  const rounded = Math.round(dpiToScale(dpi) * 100) / 100;
  return `${rounded}×`;
}

/** MIME type used when encoding canvas output for a chosen image format. */
export function outputMime(format: ImageFormat): string {
  return MIME_BY_FORMAT[format];
}

/**
 * Clamp a viewport scale so the rendered canvas stays inside conservative browser limits.
 * Returns the requested scale when it already fits.
 */
export function fitScaleToCanvas(pageWidthPt: number, pageHeightPt: number, scale: number): number {
  const safeScale = Number.isFinite(scale) && scale > 0 ? scale : 1;
  if (!Number.isFinite(pageWidthPt) || !Number.isFinite(pageHeightPt) || pageWidthPt <= 0 || pageHeightPt <= 0) {
    return safeScale;
  }
  const sideLimit = MAX_CANVAS_SIDE / Math.max(pageWidthPt, pageHeightPt);
  const areaLimit = Math.sqrt(MAX_CANVAS_PIXELS / (pageWidthPt * pageHeightPt));
  return Math.min(safeScale, sideLimit, areaLimit);
}

/** File name without its trailing ".pdf" (case-insensitive), falling back to "document". */
function pdfBaseName(originalName: string): string {
  const withoutExtension = originalName
    .trim()
    .replace(/\.pdf$/i, '')
    .replace(/[.\s]+$/g, '')
    .trim();
  return withoutExtension || 'document';
}

function extensionForMime(mime: string): string {
  return EXTENSION_BY_MIME[mime.trim().toLowerCase()] ?? 'png';
}

function pageLabel(pageNumber: number): string {
  const safe = Number.isFinite(pageNumber) && pageNumber >= 1 ? Math.floor(pageNumber) : 1;
  return String(safe).padStart(2, '0');
}

/**
 * Download name for one rendered page, e.g.
 * ("Annual Report.pdf", 3, "image/png") → "Annual Report-page-03.png".
 */
export function imageNameForPage(originalName: string, pageNumber: number, mime: string): string {
  return `${pdfBaseName(originalName)}-page-${pageLabel(pageNumber)}.${extensionForMime(mime)}`;
}

/** Name of the ZIP archive holding every rendered page, e.g. "report.pdf" → "report-images.zip". */
export function zipNameFor(originalName: string): string {
  return `${pdfBaseName(originalName)}-images.zip`;
}

export interface CappedSelection {
  /** Pages kept for rendering, in the order requested, without duplicates. */
  pages: number[];
  /** How many requested pages were left out because of the cap. */
  dropped: number;
}

/**
 * Keep at most `max` pages from a parsed selection (first occurrences win, order preserved).
 * `dropped` reports how many pages were trimmed so the UI can explain the cap.
 */
export function capPageSelection(pages: readonly number[], max: number): CappedSelection {
  const limit = Number.isFinite(max) ? Math.max(0, Math.floor(max)) : 0;
  const unique: number[] = [];
  const seen = new Set<number>();
  for (const page of pages) {
    if (!seen.has(page)) {
      seen.add(page);
      unique.push(page);
    }
  }
  const kept = unique.slice(0, limit);
  return { pages: kept, dropped: unique.length - kept.length };
}
