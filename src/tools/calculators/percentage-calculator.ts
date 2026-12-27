/**
 * Pure percentage maths for the Percentage Calculator.
 * No React, no DOM — safe to import from tests, UI and anywhere else.
 */

export type PercentageMode = 'percent-of' | 'what-percent' | 'percent-change';

export type PercentageOutcome =
  | { ok: true; value: number; formula: string }
  | { ok: false; error: string };

const workingFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 });

/** Compact rendering of a number inside a worked formula line (no currency, no percent sign). */
export function formatWorking(value: number): string {
  if (!Number.isFinite(value)) return '—';
  return workingFormatter.format(Object.is(value, -0) ? 0 : value);
}

/**
 * X% of Y — e.g. percentOf(15, 200) === 30.
 * Returns NaN when either argument is not a finite number.
 */
export function percentOf(percent: number, value: number): number {
  if (!Number.isFinite(percent) || !Number.isFinite(value)) return NaN;
  return (percent * value) / 100;
}

/**
 * X is what percent of Y — e.g. whatPercent(50, 200) === 25.
 * Returns null when the whole is zero (division by zero) or either argument is not finite.
 */
export function whatPercent(part: number, whole: number): number | null {
  if (!Number.isFinite(part) || !Number.isFinite(whole) || whole === 0) return null;
  return (part / whole) * 100;
}

/**
 * Percentage change from `from` to `to` — e.g. percentChange(200, 250) === 25.
 * The denominator is the magnitude of the starting value, so moving from −100 to −50
 * is a +50% change. Returns null when the starting value is zero or inputs are not finite.
 */
export function percentChange(from: number, to: number): number | null {
  if (!Number.isFinite(from) || !Number.isFinite(to) || from === 0) return null;
  return ((to - from) / Math.abs(from)) * 100;
}

/**
 * Solve one of the three modes and return the answer plus a human-readable worked line.
 * `x` and `y` mean: (percent, value) in 'percent-of' mode, (part, whole) in 'what-percent'
 * mode, and (from, to) in 'percent-change' mode.
 */
export function solvePercentage(mode: PercentageMode, x: number, y: number): PercentageOutcome {
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return { ok: false, error: 'Enter a valid number in both fields.' };
  }

  if (mode === 'percent-of') {
    const value = percentOf(x, y);
    return {
      ok: true,
      value,
      formula: `${formatWorking(x)}% of ${formatWorking(y)} = ${formatWorking(y)} × ${formatWorking(x)} ÷ 100 = ${formatWorking(value)}`,
    };
  }

  if (mode === 'what-percent') {
    const value = whatPercent(x, y);
    if (value === null) {
      return { ok: false, error: 'Cannot divide by zero: the whole (Y) must not be 0.' };
    }
    return {
      ok: true,
      value,
      formula: `${formatWorking(x)} ÷ ${formatWorking(y)} × 100 = ${formatWorking(value)}%`,
    };
  }

  const value = percentChange(x, y);
  if (value === null) {
    return { ok: false, error: 'Percentage change is undefined when the starting value (X) is 0.' };
  }
  const signed = `${value > 0 ? '+' : ''}${formatWorking(value)}%`;
  const minusTerm = x < 0 ? `(${formatWorking(x)})` : formatWorking(x);
  return {
    ok: true,
    value,
    formula: `(${formatWorking(y)} − ${minusTerm}) ÷ ${formatWorking(Math.abs(x))} × 100 = ${signed}`,
  };
}
