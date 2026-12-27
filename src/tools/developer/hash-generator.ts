/**
 * Pure hashing helpers for the Hash Generator tool.
 *
 * Everything runs through the Web Crypto API (`crypto.subtle`), which is available
 * in every current browser (secure contexts) and in Node 24, so the same code powers
 * the UI and the unit tests.
 */

export const HASH_ALGORITHM_VALUES = ['SHA-256', 'SHA-1', 'SHA-384', 'SHA-512'] as const;

export type HashAlgorithm = (typeof HASH_ALGORITHM_VALUES)[number];

export interface HashAlgorithmInfo {
  label: string;
  /** Digest size in bits. */
  bits: number;
  /** Digest size when rendered as hex characters. */
  hexLength: number;
  /** True for algorithms that are no longer safe for security purposes. */
  legacy: boolean;
  note: string;
}

export const HASH_ALGORITHM_INFO: Record<HashAlgorithm, HashAlgorithmInfo> = {
  'SHA-256': {
    label: 'SHA-256',
    bits: 256,
    hexLength: 64,
    legacy: false,
    note: 'Recommended default: collision-resistant and universally supported.',
  },
  'SHA-1': {
    label: 'SHA-1',
    bits: 160,
    hexLength: 40,
    legacy: true,
    note: 'Legacy only. Practical collisions exist, so never rely on SHA-1 for signatures, certificates or passwords.',
  },
  'SHA-384': {
    label: 'SHA-384',
    bits: 384,
    hexLength: 96,
    legacy: false,
    note: 'A truncated SHA-512 variant offering a larger digest than SHA-256.',
  },
  'SHA-512': {
    label: 'SHA-512',
    bits: 512,
    hexLength: 128,
    legacy: false,
    note: 'Largest digest here. Often faster than SHA-256 on 64-bit processors.',
  },
};

export function isHashAlgorithm(value: string): value is HashAlgorithm {
  return (HASH_ALGORITHM_VALUES as readonly string[]).includes(value);
}

function getSubtle(): SubtleCrypto {
  const subtle = typeof globalThis.crypto !== 'undefined' ? globalThis.crypto.subtle : undefined;
  if (!subtle) {
    throw new Error(
      'Web Crypto is not available here. Open Toolbox over HTTPS or localhost in a current browser to compute hashes.',
    );
  }
  return subtle;
}

/** Convert a raw digest buffer to lowercase hexadecimal. */
export function bufferToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Apply the display-case toggle. `hashText` always produces lowercase hex. */
export function formatDigest(hexDigest: string, uppercase: boolean): string {
  return uppercase ? hexDigest.toUpperCase() : hexDigest.toLowerCase();
}

/** UTF-8 byte length of the input — the exact number of bytes that get hashed. */
export function utf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

/**
 * Hash text with the Web Crypto API and resolve to a lowercase hex digest.
 *
 * Text is encoded as UTF-8 first, so accented letters, CJK characters and emoji
 * hash to the same digest in every browser and language runtime.
 */
export async function hashText(text: string, algorithm: HashAlgorithm = 'SHA-256'): Promise<string> {
  if (!isHashAlgorithm(algorithm)) {
    throw new Error(`Unsupported hash algorithm: ${String(algorithm)}`);
  }
  const bytes = new TextEncoder().encode(text);
  const digest = await getSubtle().digest(algorithm, bytes);
  return bufferToHex(digest);
}
