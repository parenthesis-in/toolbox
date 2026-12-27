/** Pure case conversion for the Case Converter tool. No DOM, no React. */

export type CaseMode = 'upper' | 'lower' | 'title' | 'sentence' | 'camel' | 'pascal' | 'snake' | 'kebab';

export interface CaseModeOption {
  value: CaseMode;
  label: string;
}

export const CASE_MODES: CaseModeOption[] = [
  { value: 'upper', label: 'UPPERCASE' },
  { value: 'lower', label: 'lowercase' },
  { value: 'title', label: 'Title Case' },
  { value: 'sentence', label: 'Sentence case' },
  { value: 'camel', label: 'camelCase' },
  { value: 'pascal', label: 'PascalCase' },
  { value: 'snake', label: 'snake_case' },
  { value: 'kebab', label: 'kebab-case' },
];

const LINE_BREAK_RE = /\r\n|\r|\n/;

/**
 * Short joining words (articles, conjunctions and prepositions of up to three letters)
 * that stay lowercase inside Title Case unless they open or close a line. Longer
 * prepositions such as "over" and "with" are capitalized, following AP style.
 */
const MINOR_WORDS = new Set([
  'a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'nor', 'of', 'off', 'on', 'or',
  'out', 'per', 'so', 'the', 'to', 'up', 'via', 'vs', 'yet',
]);

// A Title Case token: letters/numbers, optionally joined by apostrophes (so "don't" stays one word).
const TITLE_TOKEN_RE = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;
// A colon, dash or sentence terminator starts a new Title Case segment.
const SEGMENT_BREAK_RE = /[:—–]|[.!?…](?=\s|$)/;

function capitalizeFirstLetter(value: string): string {
  return value.replace(/\p{L}/u, (ch) => ch.toUpperCase());
}

/**
 * Split one line into plain words for camelCase, PascalCase, snake_case and kebab-case.
 * Handles existing camelCase / PascalCase boundaries, ALLCAPS acronyms, separators and
 * apostrophes ("don't" becomes "dont").
 */
export function splitWords(line: string): string[] {
  const spaced = line
    .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, '$1 $2')
    .replace(/([\p{L}\p{N}])['’](?=[\p{L}\p{N}])/gu, '$1');
  return spaced.match(/[\p{L}\p{N}\p{M}]+/gu) ?? [];
}

function titleCaseLine(line: string): string {
  const tokens = line.match(TITLE_TOKEN_RE);
  if (!tokens || tokens.length === 0) return line;
  const total = tokens.length;
  let index = 0;
  let previousEnd = 0;

  return line.replace(TITLE_TOKEN_RE, (token: string, offset: number) => {
    const position = index;
    index += 1;
    const startsSegment = position === 0 || SEGMENT_BREAK_RE.test(line.slice(previousEnd, offset));
    previousEnd = offset + token.length;
    const lower = token.toLowerCase();
    if (!startsSegment && position !== total - 1 && MINOR_WORDS.has(lower)) return lower;
    return capitalizeFirstLetter(lower);
  });
}

function sentenceCaseLine(line: string): string {
  const lowered = line.toLowerCase().replace(/\bi\b/g, 'I');
  return capitalizeFirstLetter(lowered).replace(
    /([.!?…]+["'”’)\]]*\s+["'“‘(\[]*)(\p{L})/gu,
    (_match, prefix: string, letter: string) => prefix + letter.toUpperCase(),
  );
}

type JoinedMode = 'camel' | 'pascal' | 'snake' | 'kebab';

function joinWords(words: string[], mode: JoinedMode): string {
  if (words.length === 0) return '';
  const lowered = words.map((word) => word.toLowerCase());
  switch (mode) {
    case 'camel':
      return lowered[0] + lowered.slice(1).map(capitalizeFirstLetter).join('');
    case 'pascal':
      return lowered.map(capitalizeFirstLetter).join('');
    case 'snake':
      return lowered.join('_');
    case 'kebab':
      return lowered.join('-');
  }
}

function mapLines(text: string, transform: (line: string) => string): string {
  if (text === '') return '';
  return text.split(LINE_BREAK_RE).map(transform).join('\n');
}

export function toUpper(text: string): string {
  return mapLines(text, (line) => line.toUpperCase());
}

export function toLower(text: string): string {
  return mapLines(text, (line) => line.toLowerCase());
}

/** Capitalizes each significant word; minor words stay lowercase unless they open, close or follow a break. */
export function toTitleCase(text: string): string {
  return mapLines(text, titleCaseLine);
}

/** Lowercases everything, then capitalizes the first letter of each line and sentence (plus the pronoun "I"). */
export function toSentenceCase(text: string): string {
  return mapLines(text, sentenceCaseLine);
}

export function toCamelCase(text: string): string {
  return mapLines(text, (line) => joinWords(splitWords(line), 'camel'));
}

export function toPascalCase(text: string): string {
  return mapLines(text, (line) => joinWords(splitWords(line), 'pascal'));
}

export function toSnakeCase(text: string): string {
  return mapLines(text, (line) => joinWords(splitWords(line), 'snake'));
}

export function toKebabCase(text: string): string {
  return mapLines(text, (line) => joinWords(splitWords(line), 'kebab'));
}

/** Convert text to the requested case style. Each line is converted on its own, so line breaks survive. */
export function convertCase(text: string, mode: CaseMode): string {
  switch (mode) {
    case 'upper':
      return toUpper(text);
    case 'lower':
      return toLower(text);
    case 'title':
      return toTitleCase(text);
    case 'sentence':
      return toSentenceCase(text);
    case 'camel':
      return toCamelCase(text);
    case 'pascal':
      return toPascalCase(text);
    case 'snake':
      return toSnakeCase(text);
    case 'kebab':
      return toKebabCase(text);
  }
}
