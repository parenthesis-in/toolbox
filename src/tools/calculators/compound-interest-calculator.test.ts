import { describe, expect, it } from 'vitest';
import {
  COMPOUNDING_OPTIONS,
  calculateCompoundInterest,
  effectiveAnnualYield,
  frequencyLabel,
  textbookMaturity,
  type CompoundingFrequency,
} from './compound-interest-calculator';

describe('calculateCompoundInterest — lump sum (textbook equivalence)', () => {
  it('matches A = P(1 + r/n)^(nt) for yearly compounding', () => {
    const result = calculateCompoundInterest({ principal: 100000, annualRate: 8, years: 10, frequency: 1 });
    const expected = 100000 * Math.pow(1.08, 10); // 215,892.4997…
    expect(result.maturity).toBeCloseTo(expected, 6);
    expect(result.maturity).toBeCloseTo(textbookMaturity(100000, 8, 10, 1), 6);
    expect(result.totalInvested).toBe(100000);
    expect(result.totalInterest).toBeCloseTo(result.maturity - 100000, 6);
    expect(result.totalInterest).toBeCloseTo(115892.4997, 3);
    expect(result.effectiveAnnualYield).toBeCloseTo(8, 10);
  });

  it('matches the textbook formula for quarterly compounding', () => {
    const result = calculateCompoundInterest({ principal: 100000, annualRate: 8, years: 10, frequency: 4 });
    const expected = 100000 * Math.pow(1 + 0.08 / 4, 4 * 10);
    expect(result.maturity).toBeCloseTo(expected, 6);
    expect(result.maturity).toBeCloseTo(220803.9664, 3);
    expect(result.effectiveAnnualYield).toBeCloseTo(8.243216, 5);
  });

  it('matches the textbook formula for monthly and half-yearly compounding', () => {
    const monthly = calculateCompoundInterest({ principal: 100000, annualRate: 8, years: 10, frequency: 12 });
    expect(monthly.maturity).toBeCloseTo(100000 * Math.pow(1 + 0.08 / 12, 120), 6);
    expect(monthly.maturity).toBeCloseTo(221964.0235, 3);
    expect(monthly.effectiveAnnualYield).toBeCloseTo(8.2999507, 5);

    const halfYearly = calculateCompoundInterest({ principal: 250000, annualRate: 7.5, years: 5, frequency: 2 });
    expect(halfYearly.maturity).toBeCloseTo(250000 * Math.pow(1 + 0.075 / 2, 10), 6);
    expect(halfYearly.effectiveAnnualYield).toBeCloseTo(7.640625, 6);
  });

  it('matches the textbook formula for fractional years', () => {
    for (const years of [0.5, 1.25, 2.5, 7.75]) {
      for (const frequency of [1, 2, 4, 12] as CompoundingFrequency[]) {
        const result = calculateCompoundInterest({ principal: 120000, annualRate: 9, years, frequency });
        expect(result.maturity).toBeCloseTo(textbookMaturity(120000, 9, years, frequency), 5);
      }
    }
    const twoAndHalf = calculateCompoundInterest({ principal: 100000, annualRate: 10, years: 2.5, frequency: 1 });
    expect(twoAndHalf.maturity).toBeCloseTo(100000 * Math.pow(1.1, 2.5), 5);
    const monthlyFraction = calculateCompoundInterest({ principal: 100000, annualRate: 10, years: 2.5, frequency: 12 });
    expect(monthlyFraction.maturity).toBeCloseTo(100000 * Math.pow(1 + 0.1 / 12, 30), 5);
  });

  it('treats a fractional month as a partial final step and keeps the schedule consistent', () => {
    const result = calculateCompoundInterest({ principal: 100000, annualRate: 10, years: 1.5, frequency: 1 });
    expect(result.schedule).toHaveLength(2);
    expect(result.schedule[0].year).toBe(1);
    expect(result.schedule[0].balance).toBeCloseTo(110000, 5);
    expect(result.schedule[0].interest).toBeCloseTo(10000, 5);
    // Half a year at the equivalent monthly rate: 110000 × sqrt(1.1).
    expect(result.schedule[1].year).toBe(1.5);
    expect(result.schedule[1].balance).toBeCloseTo(110000 * Math.sqrt(1.1), 5);
    expect(result.schedule[1].balance).toBeCloseTo(result.maturity, 9);
    expect(result.schedule[1].interest).toBeCloseTo(result.totalInterest, 9);
  });
});

describe('calculateCompoundInterest — rates and contributions', () => {
  it('handles a 0% interest rate with and without contributions', () => {
    const lump = calculateCompoundInterest({ principal: 50000, annualRate: 0, years: 10, frequency: 4 });
    expect(lump.maturity).toBe(50000);
    expect(lump.totalInterest).toBe(0);
    expect(lump.totalInvested).toBe(50000);
    expect(lump.effectiveAnnualYield).toBe(0);

    const sip = calculateCompoundInterest({
      principal: 50000,
      annualRate: 0,
      years: 10,
      frequency: 12,
      monthlyContribution: 1000,
    });
    expect(sip.totalInvested).toBe(170000);
    expect(sip.maturity).toBe(170000);
    expect(sip.totalInterest).toBe(0);
    expect(sip.schedule).toHaveLength(10);
    expect(sip.schedule[9]).toEqual({ year: 10, balance: 170000, interest: 0 });
  });

  it('adds each monthly contribution at month end so it earns from the next month', () => {
    // 12% compounded monthly gives an exact 1% monthly rate.
    const result = calculateCompoundInterest({
      principal: 100000,
      annualRate: 12,
      years: 1,
      frequency: 12,
      monthlyContribution: 1000,
    });
    const growth = Math.pow(1.01, 12);
    const expected = 100000 * growth + 1000 * ((growth - 1) / 0.01); // annuity-due at month end
    expect(result.maturity).toBeCloseTo(expected, 5);
    expect(result.maturity).toBeCloseTo(125365.006, 3);
    expect(result.totalInvested).toBe(112000);
    expect(result.totalInterest).toBeCloseTo(result.maturity - 112000, 6);
    expect(result.schedule).toHaveLength(1);
    expect(result.schedule[0].interest).toBeCloseTo(result.maturity - 112000, 6);
  });

  it('uses the equivalent monthly rate when contributions compound at another frequency', () => {
    // Quarterly compounding at 8% → monthly rate = 1.02^(1/3) − 1.
    const principal = 200000;
    const contribution = 5000;
    const months = 24;
    const m = Math.pow(1.02, 1 / 3) - 1;
    let expected = principal;
    for (let month = 1; month <= months; month += 1) {
      expected *= 1 + m;
      expected += contribution;
    }
    const result = calculateCompoundInterest({
      principal,
      annualRate: 8,
      years: 2,
      frequency: 4,
      monthlyContribution: contribution,
    });
    expect(result.maturity).toBeCloseTo(expected, 5);
    expect(result.totalInvested).toBe(principal + contribution * months);
    expect(result.effectiveAnnualYield).toBeCloseTo((Math.pow(1.02, 4) - 1) * 100, 8);
  });

  it('builds a year-by-year schedule whose interest is balance minus invested', () => {
    const result = calculateCompoundInterest({
      principal: 100000,
      annualRate: 8,
      years: 10,
      frequency: 1,
      monthlyContribution: 2000,
    });
    expect(result.schedule).toHaveLength(10);
    expect(result.schedule[0].year).toBe(1);
    // Year 1: 100000 × 1.08 + 2000 × ((1.08 − 1) / m), where m = 1.08^(1/12) − 1.
    const m = Math.pow(1.08, 1 / 12) - 1;
    const yearOneBalance = 100000 * 1.08 + 2000 * (0.08 / m);
    expect(result.schedule[0].balance).toBeCloseTo(yearOneBalance, 4);
    expect(result.schedule[0].interest).toBeCloseTo(yearOneBalance - 124000, 6);
    for (let i = 1; i < result.schedule.length; i += 1) {
      expect(result.schedule[i].balance).toBeGreaterThan(result.schedule[i - 1].balance);
      expect(result.schedule[i].interest).toBeGreaterThan(result.schedule[i - 1].interest);
    }
    expect(result.schedule[9].balance).toBeCloseTo(result.maturity, 9);
    expect(result.schedule[9].interest).toBeCloseTo(result.totalInterest, 9);
  });

  it('ignores an omitted, zero or explicitly undefined contribution identically', () => {
    const omitted = calculateCompoundInterest({ principal: 100000, annualRate: 7, years: 3, frequency: 2 });
    const zero = calculateCompoundInterest({
      principal: 100000,
      annualRate: 7,
      years: 3,
      frequency: 2,
      monthlyContribution: 0,
    });
    expect(zero).toEqual(omitted);
  });

  it('allows a zero principal when contributions are made', () => {
    const result = calculateCompoundInterest({
      principal: 0,
      annualRate: 12,
      years: 1,
      frequency: 12,
      monthlyContribution: 1000,
    });
    // 1000 × ((1.01^12 − 1) / 0.01) = 12,682.503
    expect(result.maturity).toBeCloseTo(12682.503, 3);
    expect(result.totalInvested).toBe(12000);
    expect(result.totalInterest).toBeCloseTo(682.503, 3);
  });
});

describe('calculateCompoundInterest — validation', () => {
  it('rejects negative principal', () => {
    expect(() => calculateCompoundInterest({ principal: -1, annualRate: 8, years: 10, frequency: 1 })).toThrow(RangeError);
  });

  it('rejects negative interest rates', () => {
    expect(() => calculateCompoundInterest({ principal: 1000, annualRate: -0.5, years: 10, frequency: 1 })).toThrow(
      RangeError,
    );
  });

  it('rejects zero, negative and non-finite time periods', () => {
    for (const years of [0, -2, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => calculateCompoundInterest({ principal: 1000, annualRate: 8, years, frequency: 1 })).toThrow(
        RangeError,
      );
    }
  });

  it('rejects negative or non-finite contributions', () => {
    expect(() =>
      calculateCompoundInterest({ principal: 1000, annualRate: 8, years: 1, frequency: 1, monthlyContribution: -10 }),
    ).toThrow(RangeError);
    expect(() =>
      calculateCompoundInterest({
        principal: 1000,
        annualRate: 8,
        years: 1,
        frequency: 1,
        monthlyContribution: Number.NaN,
      }),
    ).toThrow(RangeError);
  });

  it('rejects unsupported compounding frequencies and non-finite principal', () => {
    expect(() =>
      calculateCompoundInterest({ principal: 1000, annualRate: 8, years: 1, frequency: 3 as CompoundingFrequency }),
    ).toThrow(RangeError);
    expect(() =>
      calculateCompoundInterest({ principal: Number.NaN, annualRate: 8, years: 1, frequency: 1 }),
    ).toThrow(RangeError);
  });

  it('reports a positive effective yield for positive rates and exposes frequency labels', () => {
    expect(effectiveAnnualYield(0, 1)).toBe(0);
    expect(effectiveAnnualYield(8, 2)).toBeCloseTo(8.16, 10);
    expect(effectiveAnnualYield(8, 1)).toBeCloseTo(8, 10);
    expect(COMPOUNDING_OPTIONS.map((option) => option.value)).toEqual([1, 2, 4, 12]);
    expect(frequencyLabel(4)).toBe('Quarterly');
    expect(frequencyLabel(12)).toBe('Monthly');
  });
});
