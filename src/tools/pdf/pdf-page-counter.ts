/** Pure helpers for the PDF Page Counter tool (no DOM, React or pdf-lib imports). */

/** Hard cap on how many PDFs can be listed in a single session. */
export const MAX_COUNT_FILES = 50;

export const ENCRYPTED_COUNT_MESSAGE = 'Could not read: this PDF is encrypted, so its pages could not be counted.';
export const UNREADABLE_COUNT_MESSAGE = 'Could not read: the file may be damaged or not a real PDF.';

/** Minimal shape needed to key a file for duplicate detection. */
export interface CountableFile {
  name: string;
  size: number;
}

/** Identity used to skip duplicates: the same name and byte size count as the same file. */
export function fileKey(file: CountableFile): string {
  return `${file.name}:${file.size}`;
}

/** Minimal shape of one list row when totals are computed. */
export interface CountEntry {
  /** Page count once known; null while still reading or when reading failed. */
  pages: number | null;
  /** File size in bytes. */
  size: number;
  /** Failure message when the page count could not be read. */
  error?: string | null;
}

export interface CountSummary {
  /** Sum of page counts that were read successfully. */
  totalPages: number;
  /** Number of files whose page count is known. */
  counted: number;
  /** Number of files that could not be read. */
  failed: number;
  /** Number of files still waiting for a page count. */
  pending: number;
  /** Combined byte size of every listed file. */
  totalSize: number;
  /** Total number of listed files. */
  fileCount: number;
}

/** Aggregate the per-file rows into the numbers shown in the summary cards. */
export function sumCounts(entries: readonly CountEntry[]): CountSummary {
  let totalPages = 0;
  let counted = 0;
  let failed = 0;
  let pending = 0;
  let totalSize = 0;

  for (const entry of entries) {
    if (Number.isFinite(entry.size) && entry.size > 0) totalSize += entry.size;
    if (entry.pages !== null && Number.isFinite(entry.pages) && entry.pages >= 0) {
      counted += 1;
      totalPages += Math.trunc(entry.pages);
    } else if (entry.error) {
      failed += 1;
    } else {
      pending += 1;
    }
  }

  return { totalPages, counted, failed, pending, totalSize, fileCount: entries.length };
}

/** Human label for a page count: 1 → "1 page", 12 → "12 pages", 1234 → "1,234 pages". */
export function formatPagesLabel(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '—';
  const whole = Math.trunc(n);
  return `${whole.toLocaleString('en-US')} ${whole === 1 ? 'page' : 'pages'}`;
}

/** Accept a file when the browser reports a PDF MIME type or the name ends in .pdf. */
export function looksLikePdf(name: string, type: string): boolean {
  if (type.trim().toLowerCase() === 'application/pdf') return true;
  return /\.pdf$/i.test(name.trim());
}

/** Turn a pdf-lib load failure into a short, specific note for the file's row. */
export function pageCountErrorMessage(err: unknown): string {
  const name = err instanceof Error ? err.name : '';
  const message = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  if (/encrypt/i.test(name) || /encrypt|password/i.test(message)) {
    return ENCRYPTED_COUNT_MESSAGE;
  }
  return UNREADABLE_COUNT_MESSAGE;
}
