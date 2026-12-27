import { describe, expect, it } from 'vitest';
import {
  analyzeCharacters,
  checkLimit,
  countLines,
  countSentences,
  parseCharacterLimit,
} from './character-counter';

describe('analyzeCharacters', () => {
  it('returns zeroed statistics for empty input', () => {
    expect(analyzeCharacters('')).toEqual({
      characters: 0,
      charactersNoSpaces: 0,
      letters: 0,
      digits: 0,
      spaces: 0,
      punctuation: 0,
      words: 0,
      sentences: 0,
      lines: 0,
    });
  });

  it('classifies letters, digits, spaces, punctuation and words', () => {
    expect(analyzeCharacters('Hello, world!')).toEqual({
      characters: 13,
      charactersNoSpaces: 12,
      letters: 10,
      digits: 0,
      spaces: 1,
      punctuation: 2,
      words: 2,
      sentences: 1,
      lines: 1,
    });
  });

  it('splits letters, digits and spaces in mixed input', () => {
    const stats = analyzeCharacters('abc 123');
    expect(stats.characters).toBe(7);
    expect(stats.charactersNoSpaces).toBe(6);
    expect(stats.letters).toBe(3);
    expect(stats.digits).toBe(3);
    expect(stats.spaces).toBe(1);
    expect(stats.punctuation).toBe(0);
    expect(stats.words).toBe(2);
  });

  it('counts an emoji as a single character (code point)', () => {
    const stats = analyzeCharacters('Hi 🎉');
    expect(stats.characters).toBe(4);
    expect(stats.charactersNoSpaces).toBe(3);
    expect(stats.letters).toBe(2);
    expect(stats.spaces).toBe(1);
    expect(stats.punctuation).toBe(1);
    expect(stats.words).toBe(1);
    expect(stats.sentences).toBe(1);
  });

  it('measures astral symbols by code points, not UTF-16 units', () => {
    // 👨‍👩‍👧 = man + ZWJ + woman + ZWJ + girl = 5 code points (11 UTF-16 units), 3 of them symbols.
    const stats = analyzeCharacters('👨‍👩‍👧');
    expect(stats.characters).toBe(5);
    expect(stats.letters).toBe(0);
    expect(stats.punctuation).toBe(3);
    expect(stats.words).toBe(0);
  });

  it('counts lines, sentences and words across line breaks', () => {
    const stats = analyzeCharacters('One line.\nTwo lines.\n\nFour?');
    expect(stats.lines).toBe(4);
    expect(stats.sentences).toBe(3);
    expect(stats.words).toBe(5);
  });

  it('recognises non-Latin scripts and their combining marks', () => {
    const stats = analyzeCharacters('नमस्ते दुनिया');
    expect(stats.letters).toBe(12);
    expect(stats.spaces).toBe(1);
    expect(stats.words).toBe(2);
    expect(stats.charactersNoSpaces).toBe(12);
  });

  it('keeps contractions and hyphenated words together', () => {
    const stats = analyzeCharacters("It's a well-known fact, isn't it?");
    expect(stats.words).toBe(6);
    expect(stats.sentences).toBe(1);
    expect(stats.digits).toBe(0);
  });

  it('handles CRLF line endings', () => {
    const stats = analyzeCharacters('first\r\nsecond');
    expect(stats.lines).toBe(2);
    expect(stats.characters).toBe(13);
  });
});

describe('countSentences / countLines', () => {
  it('splits on terminal punctuation followed by whitespace', () => {
    expect(countSentences('Hello world. How are you? Great!')).toBe(3);
    expect(countSentences('Hello... World! Really?')).toBe(3);
  });

  it('does not split decimals or unpunctuated text', () => {
    expect(countSentences('3.14 is pi')).toBe(1);
    expect(countSentences('no punctuation here')).toBe(1);
  });

  it('returns 0 for empty or punctuation-only input', () => {
    expect(countSentences('')).toBe(0);
    expect(countSentences('   \n\t ')).toBe(0);
    expect(countSentences('...!!!')).toBe(0);
  });

  it('counts lines including empty trailing lines', () => {
    expect(countLines('')).toBe(0);
    expect(countLines('a')).toBe(1);
    expect(countLines('a\n')).toBe(2);
    expect(countLines('a\r\nb\nc')).toBe(3);
  });
});

describe('checkLimit', () => {
  it('reports remaining characters under the limit', () => {
    expect(checkLimit(100, 280)).toEqual({ remaining: 180, overBy: 0, isOver: false, percent: 36 });
  });

  it('treats an exact match as within the limit', () => {
    const status = checkLimit(280, 280);
    expect(status.isOver).toBe(false);
    expect(status.remaining).toBe(0);
    expect(status.overBy).toBe(0);
    expect(status.percent).toBe(100);
  });

  it('reports how far the text is over the limit and caps the bar at 100%', () => {
    expect(checkLimit(300, 280)).toEqual({ remaining: -20, overBy: 20, isOver: true, percent: 100 });
  });

  it('counts zero characters as 0% and ignores non-positive limits', () => {
    expect(checkLimit(0, 160).percent).toBe(0);
    expect(checkLimit(50, 0)).toEqual({ remaining: 0, overBy: 0, isOver: false, percent: 0 });
    expect(checkLimit(50, Number.NaN).isOver).toBe(false);
  });
});

describe('parseCharacterLimit', () => {
  it('treats blank input as no limit', () => {
    expect(parseCharacterLimit('')).toEqual({ limit: null, error: null });
    expect(parseCharacterLimit('   ')).toEqual({ limit: null, error: null });
  });

  it('parses positive whole numbers with surrounding spaces', () => {
    expect(parseCharacterLimit('280')).toEqual({ limit: 280, error: null });
    expect(parseCharacterLimit(' 160 ')).toEqual({ limit: 160, error: null });
  });

  it('rejects decimals, negative numbers, zero and text', () => {
    for (const bad of ['12.5', '-5', '0', 'abc', '1e3', '99999999999999999999']) {
      const parsed = parseCharacterLimit(bad);
      expect(parsed.limit).toBeNull();
      expect(parsed.error).toBeTruthy();
    }
  });
});
