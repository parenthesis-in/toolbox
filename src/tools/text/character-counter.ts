/** Pure character and text statistics for the Character Counter tool. No DOM, no React. */

export interface CharacterStats {
  /** Unicode code points, including spaces and line breaks. */
  characters: number;
  /** Code points that are not whitespace. */
  charactersNoSpaces: number;
  /** Unicode letters plus combining marks (so accented and Indic letters read naturally). */
  letters: number;
  /** Unicode number characters (0-9 and other numeric digits). */
  digits: number;
  /** Whitespace code points: spaces, tabs and line breaks. */
  spaces: number;
  /** Punctuation and symbol code points, emoji included. */
  punctuation: number;
  words: number;
  sentences: number;
  lines: number;
}

export interface CharacterLimitCheck {
  /** Characters still allowed; negative once the limit is exceeded. */
  remaining: number;
  /** How many characters sit beyond the limit (0 when within it). */
  overBy: number;
  isOver: boolean;
  /** Share of the limit used, rounded and capped at 100 for progress bars. */
  percent: number;
}

export interface CharacterLimitParse {
  limit: number | null;
  error: string | null;
}

const LETTER_RE = /[\p{L}\p{M}]/u;
const DIGIT_RE = /\p{N}/u;
const SPACE_RE = /\s/u;
const PUNCTUATION_RE = /[\p{P}\p{S}]/u;
// Mirrors the Word Counter tokenizer: runs of letters/numbers joined by apostrophes or hyphens.
const WORD_RE = /[\p{L}\p{N}][\p{L}\p{N}\p{M}'’-]*/gu;
const LINE_BREAK_RE = /\r\n|\r|\n/;

export function countSentences(text: string): number {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 0;
  return cleaned
    .split(/[.!?…]+(?=\s|$)/)
    .map((part) => part.trim())
    .filter((part) => /[\p{L}\p{N}]/u.test(part)).length;
}

export function countLines(text: string): number {
  if (text === '') return 0;
  return text.split(LINE_BREAK_RE).length;
}

/**
 * Counts characters as Unicode code points, so a surrogate-pair emoji such as 🎉
 * is one character rather than two UTF-16 units.
 */
export function analyzeCharacters(text: string): CharacterStats {
  let characters = 0;
  let charactersNoSpaces = 0;
  let letters = 0;
  let digits = 0;
  let spaces = 0;
  let punctuation = 0;

  for (const ch of text) {
    characters += 1;
    if (SPACE_RE.test(ch)) {
      spaces += 1;
      continue;
    }
    charactersNoSpaces += 1;
    if (LETTER_RE.test(ch)) letters += 1;
    else if (DIGIT_RE.test(ch)) digits += 1;
    else if (PUNCTUATION_RE.test(ch)) punctuation += 1;
  }

  return {
    characters,
    charactersNoSpaces,
    letters,
    digits,
    spaces,
    punctuation,
    words: text.match(WORD_RE)?.length ?? 0,
    sentences: countSentences(text),
    lines: countLines(text),
  };
}

/** Compare a character count against an optional positive limit. */
export function checkLimit(count: number, limit: number): CharacterLimitCheck {
  if (!Number.isFinite(limit) || limit <= 0) {
    return { remaining: 0, overBy: 0, isOver: false, percent: 0 };
  }
  const remaining = limit - count;
  return {
    remaining,
    overBy: Math.max(0, -remaining),
    isOver: remaining < 0,
    percent: Math.min(100, Math.max(0, Math.round((count / limit) * 100))),
  };
}

/** Parse the optional limit field. Blank input means "no limit". */
export function parseCharacterLimit(input: string): CharacterLimitParse {
  const trimmed = input.trim();
  if (trimmed === '') return { limit: null, error: null };
  if (!/^\d+$/.test(trimmed)) {
    return { limit: null, error: 'Enter a whole number for the character limit, or leave the field empty.' };
  }
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value <= 0) {
    return { limit: null, error: 'The character limit must be greater than zero.' };
  }
  return { limit: value, error: null };
}
