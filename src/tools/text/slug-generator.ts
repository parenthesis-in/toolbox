/** Pure slug generation for the Slug Generator tool. No DOM, no React. */

export type SlugSeparator = '-' | '_';

export interface SlugOptions {
  separator: SlugSeparator;
  /** Remove common English filler words before joining. */
  stripStopWords: boolean;
  /** 0 means unlimited; a positive value trims the slug at a word boundary when possible. */
  maxLength: number;
  /** Convert accented and special Latin letters to ASCII equivalents. */
  transliterate: boolean;
}

export const DEFAULT_SLUG_OPTIONS: SlugOptions = {
  separator: '-',
  stripStopWords: false,
  maxLength: 0,
  transliterate: true,
};

/** Filler words removed when "strip stop words" is enabled. */
export const SLUG_STOP_WORDS: readonly string[] = [
  'a', 'an', 'the', 'and', 'or', 'of', 'for', 'to', 'in', 'on', 'with',
  'how', 'what', 'when', 'where', 'which', 'who', 'why',
  'at', 'by', 'from', 'as', 'but', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'it', 'its', 'this', 'that', 'these', 'those', 'into', 'onto', 'over', 'under',
  'about', 'after', 'before', 'between', 'through', 'during', 'without', 'within',
  'not', 'no', 'so', 'too', 'very', 'can', 'will', 'just', 'if', 'then', 'than',
  'also', 'per', 'via',
];

const STOP_WORD_SET = new Set(SLUG_STOP_WORDS);

/** Letters that keep their shape under NFD and need an explicit ASCII mapping. */
const LATIN_EXTRAS: Record<string, string> = {
  ß: 'ss',
  æ: 'ae',
  œ: 'oe',
  ø: 'o',
  ł: 'l',
  đ: 'd',
  ð: 'd',
  þ: 'th',
  ħ: 'h',
  ı: 'i',
  ŋ: 'n',
  ĸ: 'k',
  ŧ: 't',
};

const LATIN_EXTRA_RE = /[ßæœøłđðþħıŋĸŧ]/g;
const COMBINING_MARKS_RE = /[\u0300-\u036f]/g;
const APOSTROPHES_RE = /['’‘`´]/g;
const ASCII_TOKENS_RE = /[a-z0-9]+/g;
const UNICODE_TOKENS_RE = /[\p{L}\p{N}\p{M}]+/gu;
const MAX_SAFE_LIMIT = 1000;

/**
 * Turn arbitrary text into a URL slug.
 *
 * With `transliterate` enabled (the default) accented letters are decomposed and
 * stripped to ASCII, and the result contains only lowercase `a–z`, `0–9` and the
 * separator. With transliteration disabled, Unicode letters are preserved.
 */
export function slugify(text: string, options: Partial<SlugOptions> = {}): string {
  const opts: SlugOptions = { ...DEFAULT_SLUG_OPTIONS, ...options };
  const separator: SlugSeparator = opts.separator === '_' ? '_' : '-';
  const maxLength = Number.isFinite(opts.maxLength) ? Math.min(MAX_SAFE_LIMIT, Math.max(0, Math.floor(opts.maxLength))) : 0;

  let working = text.toLowerCase().replace(APOSTROPHES_RE, '');
  if (opts.transliterate) {
    working = working.normalize('NFD').replace(COMBINING_MARKS_RE, '');
    working = working.replace(LATIN_EXTRA_RE, (char) => LATIN_EXTRAS[char] ?? char);
  }

  const rawTokens = working.match(opts.transliterate ? ASCII_TOKENS_RE : UNICODE_TOKENS_RE) ?? [];
  const tokens = opts.stripStopWords ? rawTokens.filter((token) => !STOP_WORD_SET.has(token)) : rawTokens;
  if (tokens.length === 0) return '';

  if (maxLength === 0) return tokens.join(separator);

  const lengthOf = (token: string) => (opts.transliterate ? token.length : Array.from(token).length);

  // Keep whole words while they fit so the slug never ends in the middle of a word.
  const kept: string[] = [];
  let used = 0;
  for (const token of tokens) {
    const added = kept.length === 0 ? lengthOf(token) : separator.length + lengthOf(token);
    if (used + added > maxLength) break;
    kept.push(token);
    used += added;
  }

  if (kept.length === 0) {
    // A single word is longer than the limit: truncate that word to fit.
    return Array.from(tokens[0]).slice(0, maxLength).join('');
  }
  return kept.join(separator);
}
