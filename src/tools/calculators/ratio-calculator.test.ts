import { describe, expect, it } from 'vitest';
import { greatestCommonDivisor, simplifyRatio, solveProportion, splitByRatio } from './ratio-calculator';

describe('greatestCommonDivisor', () => {
  it('finds the GCD of whole numbers, including zero', () => {
    expect(greatestCommonDivisor(16, 24)).toBe(8);
    expect(greatestCommonDivisor(7, 13)).toBe(1);
    expect(greatestCommonDivisor(0, 5)).toBe(5);
    expect(greatestCommonDivisor(5, 0)).toBe(5);
    expect(greatestCommonDivisor(0, 0)).toBe(0);
  });
});

describe('simplifyRatio', () => {
  it('simplifies whole-number ratios with the GCD', () => {
    expect(simplifyRatio(16, 24)).toEqual({ ok: true, a: 2, b: 3, gcd: 8, factor: 1, text: '2 : 3' });
    expect(simplifyRatio(50, 100)).toEqual({ ok: true, a: 1, b: 2, gcd: 50, factor: 1, text: '1 : 2' });
    expect(simplifyRatio(21, 14)).toEqual({ ok: true, a: 3, b: 2, gcd: 7, factor: 1, text: '3 : 2' });
  });

  it('keeps ratios that are already in lowest terms', () => {
    expect(simplifyRatio(3, 5)).toEqual({ ok: true, a: 3, b: 5, gcd: 1, factor: 1, text: '3 : 5' });
  });

  it('clears decimals by multiplying by a power of ten before reducing', () => {
    expect(simplifyRatio(1.5, 2.25)).toEqual({ ok: true, a: 2, b: 3, gcd: 75, factor: 100, text: '2 : 3' });
    expect(simplifyRatio(0.5, 0.25)).toEqual({ ok: true, a: 2, b: 1, gcd: 25, factor: 100, text: '2 : 1' });
    expect(simplifyRatio(0.1, 0.2)).toEqual({ ok: true, a: 1, b: 2, gcd: 1, factor: 10, text: '1 : 2' });
    expect(simplifyRatio(2, 0.5)).toEqual({ ok: true, a: 4, b: 1, gcd: 5, factor: 10, text: '4 : 1' });
  });

  it('simplifies a zero first term to 0 : 1', () => {
    expect(simplifyRatio(0, 5)).toEqual({ ok: true, a: 0, b: 1, gcd: 5, factor: 1, text: '0 : 1' });
    expect(simplifyRatio(0, 0.4)).toEqual({ ok: true, a: 0, b: 1, gcd: 4, factor: 10, text: '0 : 1' });
  });

  it('is not fooled by floating-point noise', () => {
    expect(simplifyRatio(0.1 + 0.2, 0.3)).toEqual({ ok: true, a: 1, b: 1, gcd: 300000, factor: 1_000_000, text: '1 : 1' });
  });

  it('rejects a zero second term, negative terms and non-numbers', () => {
    expect(simplifyRatio(5, 0)).toMatchObject({ ok: false });
    expect(simplifyRatio(0, 0)).toMatchObject({ ok: false });
    expect(simplifyRatio(-2, 3)).toMatchObject({ ok: false });
    expect(simplifyRatio(2, -3)).toMatchObject({ ok: false });
    expect(simplifyRatio(NaN, 3)).toMatchObject({ ok: false });
    expect(simplifyRatio(2, Infinity)).toMatchObject({ ok: false });
  });
});

describe('solveProportion', () => {
  it('finds the missing fourth term: D = B × C ÷ A', () => {
    expect(solveProportion(3, 4, 9)).toEqual({ ok: true, d: 12, text: '3 : 4 = 9 : 12' });
    expect(solveProportion(2, 5, 6)).toEqual({ ok: true, d: 15, text: '2 : 5 = 6 : 15' });
    expect(solveProportion(10, 3, 7)).toEqual({ ok: true, d: 2.1, text: '10 : 3 = 7 : 2.1' });
  });

  it('rounds a repeating answer to four decimal places', () => {
    expect(solveProportion(3, 4, 5)).toEqual({ ok: true, d: 6.6667, text: '3 : 4 = 5 : 6.6667' });
  });

  it('supports decimal and fractional terms', () => {
    expect(solveProportion(0.5, 0.25, 10)).toEqual({ ok: true, d: 5, text: '0.5 : 0.25 = 10 : 5' });
  });

  it('allows a zero third term', () => {
    expect(solveProportion(4, 6, 0)).toEqual({ ok: true, d: 0, text: '4 : 6 = 0 : 0' });
  });

  it('rejects a zero A (division by zero) or zero B', () => {
    const zeroA = solveProportion(0, 4, 9);
    expect(zeroA.ok).toBe(false);
    if (!zeroA.ok) expect(zeroA.error).toContain('A cannot be 0');
    const zeroB = solveProportion(3, 0, 9);
    expect(zeroB.ok).toBe(false);
    if (!zeroB.ok) expect(zeroB.error).toContain('B cannot be 0');
  });

  it('rejects negative terms and non-numbers', () => {
    expect(solveProportion(-3, 4, 9)).toMatchObject({ ok: false });
    expect(solveProportion(3, 4, -9)).toMatchObject({ ok: false });
    expect(solveProportion(3, NaN, 9)).toMatchObject({ ok: false });
    expect(solveProportion(3, 4, Infinity)).toMatchObject({ ok: false });
  });
});

describe('splitByRatio', () => {
  it('splits a total in the given ratio', () => {
    expect(splitByRatio(1200, 2, 3)).toEqual({ ok: true, partA: 480, partB: 720, ratioTotal: 5, share: 240 });
    expect(splitByRatio(900, 1, 2)).toEqual({ ok: true, partA: 300, partB: 600, ratioTotal: 3, share: 300 });
  });

  it('supports decimal ratio terms', () => {
    const result = splitByRatio(1000, 1.5, 2.5);
    expect(result).toEqual({ ok: true, partA: 375, partB: 625, ratioTotal: 4, share: 250 });
  });

  it('rounds to two decimals and lets the last part absorb the remainder', () => {
    const result = splitByRatio(100, 1, 2);
    expect(result).toEqual({ ok: true, partA: 33.33, partB: 66.67, ratioTotal: 3, share: 100 / 3 });
    if (result.ok) expect(Math.round((result.partA + result.partB) * 100)).toBe(10000);
  });

  it('keeps both parts adding up to the total for awkward amounts', () => {
    const cases: Array<[number, number, number]> = [
      [0.05, 1, 1],
      [999.99, 1, 1],
      [1000, 1, 6],
      [1234.57, 3, 4],
      [0.01, 1, 9],
      [777.77, 5, 2],
    ];
    for (const [total, a, b] of cases) {
      const result = splitByRatio(total, a, b);
      expect(result.ok).toBe(true);
      if (!result.ok) continue;
      expect(result.partA).toBeGreaterThanOrEqual(0);
      expect(result.partB).toBeGreaterThanOrEqual(0);
      expect(Math.round((result.partA + result.partB) * 100)).toBe(Math.round(total * 100));
    }
    expect(splitByRatio(0.05, 1, 1)).toMatchObject({ ok: true, partA: 0.03, partB: 0.02 });
  });

  it('allows a zero total and a zero second share', () => {
    expect(splitByRatio(0, 2, 3)).toEqual({ ok: true, partA: 0, partB: 0, ratioTotal: 5, share: 0 });
    expect(splitByRatio(500, 1, 0)).toEqual({ ok: true, partA: 500, partB: 0, ratioTotal: 1, share: 500 });
  });

  it('rejects a negative total, a zero first term and a 0 : 0 ratio', () => {
    const negative = splitByRatio(-100, 1, 2);
    expect(negative.ok).toBe(false);
    if (!negative.ok) expect(negative.error).toContain('negative');
    const zeroA = splitByRatio(100, 0, 5);
    expect(zeroA.ok).toBe(false);
    if (!zeroA.ok) expect(zeroA.error).toContain('first term');
    expect(splitByRatio(100, 0, 0)).toMatchObject({ ok: false });
    expect(splitByRatio(100, -1, 2)).toMatchObject({ ok: false });
    expect(splitByRatio(NaN, 1, 2)).toMatchObject({ ok: false });
  });
});
