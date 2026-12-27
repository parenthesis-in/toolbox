/**
 * Pure compound interest simulation (no React, no DOM).
 *
 * Model
 * -----
 * The nominal annual rate `r` is compounded `n` times a year, so one year of
 * growth is the factor (1 + r / (100n))^n. That factor is spread evenly over
 * twelve months: the equivalent monthly rate is
 *
 *   m = (1 + r / (100n))^(n / 12) − 1
 *
 * The balance is stepped month by month (`balance *= 1 + m`). With no monthly
 * contributions this is algebraically identical to the textbook formula
 *
 *   A = P · (1 + r / (100n))^(n · t)
 *
 * because (1 + m)^(12t) = (1 + r / (100n))^(nt). Fractional years are handled
 * by simulating whole months and then applying (1 + m)^(fraction) for the
 * leftover part of a month.
 *
 * Each monthly contribution is added at the END of a month, so it starts
 * earning only from the following month.
 */

export type CompoundingFrequency = 1 | 2 | 4 | 12;

export interface CompoundInterestInput {
  /** Starting lump sum in rupees (>= 0). */
  principal: number;
  /** Nominal annual interest rate in percent, e.g. 8 for 8% (>= 0). */
  annualRate: number;
  /** Time period in years, decimals allowed (> 0). */
  years: number;
  /** Compounding periods per year. */
  frequency: CompoundingFrequency;
  /** Amount added at the end of every month (default 0). */
  monthlyContribution?: number;
}

export interface CompoundInterestRow {
  /** Completed year number, or the decimal time period for a final partial year. */
  year: number;
  /** Balance at the end of that period. */
  balance: number;
  /** Cumulative interest earned so far (balance − total invested so far). */
  interest: number;
}

export interface CompoundInterestResult {
  /** Value at the end of the period (principal + contributions + interest). */
  maturity: number;
  /** Maturity value minus everything invested. */
  totalInterest: number;
  /** Principal plus all monthly contributions made. */
  totalInvested: number;
  /** Effective annual yield in percent: (1 + r / (100n))^n − 1, times 100. */
  effectiveAnnualYield: number;
  /** Year-by-year growth, including a final partial-year row when needed. */
  schedule: CompoundInterestRow[];
}

export interface FrequencyOption {
  value: CompoundingFrequency;
  /** Long label for a <select>. */
  label: string;
  /** Short label for compact UI (tables, notes). */
  shortLabel: string;
}

export const COMPOUNDING_OPTIONS: readonly FrequencyOption[] = [
  { value: 1, label: 'Yearly (n = 1)', shortLabel: 'Yearly' },
  { value: 2, label: 'Half-yearly (n = 2)', shortLabel: 'Half-yearly' },
  { value: 4, label: 'Quarterly (n = 4)', shortLabel: 'Quarterly' },
  { value: 12, label: 'Monthly (n = 12)', shortLabel: 'Monthly' },
];

const VALID_FREQUENCIES: readonly CompoundingFrequency[] = [1, 2, 4, 12];
const EPSILON = 1e-9;

/** Effective annual yield in percent for a nominal annual rate. */
export function effectiveAnnualYield(annualRate: number, frequency: CompoundingFrequency): number {
  const r = annualRate / 100;
  return (Math.pow(1 + r / frequency, frequency) - 1) * 100;
}

/** Textbook lump-sum formula A = P · (1 + r / (100n))^(n · t). */
export function textbookMaturity(
  principal: number,
  annualRate: number,
  years: number,
  frequency: CompoundingFrequency,
): number {
  return principal * Math.pow(1 + annualRate / 100 / frequency, frequency * years);
}

/** Short label for a frequency, e.g. "Quarterly". */
export function frequencyLabel(frequency: CompoundingFrequency): string {
  return COMPOUNDING_OPTIONS.find((option) => option.value === frequency)?.shortLabel ?? 'Yearly';
}

function assertValidInput(input: CompoundInterestInput): number {
  const { principal, annualRate, years, frequency } = input;
  const monthlyContribution = input.monthlyContribution ?? 0;

  if (!Number.isFinite(principal) || principal < 0) {
    throw new RangeError('Principal must be zero or more.');
  }
  if (!Number.isFinite(annualRate) || annualRate < 0) {
    throw new RangeError('Annual interest rate must be zero or more.');
  }
  if (!Number.isFinite(years) || years <= 0) {
    throw new RangeError('Time period must be greater than zero years.');
  }
  if (!VALID_FREQUENCIES.includes(frequency)) {
    throw new RangeError('Compounding frequency must be 1, 2, 4 or 12 times a year.');
  }
  if (!Number.isFinite(monthlyContribution) || monthlyContribution < 0) {
    throw new RangeError('Monthly contribution must be zero or more.');
  }
  return monthlyContribution;
}

/**
 * Simulate month-by-month growth and return maturity value, interest, total
 * invested, effective annual yield and a year-by-year schedule.
 * Throws RangeError for invalid inputs.
 */
export function calculateCompoundInterest(input: CompoundInterestInput): CompoundInterestResult {
  const monthlyContribution = assertValidInput(input);
  const { principal, annualRate, years, frequency } = input;

  const eay = effectiveAnnualYield(annualRate, frequency);
  const monthlyRate = Math.pow(1 + annualRate / 100 / frequency, frequency / 12) - 1;

  const totalMonths = years * 12;
  // The epsilon keeps values such as 2.5 × 12 = 30.000000000000004 and
  // (1/12) × 12 = 0.9999999999999999 on the intended whole-month boundary.
  const fullMonths = Math.floor(totalMonths + EPSILON);
  const fraction = Math.max(0, totalMonths - fullMonths);
  const wholeYears = Math.abs(years - Math.round(years)) < EPSILON;

  let balance = principal;
  let invested = principal;
  const schedule: CompoundInterestRow[] = [];

  for (let month = 1; month <= fullMonths; month += 1) {
    balance += balance * monthlyRate;
    if (monthlyContribution > 0) {
      // Added at the end of the month: it earns interest from the next month.
      balance += monthlyContribution;
      invested += monthlyContribution;
    }
    if (month % 12 === 0) {
      schedule.push({ year: month / 12, balance, interest: balance - invested });
    }
  }

  if (fraction > EPSILON) {
    balance *= Math.pow(1 + monthlyRate, fraction);
  }

  // A period such as 1.5 years ends between two year marks (18 months), so the
  // table gets a closing row at the decimal time period as well.
  if (!wholeYears) {
    schedule.push({
      year: Math.round(years * 100) / 100,
      balance,
      interest: balance - invested,
    });
  }

  return {
    maturity: balance,
    totalInterest: balance - invested,
    totalInvested: invested,
    effectiveAnnualYield: eay,
    schedule,
  };
}
