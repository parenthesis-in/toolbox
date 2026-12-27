import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MIN_WORD_LENGTH,
  MAX_WORD_LENGTH,
  MIN_WORD_LENGTH,
  STOP_WORDS,
  countWordFrequencies,
  toFrequencyCsv,
  type FrequencyEntry,
} from './word-frequency-counter';

describe('countWordFrequencies', () => {
  it('counts words ignoring case and hyphens by default', () => {
    const result = countWordFrequencies('The cat and the hat. The cat!');
    expect(result.totalTokens).toBe(7);
    expect(result.totalWords).toBe(7);
    expect(result.uniqueWords).toBe(4);
    expect(result.entries.map((entry) => [entry.word, entry.count])).toEqual([
      ['the', 3],
      ['cat', 2],
      ['and', 1],
      ['hat', 1],
    ]);
  });

  it('computes density as count divided by counted words times 100', () => {
    const result = countWordFrequencies('The cat and the hat. The cat!');
    expect(result.entries[0].density).toBeCloseTo((3 / 7) * 100, 10);
    expect(result.entries[1].density).toBeCloseTo((2 / 7) * 100, 10);
    expect(result.entries[2].density).toBeCloseTo((1 / 7) * 100, 10);
    const sum = result.entries.reduce((total, entry) => total + entry.density, 0);
    expect(sum).toBeCloseTo(100, 10);
  });

  it('keeps separate rows for different letter cases when ignoreCase is off', () => {
    const result = countWordFrequencies('The cat the Cat THE', { ignoreCase: false });
    expect(result.entries).toEqual([
      { word: 'Cat', count: 1, density: 20 },
      { word: 'cat', count: 1, density: 20 },
      { word: 'THE', count: 1, density: 20 },
      { word: 'The', count: 1, density: 20 },
      { word: 'the', count: 1, density: 20 },
    ]);
  });

  it('sorts ties alphabetically ignoring case', () => {
    const result = countWordFrequencies('Zebra apple Mango', { ignoreCase: false });
    expect(result.entries.map((entry) => entry.word)).toEqual(['apple', 'Mango', 'Zebra']);
  });

  it('excludes stop words from counts, totals and density', () => {
    const result = countWordFrequencies('It is what it is', { excludeStopWords: true });
    expect(result.totalTokens).toBe(5);
    expect(result.totalWords).toBe(0);
    expect(result.uniqueWords).toBe(0);
    expect(result.entries).toEqual([]);

    const mixed = countWordFrequencies('The coffee is ready and the coffee is hot', { excludeStopWords: true });
    expect(mixed.totalTokens).toBe(9);
    expect(mixed.totalWords).toBe(4);
    expect(mixed.uniqueWords).toBe(3);
    expect(mixed.entries).toEqual([
      { word: 'coffee', count: 2, density: 50 },
      { word: 'hot', count: 1, density: 25 },
      { word: 'ready', count: 1, density: 25 },
    ]);
  });

  it('exposes a stop-word set with common function words and contractions', () => {
    expect(STOP_WORDS.has('the')).toBe(true);
    expect(STOP_WORDS.has('and')).toBe(true);
    expect(STOP_WORDS.has("don't")).toBe(true);
    expect(STOP_WORDS.has('coffee')).toBe(false);
    expect(DEFAULT_MIN_WORD_LENGTH).toBe(2);
    expect(MIN_WORD_LENGTH).toBe(1);
    expect(MAX_WORD_LENGTH).toBe(6);
  });

  it('applies the minimum word length to counts and totals', () => {
    const text = 'I am a fan of AI and a cat';
    const all = countWordFrequencies(text, { minWordLength: 1 });
    expect(all.totalTokens).toBe(9);
    expect(all.totalWords).toBe(9);
    expect(all.entries.find((entry) => entry.word === 'a')?.count).toBe(2);
    expect(all.entries.find((entry) => entry.word === 'i')?.count).toBe(1);

    const medium = countWordFrequencies(text, { minWordLength: 2 });
    expect(medium.totalTokens).toBe(9);
    expect(medium.totalWords).toBe(6);
    expect(medium.entries.map((entry) => entry.word)).toEqual(['ai', 'am', 'and', 'cat', 'fan', 'of']);
    expect(medium.entries.every((entry) => entry.word.length >= 2)).toBe(true);

    const long = countWordFrequencies(text, { minWordLength: 3 });
    expect(long.totalWords).toBe(3);
    expect(long.entries.map((entry) => [entry.word, entry.count])).toEqual([
      ['and', 1],
      ['cat', 1],
      ['fan', 1],
    ]);
    for (const entry of long.entries) expect(entry.density).toBeCloseTo(100 / 3, 10);
  });

  it('clamps the minimum word length to 1–6', () => {
    const text = 'a ab abcdefg abcdefgh';
    const low = countWordFrequencies(text, { minWordLength: 0 });
    expect(low.entries.map((entry) => entry.word)).toEqual(['a', 'ab', 'abcdefg', 'abcdefgh']);
    const high = countWordFrequencies(text, { minWordLength: 99 });
    expect(high.entries.map((entry) => entry.word)).toEqual(['abcdefg', 'abcdefgh']);
    const notANumber = countWordFrequencies(text, { minWordLength: Number.NaN });
    expect(notANumber.entries.map((entry) => entry.word)).toEqual(['ab', 'abcdefg', 'abcdefgh']);
  });

  it('keeps apostrophes and hyphens inside words and normalizes curly apostrophes', () => {
    const result = countWordFrequencies("Don't don’t well-known well-known", { ignoreCase: true });
    expect(result.entries).toEqual([
      { word: "don't", count: 2, density: 50 },
      { word: 'well-known', count: 2, density: 50 },
    ]);
    const noStop = countWordFrequencies("Don't don’t well-known", { excludeStopWords: true });
    expect(noStop.entries).toEqual([{ word: 'well-known', count: 1, density: 100 }]);
  });

  it('treats punctuation-only tokens as non-words', () => {
    const result = countWordFrequencies('hello, ... -- world! ???');
    expect(result.totalTokens).toBe(2);
    expect(result.entries.map((entry) => entry.word)).toEqual(['hello', 'world']);
    expect(countWordFrequencies('!!! --- ...')).toEqual({ totalTokens: 0, totalWords: 0, uniqueWords: 0, entries: [] });
  });

  it('handles accented letters, decomposed accents and Indic scripts', () => {
    const accented = countWordFrequencies('café Café cafe\u0301');
    expect(accented.entries.map((entry) => [entry.word, entry.count])).toEqual([['café', 3]]);

    const hindi = countWordFrequencies('नमस्ते नमस्ते दुनिया');
    expect(hindi.entries.map((entry) => [entry.word, entry.count])).toEqual([
      ['नमस्ते', 2],
      ['दुनिया', 1],
    ]);
    expect(hindi.totalWords).toBe(3);
  });

  it('ignores words shorter than the minimum length in other scripts too', () => {
    const result = countWordFrequencies('क क का का', { minWordLength: 2 });
    expect(result.totalWords).toBe(2);
    expect(result.entries).toEqual([{ word: 'का', count: 2, density: 100 }]);
  });

  it('sorts by frequency (default) or alphabetically', () => {
    const text = 'zebra apple mango apple zebra zebra';
    const byFrequency = countWordFrequencies(text);
    expect(byFrequency.entries.map((entry) => [entry.word, entry.count])).toEqual([
      ['zebra', 3],
      ['apple', 2],
      ['mango', 1],
    ]);
    const alphabetical = countWordFrequencies(text, { sortBy: 'alphabetical' });
    expect(alphabetical.entries.map((entry) => entry.word)).toEqual(['apple', 'mango', 'zebra']);
    expect(alphabetical.entries.find((entry) => entry.word === 'zebra')).toEqual({
      word: 'zebra',
      count: 3,
      density: 50,
    });
  });

  it('returns an empty result for empty or whitespace-only text', () => {
    expect(countWordFrequencies('')).toEqual({ totalTokens: 0, totalWords: 0, uniqueWords: 0, entries: [] });
    expect(countWordFrequencies('  \n\t ')).toEqual({ totalTokens: 0, totalWords: 0, uniqueWords: 0, entries: [] });
  });

  it('does not mutate the input and handles a single word', () => {
    const result = countWordFrequencies('Hello');
    expect(result).toEqual({
      totalTokens: 1,
      totalWords: 1,
      uniqueWords: 1,
      entries: [{ word: 'hello', count: 1, density: 100 }],
    });
  });
});

describe('toFrequencyCsv', () => {
  it('writes a header row and one row per entry with two-decimal densities', () => {
    const result = countWordFrequencies('coffee tea coffee coffee');
    expect(toFrequencyCsv(result.entries)).toBe(
      'word,count,density_percent\ncoffee,3,75.00\ntea,1,25.00\n',
    );
  });

  it('quotes cells that contain commas or double quotes', () => {
    const entries: FrequencyEntry[] = [
      { word: 'a,b', count: 2, density: 66.666 },
      { word: 'say "hi"', count: 1, density: 33.334 },
      { word: 'plain', count: 1, density: 0.005 },
    ];
    expect(toFrequencyCsv(entries)).toBe(
      'word,count,density_percent\n"a,b",2,66.67\n"say ""hi""",1,33.33\nplain,1,0.01\n',
    );
  });

  it('returns just the header for no entries', () => {
    expect(toFrequencyCsv([])).toBe('word,count,density_percent\n');
  });
});
