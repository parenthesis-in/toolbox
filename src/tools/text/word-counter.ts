/** Pure text analysis for the Word Counter tool. No DOM, no React. */

export interface KeywordCount {
  word: string;
  count: number;
}

export interface TextAnalysis {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  uniqueWords: number;
  longestWord: string;
  /** Minutes at 200 words per minute. */
  readingMinutes: number;
  /** Minutes at 130 words per minute. */
  speakingMinutes: number;
  topKeywords: KeywordCount[];
}

// Includes combining marks (\p{M}) so Indic scripts such as Devanagari stay one token.
const WORD_RE = /[\p{L}\p{N}][\p{L}\p{N}\p{M}'’-]*/gu;

const STOP_WORDS = new Set(
  (
    'a an and are as at be been but by can could did do does for from had has have he her his how i if in into is it its ' +
    'may me might more most my no not of on one only or other our out over said she should so some such than that the their ' +
    'them then there these they this those to too two up us very was we were what when where which who will with would you your ' +
    'about after again all also am any because before being between both down during each few further here just nor now off once ' +
    'own same should through under until while why'
  ).split(' '),
);

/** Words are runs of letters/numbers, optionally joined by apostrophes or hyphens. */
export function tokenize(text: string): string[] {
  const matches = text.match(WORD_RE) ?? [];
  return matches.map((word) => word.replace(/['’-]+$/g, '')).filter(Boolean);
}

export function countWords(text: string): number {
  return tokenize(text).length;
}

export function countSentences(text: string): number {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 0;
  const parts = cleaned
    .split(/[.!?…]+(?=\s|$)/)
    .map((part) => part.trim())
    .filter((part) => /[\p{L}\p{N}]/u.test(part));
  return parts.length;
}

export function countParagraphs(text: string): number {
  if (!text.trim()) return 0;
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean).length;
}

export function countLines(text: string): number {
  if (text === '') return 0;
  return text.split(/\r\n|\r|\n/).length;
}

/** Most frequent meaningful words (3+ letters, not a stop word). */
export function topKeywords(tokens: string[], limit = 5): KeywordCount[] {
  const counts = new Map<string, number>();
  for (const token of tokens) {
    const word = token.toLowerCase();
    if (word.length < 3 || STOP_WORDS.has(word) || /^\d+$/.test(word)) continue;
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
    .slice(0, limit);
}

export function analyzeText(text: string): TextAnalysis {
  const tokens = tokenize(text);
  const words = tokens.length;
  const characters = Array.from(text).length;
  const charactersNoSpaces = Array.from(text.replace(/\s/g, '')).length;
  const unique = new Set(tokens.map((t) => t.toLowerCase()));
  const longestWord = tokens.reduce((longest, word) => (word.length > longest.length ? word : longest), '');

  return {
    words,
    characters,
    charactersNoSpaces,
    sentences: countSentences(text),
    paragraphs: countParagraphs(text),
    lines: countLines(text),
    uniqueWords: unique.size,
    longestWord,
    readingMinutes: words / 200,
    speakingMinutes: words / 130,
    topKeywords: topKeywords(tokens),
  };
}

/** Format a fractional minute value as "1 min 20 sec" / "less than 1 min". */
export function formatDuration(minutes: number): string {
  if (minutes <= 0) return '0 sec';
  const totalSeconds = Math.round(minutes * 60);
  if (totalSeconds < 60) return `${totalSeconds} sec`;
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return secs === 0 ? `${mins} min` : `${mins} min ${secs} sec`;
}
