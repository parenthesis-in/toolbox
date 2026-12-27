/**
 * Pure JWT decoding helpers.
 *
 * This module only reads the header and payload. It never verifies signatures,
 * never calls the network and never treats decoded claims as trusted.
 */

export type Base64UrlDecodeResult = { ok: true; text: string } | { ok: false; error: string };

export interface JwtDecoded {
  ok: true;
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  /** Raw Base64URL signature segment. Empty for unsecured (`alg: none`) tokens. */
  signature: string;
  /** `header.payload` — the exact string a signature would be computed over. */
  signingInput: string;
}

export interface JwtFailure {
  ok: false;
  error: string;
}

export type JwtResult = JwtDecoded | JwtFailure;

export type TimeClaimName = 'exp' | 'iat' | 'nbf';
export type TimeClaimStatus = 'valid' | 'expired' | 'not-yet-valid';

export interface TimeClaim {
  name: TimeClaimName;
  /** Raw NumericDate value: seconds since the Unix epoch (UTC). */
  seconds: number;
  /** Human-readable local date and time. */
  date: string;
  status: TimeClaimStatus;
}

export const TIME_CLAIM_NAMES: readonly TimeClaimName[] = ['exp', 'iat', 'nbf'];

const BASE64URL_RE = /^[A-Za-z0-9_-]*={0,2}$/;

/**
 * Decode a Base64URL segment (padding optional) into UTF-8 text.
 * The error string is a predicate fragment, e.g. "is not valid Base64URL".
 */
export function decodeBase64Url(segment: string): Base64UrlDecodeResult {
  if (segment === '') return { ok: true, text: '' };
  if (!BASE64URL_RE.test(segment)) {
    return { ok: false, error: 'contains characters outside the Base64URL alphabet' };
  }
  const unpadded = segment.replace(/=+$/, '');
  if (unpadded.length % 4 === 1) {
    return { ok: false, error: 'has an impossible Base64URL length' };
  }
  const padded =
    unpadded.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (unpadded.length % 4)) % 4);

  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    return { ok: false, error: 'is not valid Base64URL' };
  }

  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  try {
    return { ok: true, text: new TextDecoder('utf-8', { fatal: true }).decode(bytes) };
  } catch {
    return { ok: false, error: 'does not decode to valid UTF-8 text' };
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function decodeJsonSegment(
  segment: string,
  label: 'header' | 'payload',
): { ok: true; value: Record<string, unknown> } | { ok: false; error: string } {
  const decoded = decodeBase64Url(segment);
  if (!decoded.ok) {
    return { ok: false, error: `The token ${label} ${decoded.error}.` };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(decoded.text);
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'parse error';
    return { ok: false, error: `The token ${label} is not valid JSON (${detail}).` };
  }
  if (!isPlainObject(parsed)) {
    return { ok: false, error: `The token ${label} must be a JSON object, not an array or primitive.` };
  }
  return { ok: true, value: parsed };
}

/**
 * Decode a compact JWS/JWT. Accepts an optional leading "Bearer " prefix and
 * line-wrapped input. Decoding is structural only — the signature is inspected
 * for alphabet validity but is never verified.
 */
export function decodeJwt(token: string): JwtResult {
  const compact = token
    .trim()
    .replace(/^bearer\s+/i, '')
    .replace(/\s+/g, '');
  if (!compact) {
    return { ok: false, error: 'Paste a JWT to decode.' };
  }

  const segments = compact.split('.');
  if (segments.length !== 3) {
    return {
      ok: false,
      error: `A JWT has exactly three dot-separated segments (header.payload.signature); this input has ${segments.length}.`,
    };
  }

  const [headerSegment, payloadSegment, signature] = segments;
  if (!headerSegment || !payloadSegment) {
    return { ok: false, error: 'The header and payload segments cannot be empty.' };
  }
  if (signature !== '' && !BASE64URL_RE.test(signature)) {
    return { ok: false, error: 'The signature segment contains characters outside the Base64URL alphabet.' };
  }

  const header = decodeJsonSegment(headerSegment, 'header');
  if (!header.ok) return header;

  const payload = decodeJsonSegment(payloadSegment, 'payload');
  if (!payload.ok) return payload;

  return {
    ok: true,
    header: header.value,
    payload: payload.value,
    signature,
    signingInput: `${headerSegment}.${payloadSegment}`,
  };
}

/** Format a NumericDate (seconds since the Unix epoch) in the viewer's local time zone. */
export function formatClaimTimestamp(seconds: number): string {
  if (!Number.isFinite(seconds)) return 'Invalid date';
  const date = new Date(seconds * 1000);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium' }).format(date);
}

/**
 * Evaluate the registered time claims present in a payload against `nowMs`.
 * Non-numeric values are skipped; missing claims are simply omitted.
 */
export function getTimeClaims(payload: Record<string, unknown>, nowMs: number = Date.now()): TimeClaim[] {
  const claims: TimeClaim[] = [];
  for (const name of TIME_CLAIM_NAMES) {
    const value = payload[name];
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;

    let status: TimeClaimStatus = 'valid';
    if (name === 'exp' && value * 1000 <= nowMs) status = 'expired';
    else if ((name === 'nbf' || name === 'iat') && value * 1000 > nowMs) status = 'not-yet-valid';

    claims.push({ name, seconds: value, date: formatClaimTimestamp(value), status });
  }
  return claims;
}

/** Shorten a long string for display while keeping both ends visible. */
export function truncateMiddle(text: string, maxLength = 32): string {
  const limit = Math.max(5, Math.trunc(maxLength));
  if (text.length <= limit) return text;
  const keep = limit - 1;
  const head = Math.ceil(keep / 2);
  const tail = keep - head;
  return `${text.slice(0, head)}…${text.slice(text.length - tail)}`;
}
