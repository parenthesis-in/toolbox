/**
 * Pure regular-expression helpers for the Regex Tester tool.
 *
 * No DOM and no React: matches, errors and highlight segments are plain data,
 * so the UI can render them safely without injecting HTML.
 */

export const REGEX_FLAG_VALUES = ['g', 'i', 'm', 's', 'u', 'y'] as const;

export type RegexFlag = (typeof REGEX_FLAG_VALUES)[number];

export interface RegexFlagInfo {
  value: RegexFlag;
  label: string;
  hint: string;
}

export const REGEX_FLAG_INFO: readonly RegexFlagInfo[] = [
  { value: 'g', label: 'global', hint: 'Find every match instead of only the first' },
  { value: 'i', label: 'ignore case', hint: 'Case-insensitive matching' },
  { value: 'm', label: 'multiline', hint: '^ and $ also match at line breaks' },
  { value: 's', label: 'dotAll', hint: '. also matches line breaks' },
  { value: 'u', label: 'unicode', hint: 'Unicode mode: code points, \\p{…} escapes' },
  { value: 'y', label: 'sticky', hint: 'Match only at lastIndex, starting at the beginning' },
];

/** Upper bound on returned matches, so patterns like /a/g cannot hang the page on huge input. */
export const MAX_REGEX_MATCHES = 5000;

export interface RegexMatch {
  /** UTF-16 code-unit offset of the match inside the test string (same as String.prototype.indexOf). */
  index: number;
  /** The full matched text (empty string for zero-length matches). */
  match: string;
  /** Numbered capture groups in order; `null` when an optional group did not participate. */
  groups: Array<string | null>;
}

export interface RegexResult {
  matches: RegexMatch[];
  error?: string;
  /** True when scanning stopped at MAX_REGEX_MATCHES; more matches exist in the text. */
  truncated: boolean;
}

export interface RegexSegment {
  text: string;
  /** 1-based position of the match in the full match list, or null for plain text. */
  matchNumber: number | null;
}

/** Turn a RegExp constructor error into a short, readable message. */
export function describeRegexError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  const stripped = raw.replace(/^Invalid regular expression:\s*\/.*\/[a-z]*:\s*/i, '').trim();
  return stripped || 'Invalid regular expression.';
}

/** De-duplicate flags and put them in a stable canonical order. Unknown flags are dropped. */
export function joinFlags(flags: readonly string[]): string {
  const enabled = new Set(flags);
  return REGEX_FLAG_VALUES.filter((flag) => enabled.has(flag)).join('');
}

/** Step past a zero-length match. Unicode mode steps over a full surrogate pair. */
function advanceLastIndex(text: string, index: number, unicode: boolean): number {
  if (unicode && index + 1 < text.length) {
    const high = text.charCodeAt(index);
    const low = text.charCodeAt(index + 1);
    if (high >= 0xd800 && high <= 0xdbff && low >= 0xdc00 && low <= 0xdfff) return index + 2;
  }
  return index + 1;
}

function toMatch(found: RegExpExecArray): RegexMatch {
  return {
    index: found.index,
    match: found[0],
    groups: found.slice(1).map((group) => (group === undefined ? null : group)),
  };
}

/**
 * Run a pattern against text.
 *
 * - With `g` or `y`, every match is returned (zero-length matches advance lastIndex
 *   instead of looping forever).
 * - Without them, only the first match is returned, mirroring String.prototype.match.
 * - An empty pattern is treated as "nothing to test" and returns no matches and no error.
 * - Invalid patterns or flags come back as `error` instead of throwing.
 */
export function testRegex(
  pattern: string,
  flags: string | readonly string[] = '',
  text: string = '',
): RegexResult {
  if (pattern === '') return { matches: [], truncated: false };

  const flagString = typeof flags === 'string' ? flags : flags.join('');
  let regex: RegExp;
  try {
    regex = new RegExp(pattern, flagString);
  } catch (error) {
    return { matches: [], error: describeRegexError(error), truncated: false };
  }

  const matches: RegexMatch[] = [];

  if (!regex.global && !regex.sticky) {
    const found = regex.exec(text);
    return { matches: found ? [toMatch(found)] : [], truncated: false };
  }

  // Sticky + global patterns both need the manual loop; a bare sticky pattern
  // starts at lastIndex 0 and stops at the first position that does not match.
  let truncated = false;
  for (;;) {
    const found = regex.exec(text);
    if (!found) break;
    if (matches.length >= MAX_REGEX_MATCHES) {
      truncated = true;
      break;
    }
    matches.push(toMatch(found));
    if (found[0] === '') {
      const next = advanceLastIndex(text, regex.lastIndex, regex.unicode);
      regex.lastIndex = next;
      if (next > text.length) break;
    }
  }

  return { matches, truncated };
}

/**
 * Split text into plain and matched segments for a highlighted preview.
 * Zero-length matches carry no characters, so they are skipped here but keep
 * their position in the numbering used by the match table.
 */
export function segmentMatches(text: string, matches: readonly RegexMatch[]): RegexSegment[] {
  const segments: RegexSegment[] = [];
  let cursor = 0;
  for (let i = 0; i < matches.length; i += 1) {
    const item = matches[i];
    if (item.match.length === 0 || item.index < cursor) continue;
    if (item.index > cursor) segments.push({ text: text.slice(cursor, item.index), matchNumber: null });
    segments.push({ text: item.match, matchNumber: i + 1 });
    cursor = item.index + item.match.length;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), matchNumber: null });
  return segments;
}
