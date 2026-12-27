/**
 * Pure length conversion logic for the Length Converter.
 * No React, no DOM — safe to import from tests and UI alike.
 *
 * Every unit is defined by an exact number of metres, so conversions follow
 * the international yard-and-pound agreement: 1 in = 2.54 cm, 1 ft = 0.3048 m,
 * 1 yd = 0.9144 m, 1 mile = 1609.344 m and 1 nautical mile = 1852 m.
 */

export type LengthUnitId = 'mm' | 'cm' | 'm' | 'km' | 'in' | 'ft' | 'yd' | 'mi' | 'nmi';

export interface LengthUnit {
  id: LengthUnitId;
  /** Singular lowercase name used in sentences ("1 kilometre"). */
  label: string;
  /** Plural name used for values other than 1 ("5 kilometres"). */
  plural: string;
  symbol: string;
  system: 'metric' | 'imperial' | 'nautical';
  /** Exact length of one unit in metres. */
  factor: number;
}

export const LENGTH_UNITS: readonly LengthUnit[] = [
  { id: 'mm', label: 'millimetre', plural: 'millimetres', symbol: 'mm', system: 'metric', factor: 0.001 },
  { id: 'cm', label: 'centimetre', plural: 'centimetres', symbol: 'cm', system: 'metric', factor: 0.01 },
  { id: 'm', label: 'metre', plural: 'metres', symbol: 'm', system: 'metric', factor: 1 },
  { id: 'km', label: 'kilometre', plural: 'kilometres', symbol: 'km', system: 'metric', factor: 1000 },
  { id: 'in', label: 'inch', plural: 'inches', symbol: 'in', system: 'imperial', factor: 0.0254 },
  { id: 'ft', label: 'foot', plural: 'feet', symbol: 'ft', system: 'imperial', factor: 0.3048 },
  { id: 'yd', label: 'yard', plural: 'yards', symbol: 'yd', system: 'imperial', factor: 0.9144 },
  { id: 'mi', label: 'mile', plural: 'miles', symbol: 'mi', system: 'imperial', factor: 1609.344 },
  { id: 'nmi', label: 'nautical mile', plural: 'nautical miles', symbol: 'nmi', system: 'nautical', factor: 1852 },
];

export interface LengthConversionRow {
  unit: LengthUnit;
  /** Unrounded converted value (NaN when the input is not a finite number). */
  value: number;
  /** Display-ready value with floating-point noise trimmed, or "—". */
  formatted: string;
}

const NUMBER_FORMAT = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 8 });

export function getLengthUnit(id: string): LengthUnit | undefined {
  return LENGTH_UNITS.find((unit) => unit.id === id);
}

/**
 * Format a converted value for display: up to 8 significant digits, trailing
 * zeros and floating-point noise removed ("0.30000000000000004" → "0.3").
 * Very small (< 1e-9) and very large (>= 1e15) magnitudes use exponent notation.
 * Non-finite values render as an em dash so the UI never shows "NaN".
 */
export function formatLength(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (value === 0) return '0';
  const magnitude = Math.abs(value);
  if (magnitude < 1e-9 || magnitude >= 1e15) {
    return value.toExponential(7).replace(/\.?0+e/, 'e');
  }
  return NUMBER_FORMAT.format(value);
}

/**
 * Convert `value` from one length unit to another.
 * Returns NaN for non-finite input or an unknown unit id.
 */
export function convertLength(value: number, from: string, to: string): number {
  if (!Number.isFinite(value)) return NaN;
  const source = getLengthUnit(from);
  const target = getLengthUnit(to);
  if (!source || !target) return NaN;
  return (value * source.factor) / target.factor;
}

/**
 * Convert `value` into every supported length unit, in display order.
 * Returns an empty array when `from` is not a known unit id.
 */
export function convertLengthAll(value: number, from: string): LengthConversionRow[] {
  const source = getLengthUnit(from);
  if (!source) return [];
  return LENGTH_UNITS.map((unit) => {
    const converted = convertLength(value, source.id, unit.id);
    return { unit, value: converted, formatted: formatLength(converted) };
  });
}

/** Singular or plural unit name to match the number in front of it. */
export function lengthUnitName(unit: LengthUnit, value: number): string {
  return Math.abs(value) === 1 ? unit.label : unit.plural;
}

/**
 * A readable equation such as "5 kilometres = 3.1068559 miles".
 * Returns an empty string for an unknown unit or non-finite value.
 */
export function lengthStatement(value: number, from: string, to: string): string {
  const source = getLengthUnit(from);
  const target = getLengthUnit(to);
  if (!source || !target || !Number.isFinite(value)) return '';
  const result = convertLength(value, source.id, target.id);
  return `${formatLength(value)} ${lengthUnitName(source, value)} = ${formatLength(result)} ${lengthUnitName(target, result)}`;
}

/** The fixed unit relationship, e.g. "1 kilometre = 0.62137119 miles". */
export function lengthRelation(from: string, to: string): string {
  return lengthStatement(1, from, to);
}
