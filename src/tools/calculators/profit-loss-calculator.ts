/**
 * Pure profit-and-loss maths for the Profit and Loss Calculator.
 * No React, no DOM — safe to import from tests, UI and anywhere else.
 *
 *   totalCost    = costPrice × quantity
 *   totalRevenue = sellingPrice × quantity
 *   amount       = |totalRevenue − totalCost|          (total profit or loss)
 *   perUnit      = |sellingPrice − costPrice|
 *   percent      = amount ÷ totalCost × 100            (undefined when cost is 0)
 *
 * Rupee figures are rounded to the nearest paisa (2 decimal places).
 */

export type ProfitLossStatus = 'profit' | 'loss' | 'break-even';

export interface ProfitLossInput {
  /** Cost price for one unit, in rupees. */
  costPrice: number;
  /** Selling price for one unit, in rupees. */
  sellingPrice: number;
  /** Whole number of units, 1 or more. */
  quantity: number;
}

export interface ProfitLossResult {
  status: ProfitLossStatus;
  /** Absolute total profit or loss across all units, in rupees (never negative). */
  amount: number;
  /** Absolute profit or loss on a single unit, in rupees (never negative). */
  perUnit: number;
  /**
   * Profit or loss as a percentage of total cost, rounded to 2 decimals.
   * Always 0 when `percentDefined` is false (total cost is zero).
   */
  percent: number;
  /** False when total cost is zero, because a percentage of zero cost is undefined. */
  percentDefined: boolean;
  /** costPrice × quantity, in rupees. */
  totalCost: number;
  /** sellingPrice × quantity, in rupees. */
  totalRevenue: number;
}

/** Round to the nearest paisa, nudging binary floating-point noise in the right direction. */
export function roundToPaise(value: number): number {
  if (!Number.isFinite(value) || Math.abs(value) * 100 > Number.MAX_SAFE_INTEGER) return value;
  const rounded = (Math.sign(value) * Math.round((Math.abs(value) + Number.EPSILON) * 100)) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Validate raw inputs. Returns a user-facing message, or null when everything is usable.
 * Prices must be zero or greater and quantity must be a whole number of at least 1.
 */
export function validateProfitLossInputs({ costPrice, sellingPrice, quantity }: ProfitLossInput): string | null {
  if (!Number.isFinite(costPrice) || !Number.isFinite(sellingPrice) || !Number.isFinite(quantity)) {
    return 'Enter valid numbers for the cost price, selling price and quantity.';
  }
  if (costPrice < 0) return 'Cost price cannot be negative.';
  if (sellingPrice < 0) return 'Selling price cannot be negative.';
  if (!Number.isInteger(quantity) || quantity < 1) {
    return 'Quantity must be a whole number of at least 1.';
  }
  return null;
}

/**
 * Work out whether a sale made a profit, a loss or broke even.
 *
 *   calculateProfitLoss({ costPrice: 500, sellingPrice: 650, quantity: 4 })
 *     → { status: 'profit', amount: 600, perUnit: 150, percent: 30,
 *         percentDefined: true, totalCost: 2000, totalRevenue: 2600 }
 *
 * A zero cost price is accepted: the rupee gain is reported, `percentDefined`
 * is false and `percent` is 0 because division by a zero cost is undefined.
 * Returns null when any input fails validation.
 */
export function calculateProfitLoss({ costPrice, sellingPrice, quantity }: ProfitLossInput): ProfitLossResult | null {
  if (validateProfitLossInputs({ costPrice, sellingPrice, quantity }) !== null) return null;

  const totalCost = roundToPaise(costPrice * quantity);
  const totalRevenue = roundToPaise(sellingPrice * quantity);
  const difference = roundToPaise(totalRevenue - totalCost);

  const status: ProfitLossStatus = difference > 0 ? 'profit' : difference < 0 ? 'loss' : 'break-even';
  const amount = roundToPaise(Math.abs(difference));
  const perUnit = roundToPaise(Math.abs(sellingPrice - costPrice));
  const percentDefined = totalCost > 0;
  const percent = percentDefined ? roundToPaise((amount / totalCost) * 100) : 0;

  return { status, amount, perUnit, percent, percentDefined, totalCost, totalRevenue };
}
