import { describe, expect, it } from 'vitest';
import {
  CLASSIC_OPENER,
  LOREM_LIMITS,
  SENTENCE_POOL,
  WORD_BANK,
  clampLoremCount,
  generateLorem,
  type LoremUnit,
} from './lorem-ipsum-generator';

const wordsOf = (text: string) => text.split(/\s+/).filter(Boolean);
const sentencesOf = (text: string) => (text.match(/[^.!?]+[.!?]+/g) ?? []).map((part) => part.trim());

/** Deterministic RNG that cycles through the provided values. */
function sequence(values: number[]): () => number {
  let index = 0;
  return () => values[index++ % values.length];
}

describe('lorem data', () => {
  it('has a classic opener and non-empty pools', () => {
    expect(CLASSIC_OPENER.startsWith('Lorem ipsum dolor sit amet')).toBe(true);
    expect(wordsOf(CLASSIC_OPENER)).toHaveLength(19);
    expect(SENTENCE_POOL.length).toBeGreaterThanOrEqual(10);
    expect(SENTENCE_POOL.every((sentence) => sentence.endsWith('.'))).toBe(true);
    expect(SENTENCE_POOL.some((sentence) => sentence.startsWith('Lorem'))).toBe(false);
    expect(WORD_BANK.length).toBeGreaterThan(40);
    expect(new Set(WORD_BANK).size).toBe(WORD_BANK.length);
    expect(WORD_BANK).not.toContain('lorem');
    expect(WORD_BANK).not.toContain('ipsum');
  });
});

describe('clampLoremCount', () => {
  it('clamps counts into the allowed range per unit', () => {
    expect(clampLoremCount('paragraphs', 0)).toBe(1);
    expect(clampLoremCount('paragraphs', -5)).toBe(1);
    expect(clampLoremCount('paragraphs', 999)).toBe(LOREM_LIMITS.paragraphs.max);
    expect(clampLoremCount('sentences', 12.9)).toBe(12);
    expect(clampLoremCount('words', Number.NaN)).toBe(1);
    expect(clampLoremCount('words', 50)).toBe(50);
  });

  it('keeps sensible limit ordering', () => {
    const units: LoremUnit[] = ['paragraphs', 'sentences', 'words'];
    for (const unit of units) {
      expect(LOREM_LIMITS[unit].min).toBe(1);
      expect(LOREM_LIMITS[unit].max).toBeGreaterThan(LOREM_LIMITS[unit].min);
    }
  });
});

describe('generateLorem — sentences', () => {
  it('generates the requested number of sentences', () => {
    for (const count of [1, 3, 7, 12]) {
      const output = generateLorem({ unit: 'sentences', count, startWithLorem: false, rng: Math.random });
      expect(sentencesOf(output)).toHaveLength(count);
      expect(output.endsWith('.')).toBe(true);
    }
  });

  it('opens with the classic sentence when requested', () => {
    const output = generateLorem({ unit: 'sentences', count: 4, startWithLorem: true, rng: sequence([0.1, 0.5, 0.9]) });
    expect(output.startsWith(CLASSIC_OPENER)).toBe(true);
    expect(sentencesOf(output)).toHaveLength(4);
    expect(output.split(CLASSIC_OPENER)).toHaveLength(2);
  });

  it('never starts with the classic phrase when the option is off', () => {
    for (let i = 0; i < 25; i += 1) {
      const output = generateLorem({ unit: 'sentences', count: 6, startWithLorem: false });
      expect(output.startsWith('Lorem ipsum')).toBe(false);
      expect(output).not.toMatch(/\bLorem ipsum\b/);
    }
  });

  it('returns exactly the opener for a single sentence with the opener enabled', () => {
    expect(generateLorem({ unit: 'sentences', count: 1, startWithLorem: true })).toBe(CLASSIC_OPENER);
  });

  it('does not repeat the same sentence back to back with a constant RNG', () => {
    const output = generateLorem({ unit: 'sentences', count: 5, startWithLorem: false, rng: () => 0 });
    const parts = sentencesOf(output);
    expect(parts).toHaveLength(5);
    for (let i = 1; i < parts.length; i += 1) expect(parts[i]).not.toBe(parts[i - 1]);
  });

  it('clamps the sentence count', () => {
    expect(sentencesOf(generateLorem({ unit: 'sentences', count: 0, startWithLorem: false }))).toHaveLength(1);
    expect(sentencesOf(generateLorem({ unit: 'sentences', count: 500, startWithLorem: false }))).toHaveLength(
      LOREM_LIMITS.sentences.max,
    );
  });
});

describe('generateLorem — paragraphs', () => {
  it('separates paragraphs with blank lines and builds 3–6 sentences each', () => {
    const output = generateLorem({ unit: 'paragraphs', count: 3, startWithLorem: false, rng: sequence([0, 0.25, 0.5, 0.75]) });
    const paragraphs = output.split('\n\n');
    expect(paragraphs).toHaveLength(3);
    for (const paragraph of paragraphs) {
      const parts = sentencesOf(paragraph);
      expect(parts.length).toBeGreaterThanOrEqual(3);
      expect(parts.length).toBeLessThanOrEqual(6);
      expect(paragraph).toBe(parts.join(' '));
      expect(paragraph).not.toMatch(/\bLorem ipsum\b/);
    }
  });

  it('puts the classic opening in the first paragraph only', () => {
    const output = generateLorem({ unit: 'paragraphs', count: 2, startWithLorem: true, rng: sequence([0.9, 0.5]) });
    const paragraphs = output.split('\n\n');
    expect(paragraphs).toHaveLength(2);
    expect(paragraphs[0].startsWith(CLASSIC_OPENER)).toBe(true);
    expect(paragraphs[1].startsWith(CLASSIC_OPENER)).toBe(false);
    expect(output.split(CLASSIC_OPENER)).toHaveLength(2);
  });

  it('clamps the paragraph count', () => {
    expect(generateLorem({ unit: 'paragraphs', count: 0, startWithLorem: false }).split('\n\n')).toHaveLength(1);
    expect(
      generateLorem({ unit: 'paragraphs', count: 1000, startWithLorem: false, rng: sequence([0, 0.5]) }).split('\n\n'),
    ).toHaveLength(LOREM_LIMITS.paragraphs.max);
  });
});

describe('generateLorem — words', () => {
  it('returns exactly the requested number of words', () => {
    for (const count of [1, 5, 19, 20, 75]) {
      const output = generateLorem({ unit: 'words', count, startWithLorem: false, rng: sequence([0.1, 0.4, 0.8]) });
      expect(wordsOf(output)).toHaveLength(count);
    }
  });

  it('starts with the classic phrase, truncated cleanly for short counts', () => {
    expect(generateLorem({ unit: 'words', count: 5, startWithLorem: true, rng: () => 0 })).toBe(
      'Lorem ipsum dolor sit amet',
    );
    expect(generateLorem({ unit: 'words', count: 8, startWithLorem: true, rng: () => 0 })).toBe(
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit',
    );
    const full = generateLorem({ unit: 'words', count: 19, startWithLorem: true, rng: () => 0 });
    expect(full).toBe(CLASSIC_OPENER);
    const longer = generateLorem({ unit: 'words', count: 25, startWithLorem: true, rng: () => 0 });
    expect(longer.startsWith(CLASSIC_OPENER)).toBe(true);
    expect(wordsOf(longer)).toHaveLength(25);
  });

  it('fills with lowercase words from the bank', () => {
    const output = generateLorem({ unit: 'words', count: 12, startWithLorem: false, rng: sequence([0, 1, 0.5]) });
    const parts = wordsOf(output);
    expect(parts).toHaveLength(12);
    for (const word of parts) expect(WORD_BANK).toContain(word);
    expect(output).not.toContain('Lorem');
  });

  it('clamps the word count', () => {
    expect(wordsOf(generateLorem({ unit: 'words', count: 0, startWithLorem: false }))).toHaveLength(1);
    expect(wordsOf(generateLorem({ unit: 'words', count: 100000, startWithLorem: false, rng: () => 0 }))).toHaveLength(
      LOREM_LIMITS.words.max,
    );
  });
});
