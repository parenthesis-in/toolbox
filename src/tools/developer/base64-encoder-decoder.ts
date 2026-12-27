/** Pure Base64 / Base64URL encoding and decoding helpers (UTF-8 aware, no Node APIs). */

export interface Base64EncodeOptions {
  /** Emit the URL-safe alphabet (`-` and `_`) with trailing padding removed. */
  urlSafe?: boolean;
}

export interface Base64DecodeSuccess {
  ok: true;
  text: string;
  /** Number of decoded bytes before UTF-8 interpretation. */
  byteLength: number;
}

export interface Base64DecodeFailure {
  ok: false;
  error: string;
}

export type Base64DecodeResult = Base64DecodeSuccess | Base64DecodeFailure;

function bytesToBinary(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return binary;
}

function binaryToBytes(binary: string): Uint8Array {
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** Rewrite standard Base64 into the URL-safe, unpadded variant. */
export function toBase64Url(base64: string): string {
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Encode text as UTF-8 first, then as Base64, so emoji and non-Latin scripts
 * survive (unlike calling btoa on raw UTF-16 code units).
 */
export function encodeBase64(text: string, options: Base64EncodeOptions = {}): string {
  if (text === '') return '';
  const bytes = new TextEncoder().encode(text);
  const standard = btoa(bytesToBinary(bytes));
  return options.urlSafe ? toBase64Url(standard) : standard;
}

/**
 * Decode standard or URL-safe Base64, padded or unpadded. Whitespace is
 * ignored, and the decoded bytes must be valid UTF-8 text.
 */
export function decodeBase64(input: string): Base64DecodeResult {
  const compact = input.replace(/\s+/g, '');
  if (compact === '') {
    return { ok: true, text: '', byteLength: 0 };
  }

  const normalized = compact.replace(/-/g, '+').replace(/_/g, '/');
  if (/[^A-Za-z0-9+/=]/.test(normalized)) {
    return {
      ok: false,
      error: 'Invalid Base64: unsupported characters found. Use only letters, digits, "+", "/", "-" and "_".',
    };
  }

  const firstPad = normalized.indexOf('=');
  let data = normalized;
  if (firstPad !== -1) {
    const padding = normalized.slice(firstPad);
    if (!/^={1,2}$/.test(padding)) {
      return { ok: false, error: 'Invalid Base64: "=" padding is only allowed at the very end, once or twice.' };
    }
    if (normalized.length % 4 !== 0) {
      return { ok: false, error: 'Invalid Base64: padded input must be a multiple of 4 characters long.' };
    }
    data = normalized.slice(0, firstPad);
  }

  if (data.length % 4 === 1) {
    return { ok: false, error: 'Invalid Base64: the input ends with an incomplete group of characters.' };
  }

  const padded = data + '='.repeat((4 - (data.length % 4)) % 4);
  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    return { ok: false, error: 'Invalid Base64: the data could not be decoded.' };
  }

  const bytes = binaryToBytes(binary);
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return { ok: true, text, byteLength: bytes.length };
  } catch {
    return { ok: false, error: 'Invalid Base64: the decoded bytes are not valid UTF-8 text.' };
  }
}
