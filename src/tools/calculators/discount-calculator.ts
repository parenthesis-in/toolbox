/**
 * Pure discount maths for the Discount Calculator.
 * All rupee amounts are rounded to paise (2 decimal places) at every step.
 */

export interface DiscountBreakdown {
  /** Total amount taken off the original price, in rupees. */
  discountAmount: number;
  /** What the buyer pays after the discount and any extra checkout offer. */
  finalPrice: number;
  /** Overall share of the original price that was saved, in percent. */
  effectiveDiscount: number;
}

/** Round to the nearest paisa (2 decimals), nudging binary floating-point noise in the right direction. */
export function roundToPaise(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Validate raw inputs. Returns a user-facing message, or null when everything is usable.
 * `extraPercent` is the optional second discount applied at checkout (0 when omitted).
 */
export function validateDiscountInputs(price: number, discountPercent: number, extraPercent = 0): string | null {
  if (!Number.isFinite(price) || !Number.isFinite(discountPercent) || !Number.isFinite(extraPercent)) {
    return 'Enter valid numbers for the price and both discount fields.';
  }
  if (price < 0) return 'Original price cannot be negative.';
  if (discountPercent < 0 || discountPercent > 100) return 'Discount must be between 0% and 100%.';
  if (extraPercent < 0 || extraPercent > 100) return 'Extra discount must be between 0% and 100%.';
  return null;
}

/**
 * Work out the saving, the final price and the effective discount.
 *
 *   calculateDiscount(1999, 20)
 *     → { discountAmount: 399.8, finalPrice: 1599.2, effectiveDiscount: 20 }
 *
 * An optional third argument stacks a second ("extra at checkout") discount on the
 * already-reduced price, the way bank offers and coupons work in practice.
 * Returns null when any input fails validation.
 */
export function calculateDiscount(price: number, discountPercent: number, extraPercent = 0): DiscountBreakdown | null {
  if (validateDiscountInputs(price, discountPercent, extraPercent) !== null) return null;

  const original = roundToPaise(price);
  const firstOff = roundToPaise((original * discountPercent) / 100);
  const afterFirst = roundToPaise(original - firstOff);

  const extraOff = roundToPaise((afterFirst * extraPercent) / 100);
  const finalPrice = roundToPaise(afterFirst - extraOff);

  const discountAmount = roundToPaise(original - finalPrice);
  const effectiveDiscount = original > 0 ? roundToPaise((discountAmount / original) * 100) : 0;

  return { discountAmount, finalPrice, effectiveDiscount };
}
