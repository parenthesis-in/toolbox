import { describe, expect, it } from 'vitest';
import { GST_RATES, calculateGst, gstInputError, type GstBreakdown } from './gst-calculator';

function expectComponentsAddUp(result: GstBreakdown) {
  expect(result.cgst + result.sgst + result.igst).toBeCloseTo(result.gst, 8);
  expect(result.base + result.gst).toBeCloseTo(result.total, 8);
}

describe('GST_RATES', () => {
  it('lists the six Indian GST slabs in ascending order', () => {
    expect([...GST_RATES]).toEqual([0.25, 3, 5, 12, 18, 28]);
  });
});

describe('calculateGst — add mode', () => {
  it('adds 18% to ₹1,000 intra-state with CGST and SGST split equally', () => {
    const result = calculateGst({ amount: 1000, rate: 18, mode: 'add', supply: 'intra' });
    expect(result).toEqual({
      base: 1000,
      gst: 180,
      cgst: 90,
      sgst: 90,
      igst: 0,
      total: 1180,
      rate: 18,
    });
  });

  it('charges the full GST as IGST for an inter-state supply', () => {
    const result = calculateGst({ amount: 1000, rate: 18, mode: 'add', supply: 'inter' });
    expect(result).toEqual({
      base: 1000,
      gst: 180,
      cgst: 0,
      sgst: 0,
      igst: 180,
      total: 1180,
      rate: 18,
    });
  });

  it('handles 12% and 5% slabs', () => {
    expect(calculateGst({ amount: 2500, rate: 12, mode: 'add', supply: 'intra' })).toEqual({
      base: 2500,
      gst: 300,
      cgst: 150,
      sgst: 150,
      igst: 0,
      total: 2800,
      rate: 12,
    });
    expect(calculateGst({ amount: 2500, rate: 5, mode: 'add', supply: 'inter' })).toEqual({
      base: 2500,
      gst: 125,
      cgst: 0,
      sgst: 0,
      igst: 125,
      total: 2625,
      rate: 5,
    });
  });

  it('handles the 0.25% and 3% slabs', () => {
    const quarter = calculateGst({ amount: 999.99, rate: 0.25, mode: 'add', supply: 'intra' });
    expect(quarter).toEqual({
      base: 999.99,
      gst: 2.5,
      cgst: 1.25,
      sgst: 1.25,
      igst: 0,
      total: 1002.49,
      rate: 0.25,
    });
    const gold = calculateGst({ amount: 50000, rate: 3, mode: 'add', supply: 'intra' });
    expect(gold).toEqual({
      base: 50000,
      gst: 1500,
      cgst: 750,
      sgst: 750,
      igst: 0,
      total: 51500,
      rate: 3,
    });
  });

  it('supports a 0% rate and custom decimal rates', () => {
    expect(calculateGst({ amount: 500, rate: 0, mode: 'add', supply: 'intra' })).toEqual({
      base: 500,
      gst: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      total: 500,
      rate: 0,
    });
    const custom = calculateGst({ amount: 1000, rate: 7.5, mode: 'add', supply: 'inter' });
    expect(custom?.gst).toBe(75);
    expect(custom?.total).toBe(1075);
    expect(custom?.igst).toBe(75);
  });
});

describe('calculateGst — remove mode', () => {
  it('extracts the base and GST from a ₹1,180 inclusive price at 18%', () => {
    const result = calculateGst({ amount: 1180, rate: 18, mode: 'remove', supply: 'intra' });
    expect(result).toEqual({
      base: 1000,
      gst: 180,
      cgst: 90,
      sgst: 90,
      igst: 0,
      total: 1180,
      rate: 18,
    });
  });

  it('puts the whole GST under IGST for inter-state inclusive prices', () => {
    const result = calculateGst({ amount: 1180, rate: 18, mode: 'remove', supply: 'inter' });
    expect(result).toEqual({
      base: 1000,
      gst: 180,
      cgst: 0,
      sgst: 0,
      igst: 180,
      total: 1180,
      rate: 18,
    });
  });

  it('removes 12% and 5% GST correctly', () => {
    expect(calculateGst({ amount: 1120, rate: 12, mode: 'remove', supply: 'intra' })).toEqual({
      base: 1000,
      gst: 120,
      cgst: 60,
      sgst: 60,
      igst: 0,
      total: 1120,
      rate: 12,
    });
    expect(calculateGst({ amount: 1050, rate: 5, mode: 'remove', supply: 'intra' })).toEqual({
      base: 1000,
      gst: 50,
      cgst: 25,
      sgst: 25,
      igst: 0,
      total: 1050,
      rate: 5,
    });
  });

  it('does not simply subtract the rate from the inclusive total', () => {
    const result = calculateGst({ amount: 1180, rate: 18, mode: 'remove', supply: 'intra' });
    expect(result?.base).toBe(1000);
    expect(result?.base).not.toBeCloseTo(1180 * 0.82, 2);
  });

  it('leaves the amount unchanged when the rate is 0%', () => {
    const result = calculateGst({ amount: 999.5, rate: 0, mode: 'remove', supply: 'inter' });
    expect(result).toEqual({
      base: 999.5,
      gst: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      total: 999.5,
      rate: 0,
    });
  });
});

describe('calculateGst — rounding', () => {
  it('rounds tax to paise and splits odd paise so components still add up', () => {
    const result = calculateGst({ amount: 1.5, rate: 3, mode: 'add', supply: 'intra' });
    // 3% of ₹1.50 = ₹0.045 → ₹0.05, split as ₹0.03 CGST + ₹0.02 SGST.
    expect(result?.gst).toBe(0.05);
    expect(result?.cgst).toBe(0.03);
    expect(result?.sgst).toBe(0.02);
    expect(result?.total).toBe(1.55);
    if (result) expectComponentsAddUp(result);
  });

  it('keeps components consistent for awkward inclusive amounts', () => {
    for (const rate of GST_RATES) {
      for (const amount of [99.99, 777.77, 1234.56, 58333.33]) {
        const intra = calculateGst({ amount, rate, mode: 'remove', supply: 'intra' });
        const inter = calculateGst({ amount, rate, mode: 'remove', supply: 'inter' });
        expect(intra).not.toBeNull();
        expect(inter).not.toBeNull();
        if (intra) expectComponentsAddUp(intra);
        if (inter) expectComponentsAddUp(inter);
        if (inter) expect(inter.total).toBe(amount);
        if (inter) expect(inter.igst).toBe(inter.gst);
        if (intra) expect(intra.igst).toBe(0);
      }
    }
  });
});

describe('calculateGst — validation', () => {
  it('returns null for non-positive amounts', () => {
    expect(calculateGst({ amount: 0, rate: 18, mode: 'add', supply: 'intra' })).toBeNull();
    expect(calculateGst({ amount: -100, rate: 18, mode: 'add', supply: 'intra' })).toBeNull();
  });

  it('returns null for rates outside 0–100 or non-finite input', () => {
    expect(calculateGst({ amount: 1000, rate: -1, mode: 'add', supply: 'intra' })).toBeNull();
    expect(calculateGst({ amount: 1000, rate: 101, mode: 'add', supply: 'intra' })).toBeNull();
    expect(calculateGst({ amount: NaN, rate: 18, mode: 'add', supply: 'intra' })).toBeNull();
    expect(calculateGst({ amount: 1000, rate: Infinity, mode: 'add', supply: 'intra' })).toBeNull();
  });

  it('explains invalid inputs', () => {
    expect(gstInputError(0, 18)).toContain('greater than ₹0');
    expect(gstInputError(1000, -3)).toContain('between 0% and 100%');
    expect(gstInputError(1000, 120)).toContain('between 0% and 100%');
    expect(gstInputError(NaN, 18)).toContain('valid amount');
    expect(gstInputError(1000, 18)).toBeNull();
  });
});
