/**
 * Pure password generation, entropy and crack-time maths for the Password Generator.
 * Uses the Web Crypto API (available in browsers and Node 18+); no DOM, no React.
 */

export interface PasswordOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
  /** Remove look-alike characters: 0 O o 1 l I | */
  excludeAmbiguous: boolean;
}

export type CharsetKey = 'uppercase' | 'lowercase' | 'numbers' | 'symbols';

export const PASSWORD_CHARSETS: Record<CharsetKey, string> = {
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  numbers: '0123456789',
  // No quotes, backslash, backtick or spaces so passwords survive shell and CSV pasting.
  symbols: '!@#$%^&*()-_=+[]{}|;:,.<>?/~',
};

export const AMBIGUOUS_CHARACTERS = '0Oo1lI|';

export const MIN_PASSWORD_LENGTH = 4;
export const MAX_PASSWORD_LENGTH = 128;

export const DEFAULT_PASSWORD_OPTIONS: PasswordOptions = {
  length: 20,
  uppercase: true,
  lowercase: true,
  numbers: true,
  symbols: true,
  excludeAmbiguous: false,
};

export const CHARSET_ORDER: CharsetKey[] = ['uppercase', 'lowercase', 'numbers', 'symbols'];

/** Enabled character sets, with ambiguous characters removed when requested. */
export function activeCharsetGroups(options: PasswordOptions): string[] {
  const groups: string[] = [];
  for (const key of CHARSET_ORDER) {
    if (!options[key]) continue;
    const raw = PASSWORD_CHARSETS[key];
    const filtered = options.excludeAmbiguous
      ? Array.from(raw)
          .filter((ch) => !AMBIGUOUS_CHARACTERS.includes(ch))
          .join('')
      : raw;
    if (filtered) groups.push(filtered);
  }
  return groups;
}

/** Every character a password could be built from, given the options. */
export function buildPool(options: PasswordOptions): string {
  return activeCharsetGroups(options).join('');
}

export function poolSize(options: PasswordOptions): number {
  return buildPool(options).length;
}

/** Returns an error message, or null when the options can produce a password. */
export function validatePasswordOptions(options: PasswordOptions): string | null {
  if (!Number.isInteger(options.length)) return 'Password length must be a whole number.';
  if (options.length < MIN_PASSWORD_LENGTH) {
    return `Password length must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (options.length > MAX_PASSWORD_LENGTH) {
    return `Password length cannot exceed ${MAX_PASSWORD_LENGTH} characters.`;
  }
  const groups = activeCharsetGroups(options);
  if (groups.length === 0) {
    return 'Select at least one character type: uppercase, lowercase, numbers or symbols.';
  }
  if (options.length < groups.length) {
    return `Choose a length of at least ${groups.length} so every selected character type can appear.`;
  }
  return null;
}

/** One cryptographically secure unsigned 32-bit integer. */
export function randomUint32(): number {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return buffer[0];
}

/**
 * Uniform integer in [0, maxExclusive) from 32-bit random words, using rejection
 * sampling so no value is favoured. `nextUint32` is injectable for tests.
 */
export function secureRandomInt(maxExclusive: number, nextUint32: () => number = randomUint32): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new RangeError('maxExclusive must be a positive integer.');
  }
  if (maxExclusive > 0x100000000) {
    throw new RangeError('maxExclusive cannot exceed 2^32.');
  }
  if (maxExclusive === 1) return 0;

  // Largest multiple of maxExclusive that fits in 2^32; values at or above it are rejected.
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  for (let attempt = 0; attempt < 10000; attempt += 1) {
    const value = nextUint32() >>> 0;
    if (value < limit) return value % maxExclusive;
  }
  throw new Error('Random source kept returning out-of-range values.');
}

/**
 * Build a password: one character from every enabled set, the rest from the full
 * pool, then a Fisher–Yates shuffle so the guaranteed characters are not stuck at
 * the front. `randomInt` must return a uniform integer in [0, maxExclusive).
 */
export function generatePassword(
  options: PasswordOptions,
  randomInt: (maxExclusive: number) => number = secureRandomInt,
): string {
  const error = validatePasswordOptions(options);
  if (error) throw new Error(error);

  const groups = activeCharsetGroups(options);
  const pool = groups.join('');
  const characters: string[] = [];

  for (const group of groups) {
    characters.push(group[randomInt(group.length)]);
  }
  while (characters.length < options.length) {
    characters.push(pool[randomInt(pool.length)]);
  }
  for (let i = characters.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    const swap = characters[i];
    characters[i] = characters[j];
    characters[j] = swap;
  }
  return characters.join('');
}

/** Shannon entropy of a uniformly random password: length × log2(poolSize). */
export function estimateEntropyBits(length: number, pool: number): number {
  if (!Number.isFinite(length) || !Number.isFinite(pool) || length <= 0 || pool <= 1) return 0;
  return length * Math.log2(pool);
}

export type PasswordStrengthLevel = 'weak' | 'fair' | 'strong' | 'very-strong';

export interface PasswordStrength {
  level: PasswordStrengthLevel;
  label: 'Weak' | 'Fair' | 'Strong' | 'Very strong';
}

/** Weak < 45 bits · Fair 45–64 · Strong 65–85 · Very strong > 85. */
export function passwordStrength(bits: number): PasswordStrength {
  if (!Number.isFinite(bits) || bits < 45) return { level: 'weak', label: 'Weak' };
  if (bits < 65) return { level: 'fair', label: 'Fair' };
  if (bits <= 85) return { level: 'strong', label: 'Strong' };
  return { level: 'very-strong', label: 'Very strong' };
}

/** Meter fill (0–100) on a 128-bit scale; any non-zero entropy shows at least 4%. */
export function strengthPercent(bits: number): number {
  if (!Number.isFinite(bits) || bits <= 0) return 0;
  return Math.min(100, Math.max(4, Math.round((bits / 128) * 100)));
}

export const CRACK_GUESSES_PER_SECOND = 1e10;
const SECONDS_PER_YEAR = 31_557_600; // Julian year (365.25 days)
const SECONDS_PER_MONTH = SECONDS_PER_YEAR / 12;
const AGE_OF_UNIVERSE_SECONDS = 13.8e9 * SECONDS_PER_YEAR;

function formatAmount(value: number): string {
  if (value >= 100) return Math.round(value).toLocaleString('en-US');
  if (value >= 10) return value.toFixed(0);
  return value.toFixed(1).replace(/\.0$/, '');
}

function withUnit(amount: string, singular: string, plural = `${singular}s`): string {
  return `${amount} ${amount === '1' ? singular : plural}`;
}

/**
 * Rough time to exhaust half of the keyspace at 1e10 guesses per second.
 * Works in log10 space so very large entropies never overflow.
 */
export function crackTimeLabel(bits: number): string {
  if (Number.isNaN(bits) || bits <= 0) return 'instantly';
  if (!Number.isFinite(bits)) return 'longer than the age of the universe';

  const log10Seconds = (bits - 1) * Math.log10(2) - Math.log10(CRACK_GUESSES_PER_SECOND);
  if (log10Seconds > Math.log10(AGE_OF_UNIVERSE_SECONDS)) {
    return 'longer than the age of the universe';
  }

  const seconds = 10 ** log10Seconds;
  if (seconds < 1) return 'less than 1 second';
  if (seconds < 60) return withUnit(formatAmount(seconds), 'second');
  if (seconds < 3600) return withUnit(formatAmount(seconds / 60), 'minute');
  if (seconds < 86400) return withUnit(formatAmount(seconds / 3600), 'hour');
  if (seconds < SECONDS_PER_MONTH) return withUnit(formatAmount(seconds / 86400), 'day');
  if (seconds < SECONDS_PER_YEAR) return withUnit(formatAmount(seconds / SECONDS_PER_MONTH), 'month');

  const years = seconds / SECONDS_PER_YEAR;
  if (years < 1e3) return withUnit(formatAmount(years), 'year');
  if (years < 1e6) return withUnit(formatAmount(years / 1e3), 'thousand years', 'thousand years');
  if (years < 1e9) return withUnit(formatAmount(years / 1e6), 'million years', 'million years');
  if (years < 1e12) return withUnit(formatAmount(years / 1e9), 'billion years', 'billion years');
  return withUnit(formatAmount(years / 1e12), 'trillion years', 'trillion years');
}
