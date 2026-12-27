import { describe, expect, it } from 'vitest';
import {
  MAX_REGEX_MATCHES,
  REGEX_FLAG_INFO,
  REGEX_FLAG_VALUES,
  describeRegexError,
  joinFlags,
  segmentMatches,
  testRegex,
} from './regex-tester';

describe('testRegex — captures and iteration', () => {
  it('returns numbered groups for a date pattern', () => {
    const result = testRegex('(\\d{4})-(\\d{2})-(\\d{2})', 'g', 'Due 2024-01-02, then 2025-12-31.');
    expect(result.error).toBeUndefined();
    expect(result.truncated).toBe(false);
    expect(result.matches).toEqual([
      { index: 4, match: '2024-01-02', groups: ['2024', '01', '02'] },
      { index: 21, match: '2025-12-31', groups: ['2025', '12', '31'] },
    ]);
  });

  it('uses null for optional groups that did not participate', () => {
    const result = testRegex('(a)?(b)', 'g', 'ab b');
    expect(result.matches).toEqual([
      { index: 0, match: 'ab', groups: ['a', 'b'] },
      { index: 3, match: 'b', groups: [null, 'b'] },
    ]);
  });

  it('excludes non-capturing groups from the group list', () => {
    const result = testRegex('(?:https?)://([^/\\s]+)', 'g', 'https://toolbox.test and http://example.org');
    expect(result.matches[0]).toEqual({ index: 0, match: 'https://toolbox.test', groups: ['toolbox.test'] });
    expect(result.matches[1].groups).toEqual(['example.org']);
  });

  it('returns every match with the g flag and only the first without it', () => {
    const global = testRegex('cat', 'g', 'cat and cat and cat');
    expect(global.matches.map((m) => m.index)).toEqual([0, 8, 16]);

    const firstOnly = testRegex('cat', '', 'cat and cat and cat');
    expect(firstOnly.matches).toEqual([{ index: 0, match: 'cat', groups: [] }]);

    const implicitGlobal = testRegex('[a-z]+', [], 'abc def');
    expect(implicitGlobal.matches).toEqual([{ index: 0, match: 'abc', groups: [] }]);
  });

  it('accepts flags as an array or de-duplicated string', () => {
    const fromArray = testRegex('abc', ['g', 'i'], 'ABC abc');
    expect(fromArray.matches).toHaveLength(2);
    const fromString = testRegex('abc', 'gi', 'ABC abc');
    expect(fromString.matches.map((m) => m.index)).toEqual([0, 4]);
  });
});

describe('testRegex — flags', () => {
  it('i — ignores case', () => {
    const result = testRegex('toolbox', 'gi', 'Toolbox TOOLBOX toolbox');
    expect(result.matches.map((m) => m.match)).toEqual(['Toolbox', 'TOOLBOX', 'toolbox']);
  });

  it('m — anchors match per line', () => {
    const withM = testRegex('^foo', 'gm', 'foo\nbar\nfoo');
    expect(withM.matches.map((m) => m.index)).toEqual([0, 8]);

    const withoutM = testRegex('^foo', 'g', 'foo\nbar\nfoo');
    expect(withoutM.matches.map((m) => m.index)).toEqual([0]);
  });

  it('s — dot matches line breaks only in dotAll mode', () => {
    expect(testRegex('a.b', 's', 'a\nb').matches).toEqual([{ index: 0, match: 'a\nb', groups: [] }]);
    expect(testRegex('a.b', '', 'a\nb').matches).toEqual([]);
  });

  it('u — handles code points and unicode property escapes', () => {
    const emoji = testRegex('\\p{Emoji}', 'gu', 'hi 🚀 there');
    expect(emoji.matches).toEqual([{ index: 3, match: '🚀', groups: [] }]);
    // Without u, . matches a single UTF-16 code unit (half of the emoji).
    const half = testRegex('.', '', '😀');
    expect(half.matches[0].match).toBe('\ud83d');
    const whole = testRegex('.', 'u', '😀');
    expect(whole.matches[0].match).toBe('😀');
  });

  it('y — sticky matching starts at position 0 and does not scan ahead', () => {
    // Sticky matches advance from lastIndex but never skip characters.
    expect(testRegex('foo', 'y', 'foo x foo').matches.map((m) => m.index)).toEqual([0]);
    expect(testRegex('foo', 'y', 'xfoo').matches).toEqual([]);
    expect(testRegex('foo', 'y', 'foofoo').matches.map((m) => m.index)).toEqual([0, 3]);
    expect(testRegex('foo', 'gy', 'foofoo').matches.map((m) => m.index)).toEqual([0, 3]);
  });

  it('exposes flag metadata matching the supported values', () => {
    expect(REGEX_FLAG_INFO.map((f) => f.value)).toEqual([...REGEX_FLAG_VALUES]);
  });
});

describe('testRegex — zero-length matches and guards', () => {
  it('advances past zero-length matches instead of looping forever', () => {
    const result = testRegex('a*', 'g', 'baac');
    expect(result.error).toBeUndefined();
    expect(result.matches).toEqual([
      { index: 0, match: '', groups: [] },
      { index: 1, match: 'aa', groups: [] },
      { index: 3, match: '', groups: [] },
      { index: 4, match: '', groups: [] },
    ]);
  });

  it('finds zero-length anchors on every line', () => {
    const result = testRegex('$', 'gm', 'a\nb');
    expect(result.matches.map((m) => m.index)).toEqual([1, 3]);
  });

  it('handles empty-matching lookaheads with the unicode flag', () => {
    const result = testRegex('(?=.)', 'gu', '😀a');
    expect(result.matches.map((m) => m.index)).toEqual([0, 2]);
  });

  it('handles a pattern that matches only the empty string', () => {
    const result = testRegex('(?:)', 'g', 'abc');
    expect(result.matches.map((m) => m.index)).toEqual([0, 1, 2, 3]);
  });

  it('caps the number of returned matches and flags truncation', () => {
    const result = testRegex('x', 'g', 'x'.repeat(MAX_REGEX_MATCHES + 25));
    expect(result.matches).toHaveLength(MAX_REGEX_MATCHES);
    expect(result.truncated).toBe(true);
  });
});

describe('testRegex — invalid and empty input', () => {
  it('reports a clear error for an unclosed group', () => {
    const result = testRegex('(abc', 'g', 'abc');
    expect(result.matches).toEqual([]);
    expect(result.error).toBe('Unterminated group');
  });

  it('reports an unclosed character class', () => {
    const result = testRegex('[a-z', '', 'abc');
    expect(result.error).toBe('Unterminated character class');
  });

  it('reports invalid flags', () => {
    const result = testRegex('a', 'gz', 'a');
    expect(result.matches).toEqual([]);
    expect(result.error).toMatch(/Invalid flags/i);
  });

  it('treats an empty pattern as a no-op', () => {
    expect(testRegex('', 'g', 'anything')).toEqual({ matches: [], truncated: false });
    expect(testRegex('', '', '')).toEqual({ matches: [], truncated: false });
  });

  it('returns no matches (and no error) when nothing matches', () => {
    expect(testRegex('\\d+', 'g', 'no digits here')).toEqual({ matches: [], truncated: false });
  });

  it('never throws, even for malformed input', () => {
    expect(() => testRegex('(?<', 'g', 'x')).not.toThrow();
    expect(describeRegexError(new Error('something odd'))).toBe('something odd');
    expect(describeRegexError('plain text')).toBe('plain text');
  });
});

describe('segmentMatches', () => {
  it('splits text into plain and highlighted segments', () => {
    const result = testRegex('\\d+', 'g', 'a12b345c');
    expect(segmentMatches('a12b345c', result.matches)).toEqual([
      { text: 'a', matchNumber: null },
      { text: '12', matchNumber: 1 },
      { text: 'b', matchNumber: null },
      { text: '345', matchNumber: 2 },
      { text: 'c', matchNumber: null },
    ]);
  });

  it('skips zero-length matches without shifting match numbers', () => {
    const text = 'baac';
    const result = testRegex('a*', 'g', text);
    expect(segmentMatches(text, result.matches)).toEqual([
      { text: 'b', matchNumber: null },
      { text: 'aa', matchNumber: 2 },
      { text: 'c', matchNumber: null },
    ]);
  });

  it('handles a match covering the whole string and no matches', () => {
    expect(segmentMatches('abc', testRegex('abc', '', 'abc').matches)).toEqual([{ text: 'abc', matchNumber: 1 }]);
    expect(segmentMatches('abc', [])).toEqual([{ text: 'abc', matchNumber: null }]);
    expect(segmentMatches('', [])).toEqual([]);
  });
});

describe('joinFlags', () => {
  it('orders, de-duplicates and filters flags', () => {
    expect(joinFlags(['y', 'g', 'i', 'g'])).toBe('giy');
    expect(joinFlags(['s', 'm', 'u'])).toBe('msu');
    expect(joinFlags(['z', 'g'])).toBe('g');
    expect(joinFlags([])).toBe('');
  });
});
