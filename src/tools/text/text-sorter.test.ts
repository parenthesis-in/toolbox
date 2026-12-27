import { describe, expect, it } from 'vitest';
import { compareLines, sortLines } from './text-sorter';

describe('compareLines', () => {
  it('orders ascending by default and flips for descending', () => {
    expect(compareLines('apple', 'banana')).toBeLessThan(0);
    expect(compareLines('apple', 'banana', { direction: 'desc' })).toBeGreaterThan(0);
    expect(compareLines('apple', 'apple')).toBe(0);
  });

  it('folds case only when caseInsensitive is on', () => {
    expect(compareLines('Apple', 'apple', { caseInsensitive: true })).toBe(0);
    expect(compareLines('Apple', 'apple')).not.toBe(0);
  });

  it('compares digit runs by value when numeric is on', () => {
    expect(compareLines('item 2', 'item 10')).toBeGreaterThan(0);
    expect(compareLines('item 2', 'item 10', { numeric: true })).toBeLessThan(0);
  });
});

describe('sortLines', () => {
  it('returns an empty result for empty input', () => {
    expect(sortLines('')).toEqual({
      output: '',
      inputLines: 0,
      outputLines: 0,
      removedEmpty: 0,
      removedDuplicates: 0,
    });
  });

  it('sorts ascending', () => {
    const result = sortLines('banana\ncherry\napple');
    expect(result.output).toBe('apple\nbanana\ncherry');
    expect(result.inputLines).toBe(3);
    expect(result.outputLines).toBe(3);
    expect(result.removedEmpty).toBe(0);
    expect(result.removedDuplicates).toBe(0);
  });

  it('sorts descending', () => {
    expect(sortLines('b\na\nc', { direction: 'desc' }).output).toBe('c\nb\na');
  });

  it('keeps a stable order for lines that compare equal', () => {
    // Case-insensitive ascending: both "banana" lines tie, so input order (Banana, banana) is kept.
    const asc = sortLines('Banana\napple\nbanana\nCherry', { caseInsensitive: true });
    expect(asc.output).toBe('apple\nBanana\nbanana\nCherry');
    const desc = sortLines('Banana\napple\nbanana\nCherry', { caseInsensitive: true, direction: 'desc' });
    expect(desc.output).toBe('Cherry\nBanana\nbanana\napple');
  });

  it('orders mixed case by locale when caseInsensitive is off', () => {
    const result = sortLines('banana\nApple\ncherry');
    expect(result.output).toBe('Apple\nbanana\ncherry');
  });

  it('sorts numbers naturally when numeric is on', () => {
    const input = 'item 10\nitem 2\nitem 1';
    expect(sortLines(input, { numeric: true }).output).toBe('item 1\nitem 2\nitem 10');
    expect(sortLines(input).output).toBe('item 1\nitem 10\nitem 2');
    expect(sortLines('10\n2\n1', { numeric: true, direction: 'desc' }).output).toBe('10\n2\n1');
  });

  it('removes blank and whitespace-only lines when removeEmpty is on', () => {
    const result = sortLines('b\n\n  \na', { removeEmpty: true });
    expect(result.output).toBe('a\nb');
    expect(result.inputLines).toBe(4);
    expect(result.outputLines).toBe(2);
    expect(result.removedEmpty).toBe(2);
    expect(result.removedDuplicates).toBe(0);
  });

  it('keeps blank lines when removeEmpty is off', () => {
    const result = sortLines('b\n\na', { removeEmpty: false });
    expect(result.outputLines).toBe(3);
    expect(result.removedEmpty).toBe(0);
    expect(result.output.split('\n')[0]).toBe('');
  });

  it('removes duplicates using the case setting', () => {
    const insensitive = sortLines('apple\nbanana\napple\nApple', {
      caseInsensitive: true,
      removeDuplicates: true,
    });
    expect(insensitive.output).toBe('apple\nbanana');
    expect(insensitive.removedDuplicates).toBe(2);
    expect(insensitive.outputLines).toBe(2);

    const sensitive = sortLines('apple\nbanana\napple\nApple', { removeDuplicates: true });
    expect(sensitive.output).toBe('apple\nApple\nbanana');
    expect(sensitive.removedDuplicates).toBe(1);
  });

  it('does not count dropped blank lines as duplicates', () => {
    const result = sortLines('a\n\na\n', { removeEmpty: true, removeDuplicates: true });
    expect(result.output).toBe('a');
    expect(result.inputLines).toBe(4);
    expect(result.outputLines).toBe(1);
    expect(result.removedEmpty).toBe(2);
    expect(result.removedDuplicates).toBe(1);
  });

  it('normalizes CRLF line endings', () => {
    const result = sortLines('b\r\na\r\nb');
    expect(result.output).toBe('a\nb\nb');
    expect(result.inputLines).toBe(3);
  });

  it('returns zero output lines when every line is removed', () => {
    const result = sortLines('\n   \n', { removeEmpty: true });
    expect(result.output).toBe('');
    expect(result.outputLines).toBe(0);
    expect(result.removedEmpty).toBe(3);
  });
});
