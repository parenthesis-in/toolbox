/**
 * Pure ratio maths for the Ratio Calculator: simplify, solve a proportion
 * and split a total by a two-part ratio. No React, no DOM.
 *
 * Decimal terms are cleared by multiplying both sides by the smallest power of
 * ten (up to 6 decimal places) that makes them whole numbers, so 1.5 : 2.25
 * becomes 150 : 225 and then reduces by its GCD to 2 : 3.
 */

const MAX_DECIMALS = 6;

export type SimplifyRatioResult =
  | {
      ok: true;
      /** First term of the simplified ratio. */
      a: number;
      /** Second term of the simplified ratio. */
      b: number;
      /** Greatest common divisor of the scaled whole-number terms. */
      gcd: number;
      /** Power of ten applied to clear decimals before reducing (1 for whole numbers). */
      factor: number;
      /** Formatted as "a : b". */
      text: string;
    }
  | { ok: false; error: string };

export type SolveProportionResult =
  | {
      ok: true;
      /** Missing fourth term: D = B × C ÷ A, rounded to at most 4 decimals. */
      d: number;
      /** Formatted as "A : B = C : D". */
      text: string;
    }
  | { ok: false; error: string };

export type SplitRatioResult =
  | {
      ok: true;
      /** First share, rounded to the nearest paisa. */
      partA: number;
      /** Second share: the total minus partA, so both always add up to the total. */
      partB: number;
      /** a + b (number of shares). */
      ratioTotal: number;
      /** Value of one share: total ÷ (a + b). */
      share: number;
    }
  | { ok: false; error: string };

const ratioFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 4, useGrouping: false });

function formatRatioNumber(value: number): string {
  return ratioFormatter.format(Object.is(value, -0) ? 0 : value);
}

/** Round half away from zero to a fixed number of decimals, ignoring binary floating-point noise. */
function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  if (!Number.isFinite(value) || Math.abs(value) * factor > Number.MAX_SAFE_INTEGER) return value;
  const rounded = (Math.sign(value) * Math.round((Math.abs(value) + Number.EPSILON) * factor)) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function roundToPaise(value: number): number {
  return roundTo(value, 2);
}

/** Greatest common divisor of two whole numbers (always non-negative; gcd(0, n) = n). */
export function greatestCommonDivisor(x: number, y: number): number {
  let a = Math.abs(Math.round(x));
  let b = Math.abs(Math.round(y));
  while (b !== 0) {
    const remainder = a % b;
    a = b;
    b = remainder;
  }
  return a;
}

/** Number of digits after the decimal point in a number's plain string form, including exponent notation. */
function decimalPlaces(value: number): number {
  const text = String(value).toLowerCase();
  const [mantissa, exponentText] = text.split('e');
  const exponent = exponentText ? Number(exponentText) : 0;
  const dot = mantissa.indexOf('.');
  const fractionDigits = dot === -1 ? 0 : mantissa.length - dot - 1;
  return Math.max(0, fractionDigits - exponent);
}

/** Scale both terms up to whole numbers, using the fewest powers of ten that keep them exact. */
function scaleToIntegers(a: number, b: number): { ai: number; bi: number; factor: number } {
  let decimals = Math.min(MAX_DECIMALS, Math.max(decimalPlaces(a), decimalPlaces(b)));
  while (decimals > 0 && Math.max(Math.abs(a), Math.abs(b)) * 10 ** decimals > Number.MAX_SAFE_INTEGER) {
    decimals -= 1;
  }
  const factor = 10 ** decimals;
  return { ai: Math.round(a * factor), bi: Math.round(b * factor), factor };
}

/**
 * Reduce A : B to its lowest whole-number terms.
 *
 *   simplifyRatio(16, 24)      → { ok: true, a: 2, b: 3, gcd: 8, factor: 1, text: '2 : 3' }
 *   simplifyRatio(1.5, 2.25)   → { ok: true, a: 2, b: 3, gcd: 75, factor: 100, text: '2 : 3' }
 *   simplifyRatio(0, 5)        → { ok: true, a: 0, b: 1, gcd: 5, factor: 1, text: '0 : 1' }
 *
 * Terms must be non-negative and B must not be zero.
 */
export function simplifyRatio(a: number, b: number): SimplifyRatioResult {
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    return { ok: false, error: 'Enter valid numbers for both sides of the ratio.' };
  }
  if (a < 0 || b < 0) {
    return { ok: false, error: 'Ratio terms cannot be negative.' };
  }
  if (b === 0) {
    return { ok: false, error: 'The second term (B) cannot be 0 — a ratio needs a non-zero second side.' };
  }

  const { ai, bi, factor } = scaleToIntegers(a, b);
  const gcd = greatestCommonDivisor(ai, bi);
  const reducedA = ai / gcd;
  const reducedB = bi / gcd;

  return {
    ok: true,
    a: reducedA,
    b: reducedB,
    gcd,
    factor,
    text: `${reducedA} : ${reducedB}`,
  };
}

/**
 * Complete the proportion A : B = C : D by solving for D.
 *
 *   solveProportion(3, 4, 9)   → { ok: true, d: 12, text: '3 : 4 = 9 : 12' }
 *   solveProportion(3, 4, 5)   → { ok: true, d: 6.6667, text: '3 : 4 = 5 : 6.6667' }
 *
 * A and B must be greater than zero (D = B × C ÷ A, and A : B needs B ≠ 0);
 * C may be zero. Terms must be non-negative.
 */
export function solveProportion(a: number, b: number, c: number): SolveProportionResult {
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c)) {
    return { ok: false, error: 'Enter valid numbers for A, B and C.' };
  }
  if (a < 0 || b < 0 || c < 0) {
    return { ok: false, error: 'Proportion terms cannot be negative.' };
  }
  if (a === 0) {
    return { ok: false, error: 'A cannot be 0 because D is found by dividing by A (D = B × C ÷ A).' };
  }
  if (b === 0) {
    return { ok: false, error: 'B cannot be 0 — the ratio A : B needs a non-zero second term.' };
  }

  const d = roundTo((b * c) / a, 4);
  return {
    ok: true,
    d,
    text: `${formatRatioNumber(a)} : ${formatRatioNumber(b)} = ${formatRatioNumber(c)} : ${formatRatioNumber(d)}`,
  };
}

/**
 * Split a total into two parts proportional to A : B.
 *
 *   splitByRatio(1200, 2, 3)   → { ok: true, partA: 480, partB: 720, ratioTotal: 5, share: 240 }
 *   splitByRatio(100, 1, 2)    → { ok: true, partA: 33.33, partB: 66.67, ratioTotal: 3, share: 33.3333… }
 *
 * The total is taken to the nearest paisa; part A is rounded to paise and part B
 * absorbs the remainder, so partA + partB always equals the (rounded) total.
 * The total must be non-negative, A must be greater than zero, B must be zero or
 * more, and the ratio as a whole cannot be 0 : 0.
 */
export function splitByRatio(total: number, a: number, b: number): SplitRatioResult {
  if (!Number.isFinite(total) || !Number.isFinite(a) || !Number.isFinite(b)) {
    return { ok: false, error: 'Enter valid numbers for the total and both ratio terms.' };
  }
  if (total < 0) {
    return { ok: false, error: 'Total amount cannot be negative.' };
  }
  if (a < 0 || b < 0) {
    return { ok: false, error: 'Ratio terms cannot be negative.' };
  }
  if (a === 0) {
    return { ok: false, error: 'The first term (A) cannot be 0 when splitting a total.' };
  }
  const ratioTotal = roundTo(a + b, 10);
  if (ratioTotal === 0) {
    return { ok: false, error: 'The ratio A : B cannot be 0 : 0 — the shares must add up to more than zero.' };
  }

  const roundedTotal = roundToPaise(total);
  const partA = roundToPaise((roundedTotal * a) / ratioTotal);
  const partB = roundToPaise(roundedTotal - partA);

  return { ok: true, partA, partB, ratioTotal, share: roundedTotal / ratioTotal };
}
