import { describe, expect, it } from 'vitest';
import { calculateTip, validateTipInputs } from './tip-calculator';

describe('calculateTip', () => {
  it('calculates the tip, total and per-person shares for the sample values', () => {
    expect(calculateTip({ bill: 1200, tipPercent: 10, people: 4 })).toEqual({
      tipAmount: 120,
      total: 1320,
      perPerson: 330,
      tipPerPerson: 30,
    });
  });

  it('handles a zero tip', () => {
    expect(calculateTip({ bill: 500, tipPercent: 0, people: 2 })).toEqual({
      tipAmount: 0,
      total: 500,
      perPerson: 250,
      tipPerPerson: 0,
    });
  });

  it('handles a single person without splitting', () => {
    expect(calculateTip({ bill: 800, tipPercent: 15, people: 1 })).toEqual({
      tipAmount: 120,
      total: 920,
      perPerson: 920,
      tipPerPerson: 120,
    });
  });

  it('splits between three people with paise rounding', () => {
    expect(calculateTip({ bill: 1000, tipPercent: 12.5, people: 3 })).toEqual({
      tipAmount: 125,
      total: 1125,
      perPerson: 375,
      tipPerPerson: 41.67,
    });
  });

  it('rounds bill, tip and shares to two decimals', () => {
    expect(calculateTip({ bill: 999.99, tipPercent: 18, people: 4 })).toEqual({
      tipAmount: 180,
      total: 1179.99,
      perPerson: 295,
      tipPerPerson: 45,
    });
    expect(calculateTip({ bill: 100, tipPercent: 15, people: 7 })).toEqual({
      tipAmount: 15,
      total: 115,
      perPerson: 16.43,
      tipPerPerson: 2.14,
    });
    expect(calculateTip({ bill: 100.05, tipPercent: 10, people: 1 })).toEqual({
      tipAmount: 10.01,
      total: 110.06,
      perPerson: 110.06,
      tipPerPerson: 10.01,
    });
  });

  it('rounds a bill with extra decimals to the nearest paisa first', () => {
    expect(calculateTip({ bill: 100.555, tipPercent: 10, people: 2 })).toEqual({
      tipAmount: 10.06,
      total: 110.62,
      perPerson: 55.31,
      tipPerPerson: 5.03,
    });
  });

  it('accepts a 100% tip, a zero bill and the maximum of 50 people', () => {
    expect(calculateTip({ bill: 100, tipPercent: 100, people: 1 })).toEqual({
      tipAmount: 100,
      total: 200,
      perPerson: 200,
      tipPerPerson: 100,
    });
    expect(calculateTip({ bill: 0, tipPercent: 10, people: 2 })).toEqual({
      tipAmount: 0,
      total: 0,
      perPerson: 0,
      tipPerPerson: 0,
    });
    expect(calculateTip({ bill: 1000, tipPercent: 10, people: 50 })).toEqual({
      tipAmount: 100,
      total: 1100,
      perPerson: 22,
      tipPerPerson: 2,
    });
  });

  it('returns null for invalid inputs', () => {
    expect(calculateTip({ bill: -1, tipPercent: 10, people: 2 })).toBeNull();
    expect(calculateTip({ bill: 100, tipPercent: -1, people: 2 })).toBeNull();
    expect(calculateTip({ bill: 100, tipPercent: 101, people: 2 })).toBeNull();
    expect(calculateTip({ bill: 100, tipPercent: 10, people: 0 })).toBeNull();
    expect(calculateTip({ bill: 100, tipPercent: 10, people: 51 })).toBeNull();
    expect(calculateTip({ bill: 100, tipPercent: 10, people: 2.5 })).toBeNull();
    expect(calculateTip({ bill: NaN, tipPercent: 10, people: 2 })).toBeNull();
    expect(calculateTip({ bill: 100, tipPercent: Infinity, people: 2 })).toBeNull();
    expect(calculateTip({ bill: 100, tipPercent: 10, people: NaN })).toBeNull();
  });
});

describe('validateTipInputs', () => {
  it('accepts boundary values', () => {
    expect(validateTipInputs({ bill: 0, tipPercent: 0, people: 1 })).toBeNull();
    expect(validateTipInputs({ bill: 5000, tipPercent: 100, people: 50 })).toBeNull();
  });

  it('explains what is wrong', () => {
    expect(validateTipInputs({ bill: -5, tipPercent: 10, people: 2 })).toContain('Bill amount');
    expect(validateTipInputs({ bill: 100, tipPercent: 150, people: 2 })).toContain('between 0% and 100%');
    expect(validateTipInputs({ bill: 100, tipPercent: 10, people: 0 })).toContain('between 1 and 50');
    expect(validateTipInputs({ bill: 100, tipPercent: 10, people: 3.5 })).toContain('whole number');
    expect(validateTipInputs({ bill: NaN, tipPercent: 10, people: 2 })).toContain('valid numbers');
  });
});
