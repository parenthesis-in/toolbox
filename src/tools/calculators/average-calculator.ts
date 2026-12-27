/**
 * Pure list statistics for the Average Calculator: parse a pasted list of
 * numbers and work out mean, median, mode, sum, count, min, max and range.
 * No React, no DOM.
 *
 * Conventions
 * -----------
 * - Commas, semicolons, spaces, tabs and line breaks all separate values.
 * - Values must be plain numbers ("12", "-3.5", ".5", "1e3"); a Unicode minus
 *   sign (−) is accepted. Currency symbols, percent signs and thousands
 *   separators are not, so "1,200" is read as two values, 1 and 200.
 * - The mode is every value tied for the highest frequency, sorted ascending.
 *   It is an empty array when no value repeats (the UI shows "None").
 */

export interface ParsedNumberList {
  /** Valid finite numbers, in the order they appeared. */
  numbers: number[];
  /** Distinct tokens that could not be read as numbers, in order of first appearance. */
  invalid: string[];
}

export interface AverageResult {
  count: number;
  sum: number;
  /** Arithmetic mean: sum ÷ count. */
  mean: number;
  /** Middle value of the sorted list, or the average of the two middle values for an even count. */
  median: number;
  /** Every value tied for the highest frequency, sorted ascending; empty when no value repeats. */
  mode: number[];
  min: number;
  max: number;
  /** max − min. */
  range: number;
}

const NUMBER_TOKEN = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
const SEPARATORS = /[\s,;]+/;
const UNICODE_MINUS = /\u2212/g;

/** Round half away from zero, stripping binary floating-point noise without touching huge values. */
function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  if (!Number.isFinite(value) || Math.abs(value) * factor > Number.MAX_SAFE_INTEGER) return value;
  const rounded = (Math.sign(value) * Math.round((Math.abs(value) + Number.EPSILON) * factor)) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Split free-form text into valid numbers and the tokens that are not numbers.
 *
 *   parseNumberList('12, 15, 18, 22')        → { numbers: [12, 15, 18, 22], invalid: [] }
 *   parseNumberList('12 abc 15 12%')         → { numbers: [12, 15], invalid: ['abc', '12%'] }
 */
export function parseNumberList(text: string): ParsedNumberList {
  const numbers: number[] = [];
  const invalid: string[] = [];
  const seenInvalid = new Set<string>();

  for (const token of text.split(SEPARATORS)) {
    if (!token) continue;
    const candidate = token.replace(UNICODE_MINUS, '-');
    if (NUMBER_TOKEN.test(candidate)) {
      const value = Number(candidate);
      if (Number.isFinite(value)) {
        numbers.push(Object.is(value, -0) ? 0 : value);
        continue;
      }
    }
    if (!seenInvalid.has(token)) {
      seenInvalid.add(token);
      invalid.push(token);
    }
  }

  return { numbers, invalid };
}

/**
 * Summarise a list of numbers.
 *
 *   calculateAverages([12, 15, 18, 22])
 *     → { count: 4, sum: 67, mean: 16.75, median: 16.5, mode: [],
 *         min: 12, max: 22, range: 10 }
 *
 * Returns null for an empty list or when any entry is not a finite number.
 * Sums use Kahan compensation and results are cleaned to 10 decimal places.
 */
export function calculateAverages(numbers: number[]): AverageResult | null {
  if (numbers.length === 0) return null;
  if (numbers.some((value) => !Number.isFinite(value))) return null;

  // Kahan summation keeps the total accurate for long lists and decimal values.
  let total = 0;
  let compensation = 0;
  for (const value of numbers) {
    const adjusted = value - compensation;
    const next = total + adjusted;
    compensation = next - total - adjusted;
    total = next;
  }
  const sum = roundTo(total, 10);

  const sorted = [...numbers].sort((x, y) => x - y);
  const count = sorted.length;
  const middle = Math.floor(count / 2);
  const median =
    count % 2 === 1 ? sorted[middle] : roundTo((sorted[middle - 1] + sorted[middle]) / 2, 10);

  const frequencies = new Map<number, number>();
  for (const value of numbers) {
    frequencies.set(value, (frequencies.get(value) ?? 0) + 1);
  }
  let highest = 1;
  for (const frequency of frequencies.values()) {
    if (frequency > highest) highest = frequency;
  }
  const mode =
    highest > 1
      ? [...frequencies.entries()]
          .filter(([, frequency]) => frequency === highest)
          .map(([value]) => (Object.is(value, -0) ? 0 : value))
          .sort((x, y) => x - y)
      : [];

  const min = sorted[0];
  const max = sorted[count - 1];

  return {
    count,
    sum,
    mean: roundTo(sum / count, 10),
    median,
    mode,
    min,
    max,
    range: roundTo(max - min, 10),
  };
}
