/**
 * Pure helpers for the Split PDF tool.
 *
 * Page ranges are 1-based and inclusive on both ends. Nothing here touches
 * pdf-lib or the DOM, so every parsing, chunking and naming rule is unit tested.
 */

export interface PageRange {
  start: number;
  end: number;
}

/** Maximum number of PDFs produced by a single split run. */
export const MAX_SPLIT_OUTPUTS = 100;

export type RangeParseResult = { ranges: PageRange[] } | { error: string };

/**
 * Normalises typographic dashes to "-", removes spaces around hyphens and
 * splits a page expression on commas, semicolons and whitespace.
 */
function tokenizePageSpec(input: string): string[] {
  return input
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/\s*-\s*/g, '-')
    .split(/[\s,;]+/)
    .map((token) => token.trim())
    .filter(Boolean);
}

function invalidRangeMessage(token: string): string {
  return `"${token}" is not a valid page range. Use formats like 1-3, 5- or 8.`;
}

function pageCountError(bad: number, pageCount: number): string {
  return `Page ${bad} is past the last page of this PDF (${pageCount} ${pageCount === 1 ? 'page' : 'pages'} total).`;
}

/**
 * Parses a range expression such as `1-3, 4-6, 8` or `2, 5-` against a PDF with
 * `pageCount` pages.
 *
 * - `3` → single page `{ start: 3, end: 3 }`
 * - `1-3` → inclusive range `{ start: 1, end: 3 }`
 * - `5-` → from page 5 through the last page
 * - Ranges are returned in the order they were written; overlaps are allowed.
 * - Rejects empty input, zero, negative or non-numeric pages, ranges whose
 *   start is after their end, and pages beyond `pageCount`.
 */
export function parsePageRanges(input: string, pageCount: number): RangeParseResult {
  if (!Number.isInteger(pageCount) || pageCount < 1) {
    return { error: 'This PDF has no pages to split.' };
  }
  const tokens = tokenizePageSpec(input);
  if (tokens.length === 0) {
    return { error: 'Enter at least one page range, for example 1-3, 4-6, 8.' };
  }

  const ranges: PageRange[] = [];
  for (const token of tokens) {
    if (/^-\d/.test(token)) {
      return { error: 'Page numbers start at 1; negative page numbers do not exist.' };
    }
    const match = /^(\d+)(?:-(\d*))?$/.exec(token);
    if (!match) return { error: invalidRangeMessage(token) };

    const start = Number(match[1]);
    const endRaw = match[2];
    const end = endRaw === undefined ? start : endRaw === '' ? pageCount : Number(endRaw);

    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end)) {
      return { error: invalidRangeMessage(token) };
    }
    if (start < 1 || end < 1) {
      const bad = start < 1 ? start : end;
      return { error: `Page ${bad} does not exist. Page numbers start at 1.` };
    }
    if (start > pageCount || end > pageCount) {
      return { error: pageCountError(start > pageCount ? start : end, pageCount) };
    }
    if (start > end) {
      return { error: `Range ${start}-${end} ends before it starts. Put the smaller page number first.` };
    }
    ranges.push({ start, end });
  }
  return { ranges };
}

/**
 * Splits `pageCount` pages into consecutive chunks of at most `n` pages.
 * Returns an empty array when there are no pages or `n` is below 1.
 */
export function chunkRanges(pageCount: number, n: number): PageRange[] {
  const total = Number.isFinite(pageCount) ? Math.floor(pageCount) : 0;
  const size = Number.isFinite(n) ? Math.floor(n) : 0;
  if (total < 1 || size < 1) return [];
  const ranges: PageRange[] = [];
  for (let start = 1; start <= total; start += size) {
    ranges.push({ start, end: Math.min(total, start + size - 1) });
  }
  return ranges;
}

/** One range per page: `[{1,1}, {2,2}, …]`. */
export function singlePageRanges(pageCount: number): PageRange[] {
  return chunkRanges(pageCount, 1);
}

/** Compact label for a range: `1-3` for spans, `7` for a single page. */
export function rangeLabel(start: number, end: number): string {
  return start === end ? String(start) : `${start}-${end}`;
}

/** Strips the extension and unsafe filename characters, falling back to "document". */
function baseDocumentName(originalName: string): string {
  const withoutExtension = originalName.trim().replace(/\.pdf$/i, '');
  const cleaned = withoutExtension
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/^[.\s-]+|[.\s-]+$/g, '');
  const trimmed = cleaned.slice(0, 80).replace(/[.\s-]+$/g, '');
  return trimmed || 'document';
}

/**
 * Builds a download name for one split output, e.g. `report.pdf`, index 1,
 * range 1–3 → `report-1-pages-1-3.pdf`; index 4, range 7–7 → `report-4-page-7.pdf`.
 * The 1-based ordinal keeps names unique and ordered even when ranges repeat.
 */
export function splitOutputName(originalName: string, index: number, range: PageRange): string {
  const base = baseDocumentName(originalName);
  const ordinal = Number.isFinite(index) ? Math.max(1, Math.floor(index)) : 1;
  const part = range.start === range.end ? `page-${range.start}` : `pages-${range.start}-${range.end}`;
  return `${base}-${ordinal}-${part}.pdf`;
}
