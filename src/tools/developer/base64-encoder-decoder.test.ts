import { describe, expect, it } from 'vitest';
import { decodeBase64, encodeBase64, toBase64Url } from './base64-encoder-decoder';

describe('encodeBase64', () => {
  it('encodes ASCII with standard padding', () => {
    expect(encodeBase64('hello')).toBe('aGVsbG8=');
    expect(encodeBase64('Toolbox')).toBe('VG9vbGJveA==');
    expect(encodeBase64('a')).toBe('YQ==');
    expect(encodeBase64('ab')).toBe('YWI=');
  });

  it('returns an empty string for empty input', () => {
    expect(encodeBase64('')).toBe('');
    expect(encodeBase64('', { urlSafe: true })).toBe('');
  });

  it('matches a UTF-8 reference for accents, CJK and emoji', () => {
    const samples = ['café', 'naïve résumé', 'こんにちは世界', '🚀 Toolbox ☕', 'हिन्दी'];
    for (const sample of samples) {
      expect(encodeBase64(sample)).toBe(Buffer.from(sample, 'utf8').toString('base64'));
    }
    expect(encodeBase64('🚀')).toBe('8J+agA==');
  });

  it('produces URL-safe output without padding', () => {
    // "???" encodes to "Pz8/" and ">>>" to "Pj4+" in standard Base64.
    expect(encodeBase64('???')).toBe('Pz8/');
    expect(encodeBase64('???', { urlSafe: true })).toBe('Pz8_');
    expect(encodeBase64('>>>', { urlSafe: true })).toBe('Pj4-');
    expect(encodeBase64('a', { urlSafe: true })).toBe('YQ');
    expect(encodeBase64('café ☕', { urlSafe: true })).not.toMatch(/[+/=]/);
  });
});

describe('toBase64Url', () => {
  it('replaces + and / and strips padding', () => {
    expect(toBase64Url('Pj4+Pz8/')).toBe('Pj4-Pz8_');
    expect(toBase64Url('YQ==')).toBe('YQ');
  });
});

describe('decodeBase64', () => {
  it('decodes standard, padded, URL-safe and unpadded input', () => {
    expect(decodeBase64('aGVsbG8=')).toEqual({ ok: true, text: 'hello', byteLength: 5 });
    expect(decodeBase64('aGVsbG8')).toEqual({ ok: true, text: 'hello', byteLength: 5 });
    expect(decodeBase64('Pz8/')).toEqual({ ok: true, text: '???', byteLength: 3 });
    expect(decodeBase64('Pz8_')).toEqual({ ok: true, text: '???', byteLength: 3 });
    expect(decodeBase64('Pj4-')).toEqual({ ok: true, text: '>>>', byteLength: 3 });
    expect(decodeBase64('8J+agA')).toEqual({ ok: true, text: '🚀', byteLength: 4 });
  });

  it('round-trips unicode and emoji from URL-safe output', () => {
    const text = 'Toolbox — café ☕ 🚀 こんにちは';
    const encoded = encodeBase64(text, { urlSafe: true });
    expect(encoded).not.toMatch(/[+/=]/);
    expect(decodeBase64(encoded)).toEqual({ ok: true, text, byteLength: new TextEncoder().encode(text).length });
  });

  it('treats empty and whitespace-only input as an empty document', () => {
    expect(decodeBase64('')).toEqual({ ok: true, text: '', byteLength: 0 });
    expect(decodeBase64('  \n\t ')).toEqual({ ok: true, text: '', byteLength: 0 });
  });

  it('ignores line breaks and spaces inside wrapped Base64', () => {
    expect(decodeBase64('aGVs\nbG8=')).toEqual({ ok: true, text: 'hello', byteLength: 5 });
    expect(decodeBase64(' aG Vs bG8 = ')).toEqual({ ok: true, text: 'hello', byteLength: 5 });
  });

  it('rejects characters outside the alphabet', () => {
    const result = decodeBase64('not*base64!');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('unsupported characters');
    expect(decodeBase64('SGVsbG8@').ok).toBe(false);
  });

  it('rejects misplaced or inconsistent padding', () => {
    expect(decodeBase64('YQ=').ok).toBe(false);
    expect(decodeBase64('YQ===').ok).toBe(false);
    expect(decodeBase64('YQ==YQ==').ok).toBe(false);
    expect(decodeBase64('====').ok).toBe(false);
    expect(decodeBase64('A').ok).toBe(false);
    expect(decodeBase64('AAAAA').ok).toBe(false);
  });

  it('reports bytes that are not valid UTF-8', () => {
    // "/w==" is the single byte 0xFF, which is never valid UTF-8.
    const result = decodeBase64('/w==');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('not valid UTF-8');
    expect(decodeBase64('77u/').ok).toBe(true);
  });
});
