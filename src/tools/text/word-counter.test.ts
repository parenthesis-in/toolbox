import { describe, expect, it } from 'vitest';
import {
  analyzeText,
  countLines,
  countParagraphs,
  countSentences,
  countWords,
  formatDuration,
  topKeywords,
  tokenize,
} from './word-counter';

describe('tokenize / countWords', () => {
  it('counts simple words', () => {
    expect(countWords('The quick brown fox jumps over the lazy dog')).toBe(9);
  });

  it('handles empty and whitespace input', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('   \n\t  ')).toBe(0);
  });

  it('keeps contractions and hyphenated words as one word', () => {
    expect(tokenize("It's a well-known fact")).toEqual(["It's", 'a', 'well-known', 'fact']);
  });

  it('handles punctuation and unicode letters', () => {
    expect(countWords('नमस्ते दुनिया! Hello, world…')).toBe(4);
    expect(countWords('one,two;three')).toBe(3);
  });
});

describe('countSentences', () => {
  it('counts sentences by terminal punctuation', () => {
    expect(countSentences('Hello world. How are you? Great!')).toBe(3);
  });

  it('returns 0 for empty input and 1 for an unterminated sentence', () => {
    expect(countSentences('')).toBe(0);
    expect(countSentences('no punctuation here')).toBe(1);
  });
});

describe('countParagraphs / countLines', () => {
  it('treats blank lines as paragraph separators', () => {
    expect(countParagraphs('First paragraph.\n\nSecond paragraph.\n\n\nThird.')).toBe(3);
    expect(countParagraphs('Single line\nstill same paragraph')).toBe(1);
  });

  it('counts lines including empty ones', () => {
    expect(countLines('a\nb\nc')).toBe(3);
    expect(countLines('a\n')).toBe(2);
    expect(countLines('')).toBe(0);
  });
});

describe('topKeywords', () => {
  it('ignores stop words and short words and sorts by frequency', () => {
    const result = topKeywords(tokenize('The browser tool is a browser tool for the browser'));
    expect(result[0]).toEqual({ word: 'browser', count: 3 });
    expect(result[1]).toEqual({ word: 'tool', count: 2 });
    expect(result.some((k) => k.word === 'the')).toBe(false);
  });
});

describe('analyzeText', () => {
  it('computes all statistics for a sample', () => {
    const text = 'Hello world. This is a test.\n\nSecond paragraph here.';
    const stats = analyzeText(text);
    expect(stats.words).toBe(9);
    expect(stats.characters).toBe(text.length);
    expect(stats.charactersNoSpaces).toBe(text.replace(/\s/g, '').length);
    expect(stats.sentences).toBe(3);
    expect(stats.paragraphs).toBe(2);
    expect(stats.lines).toBe(3);
    expect(stats.uniqueWords).toBe(9);
    expect(stats.longestWord).toBe('paragraph');
    expect(stats.readingMinutes).toBeCloseTo(9 / 200);
    expect(stats.topKeywords.map((k) => k.word)).toContain('paragraph');
  });

  it('returns zeroed stats for empty input', () => {
    const stats = analyzeText('');
    expect(stats).toMatchObject({ words: 0, characters: 0, sentences: 0, paragraphs: 0, lines: 0, uniqueWords: 0 });
    expect(stats.topKeywords).toEqual([]);
  });

  it('counts emoji as characters, not words', () => {
    const stats = analyzeText('Hi 🎉');
    expect(stats.words).toBe(1);
    expect(stats.characters).toBe(4);
  });
});

describe('formatDuration', () => {
  it('formats seconds and minutes', () => {
    expect(formatDuration(0)).toBe('0 sec');
    expect(formatDuration(30 / 200)).toBe('9 sec');
    expect(formatDuration(1.5)).toBe('1 min 30 sec');
    expect(formatDuration(3)).toBe('3 min');
  });
});
