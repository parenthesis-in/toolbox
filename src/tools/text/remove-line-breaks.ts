/**
 * Pure line-break removal for the Remove Line Breaks tool. No DOM, no React.
 */

export type BreakMode = 'space' | 'nothing' | 'comma' | 'paragraph';

export interface RemoveLineBreaksOptions {
  /**
   * How line breaks are replaced (default "space"):
   * - `space`: every line joins onto one line, separated by a single space.
   * - `nothing`: lines are concatenated with nothing between them.
   * - `comma`: lines are joined with ", ".
   * - `paragraph`: single newlines become spaces, blank-line paragraphs stay.
   */
  mode?: BreakMode;
  /** Turn runs of spaces and tabs into a single space (default true). */
  collapseSpaces?: boolean;
  /** Remove leading and trailing whitespace from each line (default true). */
  trimLines?: boolean;
}

export interface RemoveLineBreaksResult {
  output: string;
  /** Lines in the input (0 for empty text). */
  linesBefore: number;
  /** Lines in the output (0 when the output is empty). */
  linesAfter: number;
  /** Unicode code points in the input. */
  charsBefore: number;
  /** Unicode code points in the output. */
  charsAfter: number;
  /** How many line breaks disappeared: linesBefore − linesAfter. */
  breaksRemoved: number;
}

export const BREAK_MODE_OPTIONS: Array<{ value: BreakMode; label: string }> = [
  { value: 'space', label: 'Replace with space' },
  { value: 'nothing', label: 'Replace with nothing' },
  { value: 'comma', label: 'Replace with comma + space' },
  { value: 'paragraph', label: 'Keep paragraph breaks' },
];

const LINE_BREAK_RE = /\r\n|\r|\n/;
const HORIZONTAL_SPACE_RE = /[ \t]+/g;

function codePointLength(text: string): number {
  return Array.from(text).length;
}

function cleanLine(line: string, collapseSpaces: boolean, trimLines: boolean): string {
  let result = line;
  if (collapseSpaces) result = result.replace(HORIZONTAL_SPACE_RE, ' ');
  if (trimLines) result = result.trim();
  return result;
}

/**
 * Removes or replaces line breaks in `text`.
 *
 * CRLF and lone CR endings are treated like LF. In the three flat modes blank
 * (or whitespace-only) lines are dropped and all remaining lines are joined
 * with the chosen separator, so leading, trailing and repeated empty lines
 * never leave stray separators behind. In `paragraph` mode, runs of blank
 * lines become a single blank line and the lines inside each paragraph are
 * joined with spaces.
 */
export function removeLineBreaks(text: string, options: RemoveLineBreaksOptions = {}): RemoveLineBreaksResult {
  const { mode = 'space', collapseSpaces = true, trimLines = true } = options;
  const charsBefore = codePointLength(text);

  if (text === '') {
    return { output: '', linesBefore: 0, linesAfter: 0, charsBefore: 0, charsAfter: 0, breaksRemoved: 0 };
  }

  const normalized = text.replace(/\r\n|\r/g, '\n');
  const rawLines = normalized.split('\n');
  const lines = rawLines.map((line) => cleanLine(line, collapseSpaces, trimLines));

  let output: string;
  if (mode === 'paragraph') {
    const paragraphs: string[] = [];
    let current: string[] = [];
    for (const line of lines) {
      if (line.trim() === '') {
        if (current.length > 0) {
          paragraphs.push(current.join(' '));
          current = [];
        }
      } else {
        current.push(line);
      }
    }
    if (current.length > 0) paragraphs.push(current.join(' '));
    output = paragraphs.join('\n\n');
  } else {
    const kept = lines.filter((line) => line.trim() !== '');
    const separator = mode === 'space' ? ' ' : mode === 'comma' ? ', ' : '';
    output = kept.join(separator);
    if (collapseSpaces) output = output.replace(HORIZONTAL_SPACE_RE, ' ');
    if (mode === 'comma' && collapseSpaces) output = output.replace(/ ,/g, ',');
  }

  const linesBefore = rawLines.length;
  const linesAfter = output === '' ? 0 : output.split('\n').length;

  return {
    output,
    linesBefore,
    linesAfter,
    charsBefore,
    charsAfter: codePointLength(output),
    breaksRemoved: Math.max(0, linesBefore - linesAfter),
  };
}
