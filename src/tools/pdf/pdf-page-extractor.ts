/** Pure helpers for the PDF Page Extractor tool (no DOM, React or pdf-lib imports). */

export interface PageSelectionOk {
  /** 1-based page numbers in the order the user typed them, with duplicates removed. */
  pages: number[];
}

export interface PageSelectionError {
  error: string;
}

export type PageSelectionResult = PageSelectionOk | PageSelectionError;

export const EMPTY_SELECTION_MESSAGE = 'Enter at least one page number or range, such as 1-3, 5, 8.';
export const NO_PAGES_MESSAGE = 'This PDF has no pages to extract.';
export const ENCRYPTED_PDF_MESSAGE =
  'This PDF is password-protected or encrypted. Remove the protection first, then try again.';
export const CORRUPT_PDF_MESSAGE = 'Could not read this file as a PDF. It may be damaged, empty or not a PDF at all.';

/** A single page number ("5"), a closed range ("1-3") or an open-ended range ("3-"). */
const TOKEN_RE = /^(\d+)(?:\s*-\s*(\d*))?$/;

function shorten(value: string, max = 24): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function pageNoun(count: number): string {
  return count === 1 ? 'page' : 'pages';
}

/**
 * Parse a human page selection such as "1-3, 5, 8" against a document's page count.
 *
 * - Pages are 1-based; the returned order matches what the user typed.
 * - Duplicates are dropped, keeping the first occurrence.
 * - Ranges may be closed ("1-3") or open-ended ("3-", meaning 3 through the last page).
 * - Page 0, backwards ranges, out-of-range pages and unreadable tokens are rejected.
 */
export function parsePageSelection(input: string, pageCount: number): PageSelectionResult {
  if (!Number.isInteger(pageCount) || pageCount < 1) {
    return { error: NO_PAGES_MESSAGE };
  }

  const tokens = input
    .split(/[,;]/)
    .map((token) => token.trim())
    .filter((token) => token.length > 0);

  if (tokens.length === 0) {
    return { error: EMPTY_SELECTION_MESSAGE };
  }

  const pages: number[] = [];
  const seen = new Set<number>();
  const add = (page: number) => {
    if (!seen.has(page)) {
      seen.add(page);
      pages.push(page);
    }
  };

  for (const token of tokens) {
    const match = TOKEN_RE.exec(token);
    if (!match) {
      return {
        error: `“${shorten(token)}” is not a page number or range. Use formats like 1-3, 5 or 8-.`,
      };
    }

    const first = Number(match[1]);
    const hasDash = token.includes('-');
    const lastRaw = match[2];

    if (first === 0) {
      return { error: `Pages are numbered from 1, so “${shorten(token)}” is not valid.` };
    }
    if (first > pageCount) {
      return {
        error: `Page ${first} is outside this PDF, which has ${pageCount} ${pageNoun(pageCount)}.`,
      };
    }

    if (!hasDash) {
      add(first);
      continue;
    }

    if (lastRaw === undefined || lastRaw === '') {
      // Open-ended range: from `first` through the last page.
      for (let page = first; page <= pageCount; page += 1) add(page);
      continue;
    }

    const last = Number(lastRaw);
    if (last === 0) {
      return { error: `Pages are numbered from 1, so “${shorten(token)}” is not valid.` };
    }
    if (last < first) {
      return {
        error: `The range ${first}–${last} is backwards. Put the smaller page number first.`,
      };
    }
    if (last > pageCount) {
      return {
        error: `Page ${last} is outside this PDF, which has ${pageCount} ${pageNoun(pageCount)}.`,
      };
    }

    for (let page = first; page <= last; page += 1) add(page);
  }

  return { pages };
}

/**
 * Describe a list of pages for display, collapsing consecutive runs in the given order:
 * [1, 2, 3, 5] → "Pages 1–3, 5"; [4] → "Page 4".
 */
export function summarisePages(pages: readonly number[]): string {
  const unique: number[] = [];
  const seen = new Set<number>();
  for (const page of pages) {
    if (!seen.has(page)) {
      seen.add(page);
      unique.push(page);
    }
  }
  if (unique.length === 0) return 'No pages';

  const parts: string[] = [];
  let runStart = unique[0];
  let runEnd = unique[0];
  for (let i = 1; i <= unique.length; i += 1) {
    const current = unique[i];
    if (i < unique.length && current === runEnd + 1) {
      runEnd = current;
      continue;
    }
    parts.push(runStart === runEnd ? String(runStart) : `${runStart}–${runEnd}`);
    runStart = current;
    runEnd = current;
  }

  return `${unique.length === 1 ? 'Page' : 'Pages'} ${parts.join(', ')}`;
}

/** Suggested download name for the extracted document, e.g. "report.pdf" → "report-extracted-pages.pdf". */
export function extractedName(originalName: string): string {
  const withoutExtension = originalName
    .trim()
    .replace(/\.pdf$/i, '')
    .replace(/[.\s]+$/g, '')
    .trim();
  return `${withoutExtension || 'document'}-extracted-pages.pdf`;
}

/** Turn an exception from pdf-lib (or a generic read failure) into a plain-language message. */
export function pdfErrorMessage(err: unknown): string {
  const name = err instanceof Error ? err.name : '';
  const message =
    err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  if (/encrypt/i.test(name) || /encrypt|password/i.test(message)) {
    return ENCRYPTED_PDF_MESSAGE;
  }
  return CORRUPT_PDF_MESSAGE;
}
