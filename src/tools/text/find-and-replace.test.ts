import { describe, expect, it } from 'vitest';
import { escapeRegExp, findAndReplace, type FindReplaceOptions } from './find-and-replace';

const literal: FindReplaceOptions = { caseSensitive: false, wholeWord: false, regex: false };
const regex: FindReplaceOptions = { caseSensitive: false, wholeWord: false, regex: true };

describe('escapeRegExp', () => {
  it('escapes regex metacharacters', () => {
    expect(escapeRegExp('a.b*c?')).toBe('a\\.b\\*c\\?');
    expect(escapeRegExp('(a+b)[c]{2}^$|\\')).toBe('\\(a\\+b\\)\\[c\\]\\{2\\}\\^\\$\\|\\\\');
    expect(escapeRegExp('plain text')).toBe('plain text');
  });
});

describe('findAndReplace — literal mode', () => {
  it('replaces every occurrence case-insensitively by default', () => {
    expect(findAndReplace('Cat cat CAT', 'cat', 'dog', literal)).toEqual({ output: 'dog dog dog', matches: 3 });
  });

  it('respects case sensitivity', () => {
    const result = findAndReplace('Cat cat CAT', 'cat', 'dog', { ...literal, caseSensitive: true });
    expect(result).toEqual({ output: 'Cat dog CAT', matches: 1 });
  });

  it('treats regex metacharacters literally', () => {
    const result = findAndReplace('a.b axb a.b (test)', 'a.b', 'X', literal);
    expect(result).toEqual({ output: 'X axb X (test)', matches: 2 });
    expect(findAndReplace('[draft] note [draft]', '[draft]', '[final]', literal)).toEqual({
      output: '[final] note [final]',
      matches: 2,
    });
  });

  it('escapes "$" sequences in the replacement in literal mode', () => {
    const result = findAndReplace('price: 5', '5', '$& $1 $$', literal);
    expect(result.output).toBe('price: $& $1 $$');
    expect(result.matches).toBe(1);
  });

  it('matches whole words only, including unicode letters', () => {
    expect(findAndReplace('cat catalog scatter cat', 'cat', 'dog', { ...literal, wholeWord: true })).toEqual({
      output: 'dog catalog scatter dog',
      matches: 2,
    });
    expect(findAndReplace('café cafés café', 'café', 'tea', { ...literal, wholeWord: true })).toEqual({
      output: 'tea cafés tea',
      matches: 2,
    });
  });

  it('handles multi-word phrases and multiline text', () => {
    const result = findAndReplace('one two\none two\none', 'one two', 'three', literal);
    expect(result).toEqual({ output: 'three\nthree\none', matches: 2 });
  });

  it('returns the input unchanged when nothing matches', () => {
    expect(findAndReplace('hello', 'xyz', 'abc', literal)).toEqual({ output: 'hello', matches: 0 });
  });

  it('deletes matches when the replacement is empty', () => {
    expect(findAndReplace('a-a-a', '-', '', literal)).toEqual({ output: 'aaa', matches: 2 });
  });
});

describe('findAndReplace — regex mode', () => {
  it('supports capture group references in the replacement', () => {
    const result = findAndReplace('jane@example.com', '(\\w+)@(\\w+)\\.com', '$2 at $1', regex);
    expect(result).toEqual({ output: 'example at jane', matches: 1 });
  });

  it('matches case-insensitively by default and respects case sensitivity', () => {
    expect(findAndReplace('foo Foo FOO', 'foo', 'bar', regex)).toEqual({ output: 'bar bar bar', matches: 3 });
    expect(findAndReplace('foo Foo FOO', 'foo', 'bar', { ...regex, caseSensitive: true })).toEqual({
      output: 'bar Foo FOO',
      matches: 1,
    });
  });

  it('supports anchors, character classes and alternation', () => {
    expect(findAndReplace('a1 b2 c3', '\\d', '#', regex)).toEqual({ output: 'a# b# c#', matches: 3 });
    expect(findAndReplace('one two', '^\\w+', '1', regex)).toEqual({ output: '1 two', matches: 1 });
    expect(findAndReplace('cat dog bird', 'cat|bird', 'pet', regex)).toEqual({ output: 'pet dog pet', matches: 2 });
  });

  it('applies whole-word matching to regex patterns', () => {
    expect(findAndReplace('cat catalog cat', 'cat', 'X', regex)).toEqual({ output: 'X Xalog X', matches: 3 });
    expect(findAndReplace('cat catalog cat', 'c[a-z]{2}', 'X', { ...regex, wholeWord: true })).toEqual({
      output: 'X catalog X',
      matches: 2,
    });
  });

  it('inserts the whole match with $& and keeps literal "$$"', () => {
    expect(findAndReplace('5 and 7', '\\d+', '[$&]', regex)).toEqual({ output: '[5] and [7]', matches: 2 });
    expect(findAndReplace('a', 'a', '$$', regex)).toEqual({ output: '$', matches: 1 });
  });

  it('returns a helpful error for invalid patterns without touching the text', () => {
    const result = findAndReplace('hello', '(unclosed', 'x', regex);
    expect(result.output).toBe('hello');
    expect(result.matches).toBe(0);
    expect(result.error).toMatch(/^Invalid regular expression: /);
  });

  it('handles zero-length regex matches', () => {
    const result = findAndReplace('ab', '(?=b)', '-', regex);
    expect(result).toEqual({ output: 'a-b', matches: 1 });
  });
});

describe('findAndReplace — empty input', () => {
  it('returns text unchanged when the find term is empty', () => {
    expect(findAndReplace('abc', '', 'x', literal)).toEqual({ output: 'abc', matches: 0 });
    expect(findAndReplace('abc', '', 'x', regex)).toEqual({ output: 'abc', matches: 0 });
  });

  it('handles empty text', () => {
    expect(findAndReplace('', 'a', 'b', literal)).toEqual({ output: '', matches: 0 });
    expect(findAndReplace('', 'a', 'b', regex)).toEqual({ output: '', matches: 0 });
  });
});
