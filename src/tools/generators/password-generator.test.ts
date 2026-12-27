import { describe, expect, it } from 'vitest';
import {
  AMBIGUOUS_CHARACTERS,
  DEFAULT_PASSWORD_OPTIONS,
  PASSWORD_CHARSETS,
  activeCharsetGroups,
  buildPool,
  crackTimeLabel,
  estimateEntropyBits,
  generatePassword,
  passwordStrength,
  poolSize,
  secureRandomInt,
  strengthPercent,
  validatePasswordOptions,
  type PasswordOptions,
} from './password-generator';

const ALL_OFF: PasswordOptions = {
  length: 20,
  uppercase: false,
  lowercase: false,
  numbers: false,
  symbols: false,
  excludeAmbiguous: false,
};

function options(overrides: Partial<PasswordOptions>): PasswordOptions {
  return { ...DEFAULT_PASSWORD_OPTIONS, ...overrides };
}

/** Deterministic RNG that cycles through the provided values (mod maxExclusive). */
function cycling(values: number[]): (maxExclusive: number) => number {
  let i = 0;
  return (maxExclusive) => {
    const value = values[i % values.length];
    i += 1;
    return value % maxExclusive;
  };
}

describe('character pools', () => {
  it('combines every enabled charset', () => {
    const full = buildPool(options({}));
    for (const key of ['uppercase', 'lowercase', 'numbers', 'symbols'] as const) {
      for (const ch of PASSWORD_CHARSETS[key]) expect(full).toContain(ch);
    }
    expect(poolSize(options({}))).toBe(26 + 26 + 10 + PASSWORD_CHARSETS.symbols.length);
  });

  it('only includes selected charsets', () => {
    const pool = buildPool(options({ uppercase: false, symbols: false, excludeAmbiguous: true }));
    expect(pool).toBe('abcdefghijklmnopqrstuvwxyz'.replace(/[lo]/g, '') + '23456789');
    expect(pool).not.toMatch(/[A-Z]/);
  });

  it('removes all seven ambiguous characters when asked', () => {
    const pool = buildPool(options({ excludeAmbiguous: true }));
    for (const ch of AMBIGUOUS_CHARACTERS) expect(pool).not.toContain(ch);
    expect(poolSize(options({ excludeAmbiguous: true }))).toBe(poolSize(options({})) - 7);
  });

  it('returns an empty pool when nothing is selected', () => {
    expect(buildPool(ALL_OFF)).toBe('');
    expect(activeCharsetGroups(ALL_OFF)).toEqual([]);
  });
});

describe('validatePasswordOptions', () => {
  it('accepts the defaults', () => {
    expect(validatePasswordOptions(DEFAULT_PASSWORD_OPTIONS)).toBeNull();
  });

  it('rejects lengths below 4, above 128, or non-integer', () => {
    expect(validatePasswordOptions(options({ length: 3 }))).toMatch(/at least 4/);
    expect(validatePasswordOptions(options({ length: 129 }))).toMatch(/cannot exceed 128/);
    expect(validatePasswordOptions(options({ length: 12.5 }))).toMatch(/whole number/);
    expect(validatePasswordOptions(options({ length: 4 }))).toBeNull();
    expect(validatePasswordOptions(options({ length: 128 }))).toBeNull();
  });

  it('rejects an empty charset selection', () => {
    expect(validatePasswordOptions(ALL_OFF)).toMatch(/at least one character type/);
  });
});

describe('secureRandomInt', () => {
  it('maps in-range values with modulo', () => {
    expect(secureRandomInt(10, () => 7)).toBe(7);
    expect(secureRandomInt(10, () => 0)).toBe(0);
    expect(secureRandomInt(1, () => 12345)).toBe(0);
  });

  it('rejects the biased tail of the 32-bit range and redraws', () => {
    // floor(2^32 / 10) * 10 = 4294967290, so 4294967295 must be discarded.
    const draws = [0xffffffff, 25];
    let calls = 0;
    const value = secureRandomInt(10, () => {
      const next = draws[calls];
      calls += 1;
      return next;
    });
    expect(calls).toBe(2);
    expect(value).toBe(5);
  });

  it('never returns values above the limit for a non-power-of-two pool', () => {
    let seed = 123456789;
    const lcg = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed;
    };
    for (let i = 0; i < 500; i += 1) {
      const value = secureRandomInt(83, lcg);
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(83);
    }
  });

  it('throws for invalid bounds and stuck sources', () => {
    expect(() => secureRandomInt(0)).toThrow(RangeError);
    expect(() => secureRandomInt(-3)).toThrow(RangeError);
    expect(() => secureRandomInt(2.5)).toThrow(RangeError);
    expect(() => secureRandomInt(0x100000001)).toThrow(RangeError);
    expect(() => secureRandomInt(10, () => 0xffffffff)).toThrow(/out-of-range/);
  });
});

describe('generatePassword', () => {
  it('returns a password of the requested length across many option sets', () => {
    const cases: PasswordOptions[] = [
      options({}),
      options({ length: 8 }),
      options({ length: 64, symbols: false }),
      options({ length: 32, uppercase: false, excludeAmbiguous: true }),
      options({ length: 12, lowercase: false, numbers: false, symbols: true }),
    ];
    for (const opts of cases) {
      for (let run = 0; run < 15; run += 1) {
        const password = generatePassword(opts);
        expect(password).toHaveLength(opts.length);
        expect(password).toHaveLength(Array.from(password).length);
      }
    }
  });

  it('includes at least one character from every selected class', () => {
    const opts = options({ length: 8 });
    for (let run = 0; run < 200; run += 1) {
      const password = generatePassword(opts);
      expect(password).toMatch(/[A-Z]/);
      expect(password).toMatch(/[a-z]/);
      expect(password).toMatch(/[0-9]/);
      expect(password).toMatch(/[!@#$%^&*()\-_=+[\]{}|;:,.<>?/~]/);
    }
  });

  it('only uses characters from the selected charsets', () => {
    const lowerOnly = options({ length: 40, uppercase: false, numbers: false, symbols: false });
    for (let run = 0; run < 20; run += 1) {
      expect(generatePassword(lowerOnly)).toMatch(/^[a-z]+$/);
    }
    const digitsOnly = options({ length: 25, uppercase: false, lowercase: false, symbols: false });
    for (let run = 0; run < 20; run += 1) {
      expect(generatePassword(digitsOnly)).toMatch(/^[0-9]+$/);
    }
  });

  it('excludes ambiguous characters when requested', () => {
    const opts = options({ length: 64, excludeAmbiguous: true });
    for (let run = 0; run < 60; run += 1) {
      const password = generatePassword(opts);
      for (const ch of AMBIGUOUS_CHARACTERS) expect(password).not.toContain(ch);
    }
  });

  it('is deterministic with an injected RNG and still shuffles the guaranteed characters', () => {
    const opts = options({ length: 8 });
    const first = generatePassword(opts, cycling([0]));
    const second = generatePassword(opts, cycling([0]));
    expect(first).toBe(second);
    expect(first).toHaveLength(8);

    // RNG always returns the last index: characters land in the pool in order and the
    // Fisher–Yates pass reverses them, so the first python-selected char ends up last.
    const last = generatePassword(opts, (maxExclusive) => maxExclusive - 1);
    const groups = activeCharsetGroups(opts);
    for (const group of groups) {
      expect(last).toContain(group[group.length - 1]);
    }
  });

  it('throws on invalid options', () => {
    expect(() => generatePassword(options({ length: 3 }))).toThrow(/at least 4/);
    expect(() => generatePassword(ALL_OFF)).toThrow(/at least one character type/);
    expect(() => generatePassword(options({ length: 20.5 }))).toThrow(/whole number/);
  });
});

describe('entropy and strength', () => {
  it('computes length × log2(pool size)', () => {
    expect(estimateEntropyBits(20, 92)).toBeCloseTo(130.47, 2);
    expect(estimateEntropyBits(10, 64)).toBe(60);
    expect(estimateEntropyBits(16, 2)).toBe(16);
  });

  it('returns zero for degenerate inputs', () => {
    expect(estimateEntropyBits(0, 92)).toBe(0);
    expect(estimateEntropyBits(20, 1)).toBe(0);
    expect(estimateEntropyBits(-5, 92)).toBe(0);
    expect(estimateEntropyBits(20, 0)).toBe(0);
  });

  it('classifies strengths at the documented boundaries', () => {
    expect(passwordStrength(0).label).toBe('Weak');
    expect(passwordStrength(44.9)).toEqual({ level: 'weak', label: 'Weak' });
    expect(passwordStrength(45)).toEqual({ level: 'fair', label: 'Fair' });
    expect(passwordStrength(64.9)).toEqual({ level: 'fair', label: 'Fair' });
    expect(passwordStrength(65)).toEqual({ level: 'strong', label: 'Strong' });
    expect(passwordStrength(85)).toEqual({ level: 'strong', label: 'Strong' });
    expect(passwordStrength(85.1)).toEqual({ level: 'very-strong', label: 'Very strong' });
  });

  it('scales the meter percent between 0 and 100', () => {
    expect(strengthPercent(0)).toBe(0);
    expect(strengthPercent(64)).toBe(50);
    expect(strengthPercent(128)).toBe(100);
    expect(strengthPercent(400)).toBe(100);
    expect(strengthPercent(2)).toBe(4);
  });
});

describe('crackTimeLabel', () => {
  it('handles tiny and zero entropy', () => {
    expect(crackTimeLabel(0)).toBe('instantly');
    expect(crackTimeLabel(-10)).toBe('instantly');
    expect(crackTimeLabel(20)).toBe('less than 1 second');
  });

  it('formats seconds, minutes, hours, days, months and years', () => {
    // seconds = 2^(bits-1) / 1e10, formatted to a couple of significant figures.
    expect(crackTimeLabel(38.1)).toBe('15 seconds'); // 2^37.1 / 1e10 ≈ 14.7 s
    expect(crackTimeLabel(46)).toBe('59 minutes'); // 2^45 / 1e10 ≈ 3,519 s
    expect(crackTimeLabel(50)).toBe('16 hours'); // 2^49 / 1e10 ≈ 5.6e4 s
    expect(crackTimeLabel(54)).toBe('10 days'); // 2^53 / 1e10 ≈ 9.0e5 s
    expect(crackTimeLabel(58)).toBe('5.5 months'); // 2^57 / 1e10 ≈ 1.44e7 s
    expect(crackTimeLabel(64)).toBe('29 years'); // 2^63 / 1e10 ≈ 29.2 years
    expect(crackTimeLabel(70)).toBe('1.9 thousand years');
    expect(crackTimeLabel(76)).toBe('120 thousand years');
    expect(crackTimeLabel(82)).toBe('7.7 million years');
  });

  it('uses singular units where appropriate', () => {
    // 2^(bits-1)/1e10 = 1 → bits = 1 + log2(1e10) ≈ 34.2193 → "1 second"
    expect(crackTimeLabel(1 + Math.log2(1e10))).toBe('1 second');
  });

  it('caps at the age of the universe for long passwords', () => {
    expect(crackTimeLabel(93)).toBe('longer than the age of the universe');
    expect(crackTimeLabel(128)).toBe('longer than the age of the universe');
    expect(crackTimeLabel(400)).toBe('longer than the age of the universe');
    expect(crackTimeLabel(Number.POSITIVE_INFINITY)).toBe('longer than the age of the universe');
    expect(crackTimeLabel(Number.NaN)).toBe('instantly');
  });

  it('reports durations between a billion years and the universe-age cap', () => {
    // bits = 90 → 2^89/1e10 s ≈ 6.2e16 s ≈ 2.0 billion years (below 13.8 billion)
    expect(crackTimeLabel(90)).toBe('2 billion years');
    // bits = 88 → 2^87/1e10 s ≈ 1.5e16 s ≈ 490 million years
    expect(crackTimeLabel(88)).toBe('490 million years');
  });
});
