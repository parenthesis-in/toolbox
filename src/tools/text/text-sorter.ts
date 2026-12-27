/** Pure line sorting for the Text Sorter tool. No DOM, no React. */

export type SortDirection = 'asc' | 'desc';

export interface SortOptions {
  /** 'asc' (A → Z) or 'desc' (Z → A). Defaults to 'asc'. */
  direction?: SortDirection;
  /** Fold letter case while comparing and while detecting duplicates. */
  caseInsensitive?: boolean;
  /** Compare digit runs by value ("item2" before "item10") instead of character by character. */
  numeric?: boolean;
  /** Drop lines that are empty or contain only whitespace. */
  removeEmpty?: boolean;
  /** Keep only the first occurrence of each line. */
  removeDuplicates?: boolean;
}

export interface SortResult {
  output: string;
  inputLines: number;
  outputLines: number;
  removedEmpty: number;
  removedDuplicates: number;
}

const LINE_BREAK_RE = /\r\n|\r|\n/;

/** Locale-aware comparator for two lines. Equal lines return 0 and keep their input order. */
export function compareLines(
  a: string,
  b: string,
  options: Pick<SortOptions, 'direction' | 'caseInsensitive' | 'numeric'> = {},
): number {
  const { direction = 'asc', caseInsensitive = false, numeric = false } = options;
  const left = caseInsensitive ? a.toLowerCase() : a;
  const right = caseInsensitive ? b.toLowerCase() : b;
  const result = left.localeCompare(right, 'en', { numeric, sensitivity: 'variant' });
  return direction === 'desc' ? -result : result;
}

/**
 * Sort lines with a stable order for equal entries. Empty input gives an empty result;
 * otherwise line breaks are normalized to "\n" in the output.
 */
export function sortLines(text: string, options: SortOptions = {}): SortResult {
  const {
    direction = 'asc',
    caseInsensitive = false,
    numeric = false,
    removeEmpty = false,
    removeDuplicates = false,
  } = options;

  if (text === '') {
    return { output: '', inputLines: 0, outputLines: 0, removedEmpty: 0, removedDuplicates: 0 };
  }

  const rawLines = text.split(LINE_BREAK_RE);
  const seen = new Set<string>();
  const lines: string[] = [];
  let removedEmpty = 0;
  let removedDuplicates = 0;

  for (const line of rawLines) {
    if (removeEmpty && line.trim() === '') {
      removedEmpty += 1;
      continue;
    }
    if (removeDuplicates) {
      const key = caseInsensitive ? line.toLowerCase() : line;
      if (seen.has(key)) {
        removedDuplicates += 1;
        continue;
      }
      seen.add(key);
    }
    lines.push(line);
  }

  lines.sort((a, b) => compareLines(a, b, { direction, caseInsensitive, numeric }));

  return {
    output: lines.join('\n'),
    inputLines: rawLines.length,
    outputLines: lines.length,
    removedEmpty,
    removedDuplicates,
  };
}
