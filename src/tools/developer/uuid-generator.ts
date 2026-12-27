/** Pure RFC 4122 version 4 UUID generation and formatting helpers. */

export interface UuidFormatOptions {
  /** Render hexadecimal letters as A–F. */
  uppercase?: boolean;
  /** Omit the 8-4-4-4-12 separators, leaving 32 characters. */
  removeHyphens?: boolean;
}

export const UUID_MIN_COUNT = 1;
export const UUID_MAX_COUNT = 100;
export const UUID_DEFAULT_COUNT = 5;

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Apply display options to a UUID string. */
export function formatUuid(uuid: string, options: UuidFormatOptions = {}): string {
  let formatted = uuid.trim();
  if (options.removeHyphens) formatted = formatted.replace(/-/g, '');
  if (options.uppercase) formatted = formatted.toUpperCase();
  return formatted;
}

/** True when `value` is a canonical, hyphenated UUID with version 4 and RFC 4122 variant bits. */
export function isUuidV4(value: string): boolean {
  return UUID_V4_RE.test(value.trim());
}

/**
 * Stamp the version-4 and RFC 4122 variant bits onto 16 bytes and format the
 * result. The input array is not modified.
 */
export function uuidFromBytes(bytes: Uint8Array): string {
  if (bytes.length !== 16) {
    throw new RangeError('A UUID requires exactly 16 random bytes.');
  }
  const copy = Uint8Array.from(bytes);
  copy[6] = (copy[6] & 0x0f) | 0x40; // version 4
  copy[8] = (copy[8] & 0x3f) | 0x80; // variant 10xx
  const hex = Array.from(copy, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * Generate one version-4 UUID. Uses crypto.randomUUID() when present and falls
 * back to crypto.getRandomValues() for browsers that lack it.
 */
export function generateUuidV4(): string {
  const source = globalThis.crypto;
  if (!source) {
    throw new Error('Secure random values are unavailable in this environment.');
  }
  if (typeof source.randomUUID === 'function') {
    return source.randomUUID();
  }
  if (typeof source.getRandomValues !== 'function') {
    throw new Error('This browser does not support secure random value generation.');
  }
  const bytes = new Uint8Array(16);
  source.getRandomValues(bytes);
  return uuidFromBytes(bytes);
}

/** Clamp a requested count into the supported 1–100 range; NaN falls back to the default. */
export function normalizeUuidCount(count: number): number {
  if (!Number.isFinite(count)) return UUID_DEFAULT_COUNT;
  return Math.min(UUID_MAX_COUNT, Math.max(UUID_MIN_COUNT, Math.trunc(count)));
}

/** Generate `count` version-4 UUIDs (clamped to 1–100) with optional formatting. */
export function generateUuids(count: number, options: UuidFormatOptions = {}): string[] {
  const total = normalizeUuidCount(count);
  const uuids: string[] = [];
  for (let i = 0; i < total; i += 1) {
    uuids.push(formatUuid(generateUuidV4(), options));
  }
  return uuids;
}
