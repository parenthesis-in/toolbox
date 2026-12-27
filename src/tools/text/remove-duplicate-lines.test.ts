import { describe, expect, it } from 'vitest';
import { removeDuplicateLines } from './remove-duplicate-lines';

describe('removeDuplicateLines', () => {
  it('keeps the first occurrence and drops later duplicates', () => {
    const result = removeDuplicateLines('apple\nbanana\napple\ncherry\nbanana\napple');
    expect(result.output).toBe('apple\nbanana\ncherry');
    expect(result.inputLines).toBe(6);
    expect(result.outputLines).toBe(3);
    expect(result.removed).toBe(3);
    expect(result.duplicatesRemoved).toBe(3);
    expect(result.emptyRemoved).toBe(0);
    expect(result.duplicates).toEqual([
      { line: 'apple', count: 3 },
      { line: 'banana', count: 2 },
    ]);
  });

  it('returns an empty result for empty input', () => {
    expect(removeDuplicateLines('')).toEqual({
      output: '',
      inputLines: 0,
      outputLines: 0,
      removed: 0,
      duplicatesRemoved: 0,
      emptyRemoved: 0,
      duplicates: [],
    });
  });

  it('leaves text without duplicates untouched', () => {
    const result = removeDuplicateLines('one\ntwo\nthree');
    expect(result.output).toBe('one\ntwo\nthree');
    expect(result.removed).toBe(0);
    expect(result.duplicates).toEqual([]);
  });

  it('normalizes CRLF line endings', () => {
    const result = removeDuplicateLines('a\r\nb\r\na');
    expect(result.output).toBe('a\nb');
    expect(result.inputLines).toBe(3);
    expect(result.outputLines).toBe(2);
  });

  it('treats lines as equal ignoring case when caseInsensitive is on', () => {
    const result = removeDuplicateLines('Apple\napple\nAPPLE\nBanana', { caseInsensitive: true });
    expect(result.output).toBe('Apple\nBanana');
    expect(result.duplicates).toEqual([{ line: 'Apple', count: 3 }]);
    expect(result.duplicatesRemoved).toBe(2);
  });

  it('is case-sensitive by default', () => {
    const result = removeDuplicateLines('Apple\napple\nAPPLE');
    expect(result.output).toBe('Apple\napple\nAPPLE');
    expect(result.duplicates).toEqual([]);
  });

  it('trims whitespace and keeps the trimmed form when trimWhitespace is on', () => {
    const result = removeDuplicateLines('  alpha  \nalpha\nbeta \n  beta', { trimWhitespace: true });
    expect(result.output).toBe('alpha\nbeta');
    expect(result.duplicates).toEqual([
      { line: 'alpha', count: 2 },
      { line: 'beta', count: 2 },
    ]);
    expect(result.duplicatesRemoved).toBe(2);
  });

  it('keeps whitespace-only differences by default', () => {
    const result = removeDuplicateLines('alpha\nalpha \n alpha');
    expect(result.outputLines).toBe(3);
    expect(result.removed).toBe(0);
  });

  it('drops blank lines without counting them as duplicates when removeEmpty is on', () => {
    const result = removeDuplicateLines('a\n\n\nb\n   \n', { removeEmpty: true, trimWhitespace: true });
    expect(result.output).toBe('a\nb');
    expect(result.inputLines).toBe(6);
    expect(result.outputLines).toBe(2);
    expect(result.emptyRemoved).toBe(4);
    expect(result.duplicatesRemoved).toBe(0);
    expect(result.removed).toBe(4);
    expect(result.duplicates).toEqual([]);
  });

  it('de-duplicates repeated blank lines when removeEmpty is off', () => {
    const result = removeDuplicateLines('a\n\nb\n\nc');
    expect(result.output).toBe('a\n\nb\nc');
    expect(result.inputLines).toBe(5);
    expect(result.outputLines).toBe(4);
    expect(result.removed).toBe(1);
    expect(result.duplicates).toEqual([{ line: '', count: 2 }]);
  });

  it('combines case-insensitive and trim options', () => {
    const result = removeDuplicateLines('  Hello \nhello\nHELLO  \n world', {
      caseInsensitive: true,
      trimWhitespace: true,
    });
    expect(result.output).toBe('Hello\nworld');
    expect(result.removed).toBe(2);
    expect(result.duplicates).toEqual([{ line: 'Hello', count: 3 }]);
  });

  it('sorts the duplicate list by count and keeps first-seen order on ties', () => {
    const result = removeDuplicateLines('b\na\nc\nb\na\nb');
    expect(result.duplicates).toEqual([
      { line: 'b', count: 3 },
      { line: 'a', count: 2 },
    ]);
    expect(result.output).toBe('b\na\nc');
  });

  it('returns an empty output when every line is blank and removeEmpty is on', () => {
    const result = removeDuplicateLines('\n  \n', { removeEmpty: true });
    expect(result.output).toBe('');
    expect(result.outputLines).toBe(0);
    expect(result.inputLines).toBe(3);
    expect(result.removed).toBe(3);
    expect(result.emptyRemoved).toBe(3);
  });

  it('keeps removed equal to duplicates plus skipped blank lines', () => {
    const result = removeDuplicateLines('x\nx\n\ny\n\nx', { removeEmpty: true, caseInsensitive: true });
    expect(result.output).toBe('x\ny');
    expect(result.removed).toBe(4);
    expect(result.duplicatesRemoved).toBe(2);
    expect(result.emptyRemoved).toBe(2);
  });
});
