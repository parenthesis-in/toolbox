import { describe, expect, it } from 'vitest';
import {
  formatWorking,
  percentChange,
  percentOf,
  solvePercentage,
  whatPercent,
} from './percentage-calculator';

describe('percentOf', () => {
  it('calculates X% of Y', () => {
    expect(percentOf(15, 200)).toBe(30);
    expect(percentOf(100, 45)).toBe(45);
    expect(percentOf(0, 500)).toBe(0);
  });

  it('handles decimals and percentages above 100', () => {
    expect(percentOf(7.5, 80)).toBe(6);
    expect(percentOf(0.5, 200)).toBe(1);
    expect(percentOf(150, 40)).toBe(60);
  });

  it('handles negative percentages and negative values', () => {
    expect(percentOf(-10, 200)).toBe(-20);
    expect(percentOf(10, -50)).toBe(-5);
    expect(percentOf(-12.5, -80)).toBe(10);
  });

  it('returns NaN for non-finite input', () => {
    expect(percentOf(NaN, 200)).toBeNaN();
    expect(percentOf(15, NaN)).toBeNaN();
    expect(percentOf(Infinity, 200)).toBeNaN();
  });
});

describe('whatPercent', () => {
  it('expresses a part as a percentage of the whole', () => {
    expect(whatPercent(50, 200)).toBe(25);
    expect(whatPercent(200, 200)).toBe(100);
    expect(whatPercent(250, 200)).toBe(125);
    expect(whatPercent(0, 100)).toBe(0);
  });

  it('handles decimals and repeating results', () => {
    expect(whatPercent(1, 3)).toBeCloseTo(33.333333, 5);
    expect(whatPercent(12.5, 50)).toBe(25);
  });

  it('returns null when dividing by zero', () => {
    expect(whatPercent(50, 0)).toBeNull();
    expect(whatPercent(0, 0)).toBeNull();
  });

  it('returns null for non-finite input', () => {
    expect(whatPercent(NaN, 200)).toBeNull();
    expect(whatPercent(50, Infinity)).toBeNull();
  });
});

describe('percentChange', () => {
  it('measures increases and decreases', () => {
    expect(percentChange(200, 250)).toBe(25);
    expect(percentChange(200, 150)).toBe(-25);
    expect(percentChange(100, 80)).toBe(-20);
    expect(percentChange(100, 100)).toBe(0);
  });

  it('handles decimals', () => {
    expect(percentChange(200, 250.5)).toBeCloseTo(25.25, 10);
    expect(percentChange(4, 5)).toBe(25);
  });

  it('returns null when the starting value is zero', () => {
    expect(percentChange(0, 50)).toBeNull();
    expect(percentChange(0, 0)).toBeNull();
  });

  it('measures negative starting values against their magnitude', () => {
    expect(percentChange(-100, -50)).toBe(50);
    expect(percentChange(-100, -150)).toBe(-50);
  });

  it('returns null for non-finite input', () => {
    expect(percentChange(NaN, 50)).toBeNull();
    expect(percentChange(100, NaN)).toBeNull();
  });
});

describe('solvePercentage', () => {
  it('returns the answer and a worked line in percent-of mode', () => {
    expect(solvePercentage('percent-of', 15, 200)).toEqual({
      ok: true,
      value: 30,
      formula: '15% of 200 = 200 × 15 ÷ 100 = 30',
    });
  });

  it('returns the worked line in what-percent mode', () => {
    expect(solvePercentage('what-percent', 50, 200)).toEqual({
      ok: true,
      value: 25,
      formula: '50 ÷ 200 × 100 = 25%',
    });
  });

  it('returns a signed worked line in percent-change mode', () => {
    expect(solvePercentage('percent-change', 200, 250)).toEqual({
      ok: true,
      value: 25,
      formula: '(250 − 200) ÷ 200 × 100 = +25%',
    });
    expect(solvePercentage('percent-change', 200, 150)).toEqual({
      ok: true,
      value: -25,
      formula: '(150 − 200) ÷ 200 × 100 = -25%',
    });
  });

  it('handles negative starting values in the worked line', () => {
    expect(solvePercentage('percent-change', -100, -50)).toEqual({
      ok: true,
      value: 50,
      formula: '(-50 − (-100)) ÷ 100 × 100 = +50%',
    });
  });

  it('reports division by zero clearly', () => {
    const outcome = solvePercentage('what-percent', 50, 0);
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.error).toContain('divide by zero');
  });

  it('reports a zero starting value for percentage change', () => {
    const outcome = solvePercentage('percent-change', 0, 10);
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.error).toContain('starting value');
  });

  it('rejects non-finite input', () => {
    expect(solvePercentage('percent-of', NaN, 200).ok).toBe(false);
    expect(solvePercentage('what-percent', 50, Infinity).ok).toBe(false);
  });

  it('rounds long decimals only in the worked line', () => {
    const outcome = solvePercentage('what-percent', 1, 3);
    expect(outcome.ok).toBe(true);
    if (outcome.ok) {
      expect(outcome.value).toBeCloseTo(33.33333, 4);
      expect(outcome.formula).toBe('1 ÷ 3 × 100 = 33.3333%');
    }
  });
});

describe('formatWorking', () => {
  it('formats integers without decimals and rounds fractions to 4 places', () => {
    expect(formatWorking(200)).toBe('200');
    expect(formatWorking(1234.5)).toBe('1,234.5');
    expect(formatWorking(1 / 3)).toBe('0.3333');
    expect(formatWorking(-0)).toBe('0');
    expect(formatWorking(NaN)).toBe('—');
  });
});
