import { describe, expect, it } from 'vitest';
import {
  MAX_EMI_MONTHS,
  buildAmortisationSchedule,
  calculateEmi,
  emiInputError,
} from './emi-calculator';

/** Textbook reducing-balance EMI, computed independently of the implementation. */
function textbookEmi(principal: number, annualRate: number, months: number): number {
  const r = annualRate / 12 / 100;
  if (r === 0) return principal / months;
  const growth = Math.pow(1 + r, months);
  return (principal * r * growth) / (growth - 1);
}

describe('calculateEmi — known values', () => {
  it('matches the standard formula for ₹10,00,000 at 8.5% over 240 months', () => {
    const expected = textbookEmi(1_000_000, 8.5, 240);
    const result = calculateEmi({ principal: 1_000_000, annualRate: 8.5, months: 240 });

    expect(result).not.toBeNull();
    if (!result) return;

    // Foundational check: the textbook value sits between ₹8,678 and ₹8,679.
    expect(expected).toBeGreaterThan(8678);
    expect(expected).toBeLessThan(8679);
    // Rounded to paise, the calculator agrees with the formula to the last paisa.
    expect(result.emi).toBe(Math.round(expected * 100) / 100);
    expect(result.emi).toBeCloseTo(expected, 2);
    expect(result.emi).toBe(8678.23);
    expect(result.totalMonths).toBe(240);
    expect(result.totalPayment).toBeCloseTo(result.emi * 240, 2);
    expect(result.totalPayment).toBe(2082775.2);
    expect(result.totalInterest).toBeCloseTo(result.totalPayment - 1_000_000, 2);
    expect(result.totalInterest).toBe(1082775.2);
  });

  it('matches the formula for a 10-year home loan at 8.5%', () => {
    const expected = textbookEmi(1_000_000, 8.5, 120);
    const result = calculateEmi({ principal: 1_000_000, annualRate: 8.5, months: 120 });
    expect(result?.emi).toBeCloseTo(expected, 2);
    expect(result?.emi).toBe(12398.57);
    // A shorter tenure costs more each month but far less interest overall.
    const twentyYears = calculateEmi({ principal: 1_000_000, annualRate: 8.5, months: 240 });
    expect(result!.emi).toBeGreaterThan(twentyYears!.emi);
    expect(result!.totalInterest).toBeLessThan(twentyYears!.totalInterest);
  });

  it('matches the formula for a car loan with a higher rate', () => {
    const expected = textbookEmi(800_000, 10.25, 84);
    const result = calculateEmi({ principal: 800_000, annualRate: 10.25, months: 84 });
    expect(result?.emi).toBe(Math.round(expected * 100) / 100);
    expect(result?.totalPayment).toBeCloseTo(result!.emi * 84, 2);
    expect(result?.totalInterest).toBeCloseTo(result!.totalPayment - 800_000, 2);
  });

  it('keeps totalPayment equal to emi × months for typical loans', () => {
    const cases = [
      { principal: 250_000, annualRate: 12.5, months: 36 },
      { principal: 1_500_000, annualRate: 9.1, months: 180 },
      { principal: 50_000, annualRate: 14, months: 24 },
    ];
    for (const input of cases) {
      const result = calculateEmi(input);
      expect(result).not.toBeNull();
      if (!result) continue;
      expect(result.totalPayment).toBeCloseTo(result.emi * input.months, 6);
      expect(result.totalMonths).toBe(input.months);
      expect(result.totalPayment).toBeGreaterThanOrEqual(input.principal);
      expect(result.totalInterest).toBeGreaterThanOrEqual(0);
    }
  });

  it('rounds the EMI to paise', () => {
    const result = calculateEmi({ principal: 100_000, annualRate: 11, months: 60 });
    expect(result).not.toBeNull();
    expect(result!.emi).toBe(Math.round(result!.emi * 100) / 100);
    expect(Number.isInteger(Math.round(result!.emi * 100))).toBe(true);
  });
});

describe('calculateEmi — edge cases', () => {
  it('handles a 0% interest loan (EMI = principal ÷ months)', () => {
    expect(calculateEmi({ principal: 120_000, annualRate: 0, months: 12 })).toEqual({
      emi: 10_000,
      totalInterest: 0,
      totalPayment: 120_000,
      totalMonths: 12,
    });
    // Non-divisible principal: EMI is rounded to paise, principal is still repaid in full.
    expect(calculateEmi({ principal: 1000, annualRate: 0, months: 3 })).toEqual({
      emi: 333.33,
      totalInterest: 0,
      totalPayment: 1000,
      totalMonths: 3,
    });
  });

  it('handles a single-month tenure', () => {
    // One month at 12% a year: interest = 100000 × 0.01 = 1000.
    const result = calculateEmi({ principal: 100_000, annualRate: 12, months: 1 });
    expect(result).toEqual({
      emi: 101_000,
      totalInterest: 1000,
      totalPayment: 101_000,
      totalMonths: 1,
    });
  });

  it('never reports negative interest at tiny rates', () => {
    const result = calculateEmi({ principal: 1000, annualRate: 0.0001, months: 3 });
    expect(result).not.toBeNull();
    expect(result!.totalInterest).toBeGreaterThanOrEqual(0);
    expect(result!.totalPayment).toBeGreaterThanOrEqual(1000);
  });
});

describe('calculateEmi — validation', () => {
  it('rejects non-positive or non-finite principals', () => {
    expect(calculateEmi({ principal: 0, annualRate: 8.5, months: 60 })).toBeNull();
    expect(calculateEmi({ principal: -500_000, annualRate: 8.5, months: 60 })).toBeNull();
    expect(calculateEmi({ principal: NaN, annualRate: 8.5, months: 60 })).toBeNull();
    expect(calculateEmi({ principal: Infinity, annualRate: 8.5, months: 60 })).toBeNull();
  });

  it('rejects rates outside 0–100', () => {
    expect(calculateEmi({ principal: 100_000, annualRate: -0.5, months: 60 })).toBeNull();
    expect(calculateEmi({ principal: 100_000, annualRate: 100.5, months: 60 })).toBeNull();
    expect(calculateEmi({ principal: 100_000, annualRate: NaN, months: 60 })).toBeNull();
  });

  it('rejects invalid tenures', () => {
    expect(calculateEmi({ principal: 100_000, annualRate: 8.5, months: 0 })).toBeNull();
    expect(calculateEmi({ principal: 100_000, annualRate: 8.5, months: -12 })).toBeNull();
    expect(calculateEmi({ principal: 100_000, annualRate: 8.5, months: 18.5 })).toBeNull();
    expect(calculateEmi({ principal: 100_000, annualRate: 8.5, months: MAX_EMI_MONTHS + 1 })).toBeNull();
  });

  it('explains what is wrong', () => {
    expect(emiInputError(0, 8.5, 60)).toContain('greater than ₹0');
    expect(emiInputError(100_000, -1, 60)).toContain('between 0% and 100%');
    expect(emiInputError(100_000, 8.5, 0)).toContain('at least 1 month');
    expect(emiInputError(100_000, 8.5, 12.5)).toContain('whole number of months');
    expect(emiInputError(100_000, 8.5, MAX_EMI_MONTHS + 1)).toContain('cannot exceed');
    expect(emiInputError(NaN, 8.5, 60)).toContain('valid numbers');
    expect(emiInputError(100_000, 8.5, 60)).toBeNull();
  });
});

describe('buildAmortisationSchedule', () => {
  it('returns one row per loan year and closes the balance at exactly zero', () => {
    const schedule = buildAmortisationSchedule({ principal: 1_000_000, annualRate: 8.5, months: 240 });
    expect(schedule).toHaveLength(20);
    expect(schedule[0].year).toBe(1);
    expect(schedule[0].months).toBe(12);
    expect(schedule[0].balance).toBeLessThan(1_000_000);
    expect(schedule[19].balance).toBe(0);

    const totalPrincipal = schedule.reduce((sum, row) => sum + row.principalPaid, 0);
    const totalInterest = schedule.reduce((sum, row) => sum + row.interestPaid, 0);
    expect(totalPrincipal).toBeCloseTo(1_000_000, 6);
    expect(totalInterest).toBeGreaterThan(1_000_000);
    // The yearly schedule tracks the headline total interest to within a couple of rupees.
    const headline = calculateEmi({ principal: 1_000_000, annualRate: 8.5, months: 240 })!;
    expect(Math.abs(totalInterest - headline.totalInterest)).toBeLessThan(5);

    // Each row adds up internally and the balance declines monotonically.
    for (const row of schedule) {
      expect(row.principalPaid + row.interestPaid).toBeCloseTo(row.totalPaid, 8);
      expect(row.months).toBe(12);
    }
    for (let i = 1; i < schedule.length; i += 1) {
      expect(schedule[i].balance).toBeLessThan(schedule[i - 1].balance);
      expect(schedule[i].interestPaid).toBeLessThan(schedule[i - 1].interestPaid);
      expect(schedule[i].principalPaid).toBeGreaterThan(schedule[i - 1].principalPaid);
    }
  });

  it('handles a partial final year', () => {
    const schedule = buildAmortisationSchedule({ principal: 250_000, annualRate: 12, months: 30 });
    expect(schedule).toHaveLength(3);
    expect(schedule[0].months).toBe(12);
    expect(schedule[1].months).toBe(12);
    expect(schedule[2].months).toBe(6);
    expect(schedule[2].balance).toBe(0);
    expect(schedule.reduce((sum, row) => sum + row.principalPaid, 0)).toBeCloseTo(250_000, 6);
  });

  it('handles a single-month loan', () => {
    const schedule = buildAmortisationSchedule({ principal: 100_000, annualRate: 12, months: 1 });
    expect(schedule).toEqual([
      { year: 1, months: 1, principalPaid: 100_000, interestPaid: 1000, totalPaid: 101_000, balance: 0 },
    ]);
  });

  it('handles a 0% loan and repays exactly the principal', () => {
    const schedule = buildAmortisationSchedule({ principal: 1000, annualRate: 0, months: 3 });
    expect(schedule).toEqual([
      { year: 1, months: 3, principalPaid: 1000, interestPaid: 0, totalPaid: 1000, balance: 0 },
    ]);
  });

  it('returns an empty schedule for invalid input', () => {
    expect(buildAmortisationSchedule({ principal: 0, annualRate: 8.5, months: 60 })).toEqual([]);
    expect(buildAmortisationSchedule({ principal: 100_000, annualRate: 8.5, months: 0 })).toEqual([]);
  });
});
