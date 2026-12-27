/**
 * Pure area conversion logic for the Area Converter.
 * No React, no DOM — safe to import from tests and UI alike.
 *
 * The square metre is the base unit. All factors are exact:
 *   - 1 in = 0.0254 m, 1 ft = 0.3048 m, 1 yd = 0.9144 m, 1 mile = 1609.344 m
 *   - 1 in² = 0.00064516 m², 1 ft² = 0.09290304 m², 1 yd² = 0.83612736 m²
 *   - 1 acre = 4840 yd² = 4046.8564224 m²
 *   - 1 mi² = 640 acres = 2589988.110336 m²
 *   - 1 ha = 10,000 m², 1 km² = 1,000,000 m²
 */

export type AreaUnitId = 'mm2' | 'cm2' | 'm2' | 'ha' | 'km2' | 'in2' | 'ft2' | 'yd2' | 'acre' | 'mi2';

export interface AreaUnit {
  id: AreaUnitId;
  /** Singular lowercase name used in sentences ("1 square metre"). */
  label: string;
  /** Plural name used for values other than 1 ("5 square metres"). */
  plural: string;
  symbol: string;
  system: 'metric' | 'imperial' | 'us';
  /** Exact area of one unit in square metres. */
  factor: number;
}

export const AREA_UNITS: readonly AreaUnit[] = [
  { id: 'mm2', label: 'square millimetre', plural: 'square millimetres', symbol: 'mm²', system: 'metric', factor: 0.000001 },
  { id: 'cm2', label: 'square centimetre', plural: 'square centimetres', symbol: 'cm²', system: 'metric', factor: 0.0001 },
  { id: 'm2', label: 'square metre', plural: 'square metres', symbol: 'm²', system: 'metric', factor: 1 },
  { id: 'ha', label: 'hectare', plural: 'hectares', symbol: 'ha', system: 'metric', factor: 10_000 },
  { id: 'km2', label: 'square kilometre', plural: 'square kilometres', symbol: 'km²', system: 'metric', factor: 1_000_000 },
  { id: 'in2', label: 'square inch', plural: 'square inches', symbol: 'in²', system: 'imperial', factor: 0.00064516 },
  { id: 'ft2', label: 'square foot', plural: 'square feet', symbol: 'ft²', system: 'imperial', factor: 0.09290304 },
  { id: 'yd2', label: 'square yard', plural: 'square yards', symbol: 'yd²', system: 'imperial', factor: 0.83612736 },
  { id: 'acre', label: 'acre', plural: 'acres', symbol: 'ac', system: 'us', factor: 4046.8564224 },
  { id: 'mi2', label: 'square mile', plural: 'square miles', symbol: 'mi²', system: 'us', factor: 2_589_988.110336 },
];

export interface AreaConversionRow {
  unit: AreaUnit;
  /** Unrounded converted value (NaN when the input is not a finite number). */
  value: number;
  /** Display-ready value with floating-point noise trimmed, or "—". */
  formatted: string;
}

const NUMBER_FORMAT = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 8 });

export function getAreaUnit(id: string): AreaUnit | undefined {
  return AREA_UNITS.find((unit) => unit.id === id);
}

/**
 * Format a converted area for display with up to 8 significant digits.
 * Tiny magnitudes (below 1e-9) and huge ones (1e15 and above) switch to
 * exponent notation; non-finite values render as an em dash.
 */
export function formatArea(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (value === 0) return '0';
  const magnitude = Math.abs(value);
  if (magnitude < 1e-9 || magnitude >= 1e15) {
    return value.toExponential(7).replace(/\.?0+e/, 'e');
  }
  return NUMBER_FORMAT.format(value);
}

/**
 * Convert `value` from one area unit to another.
 * Returns NaN for non-finite input or an unknown unit id.
 */
export function convertArea(value: number, from: string, to: string): number {
  if (!Number.isFinite(value)) return NaN;
  const source = getAreaUnit(from);
  const target = getAreaUnit(to);
  if (!source || !target) return NaN;
  return (value * source.factor) / target.factor;
}

/**
 * Convert `value` into every supported area unit, in display order.
 * Returns an empty array when `from` is not a known unit id.
 */
export function convertAreaAll(value: number, from: string): AreaConversionRow[] {
  const source = getAreaUnit(from);
  if (!source) return [];
  return AREA_UNITS.map((unit) => {
    const converted = convertArea(value, source.id, unit.id);
    return { unit, value: converted, formatted: formatArea(converted) };
  });
}

/** Singular or plural unit name to match the number in front of it. */
export function areaUnitName(unit: AreaUnit, value: number): string {
  return Math.abs(value) === 1 ? unit.label : unit.plural;
}

/**
 * A readable equation such as "1000 square feet = 92.90304 square metres".
 * Returns an empty string for an unknown unit or non-finite value.
 */
export function areaStatement(value: number, from: string, to: string): string {
  const source = getAreaUnit(from);
  const target = getAreaUnit(to);
  if (!source || !target || !Number.isFinite(value)) return '';
  const result = convertArea(value, source.id, target.id);
  return `${formatArea(value)} ${areaUnitName(source, value)} = ${formatArea(result)} ${areaUnitName(target, result)}`;
}

/** The fixed unit relationship, e.g. "1 hectare = 2.4710538 acres". */
export function areaRelation(from: string, to: string): string {
  return areaStatement(1, from, to);
}
