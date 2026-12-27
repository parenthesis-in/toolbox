/**
 * Pure helpers for the Rotate PDF tool.
 *
 * PDF pages store rotation as a multiple of 90 degrees. These helpers snap and
 * wrap angles into 0/90/180/270 and parse 1-based page selections such as
 * `1, 3-5` or `5-`. No React, no pdf-lib.
 */

export type RotationDegrees = 0 | 90 | 180 | 270;
export type RotationDelta = 90 | 180 | 270;

export interface RotationOption {
  value: RotationDelta;
  label: string;
}

/** The three rotation choices offered by the UI, in display order. */
export const ROTATION_OPTIONS: readonly RotationOption[] = [
  { value: 90, label: '90° clockwise' },
  { value: 180, label: '180°' },
  { value: 270, label: '90° counter-clockwise' },
];

/**
 * Wraps any angle into one of 0, 90, 180 or 270. Non-multiples of 90 are
 * snapped to the nearest quarter turn; non-finite values become 0.
 */
export function normaliseDegrees(angle: number): RotationDegrees {
  if (!Number.isFinite(angle)) return 0;
  const snapped = Math.round(angle / 90) * 90;
  const wrapped = ((snapped % 360) + 360) % 360;
  return wrapped as RotationDegrees;
}

/**
 * Adds a rotation delta to a page's current rotation and normalises the result,
 * e.g. `applyRotation(270, 180) → 90`, `applyRotation(270, 270) → 180`.
 */
export function applyRotation(current: number, delta: number): RotationDegrees {
  return normaliseDegrees(normaliseDegrees(current) + normaliseDegrees(delta));
}

/** Human label for a rotation delta (after normalising it). */
export function rotationLabel(delta: number): string {
  switch (normaliseDegrees(delta)) {
    case 90:
      return '90° clockwise';
    case 180:
      return '180°';
    case 270:
      return '90° counter-clockwise';
    default:
      return 'No rotation';
  }
}

export type PageListResult = { pages: number[] } | { error: string };

function tokenizePageSpec(input: string): string[] {
  return input
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/\s*-\s*/g, '-')
    .split(/[\s,;]+/)
    .map((token) => token.trim())
    .filter(Boolean);
}

/**
 * Parses a 1-based page selection such as `1, 3-5`, `7` or `5-` against a PDF
 * with `pageCount` pages. Overlapping ranges are merged, duplicates removed and
 * the result sorted ascending. Rejects empty input, zero, negative or
 * non-numeric pages, reversed ranges and pages beyond `pageCount`.
 */
export function parsePageList(input: string, pageCount: number): PageListResult {
  if (!Number.isInteger(pageCount) || pageCount < 1) {
    return { error: 'This PDF has no pages to rotate.' };
  }
  const tokens = tokenizePageSpec(input);
  if (tokens.length === 0) {
    return { error: 'Enter at least one page number, for example 1, 3-5.' };
  }

  const selected = new Set<number>();
  for (const token of tokens) {
    if (/^-\d/.test(token)) {
      return { error: 'Page numbers start at 1; negative page numbers do not exist.' };
    }
    const match = /^(\d+)(?:-(\d*))?$/.exec(token);
    if (!match) {
      return { error: `"${token}" is not a valid page or range. Use formats like 1, 3-5 or 8.` };
    }

    const start = Number(match[1]);
    const endRaw = match[2];
    const end = endRaw === undefined ? start : endRaw === '' ? pageCount : Number(endRaw);

    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end)) {
      return { error: `"${token}" is not a valid page or range. Use formats like 1, 3-5 or 8.` };
    }
    if (start < 1 || end < 1) {
      const bad = start < 1 ? start : end;
      return { error: `Page ${bad} does not exist. Page numbers start at 1.` };
    }
    if (start > pageCount || end > pageCount) {
      const bad = start > pageCount ? start : end;
      return {
        error: `Page ${bad} is past the last page of this PDF (${pageCount} ${pageCount === 1 ? 'page' : 'pages'} total).`,
      };
    }
    if (start > end) {
      return { error: `Range ${start}-${end} ends before it starts. Put the smaller page number first.` };
    }
    for (let page = start; page <= end; page += 1) selected.add(page);
  }

  return { pages: [...selected].sort((a, b) => a - b) };
}
