import { describe, expect, it } from 'vitest';
import {
  CESS_RATE,
  DEFAULT_PROFESSIONAL_TAX_ANNUAL,
  STANDARD_DEDUCTION,
  TAX_REGIME_LABEL,
  TAX_SLABS,
  calculateSalary,
  incomeTaxNewRegime,
} from './salary-calculator';

describe('incomeTaxNewRegime — FY 2025-26 slabs', () => {
  it('charges nothing up to ₹4,00,000', () => {
    expect(incomeTaxNewRegime(0)).toEqual({ slabTax: 0, rebate: 0, taxAfterRebate: 0, cess: 0, totalTax: 0 });
    expect(incomeTaxNewRegime(400000).totalTax).toBe(0);
    expect(incomeTaxNewRegime(400000).slabTax).toBe(0);
  });

  it('applies each slab marginally', () => {
    expect(incomeTaxNewRegime(500000).slabTax).toBeCloseTo(5000, 6); // 5% of 1L
    expect(incomeTaxNewRegime(800000).slabTax).toBeCloseTo(20000, 6); // 5% of 4L
    expect(incomeTaxNewRegime(1200000).slabTax).toBeCloseTo(60000, 6); // +10% of 4L
    // 12L + 15% of 1L (ignoring rebate) → use a value above the rebate threshold
    expect(incomeTaxNewRegime(1300000).slabTax).toBeCloseTo(60000 + 15000, 6);
    expect(incomeTaxNewRegime(1600000).slabTax).toBeCloseTo(120000, 6); // 60,000 + 15% of 4L
    expect(incomeTaxNewRegime(2000000).slabTax).toBeCloseTo(200000, 6); // + 20% of 4L
    expect(incomeTaxNewRegime(2400000).slabTax).toBeCloseTo(300000, 6); // + 25% of 4L
    expect(incomeTaxNewRegime(3000000).slabTax).toBeCloseTo(300000 + 180000, 6);
  });

  it('wipes out tax with the section 87A rebate up to ₹12,00,000 taxable income', () => {
    const atTenLakhs = incomeTaxNewRegime(1000000);
    expect(atTenLakhs.slabTax).toBeCloseTo(40000, 6);
    expect(atTenLakhs.rebate).toBeCloseTo(40000, 6);
    expect(atTenLakhs.taxAfterRebate).toBe(0);
    expect(atTenLakhs.cess).toBe(0);
    expect(atTenLakhs.totalTax).toBe(0);

    const atTwelveLakhs = incomeTaxNewRegime(1200000);
    expect(atTwelveLakhs.slabTax).toBeCloseTo(60000, 6);
    expect(atTwelveLakhs.rebate).toBe(60000);
    expect(atTwelveLakhs.totalTax).toBe(0);
  });

  it('removes the rebate just above ₹12,00,000 (no marginal relief modelled)', () => {
    const above = incomeTaxNewRegime(1200001);
    expect(above.slabTax).toBeCloseTo(60000.15, 6);
    expect(above.rebate).toBe(0);
    expect(above.taxAfterRebate).toBeCloseTo(60000.15, 6);
    expect(above.cess).toBeCloseTo(2400.006, 6);
    expect(above.totalTax).toBeCloseTo(62400.156, 6);
  });

  it('adds 4% health and education cess on tax after rebate', () => {
    const tax = incomeTaxNewRegime(1805000);
    expect(tax.slabTax).toBeCloseTo(161000, 6);
    expect(tax.rebate).toBe(0);
    expect(tax.taxAfterRebate).toBeCloseTo(161000, 6);
    expect(tax.cess).toBeCloseTo(6440, 6);
    expect(tax.totalTax).toBeCloseTo(167440, 6);
    expect(CESS_RATE).toBe(0.04);
  });

  it('rejects negative and non-finite taxable income', () => {
    expect(() => incomeTaxNewRegime(-1)).toThrow(RangeError);
    expect(() => incomeTaxNewRegime(Number.NaN)).toThrow(RangeError);
    expect(() => incomeTaxNewRegime(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});

describe('calculateSalary — ₹12,00,000 CTC', () => {
  const s = calculateSalary(1200000);

  it('splits CTC into basic, HRA, employer PF, special allowance and gross', () => {
    expect(s.basic).toBe(600000);
    expect(s.hra).toBe(300000);
    expect(s.employerPf).toBe(72000);
    expect(s.employeePf).toBe(72000);
    expect(s.specialAllowance).toBe(228000);
    expect(s.gross).toBe(1128000);
    expect(s.basic + s.hra + s.specialAllowance).toBe(s.gross);
    expect(s.basic + s.hra + s.employerPf + s.specialAllowance).toBe(1200000);
  });

  it('deducts the standard deduction and pays zero tax thanks to the 87A rebate', () => {
    expect(s.standardDeduction).toBe(75000);
    expect(s.taxableIncome).toBe(1053000);
    expect(s.slabTax).toBeCloseTo(45300, 6);
    expect(s.rebate).toBeCloseTo(45300, 6);
    expect(s.incomeTax).toBe(0);
    expect(s.professionalTax).toBe(2400);
  });

  it('produces the expected annual and monthly in-hand figures', () => {
    expect(s.annualInHand).toBeCloseTo(1053600, 6);
    expect(s.monthlyInHand).toBeCloseTo(87800, 6);
    expect(s.annualInHand).toBeCloseTo(s.gross - s.employeePf - s.professionalTax - s.incomeTax, 6);
    expect(s.monthlyInHand).toBeCloseTo(s.annualInHand / 12, 6);
  });
});

describe('calculateSalary — ₹20,00,000 CTC and higher', () => {
  it('computes the ₹20,00,000 case end to end', () => {
    const s = calculateSalary(2000000);
    expect(s.basic).toBe(1000000);
    expect(s.hra).toBe(500000);
    expect(s.employerPf).toBe(120000);
    expect(s.employeePf).toBe(120000);
    expect(s.specialAllowance).toBe(380000);
    expect(s.gross).toBe(1880000);
    expect(s.taxableIncome).toBe(1805000);
    expect(s.slabTax).toBeCloseTo(161000, 6);
    expect(s.rebate).toBe(0);
    expect(s.cess).toBeCloseTo(6440, 6);
    expect(s.incomeTax).toBeCloseTo(167440, 6);
    expect(s.annualInHand).toBeCloseTo(1590160, 6);
    expect(s.monthlyInHand).toBeCloseTo(132513.3333, 3);
  });

  it('computes a CTC above ₹24,00,000 (top 30% slab)', () => {
    const s = calculateSalary(3000000);
    expect(s.basic).toBe(1500000);
    expect(s.hra).toBe(750000);
    expect(s.employerPf).toBe(180000);
    expect(s.employeePf).toBe(180000);
    expect(s.specialAllowance).toBe(570000);
    expect(s.gross).toBe(2820000);
    expect(s.taxableIncome).toBe(2745000);
    expect(s.slabTax).toBeCloseTo(403500, 6);
    expect(s.rebate).toBe(0);
    expect(s.cess).toBeCloseTo(16140, 6);
    expect(s.incomeTax).toBeCloseTo(419640, 6);
    expect(s.annualInHand).toBeCloseTo(2217960, 6);
    expect(s.monthlyInHand).toBeCloseTo(184830, 6);
  });

  it('is continuous across the top slab boundary at ₹24,00,000 taxable income', () => {
    const at24 = incomeTaxNewRegime(2400000);
    const at24Plus = incomeTaxNewRegime(2400001);
    expect(at24.slabTax).toBeCloseTo(300000, 6);
    expect(at24Plus.slabTax - at24.slabTax).toBeCloseTo(0.3, 6);
  });
});

describe('calculateSalary — zero, small and invalid inputs', () => {
  it('returns all zeros for a zero CTC (no negative professional tax)', () => {
    const s = calculateSalary(0);
    expect(s.basic).toBe(0);
    expect(s.hra).toBe(0);
    expect(s.employerPf).toBe(0);
    expect(s.employeePf).toBe(0);
    expect(s.specialAllowance).toBe(0);
    expect(s.gross).toBe(0);
    expect(s.taxableIncome).toBe(0);
    expect(s.incomeTax).toBe(0);
    expect(s.professionalTax).toBe(0);
    expect(s.annualInHand).toBe(0);
    expect(s.monthlyInHand).toBe(0);
  });

  it('gives a small CTC no income tax and scales linearly below the first slab', () => {
    const s = calculateSalary(600000);
    expect(s.basic).toBe(300000);
    expect(s.hra).toBe(150000);
    expect(s.employerPf).toBe(36000);
    expect(s.specialAllowance).toBe(114000);
    expect(s.gross).toBe(564000);
    expect(s.taxableIncome).toBe(489000);
    expect(s.slabTax).toBeCloseTo(4450, 6);
    expect(s.rebate).toBeCloseTo(4450, 6);
    expect(s.incomeTax).toBe(0);
    expect(s.annualInHand).toBe(564000 - 36000 - 2400);
    expect(s.monthlyInHand).toBeCloseTo(43800, 6);
  });

  it('honours a custom professional tax and allows zero', () => {
    const custom = calculateSalary(1200000, { professionalTaxAnnual: 3000 });
    expect(custom.professionalTax).toBe(3000);
    expect(custom.annualInHand).toBeCloseTo(1053600 - 600, 6);

    const none = calculateSalary(1200000, { professionalTaxAnnual: 0 });
    expect(none.professionalTax).toBe(0);
    expect(none.annualInHand).toBeCloseTo(1053600 + 2400, 6);
  });

  it('rejects negative or non-finite CTC and professional tax', () => {
    expect(() => calculateSalary(-1)).toThrow(RangeError);
    expect(() => calculateSalary(Number.NaN)).toThrow(RangeError);
    expect(() => calculateSalary(Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => calculateSalary(1200000, { professionalTaxAnnual: -100 })).toThrow(RangeError);
    expect(() => calculateSalary(1200000, { professionalTaxAnnual: Number.NaN })).toThrow(RangeError);
  });

  it('exposes the documented constants', () => {
    expect(TAX_REGIME_LABEL).toBe('FY 2025-26 (AY 2026-27), new regime');
    expect(STANDARD_DEDUCTION).toBe(75000);
    expect(DEFAULT_PROFESSIONAL_TAX_ANNUAL).toBe(2400);
    expect(TAX_SLABS).toHaveLength(7);
    expect(TAX_SLABS[TAX_SLABS.length - 1]).toEqual({ from: 2400000, to: null, rate: 0.3 });
  });
});
