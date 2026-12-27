/**
 * Pure word-frequency analysis for the Word Frequency Counter tool.
 * No DOM, no React.
 */

export type FrequencySort = 'frequency' | 'alphabetical';

export interface FrequencyOptions {
  /** Merge "The" and "the" into one entry, shown in lower case (default true). */
  ignoreCase?: boolean;
  /** Drop common English function words such as "the", "and" and "of" (default false). */
  excludeStopWords?: boolean;
  /** Minimum word length in characters, 1–6 (default 2). */
  minWordLength?: number;
  /** Order of the returned entries (default "frequency"). */
  sortBy?: FrequencySort;
}

export interface FrequencyEntry {
  word: string;
  count: number;
  /** Share of counted words, as a percentage (count / totalWords × 100). */
  density: number;
}

export interface FrequencyResult {
  /** Every word token found in the text, before any filter. */
  totalTokens: number;
  /** Words that passed the filters and count toward density. */
  totalWords: number;
  /** Distinct words among the counted ones. */
  uniqueWords: number;
  /** Frequency rows, sorted according to `sortBy`. */
  entries: FrequencyEntry[];
}

export const MIN_WORD_LENGTH = 1;
export const MAX_WORD_LENGTH = 6;
export const DEFAULT_MIN_WORD_LENGTH = 2;

export const SORT_OPTIONS: Array<{ value: FrequencySort; label: string }> = [
  { value: 'frequency', label: 'By frequency' },
  { value: 'alphabetical', label: 'A to Z' },
];

export const WORD_LENGTH_OPTIONS: number[] = [1, 2, 3, 4, 5, 6];

/**
 * Common English stop words. Contractions use a straight apostrophe; input
 * apostrophes are normalized before lookup, so "don’t" matches too.
 */
export const STOP_WORDS: ReadonlySet<string> = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', "aren't", 'as', 'at',
  'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by',
  'can', "can't", 'cannot', 'could', "couldn't",
  'did', "didn't", 'do', 'does', "doesn't", 'doing', "don't", 'down', 'during',
  'each', 'few', 'for', 'from', 'further',
  'had', "hadn't", 'has', "hasn't", 'have', "haven't", 'having', 'he', "he'd", "he'll", "he's", 'her', 'here', "here's", 'hers', 'herself', 'him', 'himself', 'his', 'how', "how's",
  'i', "i'd", "i'll", "i'm", "i've", 'if', 'in', 'into', 'is', "isn't", 'it', "it's", 'its', 'itself',
  "let's", 'me', 'more', 'most', "mustn't", 'my', 'myself',
  'no', 'nor', 'not', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'ought', 'our', 'ours', 'ourselves', 'out', 'over', 'own',
  'same', "shan't", 'she', "she'd", "she'll", "she's", 'should', "shouldn't", 'so', 'some', 'such',
  'than', 'that', "that's", 'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there', "there's", 'these', 'they', "they'd", "they'll", "they're", "they've", 'this', 'those', 'through', 'to', 'too',
  'under', 'until', 'up', 'very',
  'was', "wasn't", 'we', "we'd", "we'll", "we're", "we've", 'were', "weren't", 'what', "what's", 'when', "when's", 'where', "where's", 'which', 'while', 'who', "who's", 'whom', 'why', "why's", 'with', "won't", 'would', "wouldn't",
  'you', "you'd", "you'll", "you're", "you've", 'your', 'yours', 'yourself', 'yourselves',
]);

/**
 * A word is a run of letters, digits or combining marks, optionally joined by
 * apostrophes or hyphens ("don't", "well-known"). Marks keep Devanagari and
 * other Indic words whole, and standalone punctuation never forms a word.
 */
const WORD_RE = /[\p{L}\p{N}\p{M}]+(?:['’\-][\p{L}\p{N}\p{M}]+)*/gu;
const CURLY_APOSTROPHE_RE = /’/g;

function compareAlphabetical(a: string, b: string): number {
  const lowerA = a.toLowerCase();
  const lowerB = b.toLowerCase();
  if (lowerA !== lowerB) return lowerA < lowerB ? -1 : 1;
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/**
 * Counts how often each word appears in `text`.
 *
 * Words are Unicode letter/number sequences. Tokens shorter than
 * `minWordLength` and (optionally) English stop words are left out of both the
 * counts and `totalWords`, so densities of the returned entries add up to
 * about 100%. Frequency ties are broken alphabetically.
 */
export function countWordFrequencies(text: string, options: FrequencyOptions = {}): FrequencyResult {
  const { ignoreCase = true, excludeStopWords = false, sortBy = 'frequency' } = options;
  const rawMin = options.minWordLength ?? DEFAULT_MIN_WORD_LENGTH;
  const minWordLength = Math.min(MAX_WORD_LENGTH, Math.max(MIN_WORD_LENGTH, Math.round(Number.isFinite(rawMin) ? rawMin : DEFAULT_MIN_WORD_LENGTH)));

  // NFC keeps accented letters in one canonical form so "café" typed two ways
  // counts as one word. Typographic apostrophes ("don’t") become straight ones.
  const tokens = text.normalize('NFC').match(WORD_RE) ?? [];
  const totalTokens = tokens.length;

  const counts = new Map<string, { word: string; count: number }>();
  let totalWords = 0;

  for (const token of tokens) {
    const length = Array.from(token).length;
    if (length < minWordLength) continue;
    const straight = token.replace(CURLY_APOSTROPHE_RE, "'");
    if (excludeStopWords && STOP_WORDS.has(straight.toLowerCase())) continue;

    const word = ignoreCase ? straight.toLowerCase() : straight;
    const existing = counts.get(word);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(word, { word, count: 1 });
    }
    totalWords += 1;
  }

  const entries: FrequencyEntry[] = [];
  for (const { word, count } of counts.values()) {
    entries.push({ word, count, density: totalWords === 0 ? 0 : (count / totalWords) * 100 });
  }

  if (sortBy === 'alphabetical') {
    entries.sort((a, b) => compareAlphabetical(a.word, b.word));
  } else {
    entries.sort((a, b) => b.count - a.count || compareAlphabetical(a.word, b.word));
  }

  return {
    totalTokens,
    totalWords,
    uniqueWords: counts.size,
    entries,
  };
}

function csvCell(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** Serializes entries as CSV with a header row and two-decimal densities. */
export function toFrequencyCsv(entries: FrequencyEntry[]): string {
  const rows = ['word,count,density_percent'];
  for (const entry of entries) {
    rows.push(`${csvCell(entry.word)},${entry.count},${entry.density.toFixed(2)}`);
  }
  return `${rows.join('\n')}\n`;
}
