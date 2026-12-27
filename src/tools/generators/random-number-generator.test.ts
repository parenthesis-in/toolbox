import { describe, expect, it } from 'vitest';
import {
  describeRange,
  generateRandomNumbers,
  randomInt,
  type RandomNumberOptions,
} from './random-number-generator';

/** Deterministic 32-bit LCG so multi-draw tests are reproducible. */
function lcg(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state;
  };
}

function sequence(values: number[]): () => number {
  let index = 0;
  return () => {
    const value = values[index % values.length];
    index += 1;
    return value;
  };
}

function baseOptions(overrides: Partial<RandomNumberOptions> = {}): RandomNumberOptions {
  return { min: 1, max: 100, count: 1, unique: false, order: 'none', ...overrides };
}

describe('randomInt', () => {
  it('maps injected values into the inclusive range', () => {
    expect(randomInt(1, 6, () => 0)).toBe(1);
    expect(randomInt(1, 6, () => 5)).toBe(6);
    expect(randomInt(0, 9, () => 25)).toBe(5);
    expect(randomInt(-10, -1, () => 9)).toBe(-1);
    expect(randomInt(5, 5, () => 0)).toBe(5);
    expect(randomInt(5, 5, () => 123)).toBe(5);
  });

  it('rejects the incomplete tail of the uint32 space and redraws', () => {
    // For 0..9 the limit is floor(2^32 / 10) * 10 = 4294967290.
    const rng = sequence([0xffffffff, 25]);
    expect(randomInt(0, 9, rng)).toBe(5);
    // 4294967289 is the last accepted value → 9.
    expect(randomInt(0, 9, () => 4294967289)).toBe(9);
  });

  it('handles spans that are not a divisor of 2^32', () => {
    let seed = 42;
    const rng = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed;
    };
    for (let i = 0; i < 300; i += 1) {
      const value = randomInt(3, 8, rng);
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(3);
      expect(value).toBeLessThanOrEqual(8);
    }
  });

  it('supports ranges wider than 2^32 using several words', () => {
    const max = Number.MAX_SAFE_INTEGER;
    const min = Number.MIN_SAFE_INTEGER;
    // All-zero words land exactly on the minimum.
    expect(randomInt(min, max, () => 0)).toBe(min);
    // All-ones words are rejected (>= limit), so alternate with a value that is accepted.
    const rng = sequence([0xffffffff, 0xffffffff, 0xffffffff, 0xffffffff, 0, 0, 0, 0xffffffff]);
    const value = randomInt(min, max, rng);
    expect(Number.isSafeInteger(value)).toBe(true);
    expect(value).toBeGreaterThanOrEqual(min);
    expect(value).toBeLessThanOrEqual(max);

    const wide = lcg(7);
    for (let i = 0; i < 100; i += 1) {
      const drawn = randomInt(min, max, wide);
      expect(Number.isSafeInteger(drawn)).toBe(true);
      expect(drawn).toBeGreaterThanOrEqual(min);
      expect(drawn).toBeLessThanOrEqual(max);
    }
  });

  it('throws on invalid bounds', () => {
    expect(() => randomInt(5, 1)).toThrow(RangeError);
    expect(() => randomInt(1.5, 3)).toThrow(RangeError);
    expect(() => randomInt(0, Number.MAX_SAFE_INTEGER + 1)).toThrow(RangeError);
    expect(() => randomInt(0, 10, () => 0xffffffff)).toThrow(/out-of-range/);
  });

  it('is statistically balanced on real crypto randomness', () => {
    const counts = new Array<number>(6).fill(0);
    const total = 6000;
    for (let i = 0; i < total; i += 1) {
      const face = randomInt(1, 6);
      counts[face - 1] += 1;
    }
    for (const count of counts) {
      expect(count).toBeGreaterThan(820);
      expect(count).toBeLessThan(1180);
    }
  });
});

describe('generateRandomNumbers', () => {
  it('draws the requested count within the inclusive range', () => {
    const result = generateRandomNumbers(baseOptions({ count: 25, min: -5, max: 5 }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.numbers).toHaveLength(25);
    for (const n of result.numbers) {
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThanOrEqual(-5);
      expect(n).toBeLessThanOrEqual(5);
    }
  });

  it('returns unique numbers when requested, even for the full range', () => {
    const result = generateRandomNumbers(baseOptions({ min: 1, max: 10, count: 10, unique: true }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect([...result.numbers].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('produces the same sequence for the same injected RNG', () => {
    const opts = baseOptions({ min: 1, max: 1000, count: 8, unique: true });
    const first = generateRandomNumbers(opts, lcg(2026));
    const second = generateRandomNumbers(opts, lcg(2026));
    expect(first).toEqual(second);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(new Set(first.numbers).size).toBe(8);
  });

  it('is deterministic with a zero RNG and uses partial Fisher–Yates for unique draws', () => {
    const result = generateRandomNumbers(baseOptions({ min: 1, max: 10, count: 3, unique: true }), () => 0);
    expect(result).toEqual({ ok: true, numbers: [1, 2, 3] });
  });

  it('allows duplicates when unique mode is off', () => {
    const result = generateRandomNumbers(baseOptions({ min: 1, max: 6, count: 4 }), () => 0);
    expect(result).toEqual({ ok: true, numbers: [1, 1, 1, 1] });
  });

  it('sorts results ascending and descending', () => {
    const asc = generateRandomNumbers(baseOptions({ min: 1, max: 50, count: 20, order: 'asc' }));
    const desc = generateRandomNumbers(baseOptions({ min: 1, max: 50, count: 20, order: 'desc' }));
    expect(asc.ok && desc.ok).toBe(true);
    if (!asc.ok || !desc.ok) return;
    expect(asc.numbers).toEqual([...asc.numbers].sort((a, b) => a - b));
    expect(desc.numbers).toEqual([...desc.numbers].sort((a, b) => b - a));
  });

  it('draws unique values from ranges too large to materialise', () => {
    const result = generateRandomNumbers(
      baseOptions({ min: 1, max: 10_000_000_000, count: 20, unique: true }),
      lcg(99),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(new Set(result.numbers).size).toBe(20);
    for (const n of result.numbers) {
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(10_000_000_000);
    }
  });

  it('supports the full safe-integer range', () => {
    const result = generateRandomNumbers(
      baseOptions({ min: Number.MIN_SAFE_INTEGER, max: Number.MAX_SAFE_INTEGER, count: 5 }),
      lcg(5),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    for (const n of result.numbers) expect(Number.isSafeInteger(n)).toBe(true);
  });

  it('rejects reversed bounds, decimals, unsafe integers and invalid counts', () => {
    const reversed = generateRandomNumbers(baseOptions({ min: 10, max: 5 }));
    expect(reversed).toEqual({ ok: false, error: 'The minimum cannot be greater than the maximum.' });

    for (const opts of [
      baseOptions({ min: 1.5, max: 5 }),
      baseOptions({ min: 1, max: 5.2 }),
      baseOptions({ min: Number.NaN, max: 5 }),
      baseOptions({ min: Number.NEGATIVE_INFINITY, max: 5 }),
      baseOptions({ min: 0, max: Number.MAX_SAFE_INTEGER + 1 }),
    ]) {
      const result = generateRandomNumbers(opts);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toMatch(/whole numbers/);
    }

    for (const count of [0, 101, 2.5, Number.NaN, -3]) {
      const result = generateRandomNumbers(baseOptions({ count }));
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toMatch(/between 1 and 100/);
    }
  });

  it('rejects unique counts larger than the range', () => {
    const result = generateRandomNumbers(baseOptions({ min: 1, max: 5, count: 6, unique: true }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain('6 unique numbers');
      expect(result.error).toContain('5 values');
    }

    const single = generateRandomNumbers(baseOptions({ min: 7, max: 7, count: 2, unique: true }));
    expect(single.ok).toBe(false);
    if (!single.ok) expect(single.error).toContain('1 value.');

    // The same request without unique mode is fine.
    expect(generateRandomNumbers(baseOptions({ min: 1, max: 5, count: 6 })).ok).toBe(true);
  });

  it('reports how many draws were requested for large unique ranges', () => {
    const result = generateRandomNumbers(baseOptions({ min: 1, max: 100, count: 1, unique: true }));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.numbers).toHaveLength(1);
  });
});

describe('describeRange', () => {
  it('describes inclusive ranges with value counts', () => {
    expect(describeRange(1, 100)).toBe('1 to 100 (100 values)');
    expect(describeRange(5, 5)).toBe('5 to 5 (1 value)');
    expect(describeRange(-5, 5)).toBe('-5 to 5 (11 values)');
    expect(describeRange(-10, -2)).toBe('-10 to -2 (9 values)');
  });

  it('returns Invalid range for reversed or non-integer bounds', () => {
    expect(describeRange(10, 1)).toBe('Invalid range');
    expect(describeRange(1.5, 3)).toBe('Invalid range');
    expect(describeRange(0, Number.NaN)).toBe('Invalid range');
  });
});
