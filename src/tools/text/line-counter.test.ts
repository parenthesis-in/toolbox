import { describe, expect, it } from 'vitest';
import { analyzeLines, numberLines, splitLines } from './line-counter';

describe('splitLines', () => {
  it('handles LF, CRLF and CR line endings', () => {
    expect(splitLines('a\nb\r\nc\rd')).toEqual(['a', 'b', 'c', 'd']);
  });

  it('keeps a trailing empty line and returns nothing for empty input', () => {
    expect(splitLines('')).toEqual([]);
    expect(splitLines('a\n')).toEqual(['a', '']);
    expect(splitLines('\n')).toEqual(['', '']);
  });
});

describe('analyzeLines', () => {
  it('returns all zeros for empty input', () => {
    expect(analyzeLines('')).toEqual({
      totalLines: 0,
      nonEmptyLines: 0,
      emptyLines: 0,
      uniqueLines: 0,
      duplicateLines: 0,
      longestLine: '',
      longestLineLength: 0,
      longestLineNumber: 0,
      averageLineLength: 0,
      totalCharacters: 0,
      totalWords: 0,
    });
  });

  it('counts lines, blanks, duplicates and lengths', () => {
    const stats = analyzeLines('alpha\r\nbeta\r\nalpha\r\n\r\ngamma delta');
    expect(stats.totalLines).toBe(5);
    expect(stats.nonEmptyLines).toBe(4);
    expect(stats.emptyLines).toBe(1);
    expect(stats.uniqueLines).toBe(3);
    expect(stats.duplicateLines).toBe(1);
    expect(stats.longestLine).toBe('gamma delta');
    expect(stats.longestLineLength).toBe(11);
    expect(stats.longestLineNumber).toBe(5);
    expect(stats.averageLineLength).toBeCloseTo((5 + 4 + 5 + 11) / 4);
    expect(stats.totalCharacters).toBe(33);
    expect(stats.totalWords).toBe(5);
  });

  it('counts a trailing newline as an empty line', () => {
    const stats = analyzeLines('one\ntwo\n');
    expect(stats.totalLines).toBe(3);
    expect(stats.nonEmptyLines).toBe(2);
    expect(stats.emptyLines).toBe(1);
    expect(stats.uniqueLines).toBe(2);
    expect(stats.longestLine).toBe('one');
    expect(stats.longestLineNumber).toBe(1);
  });

  it('treats whitespace-only lines as empty and trims for comparison', () => {
    const stats = analyzeLines('  apple  \n   \napple\nbanana');
    expect(stats.totalLines).toBe(4);
    expect(stats.nonEmptyLines).toBe(3);
    expect(stats.emptyLines).toBe(1);
    expect(stats.uniqueLines).toBe(2);
    expect(stats.duplicateLines).toBe(1);
    expect(stats.longestLine).toBe('banana');
    expect(stats.longestLineLength).toBe(6);
    expect(stats.longestLineNumber).toBe(4);
  });

  it('is case-sensitive when counting unique lines', () => {
    const stats = analyzeLines('Alpha\nalpha\nALPHA');
    expect(stats.uniqueLines).toBe(3);
    expect(stats.duplicateLines).toBe(0);
  });

  it('handles whitespace-only input', () => {
    const blank = analyzeLines('   \n\t\n');
    expect(blank.totalLines).toBe(3);
    expect(blank.nonEmptyLines).toBe(0);
    expect(blank.emptyLines).toBe(3);
    expect(blank.uniqueLines).toBe(0);
    expect(blank.longestLine).toBe('');
    expect(blank.longestLineLength).toBe(0);
    expect(blank.longestLineNumber).toBe(0);
    expect(blank.averageLineLength).toBe(0);
    expect(blank.totalWords).toBe(0);
  });

  it('counts emoji as single characters', () => {
    const stats = analyzeLines('hi 🎉');
    expect(stats.longestLineLength).toBe(4);
    expect(stats.totalCharacters).toBe(4);
    expect(stats.totalWords).toBe(1);
  });
});

describe('numberLines', () => {
  it('prefixes each line starting at 1', () => {
    expect(numberLines('alpha\nbeta\ngamma')).toBe('1: alpha\n2: beta\n3: gamma');
  });

  it('returns an empty string for empty input', () => {
    expect(numberLines('')).toBe('');
  });

  it('normalises CRLF and handles blank lines without trailing spaces', () => {
    expect(numberLines('alpha\r\n\r\nbeta')).toBe('1: alpha\n2:\n3: beta');
  });

  it('supports a custom start and separator', () => {
    expect(numberLines('alpha\nbeta', { start: 0, separator: ') ' })).toBe('0) alpha\n1) beta');
    expect(numberLines('alpha', { start: 10, separator: '. ' })).toBe('10. alpha');
    expect(numberLines('alpha\nbeta', { separator: ' - ' })).toBe('1 - alpha\n2 - beta');
  });

  it('can skip empty lines and renumber consecutively', () => {
    expect(numberLines('alpha\n\n  \nbeta\n', { skipEmpty: true })).toBe('1: alpha\n2: beta');
  });

  it('handles input made only of line breaks', () => {
    expect(numberLines('\n\n', { skipEmpty: true })).toBe('');
    // Two line breaks create three empty lines: the first two and the trailing one.
    expect(numberLines('\n\n')).toBe('1:\n2:\n3:');
    expect(numberLines('\n', { separator: ' ' })).toBe('1\n2');
  });
});
