/** Pure find-and-replace engine for the Find and Replace tool. No DOM, no React. */

export interface FindReplaceOptions {
  caseSensitive: boolean;
  wholeWord: boolean;
  regex: boolean;
}

export interface FindReplaceResult {
  output: string;
  matches: number;
  /** Present only when regex mode receives a pattern that cannot be compiled. */
  error?: string;
}

export const DEFAULT_FIND_REPLACE_OPTIONS: FindReplaceOptions = {
  caseSensitive: false,
  wholeWord: false,
  regex: false,
};

/** Escape every character that has a special meaning in a regular expression. */
export function escapeRegExp(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const WORD_CHAR = /[\p{L}\p{N}_]/u;
const WORD_START = '(?<![\\p{L}\\p{N}_])';
const WORD_END = '(?![\\p{L}\\p{N}_])';

interface Pattern {
  source: string;
  flags: string;
}

function buildPattern(find: string, options: FindReplaceOptions): Pattern {
  const flags = `g${options.caseSensitive ? '' : 'i'}`;

  if (options.regex) {
    // In regex mode whole-word uses standard \b boundaries around the user's pattern.
    return { source: options.wholeWord ? `\\b(?:${find})\\b` : find, flags };
  }

  const escaped = escapeRegExp(find);
  if (!options.wholeWord) return { source: escaped, flags: `${flags}u` };

  // Literal whole-word matching: Unicode-aware lookarounds are applied only on the
  // edges that are word characters, so "café" works and "c++" still matches "c++11".
  const first = Array.from(find)[0] ?? '';
  const last = Array.from(find).at(-1) ?? '';
  const start = WORD_CHAR.test(first) ? WORD_START : '';
  const end = WORD_CHAR.test(last) ? WORD_END : '';
  return { source: `${start}${escaped}${end}`, flags: `${flags}u` };
}

/**
 * Replace every occurrence of `find` in `text`.
 *
 * - Literal mode escapes regex metacharacters and inserts the replacement verbatim
 *   (so `$1` or `$&` have no special meaning).
 * - Regex mode compiles `find` as a JavaScript regular expression and supports
 *   `$1`, `$&`, `$<name>` and other replacement patterns.
 * - An empty `find` term leaves the text untouched.
 */
export function findAndReplace(
  text: string,
  find: string,
  replacement: string,
  options: Partial<FindReplaceOptions> = {},
): FindReplaceResult {
  const opts: FindReplaceOptions = { ...DEFAULT_FIND_REPLACE_OPTIONS, ...options };
  if (find === '') return { output: text, matches: 0 };

  try {
    const { source, flags } = buildPattern(find, opts);
    const regex = new RegExp(source, flags);
    const matches = text.match(regex)?.length ?? 0;
    const output = opts.regex ? text.replace(regex, replacement) : text.replace(regex, () => replacement);
    return { output, matches };
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error);
    const detail = raw.replace(/^Invalid regular expression:\s*/i, '');
    return { output: text, matches: 0, error: `Invalid regular expression: ${detail}` };
  }
}
