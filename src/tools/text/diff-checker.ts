/**
 * Pure line-level diff for the Diff Checker tool. No DOM, no React.
 *
 * The comparison is a classic longest-common-subsequence (LCS) dynamic program
 * over lines. To keep the browser tab responsive, inputs are bounded: at most
 * 1,500 lines per side and at most 4,000,000 line pairs in the DP table.
 */

export type DiffLineType = 'same' | 'added' | 'removed';

export interface DiffLine {
  type: DiffLineType;
  /** Line content without its line break. */
  text: string;
  /** 1-based line number in the original text (present for `same` and `removed`). */
  oldLine?: number;
  /** 1-based line number in the changed text (present for `same` and `added`). */
  newLine?: number;
}

export interface DiffLimits {
  /** Maximum number of lines accepted on either side (default 1,500). */
  maxLines?: number;
  /** Maximum `oldLines * newLines` line pairs for the LCS table (default 4,000,000). */
  maxCells?: number;
}

export interface DiffStats {
  added: number;
  removed: number;
  unchanged: number;
  /** Total logical lines in the original text. */
  oldLines: number;
  /** Total logical lines in the changed text. */
  newLines: number;
  /**
   * Share of diff rows that are unchanged, as a percentage from 0 to 100 with
   * one decimal place. Two empty texts count as 100% similar.
   */
  similarity: number;
}

export type DiffOutcome =
  | { ok: true; lines: DiffLine[] }
  | { ok: false; error: string };

export const DEFAULT_MAX_LINES = 1500;
export const DEFAULT_MAX_CELLS = 4_000_000;

/** Thrown by `diffLines` when the inputs exceed the configured limits. */
export class DiffTooLargeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DiffTooLargeError';
  }
}

function formatInt(value: number): string {
  return value.toLocaleString('en-US');
}

/**
 * Splits text into logical lines. CRLF and lone CR endings become LF, and one
 * final trailing newline is ignored so "a\nb" and "a\nb\n" compare as equal.
 * Empty text has no lines; "\n" is a single blank line.
 */
export function splitDiffLines(text: string): string[] {
  if (text === '') return [];
  const normalized = text.replace(/\r\n?/g, '\n');
  const withoutFinalBreak = normalized.endsWith('\n') ? normalized.slice(0, -1) : normalized;
  return withoutFinalBreak.split('\n');
}

/**
 * Computes a line-by-line diff of `a` (original) with `b` (changed).
 *
 * Unchanged lines carry both line numbers, removed lines carry `oldLine`, and
 * added lines carry `newLine`. Within a replaced block removals are listed
 * before additions. Throws `DiffTooLargeError` when the limits are exceeded.
 */
export function diffLines(a: string, b: string, limits: DiffLimits = {}): DiffLine[] {
  const maxLines = limits.maxLines ?? DEFAULT_MAX_LINES;
  const maxCells = limits.maxCells ?? DEFAULT_MAX_CELLS;

  const oldLines = splitDiffLines(a);
  const newLines = splitDiffLines(b);
  const n = oldLines.length;
  const m = newLines.length;

  if (n > maxLines || m > maxLines) {
    throw new DiffTooLargeError(
      `Too many lines to compare: ${formatInt(n)} in the original and ${formatInt(m)} in the changed text. ` +
        `The limit is ${formatInt(maxLines)} ${maxLines === 1 ? 'line' : 'lines'} per side — compare smaller sections instead.`,
    );
  }
  if (n * m > maxCells) {
    throw new DiffTooLargeError(
      `These texts are too large to compare line by line: ${formatInt(n)} × ${formatInt(m)} lines needs ` +
        `${formatInt(n * m)} line pairs, above the ${formatInt(maxCells)} limit. Compare smaller sections instead.`,
    );
  }

  if (n === 0) return newLines.map((text, index) => ({ type: 'added', text, newLine: index + 1 }));
  if (m === 0) return oldLines.map((text, index) => ({ type: 'removed', text, oldLine: index + 1 }));

  // dp[i][j] = length of the LCS of oldLines[0..i) and newLines[0..j).
  const width = m + 1;
  const dp = new Uint32Array((n + 1) * width);
  for (let i = 1; i <= n; i += 1) {
    const oldLine = oldLines[i - 1];
    const row = i * width;
    const prevRow = row - width;
    for (let j = 1; j <= m; j += 1) {
      if (oldLine === newLines[j - 1]) {
        dp[row + j] = dp[prevRow + j - 1] + 1;
      } else {
        const dropOld = dp[prevRow + j];
        const dropNew = dp[row + j - 1];
        dp[row + j] = dropOld >= dropNew ? dropOld : dropNew;
      }
    }
  }

  // Walk back from the bottom-right corner to recover the alignment. On ties
  // we step back through the changed text first, so after reversing, removals
  // are listed before additions within a replaced block (as unified diffs do).
  const reversed: DiffLine[] = [];
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    if (oldLines[i - 1] === newLines[j - 1]) {
      reversed.push({ type: 'same', text: oldLines[i - 1], oldLine: i, newLine: j });
      i -= 1;
      j -= 1;
    } else if (dp[i * width + (j - 1)] >= dp[(i - 1) * width + j]) {
      reversed.push({ type: 'added', text: newLines[j - 1], newLine: j });
      j -= 1;
    } else {
      reversed.push({ type: 'removed', text: oldLines[i - 1], oldLine: i });
      i -= 1;
    }
  }
  while (i > 0) {
    reversed.push({ type: 'removed', text: oldLines[i - 1], oldLine: i });
    i -= 1;
  }
  while (j > 0) {
    reversed.push({ type: 'added', text: newLines[j - 1], newLine: j });
    j -= 1;
  }
  reversed.reverse();
  return reversed;
}

/**
 * Non-throwing wrapper around `diffLines`: returns `{ ok: true, lines }` or
 * `{ ok: false, error }` with a message that is safe to show to the user.
 */
export function tryDiffLines(a: string, b: string, limits: DiffLimits = {}): DiffOutcome {
  try {
    return { ok: true, lines: diffLines(a, b, limits) };
  } catch (error) {
    if (error instanceof DiffTooLargeError) return { ok: false, error: error.message };
    throw error;
  }
}

export interface UnifiedDiffOptions {
  /** Name shown after `---` (default "original"). */
  oldName?: string;
  /** Name shown after `+++` (default "changed"). */
  newName?: string;
}

/**
 * Renders a diff as unified diff text (as produced by `diff -u` / `git diff`).
 * All lines form a single hunk. When nothing changed, only the two file
 * headers are returned.
 */
export function toUnifiedDiff(diff: DiffLine[], options: UnifiedDiffOptions = {}): string {
  const oldName = options.oldName ?? 'original';
  const newName = options.newName ?? 'changed';
  const header = `--- ${oldName}\n+++ ${newName}\n`;

  const hasChanges = diff.some((line) => line.type !== 'same');
  if (!hasChanges) return header;

  let oldCount = 0;
  let newCount = 0;
  const body: string[] = [];
  for (const line of diff) {
    if (line.type === 'same') {
      oldCount += 1;
      newCount += 1;
      body.push(` ${line.text}`);
    } else if (line.type === 'removed') {
      oldCount += 1;
      body.push(`-${line.text}`);
    } else {
      newCount += 1;
      body.push(`+${line.text}`);
    }
  }

  const range = (count: number): string => {
    if (count === 0) return '0,0';
    return count === 1 ? '1' : `1,${count}`;
  };
  return `${header}@@ -${range(oldCount)} +${range(newCount)} @@\n${body.join('\n')}\n`;
}

/** Counts added, removed and unchanged lines and derives a similarity score. */
export function diffStats(diff: DiffLine[]): DiffStats {
  let added = 0;
  let removed = 0;
  let unchanged = 0;
  for (const line of diff) {
    if (line.type === 'added') added += 1;
    else if (line.type === 'removed') removed += 1;
    else unchanged += 1;
  }
  const rows = added + removed + unchanged;
  const similarity = rows === 0 ? 100 : Math.round((unchanged / rows) * 1000) / 10;
  return {
    added,
    removed,
    unchanged,
    oldLines: unchanged + removed,
    newLines: unchanged + added,
    similarity,
  };
}
