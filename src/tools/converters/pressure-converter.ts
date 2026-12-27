/**
 * Pure pressure conversion logic for the Pressure Converter.
 * No React, no DOM — safe to import from tests and UI alike.
 *
 * The pascal (Pa), one newton per square metre, is the SI derived unit of
 * pressure and the base for every factor below. Factors follow NIST SP 811
 * (Guide for the Use of the SI), the BIPM SI Brochure (9th ed.) and the exact
 * international definitions of the pound-force, inch and standard gravity:
 *
 *   1 bar     = 100,000 Pa                                   (exact)
 *   1 mbar    = 100 Pa                                       (exact)
 *   1 atm     = 101,325 Pa                                   (exact)
 *   1 psi     = 1 lbf / in² = 4.4482216152605 N / 0.00064516 m²
 *             = 6894.757293168361 Pa                         (exact)
 *   1 kgf/cm² = 9.80665 N / 0.0001 m² = 98,066.5 Pa         (exact; the technical
 *               atmosphere, symbol "at", has exactly the same value, so it is
 *               not listed a second time)
 *   1 torr    = 1/760 atm = 101325/760 Pa = 133.32236842105263 Pa (exact)
 *   1 mmHg    = 133.322387415 Pa                            (conventional millimetre
 *               of mercury: 13,595.1 kg/m³ × 9.80665 m/s² × 0.001 m)
 *   1 inHg    = 3386.389 Pa                    (conventional inch of mercury, NIST SP 811)
 *
 * Torr and mmHg are therefore not identical: the conventional millimetre of
 * mercury is larger by about one part in seven million. Both are listed with
 * their own definitions so the tiny difference is never hidden.
 */

export type PressureUnitId =
  | 'pa'
  | 'kpa'
  | 'mpa'
  | 'bar'
  | 'mbar'
  | 'torr'
  | 'mmhg'
  | 'inhg'
  | 'psi'
  | 'atm'
  | 'kgfcm2';

export interface PressureUnit {
  id: PressureUnitId;
  /** Display name in the unit selector and reference table. */
  label: string;
  symbol: string;
  /** Heading used for the selector optgroups. */
  group: string;
  /** Exact number of pascals in one of this unit. */
  factor: number;
  /** Optional caveat shown beneath the unit selectors. */
  note?: string;
}

export interface PressureConversionRow {
  unit: PressureUnit;
  /** Unrounded converted value (NaN when the input is not a finite number). */
  value: number;
  /** Display-ready value produced by formatPressure, or "—". */
  formatted: string;
}

export const PRESSURE_BASE_UNIT: PressureUnitId = 'pa';
export const PRESSURE_BASE_SYMBOL = 'Pa';
export const PRESSURE_BASE_NAME = 'pascals';

/** Exact pascal value of one pound-force per square inch. */
export const PSI_PASCALS = 4.4482216152605 / 0.00064516;

export const TORR_NOTE =
  'A torr is exactly 1/760 of a standard atmosphere (133.32237 Pa). The conventional millimetre of mercury is a separate, very slightly larger unit.';

export const MMHG_NOTE =
  'The conventional millimetre of mercury equals 133.322387415 Pa exactly. It is about one part in seven million larger than a torr, a gap that only matters at high precision.';

export const KGFCM2_NOTE =
  'One kilogram-force per square centimetre is 98,066.5 Pa. This unit is identical to the technical atmosphere (symbol at), so only one entry is listed.';

export const PRESSURE_UNITS: readonly PressureUnit[] = [
  { id: 'pa', label: 'Pascal', symbol: 'Pa', group: 'Metric', factor: 1 },
  { id: 'kpa', label: 'Kilopascal', symbol: 'kPa', group: 'Metric', factor: 1e3 },
  { id: 'mpa', label: 'Megapascal', symbol: 'MPa', group: 'Metric', factor: 1e6 },
  { id: 'bar', label: 'Bar', symbol: 'bar', group: 'Metric', factor: 1e5 },
  { id: 'mbar', label: 'Millibar', symbol: 'mbar', group: 'Metric', factor: 100 },
  { id: 'torr', label: 'Torr', symbol: 'Torr', group: 'Mercury-based', factor: 101325 / 760, note: TORR_NOTE },
  {
    id: 'mmhg',
    label: 'Millimetre of mercury',
    symbol: 'mmHg',
    group: 'Mercury-based',
    factor: 133.322387415,
    note: MMHG_NOTE,
  },
  { id: 'inhg', label: 'Inch of mercury', symbol: 'inHg', group: 'Mercury-based', factor: 3386.389 },
  { id: 'psi', label: 'Pound-force per square inch', symbol: 'psi', group: 'Other common', factor: PSI_PASCALS },
  { id: 'atm', label: 'Standard atmosphere', symbol: 'atm', group: 'Other common', factor: 101325 },
  {
    id: 'kgfcm2',
    label: 'Kilogram-force per square centimetre',
    symbol: 'kgf/cm²',
    group: 'Other common',
    factor: 98066.5,
    note: KGFCM2_NOTE,
  },
];

const UNITS_BY_ID: ReadonlyMap<string, PressureUnit> = new Map(PRESSURE_UNITS.map((unit) => [unit.id, unit]));

const DASH = '—';
const formatters = new Map<number, Intl.NumberFormat>();

function numberFormatter(significantDigits: number): Intl.NumberFormat {
  let formatter = formatters.get(significantDigits);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', { maximumSignificantDigits: significantDigits });
    formatters.set(significantDigits, formatter);
  }
  return formatter;
}

/** Look up a pressure unit by id. Returns undefined for unknown ids. */
export function getPressureUnit(id: string): PressureUnit | undefined {
  return UNITS_BY_ID.get(id);
}

/**
 * Format a pressure value for display: up to 8 significant digits by default,
 * thousands separators for everyday magnitudes, compact exponent notation
 * below 1e-9 or from 1e15 upwards, and "—" for anything non-finite so the UI
 * never prints NaN.
 */
export function formatPressure(value: number, significantDigits = 8): string {
  if (!Number.isFinite(value)) return DASH;
  if (value === 0) return '0'; // also normalises -0
  const digits = Number.isFinite(significantDigits)
    ? Math.min(15, Math.max(1, Math.trunc(significantDigits)))
    : 8;
  const magnitude = Math.abs(value);
  if (magnitude < 1e-9 || magnitude >= 1e15) {
    return value.toExponential(digits - 1).replace(/\.?0+e/, 'e');
  }
  return numberFormatter(digits).format(value);
}

/**
 * Convert `value` from one pressure unit to another through pascals.
 * Returns NaN for non-finite input, unknown unit ids or results that overflow.
 */
export function convertPressure(value: number, from: string, to: string): number {
  if (!Number.isFinite(value)) return NaN;
  const source = getPressureUnit(from);
  const target = getPressureUnit(to);
  if (!source || !target) return NaN;
  // Identical units pass through untouched, avoiding floating-point noise.
  if (source === target) return value === 0 ? 0 : value;
  const converted = (value * source.factor) / target.factor;
  if (!Number.isFinite(converted)) return NaN;
  return converted === 0 ? 0 : converted;
}

/**
 * Convert `value` into every supported pressure unit, in display order.
 * Returns an empty array for an unknown source unit; rows carry "—" when the
 * value is not finite or a particular conversion overflows.
 */
export function convertPressureAll(value: number, from: string): PressureConversionRow[] {
  const source = getPressureUnit(from);
  if (!source) return [];
  return PRESSURE_UNITS.map((unit) => {
    const converted = convertPressure(value, source.id, unit.id);
    return { unit, value: converted, formatted: formatPressure(converted) };
  });
}

/**
 * A readable equation such as "1 bar = 14.503774 psi".
 * Returns an empty string for an unknown unit or non-finite input/result.
 */
export function pressureStatement(value: number, from: string, to: string): string {
  const source = getPressureUnit(from);
  const target = getPressureUnit(to);
  if (!source || !target || !Number.isFinite(value)) return '';
  const result = convertPressure(value, source.id, target.id);
  if (!Number.isFinite(result)) return '';
  return `${formatPressure(value)} ${source.symbol} = ${formatPressure(result)} ${target.symbol}`;
}

/** The fixed unit relationship, e.g. "1 bar = 14.503774 psi". */
export function pressureRelation(from: string, to: string): string {
  return pressureStatement(1, from, to);
}
