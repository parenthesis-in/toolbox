import { describe, expect, it } from 'vitest';
import {
  decodeBase64Url,
  decodeJwt,
  formatClaimTimestamp,
  getTimeClaims,
  truncateMiddle,
} from './jwt-decoder';

function encodeSegment(value: unknown): string {
  return Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');
}

const HEADER = { alg: 'HS256', typ: 'JWT' };
const PAYLOAD = {
  sub: '1234567890',
  name: 'Jane Doe',
  admin: true,
  iat: 1700000000,
  nbf: 1699999000,
  exp: 1700003600,
};
const SIGNATURE = Buffer.from('a-demo-signature-that-is-not-verified', 'utf8').toString('base64url');
const TOKEN = `${encodeSegment(HEADER)}.${encodeSegment(PAYLOAD)}.${SIGNATURE}`;

describe('decodeBase64Url', () => {
  it('decodes URL-safe Base64 with or without padding', () => {
    const encoded = Buffer.from('hello ☕', 'utf8').toString('base64url');
    expect(decodeBase64Url(encoded)).toEqual({ ok: true, text: 'hello ☕' });
    expect(decodeBase64Url(`${encoded}=`)).toEqual({ ok: true, text: 'hello ☕' });
    expect(decodeBase64Url('')).toEqual({ ok: true, text: '' });
  });

  it('rejects standard-Base64 characters, bad lengths and invalid UTF-8', () => {
    const plus = decodeBase64Url('ab+c');
    expect(plus.ok).toBe(false);
    if (!plus.ok) expect(plus.error).toContain('outside the Base64URL alphabet');

    const slash = decodeBase64Url('ab/c');
    expect(slash.ok).toBe(false);

    const short = decodeBase64Url('abcde');
    expect(short.ok).toBe(false);
    if (!short.ok) expect(short.error).toContain('length');

    // "_w" is the single byte 0xFF.
    const binary = decodeBase64Url('_w');
    expect(binary.ok).toBe(false);
    if (!binary.ok) expect(binary.error).toContain('UTF-8');
  });
});

describe('decodeJwt', () => {
  it('decodes header, payload and signature of a valid token', () => {
    const result = decodeJwt(TOKEN);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.header).toEqual(HEADER);
    expect(result.payload).toEqual(PAYLOAD);
    expect(result.signature).toBe(SIGNATURE);
    expect(result.signingInput).toBe(TOKEN.split('.').slice(0, 2).join('.'));
  });

  it('accepts a Bearer prefix, surrounding whitespace and line wrapping', () => {
    const wrapped = `Bearer ${TOKEN.slice(0, 20)}\n${TOKEN.slice(20)}  `;
    const result = decodeJwt(wrapped);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.payload.name).toBe('Jane Doe');
  });

  it('decodes unicode claims written as UTF-8', () => {
    const payload = { sub: 'u-1', name: 'अमित 🚀', city: 'München' };
    const result = decodeJwt(`${encodeSegment({ alg: 'RS256' })}.${encodeSegment(payload)}.c2ln`);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.payload).toEqual(payload);
  });

  it('allows an empty signature for unsecured tokens', () => {
    const result = decodeJwt(`${encodeSegment({ alg: 'none', typ: 'JWT' })}.${encodeSegment({ sub: 'x' })}.`);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.signature).toBe('');
      expect(result.header.alg).toBe('none');
    }
  });

  it('rejects empty input and the wrong number of segments', () => {
    expect(decodeJwt('   ')).toEqual({ ok: false, error: 'Paste a JWT to decode.' });

    const two = decodeJwt('eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0');
    expect(two.ok).toBe(false);
    if (!two.ok) expect(two.error).toContain('has 2');

    const five = decodeJwt('a.b.c.d.e');
    expect(five.ok).toBe(false);
    if (!five.ok) expect(five.error).toContain('has 5');
  });

  it('rejects empty header or payload segments', () => {
    const result = decodeJwt(`.${encodeSegment({ a: 1 })}.sig`);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('cannot be empty');
  });

  it('rejects invalid Base64URL and invalid JSON in either segment', () => {
    const headerB64 = encodeSegment(HEADER);
    const payloadB64 = encodeSegment(PAYLOAD);

    const badHeader = decodeJwt(`not*valid.${payloadB64}.sig`);
    expect(badHeader.ok).toBe(false);
    if (!badHeader.ok) expect(badHeader.error).toContain('header contains characters outside');

    const badJson = decodeJwt(`${Buffer.from('{oops}', 'utf8').toString('base64url')}.${payloadB64}.sig`);
    expect(badJson.ok).toBe(false);
    if (!badJson.ok) expect(badJson.error).toContain('header is not valid JSON');

    const badPayload = decodeJwt(`${headerB64}.${Buffer.from('not json', 'utf8').toString('base64url')}.sig`);
    expect(badPayload.ok).toBe(false);
    if (!badPayload.ok) expect(badPayload.error).toContain('payload is not valid JSON');

    const arrayPayload = decodeJwt(`${headerB64}.${encodeSegment([1, 2, 3])}.sig`);
    expect(arrayPayload.ok).toBe(false);
    if (!arrayPayload.ok) expect(arrayPayload.error).toContain('must be a JSON object');

    const badSignature = decodeJwt(`${headerB64}.${payloadB64}.sig!nature`);
    expect(badSignature.ok).toBe(false);
    if (!badSignature.ok) expect(badSignature.error).toContain('signature segment');
  });
});

describe('getTimeClaims', () => {
  const payload = { exp: 1700003600, iat: 1700000000, nbf: 1700000100, other: 1 };

  it('marks a token valid while it is inside its validity window', () => {
    const claims = getTimeClaims(payload, 1700000500 * 1000);
    expect(claims.map((c) => [c.name, c.status])).toEqual([
      ['exp', 'valid'],
      ['iat', 'valid'],
      ['nbf', 'valid'],
    ]);
    expect(claims[0].seconds).toBe(1700003600);
  });

  it('marks an expired token and a not-yet-valid token', () => {
    const expired = getTimeClaims(payload, 1700003601 * 1000);
    expect(expired.find((c) => c.name === 'exp')?.status).toBe('expired');

    const early = getTimeClaims(payload, 1700000000 * 1000);
    expect(early.find((c) => c.name === 'exp')?.status).toBe('valid');
    expect(early.find((c) => c.name === 'nbf')?.status).toBe('not-yet-valid');
    expect(early.find((c) => c.name === 'iat')?.status).toBe('valid');
  });

  it('treats exp equal to now as expired and nbf equal to now as valid', () => {
    const atExp = getTimeClaims({ exp: 1000 }, 1000 * 1000);
    expect(atExp[0].status).toBe('expired');
    const atNbf = getTimeClaims({ nbf: 1000 }, 1000 * 1000);
    expect(atNbf[0].status).toBe('valid');
  });

  it('skips missing and non-numeric claims', () => {
    expect(getTimeClaims({ exp: '1700003600', nbf: null }, 0)).toEqual([]);
    expect(getTimeClaims({}, 0)).toEqual([]);
  });
});

describe('formatClaimTimestamp', () => {
  it('formats a NumericDate as a readable local date', () => {
    const formatted = formatClaimTimestamp(1700003600);
    expect(formatted).toMatch(/2023/);
    expect(formatted).not.toBe('Invalid date');
  });

  it('returns a placeholder for non-finite input', () => {
    expect(formatClaimTimestamp(Number.NaN)).toBe('Invalid date');
    expect(formatClaimTimestamp(Number.POSITIVE_INFINITY)).toBe('Invalid date');
  });
});

describe('truncateMiddle', () => {
  it('keeps short strings and shortens long ones from the middle', () => {
    expect(truncateMiddle('short', 32)).toBe('short');
    expect(truncateMiddle('abcdefghij', 5)).toBe('ab…ij');
    expect(truncateMiddle('a'.repeat(40), 16)).toHaveLength(16);
    expect(truncateMiddle('a'.repeat(40), 16)).toContain('…');
  });
});
