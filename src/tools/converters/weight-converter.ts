/**
 * Pure weight (mass) conversion logic for the Weight Converter.
 * No React, no DOM — safe to import from tests and UI alike.
 *
 * Grams are the base unit. Metric factors are exact powers of ten; imperial
 * factors follow the international avoirdupois definitions: 1 oz = 28.349523125 g,
 * 1 lb = 453.59237 g, 1 st = 14 lb = 6350.29318 g, 1 US short ton = 2000 lb = 907184.74 g.
 */

export type WeightUnitId = 'mg' | 'g' | 'kg' | 't' | 'oz' | 'lb' | 'st' | 'ton';

export interface WeightUnit {
  id: WeightUnitId;
  /** Singular lowercase name used in sentences ("1 kilogram"). */
  label: string;
  /** Plural name used for values other than 1 ("5 kilograms"). */
  plural: string;
  symbol: string;
  system: 'metric' | 'imperial' | 'us';
  /** Exact mass of one unit in grams. */
  factor: number;
}

export const WEIGHT_UNITS: readonly WeightUnit[] = [
  { id: 'mg', label: 'milligram', plural: 'milligrams', symbol: 'mg', system: 'metric', factor: 0.001 },
  { id: 'g', label: 'gram', plural: 'grams', symbol: 'g', system: 'metric', factor: 1 },
  { id: 'kg', label: 'kilogram', plural: 'kilograms', symbol: 'kg', system: 'metric', factor: 1000 },
  { id: 't', label: 'metric tonne', plural: 'metric tonnes', symbol: 't', system: 'metric', factor: 1_000_000 },
  { id: 'oz', label: 'ounce', plural: 'ounces', symbol: 'oz', system: 'imperial', factor: 28.349523125 },
  { id: 'lb', label: 'pound', plural: 'pounds', symbol: 'lb', system: 'imperial', factor: 453.59237 },
  { id: 'st', label: 'stone', plural: 'stone', symbol: 'st', system: 'imperial', factor: 6350.29318 },
  { id: 'ton', label: 'US short ton', plural: 'US short tons', symbol: 'ton', system: 'us', factor: 907_184.74 },
];

export interface WeightConversionRow {
  unit: WeightUnit;
  /** Unrounded converted value (NaN when the input is not a finite number). */
  value: number;
  /** Display-ready value with floating-point noise trimmed, or "—". */
  formatted: string;
}

const NUMBER_FORMAT = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 8 });

export function getWeightUnit(id: string): WeightUnit | undefined {
  return WEIGHT_UNITS.find((unit) => unit.id === id);
}

/**
 * Format a converted weight for display with up to 8 significant digits.
 * Floating-point noise disappears ("13.999999999999998" → "14"), and
 * non-finite values render as an em dash.
 */
export function formatWeight(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (value === 0) return '0';
  const magnitude = Math.abs(value);
  if (magnitude < 1e-9 || magnitude >= 1e15) {
    return value.toExponential(7).replace(/\.?0+e/, 'e');
  }
  return NUMBER_FORMAT.format(value);
}

/**
 * Convert `value` from one weight unit to another.
 * Returns NaN for non-finite input or an unknown unit id.
 */
export function convertWeight(value: number, from: string, to: string): number {
  if (!Number.isFinite(value)) return NaN;
  const source = getWeightUnit(from);
  const target = getWeightUnit(to);
  if (!source || !target) return NaN;
  return (value * source.factor) / target.factor;
}

/**
 * Convert `value` into every supported weight unit, in display order.
 * Returns an empty array when `from` is not a known unit id.
 */
export function convertWeightAll(value: number, from: string): WeightConversionRow[] {
  const source = getWeightUnit(from);
  if (!source) return [];
  return WEIGHT_UNITS.map((unit) => {
    const converted = convertWeight(value, source.id, unit.id);
    return { unit, value: converted, formatted: formatWeight(converted) };
  });
}

/** Singular or plural unit name to match the number in front of it. */
export function weightUnitName(unit: WeightUnit, value: number): string {
  return Math.abs(value) === 1 ? unit.label : unit.plural;
}

/**
 * A readable equation such as "70 kilograms = 154.32358 pounds".
 * Returns an empty string for an unknown unit or non-finite value.
 */
export function weightStatement(value: number, from: string, to: string): string {
  const source = getWeightUnit(from);
  const target = getWeightUnit(to);
  if (!source || !target || !Number.isFinite(value)) return '';
  const result = convertWeight(value, source.id, target.id);
  return `${formatWeight(value)} ${weightUnitName(source, value)} = ${formatWeight(result)} ${weightUnitName(target, result)}`;
}

/** The fixed unit relationship, e.g. "1 kilogram = 2.2046226 pounds". */
export function weightRelation(from: string, to: string): string {
  return weightStatement(1, from, to);
}
