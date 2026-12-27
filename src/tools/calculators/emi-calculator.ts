/**
 * Pure EMI maths for the EMI Calculator (reducing-balance method used by Indian lenders).
 * Loan amounts are handled in integer paise so totals stay consistent to the last paisa.
 */

export interface EmiInput {
  /** Loan amount in rupees. */
  principal: number;
  /** Nominal annual interest rate in percent (e.g. 8.5). */
  annualRate: number;
  /** Tenure in months. */
  months: number;
}

export interface EmiResult {
  /** Level monthly instalment, rounded to paise. */
  emi: number;
  /** Total interest over the full tenure. */
  totalInterest: number;
  /** Total amount repaid (principal + interest). */
  totalPayment: number;
  /** Tenure in months (echoes the validated input). */
  totalMonths: number;
}

export interface AmortisationYear {
  /** 1-based loan year. */
  year: number;
  /** Number of instalments in this row (12, or fewer for a part-year). */
  months: number;
  principalPaid: number;
  interestPaid: number;
  totalPaid: number;
  /** Outstanding balance at the end of the year; the final row is always 0. */
  balance: number;
}

/** Upper bound on tenure (100 years) to keep the amortisation loop bounded. */
export const MAX_EMI_MONTHS = 1200;

/** Validate loan inputs. Returns a user-facing message, or null when everything is usable. */
export function emiInputError(principal: number, annualRate: number, months: number): string | null {
  if (!Number.isFinite(principal) || !Number.isFinite(annualRate) || !Number.isFinite(months)) {
    return 'Enter valid numbers for the loan amount, interest rate and tenure.';
  }
  if (principal <= 0) return 'Loan amount must be greater than ₹0.';
  if (annualRate < 0 || annualRate > 100) return 'Annual interest rate must be between 0% and 100%.';
  if (months < 1) return 'Tenure must be at least 1 month.';
  if (!Number.isInteger(months)) return 'Tenure must be a whole number of months.';
  if (months > MAX_EMI_MONTHS) return `Tenure cannot exceed ${MAX_EMI_MONTHS} months (100 years).`;
  return null;
}

/**
 * Monthly EMI with the standard reducing-balance formula:
 *
 *   r = annualRate ÷ 12 ÷ 100
 *   EMI = P × r × (1 + r)^n ÷ ((1 + r)^n − 1)
 *
 * At 0% interest the formula simplifies to P ÷ n. The EMI is rounded to the nearest
 * paisa, totalPayment is EMI × months (never below the principal), and totalInterest
 * is totalPayment − principal. Returns null when any input fails validation.
 */
export function calculateEmi({ principal, annualRate, months }: EmiInput): EmiResult | null {
  if (emiInputError(principal, annualRate, months) !== null) return null;

  const principalPaise = Math.round(principal * 100);
  const r = annualRate / 12 / 100;

  if (r === 0) {
    return {
      emi: Math.round(principalPaise / months) / 100,
      totalInterest: 0,
      totalPayment: principalPaise / 100,
      totalMonths: months,
    };
  }

  const growth = Math.pow(1 + r, months);
  const emiRawPaise = (principalPaise * r * growth) / (growth - 1);
  const emiPaise = Math.round(emiRawPaise);
  const totalPaymentPaise = Math.max(principalPaise, emiPaise * months);

  return {
    emi: emiPaise / 100,
    totalInterest: (totalPaymentPaise - principalPaise) / 100,
    totalPayment: totalPaymentPaise / 100,
    totalMonths: months,
  };
}

/**
 * Yearly amortisation summary built from the rounded EMI in integer paise.
 * Each month pays interest on the opening balance and puts the rest towards principal;
 * the final instalment is adjusted slightly so the loan closes at exactly zero.
 * Returns an empty array for invalid inputs.
 */
export function buildAmortisationSchedule({ principal, annualRate, months }: EmiInput): AmortisationYear[] {
  const result = calculateEmi({ principal, annualRate, months });
  if (!result) return [];

  const emiPaise = Math.round(result.emi * 100);
  const r = annualRate / 12 / 100;
  let balance = Math.round(principal * 100);

  const rows: AmortisationYear[] = [];
  let yearPrincipal = 0;
  let yearInterest = 0;
  let yearMonths = 0;

  for (let month = 1; month <= months; month += 1) {
    const interest = Math.round(balance * r);
    const principalPart = month === months ? balance : Math.min(emiPaise - interest, balance);
    balance -= principalPart;
    yearPrincipal += principalPart;
    yearInterest += interest;
    yearMonths += 1;

    if (month % 12 === 0 || month === months) {
      rows.push({
        year: rows.length + 1,
        months: yearMonths,
        principalPaid: yearPrincipal / 100,
        interestPaid: yearInterest / 100,
        totalPaid: (yearPrincipal + yearInterest) / 100,
        balance: balance / 100,
      });
      yearPrincipal = 0;
      yearInterest = 0;
      yearMonths = 0;
    }
  }

  return rows;
}
