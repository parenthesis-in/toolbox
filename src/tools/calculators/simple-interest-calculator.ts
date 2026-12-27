/**
 * Pure simple-interest maths for the Simple Interest Calculator.
 * No React, no DOM — safe to import from tests, UI and anywhere else.
 *
 *   SI       = P × R × T ÷ 100      (T in years)
 *   Total    = P + SI
 *   Per year = P × R ÷ 100
 *
 * Rupee results are rounded to the nearest paisa (2 decimal places).
 */

export interface SimpleInterestInput {
  /** Amount deposited or borrowed, in rupees. */
  principal: number;
  /** Annual interest rate as a percentage, e.g. 8 for 8% per year. */
  annualRate: number;
  /** Time period in years (months are converted to years before calling). */
  years: number;
}

export interface SimpleInterestResult {
  /** Simple interest earned or paid over the whole period, in rupees. */
  interest: number;
  /** Principal plus interest, in rupees. */
  total: number;
  /** Interest for one full year at the same rate (P × R ÷ 100), in rupees. */
  perYear: number;
}

/** Round to the nearest paisa, nudging binary floating-point noise in the right direction. */
export function roundToPaise(value: number): number {
  if (!Number.isFinite(value) || Math.abs(value) * 100 > Number.MAX_SAFE_INTEGER) return value;
  const rounded = (Math.sign(value) * Math.round((Math.abs(value) + Number.EPSILON) * 100)) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Validate raw inputs. Returns a user-facing message, or null when everything is usable.
 * Every value must be zero or greater, and the three values cannot all be zero.
 */
export function validateSimpleInterestInputs({ principal, annualRate, years }: SimpleInterestInput): string | null {
  if (!Number.isFinite(principal) || !Number.isFinite(annualRate) || !Number.isFinite(years)) {
    return 'Enter valid numbers for the principal, annual rate and time period.';
  }
  if (principal < 0) return 'Principal amount cannot be negative.';
  if (annualRate < 0) return 'Annual interest rate cannot be negative.';
  if (years < 0) return 'Time period cannot be negative.';
  if (principal === 0 && annualRate === 0 && years === 0) {
    return 'Enter a non-zero principal, rate or time period to work out interest.';
  }
  return null;
}

/**
 * Work out simple interest, the total amount and the yearly interest.
 *
 *   calculateSimpleInterest({ principal: 100000, annualRate: 8, years: 3 })
 *     → { interest: 24000, total: 124000, perYear: 8000 }
 *
 * Returns null when any input fails validation.
 */
export function calculateSimpleInterest({ principal, annualRate, years }: SimpleInterestInput): SimpleInterestResult | null {
  if (validateSimpleInterestInputs({ principal, annualRate, years }) !== null) return null;

  const interest = roundToPaise((principal * annualRate * years) / 100);
  const total = roundToPaise(principal + interest);
  const perYear = roundToPaise((principal * annualRate) / 100);

  return { interest, total, perYear };
}
