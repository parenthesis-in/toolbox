/** Pure text reversal helpers for the Text Reverser tool. No DOM, no React. */

export type ReverseMode = 'characters' | 'words' | 'lines';

export interface ReverseModeOption {
  value: ReverseMode;
  label: string;
}

export const REVERSE_MODES: ReverseModeOption[] = [
  { value: 'characters', label: 'Characters' },
  { value: 'words', label: 'Words' },
  { value: 'lines', label: 'Lines' },
];

export interface ReverseOptions {
  /**
   * Used by the characters and words modes: when true, the order of the lines is
   * flipped top-to-bottom as well. The lines mode always reverses line order.
   */
  reverseLineOrder?: boolean;
}

const LINE_BREAK_RE = /\r\n|\r|\n/;

function reverseCodePoints(line: string): string {
  return Array.from(line).reverse().join('');
}

function reverseWordsInLine(line: string): string {
  if (line === '') return '';
  // Splitting on a capturing group keeps every whitespace run at its original position.
  const parts = line.split(/(\s+)/);
  const words = parts.filter((part) => part !== '' && !/^\s+$/.test(part)).reverse();
  let wordIndex = 0;
  return parts
    .map((part) => {
      if (part === '') return '';
      if (/^\s+$/.test(part)) return part;
      const next = words[wordIndex];
      wordIndex += 1;
      return next;
    })
    .join('');
}

/**
 * Reverses every line by Unicode code point, so emoji built from surrogate pairs
 * (🎉) survive intact. Line breaks are kept and lines stay in their original order
 * unless `reverseLineOrder` is set.
 */
export function reverseCharacters(text: string, options: ReverseOptions = {}): string {
  if (text === '') return '';
  const lines = text.split(LINE_BREAK_RE).map(reverseCodePoints);
  if (options.reverseLineOrder) lines.reverse();
  return lines.join('\n');
}

/**
 * Reverses the order of the words on each line while leaving spacing and line
 * breaks exactly where they were. Punctuation stays attached to its word.
 */
export function reverseWords(text: string, options: ReverseOptions = {}): string {
  if (text === '') return '';
  const lines = text.split(LINE_BREAK_RE).map(reverseWordsInLine);
  if (options.reverseLineOrder) lines.reverse();
  return lines.join('\n');
}

/** Flips the order of lines: the last line becomes the first. */
export function reverseLines(text: string): string {
  if (text === '') return '';
  return text.split(LINE_BREAK_RE).reverse().join('\n');
}

export function reverseText(text: string, mode: ReverseMode, options: ReverseOptions = {}): string {
  switch (mode) {
    case 'characters':
      return reverseCharacters(text, options);
    case 'words':
      return reverseWords(text, options);
    case 'lines':
      return reverseLines(text);
  }
}
