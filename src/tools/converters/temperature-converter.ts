/**
 * Pure temperature conversion logic for the Temperature Converter.
 * No React, no DOM — safe to import from tests and UI alike.
 *
 * Unlike length or weight, temperature scales are affine: their zero points
 * differ as well as their degree sizes. Every conversion therefore routes
 * through Celsius:
 *   °F = °C × 9/5 + 32
 *   K  = °C + 273.15
 *   °R = (°C + 273.15) × 9/5
 *
 * Absolute zero is −273.15 °C = −459.67 °F = 0 K = 0 °R. Values colder than
 * that are flagged in the result (belowAbsoluteZero) and carry a gentle
 * warning in the UI; the arithmetic is still evaluated so the flag can be
 * explained with real numbers.
 */

export type TemperatureUnitId = 'c' | 'f' | 'k' | 'r';

export interface TemperatureUnit {
  id: TemperatureUnitId;
  /** Scale name shown in dropdowns and tables. */
  name: string;
  symbol: string;
}

export const TEMPERATURE_UNITS: readonly TemperatureUnit[] = [
  { id: 'c', name: 'Celsius', symbol: '°C' },
  { id: 'f', name: 'Fahrenheit', symbol: '°F' },
  { id: 'k', name: 'Kelvin', symbol: 'K' },
  { id: 'r', name: 'Rankine', symbol: '°R' },
];

export const ABSOLUTE_ZERO_C = -273.15;
/** Tolerance in kelvin so exact absolute-zero inputs are not flagged through float drift. */
const ABSOLUTE_ZERO_EPSILON = 1e-9;

export interface TemperatureResult {
  /** Converted value; NaN when the input or unit is invalid. */
  value: number;
  /** The input expressed in Celsius (NaN when invalid). */
  celsius: number;
  /** True when the entered temperature lies below absolute zero (0 K). */
  belowAbsoluteZero: boolean;
}

export interface TemperatureRow {
  unit: TemperatureUnit;
  /** Unrounded converted value (NaN when the input is not a finite number). */
  value: number;
  /** Display-ready value with floating-point noise trimmed, or "—". */
  formatted: string;
  belowAbsoluteZero: boolean;
}

const NUMBER_FORMAT = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 8 });

const FORMULAS: Record<TemperatureUnitId, Record<TemperatureUnitId, string>> = {
  c: {
    c: '°C = °C',
    f: '°F = °C × 9/5 + 32',
    k: 'K = °C + 273.15',
    r: '°R = (°C + 273.15) × 9/5',
  },
  f: {
    c: '°C = (°F − 32) × 5/9',
    f: '°F = °F',
    k: 'K = (°F − 32) × 5/9 + 273.15',
    r: '°R = °F + 459.67',
  },
  k: {
    c: '°C = K − 273.15',
    f: '°F = (K − 273.15) × 9/5 + 32',
    k: 'K = K',
    r: '°R = K × 9/5',
  },
  r: {
    c: '°C = (°R − 491.67) × 5/9',
    f: '°F = °R − 459.67',
    k: 'K = °R × 5/9',
    r: '°R = °R',
  },
};

export function getTemperatureUnit(id: string): TemperatureUnit | undefined {
  return TEMPERATURE_UNITS.find((unit) => unit.id === id);
}

/**
 * Format a temperature for display with up to 8 significant digits.
 * Floating-point noise is trimmed ("98.60000000000001" → "98.6"),
 * negative zero becomes "0", tiny magnitudes below 1e-9 use exponent
 * notation, and non-finite values render as an em dash.
 */
export function formatTemperature(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (value === 0) return '0';
  const magnitude = Math.abs(value);
  if (magnitude < 1e-9 || magnitude >= 1e15) {
    return value.toExponential(7).replace(/\.?0+e/, 'e');
  }
  return NUMBER_FORMAT.format(value);
}

/** Convert any supported scale to Celsius; returns NaN for an unknown unit. */
export function toCelsius(value: number, from: string): number {
  if (!Number.isFinite(value)) return NaN;
  switch (from) {
    case 'c':
      return value;
    case 'f':
      return ((value - 32) * 5) / 9;
    case 'k':
      return value - 273.15;
    case 'r':
      return ((value - 491.67) * 5) / 9;
    default:
      return NaN;
  }
}

/** Convert Celsius to any supported scale; returns NaN for an unknown unit. */
export function fromCelsius(celsius: number, to: string): number {
  if (!Number.isFinite(celsius)) return NaN;
  switch (to) {
    case 'c':
      return celsius;
    case 'f':
      return (celsius * 9) / 5 + 32;
    case 'k':
      return celsius + 273.15;
    case 'r':
      return ((celsius + 273.15) * 9) / 5;
    default:
      return NaN;
  }
}

/**
 * Convert a temperature between Celsius, Fahrenheit, Kelvin and Rankine.
 * Invalid units or non-finite input return { value: NaN, celsius: NaN, belowAbsoluteZero: false }.
 * Values below absolute zero keep their mathematical result but set belowAbsoluteZero.
 */
export function convertTemperature(value: number, from: string, to: string): TemperatureResult {
  const invalid: TemperatureResult = { value: NaN, celsius: NaN, belowAbsoluteZero: false };
  if (!Number.isFinite(value)) return invalid;
  const source = getTemperatureUnit(from);
  const target = getTemperatureUnit(to);
  if (!source || !target) return invalid;

  const celsius = toCelsius(value, source.id);
  if (!Number.isFinite(celsius)) return invalid;
  // Same-scale conversions return the input untouched so there is no round-trip drift.
  const converted = source.id === target.id ? value : fromCelsius(celsius, target.id);
  return {
    value: converted,
    celsius,
    belowAbsoluteZero: celsius < ABSOLUTE_ZERO_C - ABSOLUTE_ZERO_EPSILON,
  };
}

/**
 * Express one temperature on every supported scale, in display order.
 * Returns an empty array when `from` is not a known unit id.
 */
export function convertTemperatureAll(value: number, from: string): TemperatureRow[] {
  const source = getTemperatureUnit(from);
  if (!source) return [];
  return TEMPERATURE_UNITS.map((unit) => {
    const result = convertTemperature(value, source.id, unit.id);
    return {
      unit,
      value: result.value,
      formatted: formatTemperature(result.value),
      belowAbsoluteZero: result.belowAbsoluteZero,
    };
  });
}

/**
 * A readable equation such as "25 °C = 77 °F".
 * Returns an empty string for an unknown unit or non-finite value.
 */
export function temperatureStatement(value: number, from: string, to: string): string {
  const result = convertTemperature(value, from, to);
  if (!Number.isFinite(result.value)) return '';
  const source = getTemperatureUnit(from);
  const target = getTemperatureUnit(to);
  if (!source || !target) return '';
  return `${formatTemperature(value)} ${source.symbol} = ${formatTemperature(result.value)} ${target.symbol}`;
}

/**
 * The affine formula connecting two scales, e.g. "°F = °C × 9/5 + 32".
 * Returns an empty string when either unit id is unknown.
 */
export function temperatureFormula(from: string, to: string): string {
  const source = getTemperatureUnit(from);
  const target = getTemperatureUnit(to);
  if (!source || !target) return '';
  return FORMULAS[source.id][target.id];
}
