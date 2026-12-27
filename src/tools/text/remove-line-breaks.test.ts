import { describe, expect, it } from 'vitest';
import { removeLineBreaks } from './remove-line-breaks';

describe('removeLineBreaks', () => {
  it('replaces line breaks with single spaces by default', () => {
    const result = removeLineBreaks('Hello\nWorld');
    expect(result).toEqual({
      output: 'Hello World',
      linesBefore: 2,
      linesAfter: 1,
      charsBefore: 11,
      charsAfter: 11,
      breaksRemoved: 1,
    });
    expect(removeLineBreaks('Hello\nWorld', { mode: 'space' })).toEqual(result);
  });

  it('handles CRLF, lone CR and LF line endings alike', () => {
    const result = removeLineBreaks('one\r\ntwo\rthree\nfour');
    expect(result.output).toBe('one two three four');
    expect(result.linesBefore).toBe(4);
    expect(result.linesAfter).toBe(1);
    expect(result.breaksRemoved).toBe(3);
    expect(result.charsBefore).toBe(19);
    expect(result.charsAfter).toBe(18);
  });

  it('collapses multiple blank lines into a single space', () => {
    const result = removeLineBreaks('a\n\n\nb\n\n\n\nc');
    expect(result.output).toBe('a b c');
    expect(result.linesBefore).toBe(8);
    expect(result.linesAfter).toBe(1);
    expect(result.breaksRemoved).toBe(7);
  });

  it('drops leading and trailing newlines without leaving stray spaces', () => {
    const result = removeLineBreaks('\n\nHello\nWorld\n\n');
    expect(result.output).toBe('Hello World');
    expect(result.linesBefore).toBe(6);
    expect(result.linesAfter).toBe(1);
    expect(result.breaksRemoved).toBe(5);
  });

  it('replaces line breaks with nothing in nothing mode', () => {
    const result = removeLineBreaks('Hello\nWorld\nAgain', { mode: 'nothing' });
    expect(result.output).toBe('HelloWorldAgain');
    expect(result.linesBefore).toBe(3);
    expect(result.linesAfter).toBe(1);
    expect(result.breaksRemoved).toBe(2);

    expect(removeLineBreaks('red\r\ngreen\r\n\r\nblue', { mode: 'nothing' }).output).toBe('redgreenblue');
  });

  it('replaces line breaks with a comma and space in comma mode', () => {
    const result = removeLineBreaks('red\ngreen\nblue', { mode: 'comma' });
    expect(result.output).toBe('red, green, blue');
    expect(removeLineBreaks('red\n\ngreen', { mode: 'comma' }).output).toBe('red, green');
    expect(removeLineBreaks('\nred\ngreen\n', { mode: 'comma' }).output).toBe('red, green');
    expect(removeLineBreaks('red', { mode: 'comma' }).output).toBe('red');
  });

  it('does not leave a space before a comma when trimming is off', () => {
    const result = removeLineBreaks('foo \n bar', { mode: 'comma', trimLines: false, collapseSpaces: true });
    expect(result.output).toBe('foo, bar');
  });

  it('leaves a single line without breaks untouched', () => {
    expect(removeLineBreaks('Hello world')).toEqual({
      output: 'Hello world',
      linesBefore: 1,
      linesAfter: 1,
      charsBefore: 11,
      charsAfter: 11,
      breaksRemoved: 0,
    });
  });

  it('returns zeros for empty input', () => {
    expect(removeLineBreaks('')).toEqual({
      output: '',
      linesBefore: 0,
      linesAfter: 0,
      charsBefore: 0,
      charsAfter: 0,
      breaksRemoved: 0,
    });
  });

  it('returns an empty output when there is only whitespace and newlines', () => {
    expect(removeLineBreaks('  \n\n ')).toEqual({
      output: '',
      linesBefore: 3,
      linesAfter: 0,
      charsBefore: 5,
      charsAfter: 0,
      breaksRemoved: 3,
    });
    expect(removeLineBreaks('\n\n\n')).toMatchObject({ output: '', linesBefore: 4, linesAfter: 0, breaksRemoved: 4 });
  });

  it('trims lines and collapses repeated horizontal spaces by default', () => {
    const result = removeLineBreaks('  Hello   \n\tWorld  ');
    expect(result.output).toBe('Hello World');
    expect(result.charsBefore).toBe(19);
    expect(result.charsAfter).toBe(11);
    expect(removeLineBreaks('a   b\nc\t\td').output).toBe('a b c d');
  });

  it('keeps runs of spaces inside lines when collapseSpaces is off', () => {
    expect(removeLineBreaks('a   b\nc\t\td', { collapseSpaces: false }).output).toBe('a   b c\t\td');
  });

  it('keeps leading and trailing line whitespace when trimLines is off', () => {
    expect(removeLineBreaks('  Hello   \n   World  ', { trimLines: false }).output).toBe(' Hello World ');
    const raw = removeLineBreaks('  Hello   \n   World  ', { trimLines: false, collapseSpaces: false });
    expect(raw.output).toBe('  Hello' + ' '.repeat(7) + 'World  ');
    expect(raw.charsBefore).toBe(21);
  });

  it('combines trimLines on with collapseSpaces off', () => {
    expect(removeLineBreaks('  a   b  \n  c  ', { trimLines: true, collapseSpaces: false }).output).toBe('a   b c');
  });

  it('keeps paragraph breaks while joining single newlines inside paragraphs', () => {
    const result = removeLineBreaks('First line\nsecond line\n\n\nSecond paragraph\nstill second\n\nThird', {
      mode: 'paragraph',
    });
    expect(result.output).toBe('First line second line\n\nSecond paragraph still second\n\nThird');
    expect(result.linesBefore).toBe(8);
    expect(result.linesAfter).toBe(5);
    expect(result.breaksRemoved).toBe(3);
  });

  it('cleans indentation and surrounding blank lines in paragraph mode', () => {
    const result = removeLineBreaks('\n\n  Intro line\n  continues here\n\n\nOutro\n\n', { mode: 'paragraph' });
    expect(result.output).toBe('Intro line continues here\n\nOutro');
    expect(result.linesBefore).toBe(9);
    expect(result.linesAfter).toBe(3);
    expect(result.breaksRemoved).toBe(6);
  });

  it('treats whitespace-only lines as paragraph separators', () => {
    const result = removeLineBreaks('a\n   \nb', { mode: 'paragraph' });
    expect(result.output).toBe('a\n\nb');
    expect(result.linesBefore).toBe(3);
    expect(result.linesAfter).toBe(3);
    expect(result.breaksRemoved).toBe(0);
  });

  it('joins a single paragraph into one line in paragraph mode', () => {
    expect(removeLineBreaks('one\ntwo\nthree', { mode: 'paragraph' }).output).toBe('one two three');
  });

  it('respects collapseSpaces inside paragraphs but never across them', () => {
    const result = removeLineBreaks('a  b\nc\n\n\nd  e', { mode: 'paragraph', collapseSpaces: false });
    expect(result.output).toBe('a  b c\n\nd  e');
    expect(removeLineBreaks('a  b\nc\n\n\nd  e', { mode: 'paragraph', collapseSpaces: true }).output).toBe(
      'a b c\n\nd e',
    );
  });

  it('counts Unicode code points rather than UTF-16 units', () => {
    const result = removeLineBreaks('héllo\n🚀 world');
    expect(result.output).toBe('héllo 🚀 world');
    expect(result.charsBefore).toBe(13);
    expect(result.charsAfter).toBe(13);
  });

  it('reports breaksRemoved as the difference between lines before and after', () => {
    for (const mode of ['space', 'nothing', 'comma', 'paragraph'] as const) {
      const text = '\n  alpha  \n\nbeta\ngamma\n\n';
      const result = removeLineBreaks(text, { mode });
      expect(result.breaksRemoved).toBe(result.linesBefore - result.linesAfter);
      expect(result.linesAfter).toBe(result.output === '' ? 0 : result.output.split('\n').length);
    }
  });
});
