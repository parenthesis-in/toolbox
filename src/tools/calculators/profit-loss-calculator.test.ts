import { describe, expect, it } from 'vitest';
import { calculateProfitLoss, validateProfitLossInputs } from './profit-loss-calculator';

describe('calculateProfitLoss', () => {
  it('reports a profit with total, per-unit and percentage figures', () => {
    expect(calculateProfitLoss({ costPrice: 500, sellingPrice: 650, quantity: 4 })).toEqual({
      status: 'profit',
      amount: 600,
      perUnit: 150,
      percent: 30,
      percentDefined: true,
      totalCost: 2000,
      totalRevenue: 2600,
    });
  });

  it('reports a loss as a positive amount relative to total cost', () => {
    expect(calculateProfitLoss({ costPrice: 800, sellingPrice: 720, quantity: 2 })).toEqual({
      status: 'loss',
      amount: 160,
      perUnit: 80,
      percent: 10,
      percentDefined: true,
      totalCost: 1600,
      totalRevenue: 1440,
    });
  });

  it('identifies break-even when cost and selling price are equal', () => {
    expect(calculateProfitLoss({ costPrice: 250, sellingPrice: 250, quantity: 10 })).toEqual({
      status: 'break-even',
      amount: 0,
      perUnit: 0,
      percent: 0,
      percentDefined: true,
      totalCost: 2500,
      totalRevenue: 2500,
    });
  });

  it('multiplies by quantity when more than one unit is sold', () => {
    expect(calculateProfitLoss({ costPrice: 120.5, sellingPrice: 149.75, quantity: 3 })).toEqual({
      status: 'profit',
      amount: 87.75,
      perUnit: 29.25,
      percent: 24.27,
      percentDefined: true,
      totalCost: 361.5,
      totalRevenue: 449.25,
    });
  });

  it('defaults to a single unit when quantity is 1', () => {
    const result = calculateProfitLoss({ costPrice: 1999, sellingPrice: 1799, quantity: 1 });
    expect(result).toEqual({
      status: 'loss',
      amount: 200,
      perUnit: 200,
      percent: 10.01,
      percentDefined: true,
      totalCost: 1999,
      totalRevenue: 1799,
    });
  });

  it('handles paise with half-up rounding', () => {
    expect(calculateProfitLoss({ costPrice: 33.33, sellingPrice: 39.99, quantity: 3 })).toEqual({
      status: 'profit',
      amount: 19.98,
      perUnit: 6.66,
      percent: 19.98,
      percentDefined: true,
      totalCost: 99.99,
      totalRevenue: 119.97,
    });
  });

  it('handles a zero cost price gracefully without dividing by zero', () => {
    expect(calculateProfitLoss({ costPrice: 0, sellingPrice: 250, quantity: 2 })).toEqual({
      status: 'profit',
      amount: 500,
      perUnit: 250,
      percent: 0,
      percentDefined: false,
      totalCost: 0,
      totalRevenue: 500,
    });
    expect(calculateProfitLoss({ costPrice: 0, sellingPrice: 0, quantity: 5 })).toEqual({
      status: 'break-even',
      amount: 0,
      perUnit: 0,
      percent: 0,
      percentDefined: false,
      totalCost: 0,
      totalRevenue: 0,
    });
  });

  it('treats a free giveaway of paid stock as a 100% loss', () => {
    expect(calculateProfitLoss({ costPrice: 40, sellingPrice: 0, quantity: 1 })).toEqual({
      status: 'loss',
      amount: 40,
      perUnit: 40,
      percent: 100,
      percentDefined: true,
      totalCost: 40,
      totalRevenue: 0,
    });
  });

  it('returns null for invalid inputs', () => {
    expect(calculateProfitLoss({ costPrice: -1, sellingPrice: 10, quantity: 1 })).toBeNull();
    expect(calculateProfitLoss({ costPrice: 10, sellingPrice: -1, quantity: 1 })).toBeNull();
    expect(calculateProfitLoss({ costPrice: 10, sellingPrice: 12, quantity: 0 })).toBeNull();
    expect(calculateProfitLoss({ costPrice: 10, sellingPrice: 12, quantity: -3 })).toBeNull();
    expect(calculateProfitLoss({ costPrice: 10, sellingPrice: 12, quantity: 1.5 })).toBeNull();
    expect(calculateProfitLoss({ costPrice: NaN, sellingPrice: 12, quantity: 1 })).toBeNull();
    expect(calculateProfitLoss({ costPrice: 10, sellingPrice: Infinity, quantity: 1 })).toBeNull();
  });
});

describe('validateProfitLossInputs', () => {
  it('accepts valid whole-number quantities', () => {
    expect(validateProfitLossInputs({ costPrice: 0, sellingPrice: 0, quantity: 1 })).toBeNull();
    expect(validateProfitLossInputs({ costPrice: 500, sellingPrice: 650, quantity: 1000 })).toBeNull();
  });

  it('explains what is wrong', () => {
    expect(validateProfitLossInputs({ costPrice: -5, sellingPrice: 10, quantity: 1 })).toContain('Cost price');
    expect(validateProfitLossInputs({ costPrice: 5, sellingPrice: -10, quantity: 1 })).toContain('Selling price');
    expect(validateProfitLossInputs({ costPrice: 5, sellingPrice: 10, quantity: 0 })).toContain('whole number');
    expect(validateProfitLossInputs({ costPrice: 5, sellingPrice: 10, quantity: 2.5 })).toContain('whole number');
    expect(validateProfitLossInputs({ costPrice: NaN, sellingPrice: 10, quantity: 1 })).toContain('valid numbers');
  });
});
