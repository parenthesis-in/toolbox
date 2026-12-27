import { describe, expect, it } from 'vitest';
import { calculateDiscount, validateDiscountInputs } from './discount-calculator';

describe('calculateDiscount', () => {
  it('calculates the saving, final price and effective discount', () => {
    expect(calculateDiscount(1999, 20)).toEqual({
      discountAmount: 399.8,
      finalPrice: 1599.2,
      effectiveDiscount: 20,
    });
  });

  it('matches a hand-worked example', () => {
    expect(calculateDiscount(2499, 30)).toEqual({
      discountAmount: 749.7,
      finalPrice: 1749.3,
      effectiveDiscount: 30,
    });
  });

  it('rounds to the nearest paisa and keeps the parts adding up', () => {
    const result = calculateDiscount(999.99, 33.33);
    expect(result).toEqual({
      discountAmount: 333.3,
      finalPrice: 666.69,
      effectiveDiscount: 33.33,
    });
    expect(result!.discountAmount + result!.finalPrice).toBeCloseTo(999.99, 10);

    const halfUp = calculateDiscount(100.05, 10);
    expect(halfUp).toEqual({
      discountAmount: 10.01,
      finalPrice: 90.04,
      effectiveDiscount: 10,
    });
  });

  it('handles a 0% discount', () => {
    expect(calculateDiscount(500, 0)).toEqual({
      discountAmount: 0,
      finalPrice: 500,
      effectiveDiscount: 0,
    });
  });

  it('handles a 100% discount', () => {
    expect(calculateDiscount(750, 100)).toEqual({
      discountAmount: 750,
      finalPrice: 0,
      effectiveDiscount: 100,
    });
  });

  it('handles a zero price without dividing by zero', () => {
    expect(calculateDiscount(0, 25)).toEqual({
      discountAmount: 0,
      finalPrice: 0,
      effectiveDiscount: 0,
    });
  });

  it('handles decimal discounts', () => {
    expect(calculateDiscount(100, 12.5)).toEqual({
      discountAmount: 12.5,
      finalPrice: 87.5,
      effectiveDiscount: 12.5,
    });
  });

  it('stacks an extra checkout discount on the reduced price', () => {
    expect(calculateDiscount(1999, 20, 10)).toEqual({
      discountAmount: 559.72,
      finalPrice: 1439.28,
      effectiveDiscount: 28,
    });
    expect(calculateDiscount(1000, 10, 10)).toEqual({
      discountAmount: 190,
      finalPrice: 810,
      effectiveDiscount: 19,
    });
  });

  it('ignores a zero extra discount', () => {
    expect(calculateDiscount(1999, 20, 0)).toEqual(calculateDiscount(1999, 20));
  });

  it('returns null for invalid values', () => {
    expect(calculateDiscount(-1, 20)).toBeNull();
    expect(calculateDiscount(500, -1)).toBeNull();
    expect(calculateDiscount(500, 101)).toBeNull();
    expect(calculateDiscount(500, 20, -5)).toBeNull();
    expect(calculateDiscount(500, 20, 101)).toBeNull();
    expect(calculateDiscount(NaN, 20)).toBeNull();
    expect(calculateDiscount(500, Infinity)).toBeNull();
    expect(calculateDiscount(500, 20, NaN)).toBeNull();
  });
});

describe('validateDiscountInputs', () => {
  it('accepts boundary values', () => {
    expect(validateDiscountInputs(0, 0, 0)).toBeNull();
    expect(validateDiscountInputs(1999, 100, 100)).toBeNull();
  });

  it('explains what is wrong', () => {
    expect(validateDiscountInputs(-5, 10)).toContain('negative');
    expect(validateDiscountInputs(100, 120)).toContain('Discount must be between 0% and 100%');
    expect(validateDiscountInputs(100, 10, 150)).toContain('Extra discount');
    expect(validateDiscountInputs(NaN, 10)).toContain('valid numbers');
  });
});
