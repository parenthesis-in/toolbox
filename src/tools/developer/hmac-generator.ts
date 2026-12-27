/**
 * Pure HMAC (Hash-based Message Authentication Code) helpers.
 *
 * Signing runs through the Web Crypto API (`crypto.subtle`), which is available
 * in current browsers and in Node, so the same code powers the UI and the unit
 * tests (where outputs are cross-checked against Node's `createHmac`).
 *
 * Both the message and the secret key are encoded as UTF-8 bytes before use, so
 * accented letters, CJK text and emoji produce identical digests everywhere.
 */

export const HMAC_ALGORITHM_VALUES = ['SHA-256', 'SHA-384', 'SHA-512', 'SHA-1'] as const;

export type HmacAlgorithm = (typeof HMAC_ALGORITHM_VALUES)[number];

export const HMAC_ENCODING_VALUES = ['hex', 'base64'] as const;

export type HmacEncoding = (typeof HMAC_ENCODING_VALUES)[number];

export interface HmacAlgorithmInfo {
  label: string;
  /** Digest size in bits. */
  bits: number;
  /** True for algorithms no longer considered safe for security use. */
  legacy: boolean;
  note: string;
}

export const HMAC_ALGORITHM_INFO: Record<HmacAlgorithm, HmacAlgorithmInfo> = {
  'SHA-256': {
    label: 'SHA-256',
    bits: 256,
    legacy: false,
    note: 'Recommended default. HMAC-SHA-256 is fast, universally supported and the standard choice for API signatures and webhooks.',
  },
  'SHA-384': {
    label: 'SHA-384',
    bits: 384,
    legacy: false,
    note: 'A truncated SHA-512 variant with a 384-bit digest, useful when a protocol asks for HMAC-SHA-384.',
  },
  'SHA-512': {
    label: 'SHA-512',
    bits: 512,
    legacy: false,
    note: 'The largest digest here (512 bits). Often faster than SHA-256 on 64-bit processors.',
  },
  'SHA-1': {
    label: 'SHA-1',
    bits: 160,
    legacy: true,
    note: 'Legacy only. SHA-1 is broken for collision resistance, so use HMAC-SHA-1 solely to interoperate with old systems such as some OAuth 1.0 or TOTP implementations.',
  },
};

export function isHmacAlgorithm(value: string): value is HmacAlgorithm {
  return (HMAC_ALGORITHM_VALUES as readonly string[]).includes(value);
}

export function isHmacEncoding(value: string): value is HmacEncoding {
  return (HMAC_ENCODING_VALUES as readonly string[]).includes(value);
}

function getSubtle(): SubtleCrypto {
  const subtle = typeof globalThis.crypto !== 'undefined' ? globalThis.crypto.subtle : undefined;
  if (!subtle) {
    throw new Error(
      'Web Crypto is not available here. Open Toolbox over HTTPS or localhost in a current browser to compute HMACs.',
    );
  }
  return subtle;
}

/** Convert bytes to lowercase hexadecimal (two characters per byte). */
export function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (const byte of bytes) out += byte.toString(16).padStart(2, '0');
  return out;
}

/** Convert bytes to standard Base64 with padding. */
export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

export interface HmacInput {
  message: string;
  key: string;
  algorithm?: HmacAlgorithm;
  encoding?: HmacEncoding;
}

export interface HmacResult {
  /** The MAC rendered in the requested encoding. */
  digest: string;
  algorithm: HmacAlgorithm;
  encoding: HmacEncoding;
  /** Digest size in bits. */
  bits: number;
  /** UTF-8 size of the secret key in bytes. */
  keyBytes: number;
  /** UTF-8 size of the message in bytes. */
  messageBytes: number;
}

/**
 * Compute an HMAC signature with Web Crypto.
 *
 * - The secret key must be non-empty; an empty key throws `Error('Enter a secret key')`
 *   because Web Crypto rejects zero-length HMAC keys.
 * - An empty message is valid and produces the HMAC of zero bytes.
 * - `algorithm` defaults to SHA-256 and `encoding` to lowercase hex.
 */
export async function computeHmac(input: HmacInput): Promise<HmacResult> {
  const algorithm: HmacAlgorithm = input.algorithm ?? 'SHA-256';
  const encoding: HmacEncoding = input.encoding ?? 'hex';

  if (!isHmacAlgorithm(algorithm)) {
    throw new Error(`Unsupported HMAC algorithm: ${String(algorithm)}`);
  }
  if (!isHmacEncoding(encoding)) {
    throw new Error(`Unsupported output encoding: ${String(encoding)}`);
  }
  if (input.key.length === 0) {
    throw new Error('Enter a secret key');
  }

  const encoder = new TextEncoder();
  const keyBytes = encoder.encode(input.key);
  const messageBytes = encoder.encode(input.message);

  const subtle = getSubtle();
  const cryptoKey = await subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: algorithm }, false, ['sign']);
  const signature = await subtle.sign('HMAC', cryptoKey, messageBytes);
  const bytes = new Uint8Array(signature);

  return {
    digest: encoding === 'hex' ? bytesToHex(bytes) : bytesToBase64(bytes),
    algorithm,
    encoding,
    bits: HMAC_ALGORITHM_INFO[algorithm].bits,
    keyBytes: keyBytes.length,
    messageBytes: messageBytes.length,
  };
}
