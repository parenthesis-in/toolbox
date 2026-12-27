/** Pure line de-duplication for the Remove Duplicate Lines tool. No DOM, no React. */

export interface DuplicateOptions {
  /** Treat lines that differ only in letter case as the same line. */
  caseInsensitive?: boolean;
  /** Ignore leading and trailing whitespace on each line (the trimmed form is kept). */
  trimWhitespace?: boolean;
  /** Drop blank lines (or lines that become blank after trimming) before de-duplicating. */
  removeEmpty?: boolean;
}

export interface DuplicateLine {
  /** The first occurrence of the repeated line, after any trimming. */
  line: string;
  /** How many times the line appeared in the input. */
  count: number;
}

export interface DuplicateResult {
  output: string;
  inputLines: number;
  outputLines: number;
  /** Every line left out of the output: duplicate occurrences plus blank lines that were dropped. */
  removed: number;
  /** Duplicate occurrences dropped (the first copy of each line is kept). */
  duplicatesRemoved: number;
  /** Blank lines dropped because `removeEmpty` was enabled. */
  emptyRemoved: number;
  /** Lines seen more than once, highest count first; ties keep first-seen order. */
  duplicates: DuplicateLine[];
}

const LINE_BREAK_RE = /\r\n|\r|\n/;

export function removeDuplicateLines(text: string, options: DuplicateOptions = {}): DuplicateResult {
  const { caseInsensitive = false, trimWhitespace = false, removeEmpty = false } = options;

  if (text === '') {
    return {
      output: '',
      inputLines: 0,
      outputLines: 0,
      removed: 0,
      duplicatesRemoved: 0,
      emptyRemoved: 0,
      duplicates: [],
    };
  }

  const input = text.split(LINE_BREAK_RE);
  const seen = new Map<string, { line: string; count: number }>();
  const kept: string[] = [];
  let emptyRemoved = 0;

  for (const raw of input) {
    const value = trimWhitespace ? raw.trim() : raw;
    if (removeEmpty && value.trim() === '') {
      emptyRemoved += 1;
      continue;
    }
    const key = caseInsensitive ? value.toLowerCase() : value;
    const existing = seen.get(key);
    if (existing) {
      existing.count += 1;
      continue;
    }
    seen.set(key, { line: value, count: 1 });
    kept.push(value);
  }

  // Map preserves insertion order and Array.prototype.sort is stable, so ties stay in first-seen order.
  const duplicates = [...seen.values()].filter((entry) => entry.count > 1).sort((a, b) => b.count - a.count);
  const duplicatesRemoved = duplicates.reduce((sum, entry) => sum + (entry.count - 1), 0);
  const outputLines = kept.length;

  return {
    output: kept.join('\n'),
    inputLines: input.length,
    outputLines,
    removed: input.length - outputLines,
    duplicatesRemoved,
    emptyRemoved,
    duplicates,
  };
}
