/** Pure lorem ipsum generator. No DOM, no React. */

export type LoremUnit = 'paragraphs' | 'sentences' | 'words';

export interface LoremOptions {
  unit: LoremUnit;
  count: number;
  startWithLorem: boolean;
  /** Injectable random source for deterministic tests; defaults to Math.random. */
  rng?: () => number;
}

export interface LoremLimit {
  min: number;
  max: number;
  label: string;
  singular: string;
}

export const LOREM_LIMITS: Record<LoremUnit, LoremLimit> = {
  paragraphs: { min: 1, max: 20, label: 'Paragraphs', singular: 'paragraph' },
  sentences: { min: 1, max: 50, label: 'Sentences', singular: 'sentence' },
  words: { min: 1, max: 200, label: 'Words', singular: 'word' },
};

/** The classic nineteen-word opening sentence. */
export const CLASSIC_OPENER =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.';

/** Classic lorem sentences used for paragraph and sentence units (never the opener). */
export const SENTENCE_POOL: readonly string[] = [
  'Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
  'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
  'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.',
  'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
  'Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium.',
  'Totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo.',
  'Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit.',
  'Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet, consectetur, adipisci velit.',
  'Ut enim ad minima veniam, quis nostrum exercitationem ullam corporis suscipit laboriosam.',
  'Quis autem vel eum iure reprehenderit qui in ea voluptate velit esse quam nihil molestiae consequatur.',
  'At vero eos et accusamus et iusto odio dignissimos ducimus qui blanditiis praesentium voluptatum deleniti atque corrupti.',
  'Nam libero tempore, cum soluta nobis est eligendi optio cumque nihil impedit quo minus id quod maxime placeat facere possimus.',
  'Temporibus autem quibusdam et aut officiis debitis aut rerum necessitatibus saepe eveniet ut et voluptates repudiandae sint et molestiae non recusandae.',
  'Itaque earum rerum hic tenetur a sapiente delectus, ut aut reiciendis voluptatibus maiores alias consequatur aut perferendis doloribus asperiores repellat.',
];

/**
 * Lowercase lorem vocabulary. "lorem" and "ipsum" are deliberately absent so the
 * classic opener only appears when `startWithLorem` is enabled.
 */
const WORD_SOURCE =
  'dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ' +
  'enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat ' +
  'duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur ' +
  'excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum';

export const WORD_BANK: readonly string[] = Array.from(new Set(WORD_SOURCE.split(' ')));

const CLASSIC_OPENER_WORDS: readonly string[] = CLASSIC_OPENER.split(' ');
const PARAGRAPH_MIN_SENTENCES = 3;
const PARAGRAPH_MAX_SENTENCES = 6;

/** Clamp a requested count into the supported range, rounding down and falling back to the minimum. */
export function clampLoremCount(unit: LoremUnit, count: number): number {
  const { min, max } = LOREM_LIMITS[unit];
  if (!Number.isFinite(count)) return min;
  return Math.min(max, Math.max(min, Math.trunc(count)));
}

function randomIndex(length: number, rng: () => number): number {
  const raw = rng();
  const safe = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.999999999) : 0;
  return Math.floor(safe * length);
}

function pick<T>(items: readonly T[], rng: () => number): T {
  return items[randomIndex(items.length, rng)];
}

/** Pick a pool sentence, stepping to the next one if the random choice repeats the previous sentence. */
function pickSentence(rng: () => number, previous?: string): string {
  const candidate = pick(SENTENCE_POOL, rng);
  if (previous === undefined || candidate !== previous) return candidate;
  return SENTENCE_POOL[(SENTENCE_POOL.indexOf(candidate) + 1) % SENTENCE_POOL.length];
}

function sentenceCount(rng: () => number): number {
  return PARAGRAPH_MIN_SENTENCES + randomIndex(PARAGRAPH_MAX_SENTENCES - PARAGRAPH_MIN_SENTENCES + 1, rng);
}

/**
 * Generate lorem ipsum placeholder text.
 *
 * - `paragraphs`: `count` paragraphs separated by blank lines, each 3–6 sentences.
 * - `sentences`: exactly `count` sentences joined by single spaces.
 * - `words`: exactly `count` space-separated words.
 *
 * Counts are clamped to `LOREM_LIMITS[unit]`. When `startWithLorem` is true the
 * output opens with (the start of) the classic "Lorem ipsum dolor sit amet…" sentence.
 */
export function generateLorem(options: LoremOptions): string {
  const { unit, startWithLorem } = options;
  const count = clampLoremCount(unit, options.count);
  const rng = options.rng ?? Math.random;

  if (unit === 'words') {
    const words: string[] = [];
    if (startWithLorem) {
      const prefix = CLASSIC_OPENER_WORDS.slice(0, count);
      if (count < CLASSIC_OPENER_WORDS.length) {
        // Drop punctuation that would dangle once the opener is cut short.
        prefix[prefix.length - 1] = prefix[prefix.length - 1].replace(/[,.;:]+$/, '');
      }
      words.push(...prefix);
    }
    while (words.length < count) words.push(pick(WORD_BANK, rng));
    return words.join(' ');
  }

  if (unit === 'sentences') {
    const sentences: string[] = [];
    if (startWithLorem) sentences.push(CLASSIC_OPENER);
    while (sentences.length < count) {
      sentences.push(pickSentence(rng, sentences[sentences.length - 1]));
    }
    return sentences.join(' ');
  }

  const paragraphs: string[] = [];
  for (let p = 0; p < count; p += 1) {
    const target = sentenceCount(rng);
    const sentences: string[] = [];
    if (startWithLorem && p === 0) sentences.push(CLASSIC_OPENER);
    while (sentences.length < target) {
      sentences.push(pickSentence(rng, sentences[sentences.length - 1]));
    }
    paragraphs.push(sentences.join(' '));
  }
  return paragraphs.join('\n\n');
}
