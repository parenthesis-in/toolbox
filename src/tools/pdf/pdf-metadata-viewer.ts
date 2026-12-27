/** Pure helpers for the PDF Metadata Viewer tool (no DOM, React or pdf-lib imports). */

/* ------------------------------------------------------------------ */
/* Header version                                                      */
/* ------------------------------------------------------------------ */

/** The PDF specification allows the %PDF- header anywhere in the first 1024 bytes. */
export const PDF_HEADER_SCAN_BYTES = 1024;

/**
 * Read the PDF version from the "%PDF-1.x" / "%PDF-2.0" header near the start of the file.
 * Returns the version digits (e.g. "1.7", "2.0") or null when no header is found.
 */
export function pdfHeaderVersion(bytes: Uint8Array): string | null {
  if (!bytes || bytes.length === 0) return null;
  const limit = Math.min(bytes.length, PDF_HEADER_SCAN_BYTES);
  let head = '';
  for (let index = 0; index < limit; index += 1) {
    head += String.fromCharCode(bytes[index]);
  }
  const match = /%PDF-(\d\.\d)/.exec(head);
  return match ? match[1] : null;
}

/* ------------------------------------------------------------------ */
/* Page sizes                                                          */
/* ------------------------------------------------------------------ */

export interface PageSize {
  width: number;
  height: number;
}

export type PageOrientation = 'portrait' | 'landscape' | 'square';
export type StandardPageName = 'A4' | 'Letter' | 'Legal';

export interface StandardPageSize {
  name: StandardPageName;
  /** Portrait width in PDF points. */
  widthPt: number;
  /** Portrait height in PDF points. */
  heightPt: number;
  /** Shorthand in millimetres, e.g. "210 × 297 mm". */
  millimetres: string;
}

/** Portrait dimensions in points (72 pt = 1 inch). */
export const STANDARD_PAGE_SIZES: readonly StandardPageSize[] = [
  { name: 'A4', widthPt: 595.28, heightPt: 841.89, millimetres: '210 × 297 mm' },
  { name: 'Letter', widthPt: 612, heightPt: 792, millimetres: '215.9 × 279.4 mm' },
  { name: 'Legal', widthPt: 612, heightPt: 1008, millimetres: '215.9 × 355.6 mm' },
];

/** How far (in points) a page may drift from a standard size and still get its label. */
export const PAGE_SIZE_TOLERANCE_PT = 6;

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function formatPt(value: number): string {
  return String(round1(value));
}

function millimetresText(widthPt: number, heightPt: number): string {
  const toMm = (pt: number) => Math.round((pt * 25.4) / 72);
  return `${toMm(widthPt)} × ${toMm(heightPt)} mm`;
}

function orientationOf(widthPt: number, heightPt: number): PageOrientation {
  if (widthPt > heightPt) return 'landscape';
  if (heightPt > widthPt) return 'portrait';
  return 'square';
}

/**
 * Name a page size when it is close to A4, Letter or Legal in either orientation.
 * Returns null for anything else or for invalid dimensions.
 */
export function matchStandardPageSize(widthPt: number, heightPt: number): StandardPageName | null {
  if (!Number.isFinite(widthPt) || !Number.isFinite(heightPt) || widthPt <= 0 || heightPt <= 0) return null;
  const short = Math.min(widthPt, heightPt);
  const long = Math.max(widthPt, heightPt);
  for (const preset of STANDARD_PAGE_SIZES) {
    if (
      Math.abs(short - preset.widthPt) <= PAGE_SIZE_TOLERANCE_PT &&
      Math.abs(long - preset.heightPt) <= PAGE_SIZE_TOLERANCE_PT
    ) {
      return preset.name;
    }
  }
  return null;
}

export interface PageSizeSummary {
  /** Width in points, rounded to 0.1 pt. */
  widthPt: number;
  /** Height in points, rounded to 0.1 pt. */
  heightPt: number;
  /** "A4", "Letter" or "Legal" when close to a standard size, otherwise e.g. "176 × 247 mm". */
  label: string;
  /** Millimetre shorthand for the size, e.g. "210 × 297 mm". */
  millimetres: string;
  /** Point dimensions, e.g. "595.3 × 841.9 pt". */
  points: string;
  orientation: PageOrientation;
  /** Number of pages with this exact size. */
  count: number;
  /** Fraction of all measurable pages (0–1). */
  share: number;
}

/**
 * Group pages by their rounded width × height, label standard sizes, and order the
 * result by frequency (most common first), then area, then dimensions.
 */
export function summarisePageSizes(sizes: readonly PageSize[]): PageSizeSummary[] {
  const groups = new Map<string, { widthPt: number; heightPt: number; count: number }>();
  let total = 0;

  for (const size of sizes) {
    if (!size) continue;
    const { width, height } = size;
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) continue;
    const widthPt = round1(width);
    const heightPt = round1(height);
    const key = `${widthPt}x${heightPt}`;
    const existing = groups.get(key);
    if (existing) existing.count += 1;
    else groups.set(key, { widthPt, heightPt, count: 1 });
    total += 1;
  }

  if (total === 0) return [];

  const summaries: PageSizeSummary[] = [];
  for (const group of groups.values()) {
    const standard = matchStandardPageSize(group.widthPt, group.heightPt);
    const millimetres = millimetresText(group.widthPt, group.heightPt);
    summaries.push({
      widthPt: group.widthPt,
      heightPt: group.heightPt,
      label: standard ?? millimetres,
      millimetres,
      points: `${formatPt(group.widthPt)} × ${formatPt(group.heightPt)} pt`,
      orientation: orientationOf(group.widthPt, group.heightPt),
      count: group.count,
      share: group.count / total,
    });
  }

  summaries.sort(
    (a, b) =>
      b.count - a.count ||
      b.widthPt * b.heightPt - a.widthPt * a.heightPt ||
      a.widthPt - b.widthPt ||
      a.heightPt - b.heightPt,
  );
  return summaries;
}

/* ------------------------------------------------------------------ */
/* Dates and text                                                      */
/* ------------------------------------------------------------------ */

const PDF_DATE_RE =
  /^(?:D:)?(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?(?:([Zz+\-])(?:(\d{2})(?:'?(\d{2}))?'?)?)?$/;

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  if (month === 2 && isLeapYear(year)) return 29;
  return DAYS_IN_MONTH[month - 1];
}

/**
 * Parse a PDF date string such as "D:20240115103000+05'30'", "D:20240115103000Z" or
 * "D:20240115" into a Date (the absolute instant). Missing timezone information is
 * treated as UTC so the result does not depend on the machine running it.
 * A valid Date instance is returned as a copy; anything unreadable yields null.
 */
export function parsePdfDate(value: unknown): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : new Date(value.getTime());
  }
  if (typeof value !== 'string') return null;

  const match = PDF_DATE_RE.exec(value.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = match[2] !== undefined ? Number(match[2]) : 1;
  const day = match[3] !== undefined ? Number(match[3]) : 1;
  const hour = match[4] !== undefined ? Number(match[4]) : 0;
  const minute = match[5] !== undefined ? Number(match[5]) : 0;
  const second = match[6] !== undefined ? Number(match[6]) : 0;

  if (month < 1 || month > 12) return null;
  if (day < 1 || day > daysInMonth(year, month)) return null;
  if (hour > 23 || minute > 59 || second > 59) return null;

  const sign = match[7];
  let offsetMinutes = 0;
  if (sign === '+' || sign === '-') {
    const offsetHours = match[8] !== undefined ? Number(match[8]) : 0;
    const offsetMins = match[9] !== undefined ? Number(match[9]) : 0;
    if (offsetHours > 23 || offsetMins > 59) return null;
    offsetMinutes = (offsetHours * 60 + offsetMins) * (sign === '+' ? 1 : -1);
  }

  // Build the wall-clock time as if it were UTC, then subtract the stated offset.
  const local = new Date(0);
  local.setUTCFullYear(year, month - 1, day);
  local.setUTCHours(hour, minute, second, 0);
  const instant = new Date(local.getTime() - offsetMinutes * 60_000);
  return Number.isNaN(instant.getTime()) ? null : instant;
}

/** Render a parsed date in a readable, timezone-explicit form: "15 Jan 2024, 05:00 UTC". */
export function formatPdfDate(value: Date | null | undefined): string | null {
  if (!value || Number.isNaN(value.getTime())) return null;
  const day = value.getUTCDate();
  const month = MONTH_NAMES[value.getUTCMonth()];
  const year = value.getUTCFullYear();
  const hours = String(value.getUTCHours()).padStart(2, '0');
  const minutes = String(value.getUTCMinutes()).padStart(2, '0');
  const seconds = value.getUTCSeconds();
  const time = seconds === 0 ? `${hours}:${minutes}` : `${hours}:${minutes}:${String(seconds).padStart(2, '0')}`;
  return `${day} ${month} ${year}, ${time} UTC`;
}

/** Trim metadata text and collapse control characters/whitespace into single spaces; empty → null. */
export function cleanMetadataValue(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;
  const cleaned = value
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || null;
}
