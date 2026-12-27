/** Pure URL percent-encoding helpers for the URL Encoder & Decoder tool. */

export type UrlMode = 'component' | 'full';

export interface UrlDecodeSuccess {
  ok: true;
  output: string;
}

export interface UrlDecodeFailure {
  ok: false;
  error: string;
  /** 1-based character position of an obviously broken % escape, when one exists. */
  position?: number;
}

export type UrlDecodeResult = UrlDecodeSuccess | UrlDecodeFailure;

export interface MalformedPercent {
  /** 0-based index of the "%" character. */
  index: number;
  /** The "%" plus up to two following characters. */
  sequence: string;
}

/**
 * Replace unpaired UTF-16 surrogates with U+FFFD so encodeURI/encodeURIComponent
 * can never throw URIError on malformed clipboard or keyboard input.
 */
export function toWellFormed(text: string): string {
  let output = '';
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    output += code >= 0xd800 && code <= 0xdfff ? '\uFFFD' : char;
  }
  return output;
}

/** Find the first "%" that is not followed by two hexadecimal digits. */
export function findMalformedPercent(text: string): MalformedPercent | null {
  const match = /%(?![0-9a-fA-F]{2})/.exec(text);
  if (!match) return null;
  return { index: match.index, sequence: text.slice(match.index, match.index + 3) };
}

/** UTF-8 byte length of a string (the size it occupies in a URL or request body). */
export function utf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

/**
 * Percent-encode text. `component` escapes every reserved character (use it for
 * query values and path segments); `full` keeps URL structure intact (use it
 * for a complete address).
 */
export function encodeUrl(text: string, mode: UrlMode = 'component'): string {
  if (text === '') return '';
  const safe = toWellFormed(text);
  return mode === 'full' ? encodeURI(safe) : encodeURIComponent(safe);
}

/**
 * Decode percent-encoded text. `component` decodes every escape; `full` leaves
 * reserved delimiters such as %26 or %3D encoded, mirroring encodeURI.
 */
export function decodeUrl(text: string, mode: UrlMode = 'component'): UrlDecodeResult {
  if (text === '') return { ok: true, output: '' };
  try {
    return { ok: true, output: mode === 'full' ? decodeURI(text) : decodeURIComponent(text) };
  } catch {
    const bad = findMalformedPercent(text);
    if (bad) {
      return {
        ok: false,
        position: bad.index + 1,
        error: `Malformed percent-encoding at character ${bad.index + 1}: "${bad.sequence}" is not a valid %XX escape.`,
      };
    }
    return {
      ok: false,
      error: 'Malformed percent-encoding: the input contains a %XX escape that is not a valid UTF-8 byte sequence.',
    };
  }
}
