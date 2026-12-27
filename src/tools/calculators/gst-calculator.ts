/**
 * Pure Indian GST maths for the GST Calculator.
 * Arithmetic is done in integer paise so every component adds up to the last paisa.
 */

export const GST_RATES = [0.25, 3, 5, 12, 18, 28] as const;

export type GstRate = (typeof GST_RATES)[number];

/** 'add' treats the amount as exclusive of GST; 'remove' treats it as inclusive. */
export type GstMode = 'add' | 'remove';

/** 'intra' splits the tax into CGST + SGST; 'inter' charges the whole amount as IGST. */
export type GstSupply = 'intra' | 'inter';

export interface GstInput {
  amount: number;
  rate: number;
  mode: GstMode;
  supply: GstSupply;
}

export interface GstBreakdown {
  /** Taxable value, exclusive of GST. */
  base: number;
  /** Total GST (CGST + SGST, or IGST). */
  gst: number;
  /** Central GST — half of the total GST for an intra-state supply, otherwise 0. */
  cgst: number;
  /** State GST — half of the total GST for an intra-state supply, otherwise 0. */
  sgst: number;
  /** Integrated GST — the full GST for an inter-state supply, otherwise 0. */
  igst: number;
  /** Invoice amount: base + GST. */
  total: number;
  /** The GST rate that was applied, in percent. */
  rate: number;
}

/** Validate the numeric part of the input. Returns a user-facing message, or null when valid. */
export function gstInputError(amount: number, rate: number): string | null {
  if (!Number.isFinite(amount) || !Number.isFinite(rate)) {
    return 'Enter a valid amount and GST rate.';
  }
  if (amount <= 0) return 'Enter an amount greater than ₹0.';
  if (rate < 0 || rate > 100) return 'GST rate must be between 0% and 100%.';
  return null;
}

/**
 * Calculate a GST breakdown.
 *
 *   add:    base = amount,                gst = base × rate ÷ 100,          total = base + gst
 *   remove: total = amount,               base = total ÷ (1 + rate ÷ 100),  gst = total − base
 *
 * Intra-state supplies split the GST equally: CGST gets the rounded half and SGST the
 * remainder (so when the tax has an odd number of paise, CGST receives the extra paisa).
 * Inter-state supplies put the whole GST under IGST. Returns null for invalid input.
 */
export function calculateGst({ amount, rate, mode, supply }: GstInput): GstBreakdown | null {
  if (gstInputError(amount, rate) !== null) return null;
  if (mode !== 'add' && mode !== 'remove') return null;
  if (supply !== 'intra' && supply !== 'inter') return null;

  const amountPaise = Math.round(amount * 100);

  let basePaise: number;
  let gstPaise: number;
  let totalPaise: number;

  if (mode === 'add') {
    basePaise = amountPaise;
    gstPaise = Math.round((basePaise * rate) / 100);
    totalPaise = basePaise + gstPaise;
  } else {
    totalPaise = amountPaise;
    basePaise = Math.round(totalPaise / (1 + rate / 100));
    gstPaise = totalPaise - basePaise;
  }

  const cgstPaise = supply === 'intra' ? Math.round(gstPaise / 2) : 0;
  const sgstPaise = supply === 'intra' ? gstPaise - cgstPaise : 0;
  const igstPaise = supply === 'inter' ? gstPaise : 0;

  return {
    base: basePaise / 100,
    gst: gstPaise / 100,
    cgst: cgstPaise / 100,
    sgst: sgstPaise / 100,
    igst: igstPaise / 100,
    total: totalPaise / 100,
    rate,
  };
}
