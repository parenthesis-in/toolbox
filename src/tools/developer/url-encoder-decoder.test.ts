import { describe, expect, it } from 'vitest';
import {
  decodeUrl,
  encodeUrl,
  findMalformedPercent,
  toWellFormed,
  utf8ByteLength,
} from './url-encoder-decoder';

describe('encodeUrl', () => {
  it('escapes reserved characters in component mode', () => {
    expect(encodeUrl('a b&c=d?e/f#g', 'component')).toBe('a%20b%26c%3Dd%3Fe%2Ff%23g');
    expect(encodeUrl('name=Jane Doe&city=New York', 'component')).toBe('name%3DJane%20Doe%26city%3DNew%20York');
    expect(encodeUrl('hello world')).toBe('hello%20world');
  });

  it('keeps URL structure intact in full mode', () => {
    expect(encodeUrl('https://example.com/a b?x=1&y=2#top', 'full')).toBe(
      'https://example.com/a%20b?x=1&y=2#top',
    );
    expect(encodeUrl('a b&c=d?e/f#g', 'full')).toBe('a%20b&c=d?e/f#g');
  });

  it('leaves unreserved characters alone and encodes unicode as UTF-8', () => {
    expect(encodeUrl('AZaz09-_.~', 'component')).toBe('AZaz09-_.~');
    expect(encodeUrl('café', 'component')).toBe('caf%C3%A9');
    expect(encodeUrl('☕', 'component')).toBe('%E2%98%95');
    expect(encodeUrl('東京', 'full')).toBe('%E6%9D%B1%E4%BA%AC');
  });

  it('handles empty input and unpaired surrogates without throwing', () => {
    expect(encodeUrl('', 'component')).toBe('');
    expect(encodeUrl('', 'full')).toBe('');
    expect(encodeUrl('a\uD800b', 'component')).toBe('a%EF%BF%BDb');
    expect(encodeUrl('\uDC00', 'full')).toBe('%EF%BF%BD');
  });
});

describe('decodeUrl', () => {
  it('decodes %20 and percent-encoded reserved characters', () => {
    expect(decodeUrl('hello%20world')).toEqual({ ok: true, output: 'hello world' });
    expect(decodeUrl('a%20b%26c%3Dd%3Fe%2Ff%23g')).toEqual({ ok: true, output: 'a b&c=d?e/f#g' });
    expect(decodeUrl('caf%C3%A9%20%E2%98%95')).toEqual({ ok: true, output: 'café ☕' });
  });

  it('treats a plus sign as a literal plus, not a space', () => {
    expect(decodeUrl('one+two')).toEqual({ ok: true, output: 'one+two' });
  });

  it('leaves reserved escapes encoded in full mode', () => {
    expect(decodeUrl('a%20b%26c%3Dd%3Fe', 'full')).toEqual({ ok: true, output: 'a b%26c%3Dd%3Fe' });
    expect(decodeUrl('a%20b%26c%3Dd%3Fe', 'component')).toEqual({ ok: true, output: 'a b&c=d?e' });
  });

  it('returns empty output for empty input', () => {
    expect(decodeUrl('')).toEqual({ ok: true, output: '' });
  });

  it('reports an incomplete escape with its character position', () => {
    const result = decodeUrl('%E0%A4%A');
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.position).toBe(7);
    expect(result.error).toContain('Malformed percent-encoding');
    expect(result.error).toContain('"%A"');

    const trailing = decodeUrl('100% done');
    expect(trailing.ok).toBe(false);
    if (!trailing.ok) expect(trailing.position).toBe(4);
  });

  it('reports valid-looking escapes that are not valid UTF-8', () => {
    const result = decodeUrl('%FF%FE');
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('not a valid UTF-8');
    expect(result.position).toBeUndefined();
  });

  it('round-trips text through encodeUrl and decodeUrl', () => {
    const text = 'q=privacy tools & café ☕ #1';
    for (const mode of ['component', 'full'] as const) {
      const encoded = encodeUrl(text, mode);
      expect(decodeUrl(encoded, mode)).toEqual({ ok: true, output: text });
    }
  });
});

describe('helpers', () => {
  it('findMalformedPercent finds the first broken escape', () => {
    expect(findMalformedPercent('abc%20def')).toBeNull();
    expect(findMalformedPercent('ab%2')).toEqual({ index: 2, sequence: '%2' });
    expect(findMalformedPercent('ab%zz')).toEqual({ index: 2, sequence: '%zz' });
  });

  it('toWellFormed keeps valid surrogate pairs and replaces lone ones', () => {
    expect(toWellFormed('🚀')).toBe('🚀');
    expect(toWellFormed('x\uD83Dy')).toBe('x\uFFFDy');
    expect(toWellFormed('\uDE00\uDE00')).toBe('\uFFFD\uFFFD');
  });

  it('utf8ByteLength counts encoded bytes', () => {
    expect(utf8ByteLength('abc')).toBe(3);
    expect(utf8ByteLength('é')).toBe(2);
    expect(utf8ByteLength('🚀')).toBe(4);
  });
});
