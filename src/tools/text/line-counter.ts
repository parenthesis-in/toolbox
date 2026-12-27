/** Pure line analysis and numbering for the Line Counter tool. No DOM, no React. */

export interface LineAnalysis {
  totalLines: number;
  nonEmptyLines: number;
  emptyLines: number;
  /** Distinct non-empty lines after trimming surrounding whitespace (case-sensitive). */
  uniqueLines: number;
  duplicateLines: number;
  /** Longest non-empty line after trimming, first one wins ties. */
  longestLine: string;
  longestLineLength: number;
  /** 1-based position of the longest line; 0 when there is no non-empty line. */
  longestLineNumber: number;
  /** Mean length of non-empty trimmed lines (characters, code points). */
  averageLineLength: number;
  /** Every code point in the input, including line breaks. */
  totalCharacters: number;
  totalWords: number;
}

export interface NumberLinesOptions {
  /** Number given to the first line. Defaults to 1. */
  start?: number;
  /** Text placed between the number and the line. Defaults to ": ". */
  separator?: string;
  /** Leave empty lines out of the output and number the rest consecutively. */
  skipEmpty?: boolean;
}

const WORD_RE = /[\p{L}\p{N}][\p{L}\p{N}\p{M}'’-]*/gu;

function codePointLength(value: string): number {
  return Array.from(value).length;
}

/** Split text into lines, accepting LF, CRLF and lone CR endings. Empty input has no lines. */
export function splitLines(text: string): string[] {
  if (text === '') return [];
  return text.split(/\r\n|\r|\n/);
}

export function analyzeLines(text: string): LineAnalysis {
  const lines = splitLines(text);
  const trimmed = lines.map((line) => line.trim());
  const nonEmpty = trimmed.filter((line) => line.length > 0);

  let longestLine = '';
  let longestLineLength = 0;
  let longestLineNumber = 0;
  let lengthSum = 0;

  for (let index = 0; index < trimmed.length; index += 1) {
    const line = trimmed[index];
    if (line.length === 0) continue;
    const length = codePointLength(line);
    lengthSum += length;
    if (length > longestLineLength) {
      longestLine = line;
      longestLineLength = length;
      longestLineNumber = index + 1;
    }
  }

  const uniqueLines = new Set(nonEmpty).size;
  const totalWords = text.match(WORD_RE)?.length ?? 0;

  return {
    totalLines: lines.length,
    nonEmptyLines: nonEmpty.length,
    emptyLines: lines.length - nonEmpty.length,
    uniqueLines,
    duplicateLines: nonEmpty.length - uniqueLines,
    longestLine,
    longestLineLength,
    longestLineNumber,
    averageLineLength: nonEmpty.length === 0 ? 0 : lengthSum / nonEmpty.length,
    totalCharacters: codePointLength(text),
    totalWords,
  };
}

/**
 * Prefix every line with a consecutive number.
 * Empty lines are rendered without trailing separator whitespace; when `skipEmpty`
 * is enabled they are omitted entirely and the remaining lines are renumbered.
 */
export function numberLines(text: string, options: NumberLinesOptions = {}): string {
  const lines = splitLines(text);
  if (lines.length === 0) return '';

  const start = Number.isFinite(options.start) ? Math.trunc(options.start as number) : 1;
  const separator = options.separator ?? ': ';
  const blankSuffix = separator.replace(/\s+$/, '');

  const output: string[] = [];
  let current = start;
  for (const line of lines) {
    if (options.skipEmpty && line.trim() === '') continue;
    output.push(line === '' ? `${current}${blankSuffix}` : `${current}${separator}${line}`);
    current += 1;
  }
  return output.join('\n');
}
