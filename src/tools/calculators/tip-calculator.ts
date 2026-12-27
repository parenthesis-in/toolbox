/**
 * Pure tip maths for the Tip Calculator.
 * No React, no DOM — safe to import from tests, UI and anywhere else.
 *
 *   tipAmount    = bill × tipPercent ÷ 100
 *   total        = bill + tipAmount
 *   perPerson    = total ÷ people
 *   tipPerPerson = tipAmount ÷ people
 *
 * Every rupee figure is rounded to the nearest paisa (2 decimal places)
 * independently, and the people count is a whole number from 1 to 50.
 */

export const MIN_PEOPLE = 1;
export const MAX_PEOPLE = 50;
export const MAX_TIP_PERCENT = 100;

export interface TipInput {
  /** Bill amount before tip, in rupees. */
  bill: number;
  /** Tip percentage, e.g. 10 for 10%. */
  tipPercent: number;
  /** Whole number of people sharing the bill, 1–50. */
  people: number;
}

export interface TipResult {
  /** Total tip, in rupees. */
  tipAmount: number;
  /** Bill plus tip, in rupees. */
  total: number;
  /** Each person's share of the bill plus tip, in rupees. */
  perPerson: number;
  /** Each person's share of the tip alone, in rupees. */
  tipPerPerson: number;
}

/** Round to the nearest paisa, nudging binary floating-point noise in the right direction. */
export function roundToPaise(value: number): number {
  if (!Number.isFinite(value) || Math.abs(value) * 100 > Number.MAX_SAFE_INTEGER) return value;
  const rounded = (Math.sign(value) * Math.round((Math.abs(value) + Number.EPSILON) * 100)) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Validate raw inputs. Returns a user-facing message, or null when everything is usable.
 * The bill must be zero or greater, the tip 0–100%, and people a whole number from 1 to 50.
 */
export function validateTipInputs({ bill, tipPercent, people }: TipInput): string | null {
  if (!Number.isFinite(bill) || !Number.isFinite(tipPercent) || !Number.isFinite(people)) {
    return 'Enter valid numbers for the bill, tip percentage and number of people.';
  }
  if (bill < 0) return 'Bill amount cannot be negative.';
  if (tipPercent < 0 || tipPercent > MAX_TIP_PERCENT) {
    return `Tip percentage must be between 0% and ${MAX_TIP_PERCENT}%.`;
  }
  if (!Number.isInteger(people) || people < MIN_PEOPLE || people > MAX_PEOPLE) {
    return `Number of people must be a whole number between ${MIN_PEOPLE} and ${MAX_PEOPLE}.`;
  }
  return null;
}

/**
 * Work out the tip, the total and each person's share.
 *
 *   calculateTip({ bill: 1200, tipPercent: 10, people: 4 })
 *     → { tipAmount: 120, total: 1320, perPerson: 330, tipPerPerson: 30 }
 *
 * Returns null when any input fails validation.
 */
export function calculateTip({ bill, tipPercent, people }: TipInput): TipResult | null {
  if (validateTipInputs({ bill, tipPercent, people }) !== null) return null;

  const roundedBill = roundToPaise(bill);
  const tipAmount = roundToPaise((roundedBill * tipPercent) / 100);
  const total = roundToPaise(roundedBill + tipAmount);

  return {
    tipAmount,
    total,
    perPerson: roundToPaise(total / people),
    tipPerPerson: roundToPaise(tipAmount / people),
  };
}
