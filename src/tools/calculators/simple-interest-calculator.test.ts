import { describe, expect, it } from 'vitest';
import { calculateSimpleInterest, validateSimpleInterestInputs } from './simple-interest-calculator';

describe('calculateSimpleInterest', () => {
  it('calculates interest, total and yearly interest for the sample values', () => {
    expect(calculateSimpleInterest({ principal: 100000, annualRate: 8, years: 3 })).toEqual({
      interest: 24000,
      total: 124000,
      perYear: 8000,
    });
  });

  it('matches hand-worked examples', () => {
    expect(calculateSimpleInterest({ principal: 50000, annualRate: 6, years: 2 })).toEqual({
      interest: 6000,
      total: 56000,
      perYear: 3000,
    });
    expect(calculateSimpleInterest({ principal: 20000, annualRate: 12.5, years: 4 })).toEqual({
      interest: 10000,
      total: 30000,
      perYear: 2500,
    });
  });

  it('supports fractional years such as 18 months = 1.5 years', () => {
    expect(calculateSimpleInterest({ principal: 100000, annualRate: 8, years: 1.5 })).toEqual({
      interest: 12000,
      total: 112000,
      perYear: 8000,
    });
    expect(calculateSimpleInterest({ principal: 10000, annualRate: 6, years: 0.25 })).toEqual({
      interest: 150,
      total: 10150,
      perYear: 600,
    });
  });

  it('handles a 0% rate or a 0-year period without breaking', () => {
    expect(calculateSimpleInterest({ principal: 100000, annualRate: 0, years: 5 })).toEqual({
      interest: 0,
      total: 100000,
      perYear: 0,
    });
    expect(calculateSimpleInterest({ principal: 100000, annualRate: 8, years: 0 })).toEqual({
      interest: 0,
      total: 100000,
      perYear: 8000,
    });
  });

  it('accepts a zero principal when another value is non-zero', () => {
    expect(calculateSimpleInterest({ principal: 0, annualRate: 8, years: 3 })).toEqual({
      interest: 0,
      total: 0,
      perYear: 0,
    });
  });

  it('rounds rupee results to the nearest paisa', () => {
    expect(calculateSimpleInterest({ principal: 12345.67, annualRate: 8.25, years: 2.5 })).toEqual({
      interest: 2546.29,
      total: 14891.96,
      perYear: 1018.52,
    });
    expect(calculateSimpleInterest({ principal: 999.99, annualRate: 9.5, years: 1 })).toEqual({
      interest: 95,
      total: 1094.99,
      perYear: 95,
    });
  });

  it('keeps the total equal to principal plus rounded interest', () => {
    const result = calculateSimpleInterest({ principal: 77777.77, annualRate: 7.75, years: 3.5 });
    expect(result).not.toBeNull();
    expect(result!.total).toBeCloseTo(77777.77 + result!.interest, 10);
    expect(result!.perYear * 3.5).toBeCloseTo(result!.interest, 0);
  });

  it('returns null for invalid inputs', () => {
    expect(calculateSimpleInterest({ principal: -1, annualRate: 8, years: 3 })).toBeNull();
    expect(calculateSimpleInterest({ principal: 1000, annualRate: -1, years: 3 })).toBeNull();
    expect(calculateSimpleInterest({ principal: 1000, annualRate: 8, years: -1 })).toBeNull();
    expect(calculateSimpleInterest({ principal: 0, annualRate: 0, years: 0 })).toBeNull();
    expect(calculateSimpleInterest({ principal: NaN, annualRate: 8, years: 3 })).toBeNull();
    expect(calculateSimpleInterest({ principal: 1000, annualRate: Infinity, years: 3 })).toBeNull();
    expect(calculateSimpleInterest({ principal: 1000, annualRate: 8, years: NaN })).toBeNull();
  });
});

describe('validateSimpleInterestInputs', () => {
  it('accepts boundary values', () => {
    expect(validateSimpleInterestInputs({ principal: 0, annualRate: 0, years: 1 })).toBeNull();
    expect(validateSimpleInterestInputs({ principal: 0, annualRate: 8, years: 0 })).toBeNull();
    expect(validateSimpleInterestInputs({ principal: 100000, annualRate: 8, years: 3 })).toBeNull();
  });

  it('explains what is wrong', () => {
    expect(validateSimpleInterestInputs({ principal: -5, annualRate: 8, years: 3 })).toContain('Principal');
    expect(validateSimpleInterestInputs({ principal: 1000, annualRate: -1, years: 3 })).toContain('rate cannot be negative');
    expect(validateSimpleInterestInputs({ principal: 1000, annualRate: 8, years: -2 })).toContain('Time period');
    expect(validateSimpleInterestInputs({ principal: 0, annualRate: 0, years: 0 })).toContain('non-zero');
    expect(validateSimpleInterestInputs({ principal: NaN, annualRate: 8, years: 3 })).toContain('valid numbers');
  });
});
