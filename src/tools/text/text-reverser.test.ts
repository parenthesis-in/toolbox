import { describe, expect, it } from 'vitest';
import {
  REVERSE_MODES,
  reverseCharacters,
  reverseLines,
  reverseText,
  reverseWords,
} from './text-reverser';

describe('reverseCharacters', () => {
  it('reverses characters on every line and keeps line order by default', () => {
    expect(reverseCharacters('hello\nworld')).toBe('olleh\ndlrow');
    expect(reverseCharacters('abc')).toBe('cba');
  });

  it('can also flip the order of lines', () => {
    expect(reverseCharacters('hello\nworld', { reverseLineOrder: true })).toBe('dlrow\nolleh');
  });

  it('is code-point aware, so surrogate-pair emoji stay intact', () => {
    expect(reverseCharacters('Hi 🎉')).toBe('🎉 iH');
    expect(reverseCharacters('a🎉b')).toBe('b🎉a');
    expect(reverseCharacters('😀😃😄')).toBe('😄😃😀');
  });

  it('normalizes CRLF line endings and returns empty for empty input', () => {
    expect(reverseCharacters('ab\r\ncd')).toBe('ba\ndc');
    expect(reverseCharacters('')).toBe('');
    expect(reverseCharacters('', { reverseLineOrder: true })).toBe('');
  });

  it('reversing twice restores the original text', () => {
    const sample = 'Toolbox runs offline 🎉\nEvery line stays on your device';
    expect(reverseCharacters(reverseCharacters(sample))).toBe(sample);
  });
});

describe('reverseWords', () => {
  it('reverses word order within a line', () => {
    expect(reverseWords('hello world')).toBe('world hello');
    expect(reverseWords('one two three four')).toBe('four three two one');
  });

  it('keeps punctuation attached to its word', () => {
    expect(reverseWords('Hello, world!')).toBe('world! Hello,');
    // Words are split on whitespace, so quotes travel with the word they touch.
    expect(reverseWords('"quoted words" here')).toBe('here words" "quoted');
  });

  it('leaves whitespace runs in place', () => {
    expect(reverseWords('  hello   world  ')).toBe('  world   hello  ');
    expect(reverseWords('one\ttwo three')).toBe('three\ttwo one');
  });

  it('works line by line and can reverse line order', () => {
    expect(reverseWords('one two\nthree four')).toBe('two one\nfour three');
    expect(reverseWords('one two\nthree four', { reverseLineOrder: true })).toBe('four three\ntwo one');
  });

  it('handles empty, whitespace-only and single-word input', () => {
    expect(reverseWords('')).toBe('');
    expect(reverseWords('   ')).toBe('   ');
    expect(reverseWords('single')).toBe('single');
    expect(reverseWords('one two\r\nthree')).toBe('two one\nthree');
  });
});

describe('reverseLines', () => {
  it('flips the order of lines', () => {
    expect(reverseLines('one\ntwo\nthree')).toBe('three\ntwo\none');
  });

  it('handles empty input, a single line and CRLF', () => {
    expect(reverseLines('')).toBe('');
    expect(reverseLines('only line')).toBe('only line');
    expect(reverseLines('a\r\nb\r\nc')).toBe('c\nb\na');
  });

  it('treats blank lines and a trailing newline as real lines', () => {
    expect(reverseLines('a\n\nb')).toBe('b\n\na');
    expect(reverseLines('a\nb\n')).toBe('\nb\na');
  });
});

describe('reverseText', () => {
  it('dispatches each mode', () => {
    const sample = 'one two\nthree four';
    expect(reverseText(sample, 'characters')).toBe('owt eno\nruof eerht');
    expect(reverseText(sample, 'words')).toBe('two one\nfour three');
    expect(reverseText(sample, 'lines')).toBe('three four\none two');
  });

  it('forwards reverseLineOrder for characters and words but lines always flips order', () => {
    const sample = 'ab cd\nef gh';
    expect(reverseText(sample, 'characters', { reverseLineOrder: true })).toBe('hg fe\ndc ba');
    expect(reverseText(sample, 'words', { reverseLineOrder: true })).toBe('gh ef\ncd ab');
    expect(reverseText(sample, 'lines', { reverseLineOrder: true })).toBe('ef gh\nab cd');
  });

  it('lists the three modes in display order', () => {
    expect(REVERSE_MODES.map((m) => m.value)).toEqual(['characters', 'words', 'lines']);
  });
});
