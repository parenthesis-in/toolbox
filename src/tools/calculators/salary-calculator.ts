/**
 * Pure take-home salary estimator for India (no React, no DOM).
 *
 * This is a simplified illustration, not a payroll engine. The model:
 *
 *   basic            = 50% of annual CTC
 *   HRA              = 50% of basic
 *   employer PF      = 12% of basic
 *   employee PF      = 12% of basic
 *   special allowance= CTC − basic − HRA − employer PF
 *   gross salary     = CTC − employer PF  ( = basic + HRA + special allowance )
 *
 * Tax: new regime, FY 2025-26 (AY 2026-27), salaried:
 *   standard deduction  = ₹75,000
 *   taxable income      = max(0, gross − ₹75,000)
 *   slabs               = nil up to ₹4L, then 5% / 10% / 15% / 20% / 25% / 30%
 *                         on each ₹4L band up to ₹24L, and 30% above ₹24L
 *   section 87A rebate  = slab tax wiped out when taxable income ≤ ₹12,00,000
 *                         (capped at ₹60,000; marginal relief is NOT modelled)
 *   cess                = 4% of tax after rebate
 *
 * Professional tax defaults to ₹2,400 a year (₹200 a month); real rates vary by
 * state and some states levy none.
 *
 *   annual in-hand  = gross − employee PF − professional tax − income tax
 *   monthly in-hand = annual in-hand / 12
 *
 * Not modelled: surcharge, employer NPS under 80CCD(2), gratuity, insurance,
 * variable pay, leave encashment, other exemptions or perquisites.
 */

export const TAX_REGIME_LABEL = 'FY 2025-26 (AY 2026-27), new regime';

export const BASIC_RATE = 0.5;
export const HRA_RATE = 0.5;
export const EMPLOYER_PF_RATE = 0.12;
export const EMPLOYEE_PF_RATE = 0.12;
export const STANDARD_DEDUCTION = 75000;
export const SECTION_87A_THRESHOLD = 1200000;
export const SECTION_87A_MAX_REBATE = 60000;
export const CESS_RATE = 0.04;
export const DEFAULT_PROFESSIONAL_TAX_ANNUAL = 2400;

export interface TaxSlab {
  /** Lower bound of the slab (inclusive), in rupees of taxable income. */
  from: number;
  /** Upper bound of the slab (inclusive), or null for the top slab. */
  to: number | null;
  /** Marginal rate as a fraction, e.g. 0.05 for 5%. */
  rate: number;
}

export const TAX_SLABS: readonly TaxSlab[] = [
  { from: 0, to: 400000, rate: 0 },
  { from: 400000, to: 800000, rate: 0.05 },
  { from: 800000, to: 1200000, rate: 0.1 },
  { from: 1200000, to: 1600000, rate: 0.15 },
  { from: 1600000, to: 2000000, rate: 0.2 },
  { from: 2000000, to: 2400000, rate: 0.25 },
  { from: 2400000, to: null, rate: 0.3 },
];

export interface IncomeTaxBreakdown {
  /** Tax computed from the slabs before any rebate. */
  slabTax: number;
  /** Section 87A rebate applied (0 when taxable income exceeds ₹12,00,000). */
  rebate: number;
  /** slabTax − rebate. */
  taxAfterRebate: number;
  /** Health and education cess at 4% of taxAfterRebate. */
  cess: number;
  /** taxAfterRebate + cess. */
  totalTax: number;
}

export interface SalaryInputOptions {
  /** Annual professional tax in rupees (default ₹2,400; pass 0 for states that levy none). */
  professionalTaxAnnual?: number;
}

export interface SalaryBreakdown {
  /** Annual CTC used for the calculation. */
  annualCtc: number;
  basic: number;
  hra: number;
  employerPf: number;
  employeePf: number;
  specialAllowance: number;
  gross: number;
  standardDeduction: number;
  taxableIncome: number;
  /** Slab tax before rebate. */
  slabTax: number;
  /** Section 87A rebate. */
  rebate: number;
  /** Income tax incl. 4% cess, after rebate. */
  incomeTax: number;
  /** Health and education cess component of incomeTax. */
  cess: number;
  professionalTax: number;
  annualInHand: number;
  monthlyInHand: number;
}

/** Tax under the new regime for a taxable income (after standard deduction). Excludes surcharge. */
export function incomeTaxNewRegime(taxableIncome: number): IncomeTaxBreakdown {
  if (!Number.isFinite(taxableIncome) || taxableIncome < 0) {
    throw new RangeError('Taxable income must be zero or more.');
  }

  let slabTax = 0;
  for (const slab of TAX_SLABS) {
    if (taxableIncome <= slab.from) break;
    const upper = slab.to === null ? taxableIncome : Math.min(taxableIncome, slab.to);
    slabTax += (upper - slab.from) * slab.rate;
  }

  const rebate =
    taxableIncome <= SECTION_87A_THRESHOLD ? Math.min(slabTax, SECTION_87A_MAX_REBATE) : 0;
  const taxAfterRebate = slabTax - rebate;
  const cess = taxAfterRebate * CESS_RATE;

  return { slabTax, rebate, taxAfterRebate, cess, totalTax: taxAfterRebate + cess };
}

/**
 * Estimate the annual and monthly take-home pay for an annual CTC.
 * Throws RangeError for negative/non-finite CTC or negative professional tax.
 */
export function calculateSalary(annualCtc: number, options: SalaryInputOptions = {}): SalaryBreakdown {
  if (!Number.isFinite(annualCtc) || annualCtc < 0) {
    throw new RangeError('Annual CTC must be zero or more.');
  }
  const professionalTaxSetting = options.professionalTaxAnnual ?? DEFAULT_PROFESSIONAL_TAX_ANNUAL;
  if (!Number.isFinite(professionalTaxSetting) || professionalTaxSetting < 0) {
    throw new RangeError('Professional tax must be zero or more.');
  }

  const basic = annualCtc * BASIC_RATE;
  const hra = basic * HRA_RATE;
  const employerPf = basic * EMPLOYER_PF_RATE;
  const employeePf = basic * EMPLOYEE_PF_RATE;
  const specialAllowance = annualCtc - basic - hra - employerPf;
  const gross = annualCtc - employerPf;

  const taxableIncome = Math.max(0, gross - STANDARD_DEDUCTION);
  const tax = incomeTaxNewRegime(taxableIncome);

  // No professional tax is deducted when there is no salary at all.
  const professionalTax = annualCtc > 0 ? professionalTaxSetting : 0;
  const annualInHand = gross - employeePf - professionalTax - tax.totalTax;

  return {
    annualCtc,
    basic,
    hra,
    employerPf,
    employeePf,
    specialAllowance,
    gross,
    standardDeduction: STANDARD_DEDUCTION,
    taxableIncome,
    slabTax: tax.slabTax,
    rebate: tax.rebate,
    incomeTax: tax.totalTax,
    cess: tax.cess,
    professionalTax,
    annualInHand,
    monthlyInHand: annualInHand / 12,
  };
}
