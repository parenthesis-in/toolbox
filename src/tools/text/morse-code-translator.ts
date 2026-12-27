/**
 * Pure Morse code translation for the Morse Code Translator tool.
 * No DOM, no React. Uses International Morse Code (ITU-R M.1677-1).
 */

export type MorseMode = 'encode' | 'decode';

/** Letters are separated by one space and words by " / ". */
export const MORSE_LETTER_SEPARATOR = ' ';
export const MORSE_WORD_SEPARATOR = ' / ';

/** A–Z, 0–9 and common punctuation, mapped to their International Morse Code patterns. */
export const MORSE_CODE: Record<string, string> = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
  '0': '-----',
  '1': '.----',
  '2': '..---',
  '3': '...--',
  '4': '....-',
  '5': '.....',
  '6': '-....',
  '7': '--...',
  '8': '---..',
  '9': '----.',
  '.': '.-.-.-',
  ',': '--..--',
  '?': '..--..',
  "'": '.----.',
  '!': '-.-.--',
  '/': '-..-.',
  '(': '-.--.',
  ')': '-.--.-',
  '&': '.-...',
  ':': '---...',
  ';': '-.-.-.',
  '=': '-...-',
  '+': '.-.-.',
  '-': '-....-',
  _: '..--.-',
  '"': '.-..-.',
  $: '...-..-',
  '@': '.--.-.',
};

/** Reverse lookup: Morse pattern → character. */
export const MORSE_REVERSE: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(MORSE_CODE).map(([char, code]) => [code, char]),
);

export interface TextToMorseResult {
  /** Morse code with single spaces between letters and " / " between words. */
  output: string;
  /** Distinct characters that have no Morse pattern, in order of first appearance. */
  unsupported: string[];
  /** Total number of characters skipped (unsupported characters counted per occurrence). */
  skipped: number;
}

export interface MorseToTextResult {
  /** Decoded text in upper case; words are separated by single spaces. */
  output: string;
  /** Distinct Morse tokens that are not valid codes, in order of first appearance. */
  invalid: string[];
}

/**
 * Encodes plain text as Morse code. Letters are case-insensitive, any run of
 * whitespace separates words, and characters outside `MORSE_CODE` are skipped
 * and reported in `unsupported`.
 */
export function textToMorse(text: string): TextToMorseResult {
  const unsupported: string[] = [];
  const unsupportedSeen = new Set<string>();
  let skipped = 0;
  const encodedWords: string[] = [];

  for (const word of text.split(/\s+/)) {
    if (word === '') continue;
    const codes: string[] = [];
    for (const char of word) {
      const code = MORSE_CODE[char.toUpperCase()];
      if (code !== undefined) {
        codes.push(code);
      } else {
        skipped += 1;
        if (!unsupportedSeen.has(char)) {
          unsupportedSeen.add(char);
          unsupported.push(char);
        }
      }
    }
    if (codes.length > 0) encodedWords.push(codes.join(MORSE_LETTER_SEPARATOR));
  }

  return { output: encodedWords.join(MORSE_WORD_SEPARATOR), unsupported, skipped };
}

/**
 * Decodes Morse code into plain text. Letters are separated by whitespace,
 * words by "/" (spaces around the slash are optional), and blank word segments
 * are ignored. Tokens that do not match any entry in `MORSE_REVERSE` are
 * skipped and listed in `invalid`.
 */
export function morseToText(code: string): MorseToTextResult {
  const invalid: string[] = [];
  const invalidSeen = new Set<string>();
  const decodedWords: string[] = [];

  for (const segment of code.split('/')) {
    const tokens = segment.split(/\s+/).filter((token) => token !== '');
    let letters = '';
    for (const token of tokens) {
      const letter = MORSE_REVERSE[token];
      if (letter !== undefined) {
        letters += letter;
      } else if (!invalidSeen.has(token)) {
        invalidSeen.add(token);
        invalid.push(token);
      }
    }
    if (letters !== '') decodedWords.push(letters);
  }

  return { output: decodedWords.join(' '), invalid };
}

/** Characters shown in the compact on-page reference chart (A–Z, 0–9). */
export const MORSE_CHART_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
export const MORSE_CHART_DIGITS = '0123456789'.split('');
/** Punctuation and symbols supported beyond letters and digits. */
export const MORSE_CHART_SYMBOLS = Object.keys(MORSE_CODE).filter((key) => !/^[A-Z0-9]$/.test(key));
