/**
 * Pure random-integer logic for the Random Number Generator.
 * Randomness comes from the Web Crypto API; `nextUint32` is injectable for tests.
 * No DOM, no React.
 */

export type RandomOrder = 'none' | 'asc' | 'desc';

export interface RandomNumberOptions {
  min: number;
  max: number;
  /** How many numbers to draw (1–100). */
  count: number;
  /** When true, every number in the result is distinct. */
  unique: boolean;
  order: RandomOrder;
}

export type RandomNumberResult =
  | { ok: true; numbers: number[] }
  | { ok: false; error: string };

export const RANDOM_COUNT_MIN = 1;
export const RANDOM_COUNT_MAX = 100;

export const ORDER_OPTIONS: Array<{ value: RandomOrder; label: string }> = [
  { value: 'none', label: 'As generated' },
  { value: 'asc', label: 'Ascending' },
  { value: 'desc', label: 'Descending' },
];

const MAX_UINT32_SPAN = 0x100000000n; // 2^32
/** Ranges up to this many values are shuffled as a materialised set for exact unique draws. */
const MAX_MATERIALIZED_SPAN = 1_000_000;

/** One cryptographically secure unsigned 32-bit integer. */
export function randomUint32(): number {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return buffer[0];
}

/**
 * Uniform integer in [min, max] (inclusive) using rejection sampling.
 * Ranges up to 2^32 values use one 32-bit word per attempt; wider ranges
 * combine several words so the whole safe-integer range is supported.
 */
export function randomInt(min: number, max: number, nextUint32: () => number = randomUint32): number {
  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max)) {
    throw new RangeError('Bounds must be safe integers.');
  }
  if (min > max) {
    throw new RangeError('Minimum cannot be greater than maximum.');
  }

  const span = BigInt(max) - BigInt(min) + 1n;

  if (span <= MAX_UINT32_SPAN) {
    const size = Number(span);
    // Largest multiple of size that fits in a uint32; draws above it are rejected.
    const limit = Math.floor(0x100000000 / size) * size;
    for (let attempt = 0; attempt < 10000; attempt += 1) {
      const value = nextUint32() >>> 0;
      if (value < limit) return min + (value % size);
    }
    throw new Error('Random source kept returning out-of-range values.');
  }

  // Wide range: work in BigInt so values beyond 2^53 never lose precision.
  let bits = 0;
  for (let rest = span - 1n; rest > 0n; rest >>= 1n) bits += 1;
  const words = Math.ceil(bits / 32);
  const space = 1n << BigInt(words * 32);
  const limit = (space / span) * span;
  for (let attempt = 0; attempt < 10000; attempt += 1) {
    let value = 0n;
    for (let i = 0; i < words; i += 1) {
      value = (value << 32n) | BigInt(nextUint32() >>> 0);
    }
    if (value < limit) return min + Number(value % span);
  }
  throw new Error('Random source kept returning out-of-range values.');
}

function formatWhole(value: number): string {
  return value.toLocaleString('en-US');
}

function plural(count: bigint, singular: string, pluralForm = `${singular}s`): string {
  return `${count.toLocaleString('en-US')} ${count === 1n ? singular : pluralForm}`;
}

/** Human-readable summary of an inclusive range, e.g. "1 to 100 (100 values)". */
export function describeRange(min: number, max: number): string {
  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || min > max) return 'Invalid range';
  const span = BigInt(max) - BigInt(min) + 1n;
  return `${formatWhole(min)} to ${formatWhole(max)} (${plural(span, 'value')})`;
}

/**
 * Validate inputs and draw the requested integers.
 * Returns a discriminated result so the UI never has to catch exceptions.
 */
export function generateRandomNumbers(
  options: RandomNumberOptions,
  nextUint32: () => number = randomUint32,
): RandomNumberResult {
  const { min, max, count, unique, order } = options;

  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max)) {
    return {
      ok: false,
      error: 'Enter whole numbers for the minimum and maximum within the safe integer range (±9,007,199,254,740,991).',
    };
  }
  if (min > max) {
    return { ok: false, error: 'The minimum cannot be greater than the maximum.' };
  }
  if (!Number.isInteger(count) || count < RANDOM_COUNT_MIN || count > RANDOM_COUNT_MAX) {
    return {
      ok: false,
      error: `How many numbers must be a whole number between ${RANDOM_COUNT_MIN} and ${RANDOM_COUNT_MAX}.`,
    };
  }

  const span = BigInt(max) - BigInt(min) + 1n;
  if (unique && BigInt(count) > span) {
    return {
      ok: false,
      error: `Cannot draw ${count} unique numbers from a range that only holds ${plural(span, 'value')}.`,
    };
  }

  let numbers: number[] = [];

  if (unique) {
    if (span <= BigInt(MAX_MATERIALIZED_SPAN)) {
      // Partial Fisher–Yates shuffle: unbiased even when count is close to the range size.
      const size = Number(span);
      const pool = new Array<number>(size);
      for (let i = 0; i < size; i += 1) pool[i] = min + i;
      for (let i = 0; i < count; i += 1) {
        const j = i + randomInt(0, size - 1 - i, nextUint32);
        const swap = pool[i];
        pool[i] = pool[j];
        pool[j] = swap;
      }
      numbers = pool.slice(0, count);
    } else {
      // Huge ranges: collisions are astronomically unlikely, redraw when one happens.
      const seen = new Set<number>();
      const maxAttempts = count * 500 + 1000;
      let attempts = 0;
      while (numbers.length < count && attempts < maxAttempts) {
        attempts += 1;
        const value = randomInt(min, max, nextUint32);
        if (!seen.has(value)) {
          seen.add(value);
          numbers.push(value);
        }
      }
      if (numbers.length < count) {
        return { ok: false, error: 'The random source returned too many repeats. Please try again.' };
      }
    }
  } else {
    for (let i = 0; i < count; i += 1) {
      numbers.push(randomInt(min, max, nextUint32));
    }
  }

  if (order === 'asc') numbers.sort((a, b) => a - b);
  else if (order === 'desc') numbers.sort((a, b) => b - a);

  return { ok: true, numbers };
}
