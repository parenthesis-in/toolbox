/**
 * Pure helpers for the Merge PDF tool.
 *
 * No React and no pdf-lib imports live here: everything is plain data in,
 * plain data out, so the ordering, validation and naming rules can be unit
 * tested in Node.
 */

/** Upper bound on how many PDFs can be combined in one merge run. */
export const MAX_MERGE_FILES = 20;

export interface PdfFileLike {
  name: string;
  size: number;
  type?: string;
}

/**
 * A file counts as a PDF when its MIME type says `application/pdf`, or when the
 * browser could not determine a type (empty / generic binary) and the file name
 * ends with `.pdf`. A file labelled as another type is rejected even if its
 * name ends in `.pdf`.
 */
export function isPdfFile(file: PdfFileLike): boolean {
  const type = (file.type ?? '').trim().toLowerCase();
  const name = file.name.trim().toLowerCase();
  if (type === 'application/pdf') return true;
  if (type === '' || type === 'application/octet-stream') return name.endsWith('.pdf');
  return false;
}

/**
 * Duplicate guard for the merge list: two entries are treated as the same file
 * when both the name (case-insensitive) and the byte size match.
 */
export function isDuplicateFile(existing: readonly PdfFileLike[], candidate: PdfFileLike): boolean {
  const name = candidate.name.trim().toLowerCase();
  return existing.some((item) => item.name.trim().toLowerCase() === name && item.size === candidate.size);
}

/**
 * Returns a new array with the item at index `from` moved so that it sits at
 * index `to`. Out-of-range or non-integer indices return a shallow copy in the
 * original order, which keeps React state updates safe.
 */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const next = items.slice();
  if (!Number.isInteger(from) || !Number.isInteger(to)) return next;
  if (from < 0 || from >= next.length || to < 0 || to >= next.length || from === to) return next;
  const removed = next.splice(from, 1);
  const moved = removed[0];
  if (moved === undefined) return next;
  next.splice(to, 0, moved);
  return next;
}

/**
 * At least two non-empty files are required. The 20-file ceiling mirrors the
 * UI guard in `MAX_MERGE_FILES`.
 */
export function canMerge(files: readonly { size: number }[]): boolean {
  return files.length >= 2 && files.length <= MAX_MERGE_FILES && files.every((file) => file.size > 0);
}

/** Sum of the byte sizes of the given files, ignoring invalid values. */
export function totalSize(files: readonly { size: number }[]): number {
  return files.reduce((sum, file) => sum + (Number.isFinite(file.size) && file.size > 0 ? file.size : 0), 0);
}

export interface PageTally {
  /** Pages across every file whose page count could be read. */
  total: number;
  /** Files whose page count is missing or unreadable. */
  unknown: number;
}

/** Adds up known page counts and counts how many entries are still unknown. */
export function tallyPages(counts: readonly (number | null | undefined)[]): PageTally {
  let total = 0;
  let unknown = 0;
  for (const count of counts) {
    if (typeof count === 'number' && Number.isFinite(count) && count >= 0) total += count;
    else unknown += 1;
  }
  return { total, unknown };
}

/** Human label for a page count; `null`/unknown renders as "?". */
export function formatPageCount(count: number | null | undefined): string {
  if (count === null || count === undefined || !Number.isFinite(count) || count < 0) return '?';
  return count === 1 ? '1 page' : `${count} pages`;
}

/**
 * Name for the merged download. The default is always `merged.pdf`; pass an
 * ordinal (2, 3, …) when you want to keep several merges side by side.
 */
export function suggestedMergeName(count = 1): string {
  const ordinal = Number.isFinite(count) ? Math.floor(count) : 1;
  return ordinal >= 2 ? `merged-${ordinal}.pdf` : 'merged.pdf';
}
