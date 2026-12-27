/**
 * Pure frequency conversion logic for the Frequency Converter.
 * No React, no DOM — safe to import from tests and UI alike.
 *
 * The hertz (Hz), one cycle per second, is the SI derived unit of frequency
 * and the base for every factor below. Factors follow the BIPM SI Brochure
 * (9th ed.) and exact time definitions:
 *
 *   1 kHz   = 1,000 Hz                         (exact)
 *   1 MHz   = 1,000,000 Hz                     (exact)
 *   1 GHz   = 1,000,000,000 Hz                 (exact)
 *   1 THz   = 1,000,000,000,000 Hz             (exact)
 *   1 rpm   = 1 revolution per minute = 1/60 Hz  (a revolution is one cycle)
 *   1 BPM   = 1 beat per minute = 1/60 Hz        (same arithmetic as rpm, but
 *                                                used for heart rate and tempo)
 *   1 rad/s = 1/(2π) Hz ≈ 0.15915494309189535 Hz (angular frequency: f = ω / 2π)
 *
 * rpm and BPM therefore share the factor 1/60 while describing different
 * things — a spinning shaft versus a pulse or musical beat. They stay listed
 * as separate units so results read naturally. Radians per second are not a
 * rotation rate: one full turn is 2π rad/s, so 1 rad/s is only about 0.159 Hz.
 */

export type FrequencyUnitId = 'hz' | 'khz' | 'mhz' | 'ghz' | 'thz' | 'rpm' | 'bpm' | 'rads';

export interface FrequencyUnit {
  id: FrequencyUnitId;
  /** Display name in the unit selector and reference table (includes the symbol). */
  label: string;
  symbol: string;
  /** Heading used for the selector optgroups. */
  group: string;
  /** Exact number of hertz in one of this unit. */
  factor: number;
  /** Optional caveat shown beneath the unit selectors. */
  note?: string;
}

export interface FrequencyConversionRow {
  unit: FrequencyUnit;
  /** Unrounded converted value (NaN when the input is not a finite number). */
  value: number;
  /** Display-ready value produced by formatFrequency, or "—". */
  formatted: string;
}

export const FREQUENCY_BASE_UNIT: FrequencyUnitId = 'hz';
export const FREQUENCY_BASE_SYMBOL = 'Hz';
export const FREQUENCY_BASE_NAME = 'hertz';

/** Exact hertz value of one revolution or beat per minute. */
export const PER_MINUTE_HERTZ = 1 / 60;
/** Exact hertz value of one radian per second. */
export const RADIAN_PER_SECOND_HERTZ = 1 / (2 * Math.PI);

export const RPM_NOTE =
  'Revolutions per minute: 60 rpm equals one revolution per second, or 1 Hz. Convert rotors, shafts, hard drives and engine speeds with this unit.';

export const BPM_NOTE =
  'Beats per minute (BPM, 1/min) counts pulses or beats each minute: 60 BPM is one beat per second, or 1 Hz. It shares its arithmetic with rpm but is used for heart rate and musical tempo.';

export const RADS_NOTE =
  'Angular frequency ω in radians per second becomes ordinary frequency with f = ω ÷ 2π. One full turn is 2π radians, so 1 rad/s is about 0.159155 Hz.';

export const FREQUENCY_UNITS: readonly FrequencyUnit[] = [
  { id: 'hz', label: 'Hertz (Hz)', symbol: 'Hz', group: 'Metric (SI)', factor: 1 },
  { id: 'khz', label: 'Kilohertz (kHz)', symbol: 'kHz', group: 'Metric (SI)', factor: 1e3 },
  { id: 'mhz', label: 'Megahertz (MHz)', symbol: 'MHz', group: 'Metric (SI)', factor: 1e6 },
  { id: 'ghz', label: 'Gigahertz (GHz)', symbol: 'GHz', group: 'Metric (SI)', factor: 1e9 },
  { id: 'thz', label: 'Terahertz (THz)', symbol: 'THz', group: 'Metric (SI)', factor: 1e12 },
  { id: 'rpm', label: 'Revolutions per minute (rpm)', symbol: 'rpm', group: 'Rotational & rate', factor: PER_MINUTE_HERTZ, note: RPM_NOTE },
  {
    id: 'bpm',
    label: 'Beats per minute (BPM, 1/min)',
    symbol: 'BPM',
    group: 'Rotational & rate',
    factor: PER_MINUTE_HERTZ,
    note: BPM_NOTE,
  },
  { id: 'rads', label: 'Radians per second (rad/s)', symbol: 'rad/s', group: 'Angular', factor: RADIAN_PER_SECOND_HERTZ, note: RADS_NOTE },
];

const UNITS_BY_ID: ReadonlyMap<string, FrequencyUnit> = new Map(FREQUENCY_UNITS.map((unit) => [unit.id, unit]));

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

/** Look up a frequency unit by id. Returns undefined for unknown ids. */
export function getFrequencyUnit(id: string): FrequencyUnit | undefined {
  return UNITS_BY_ID.get(id);
}

/**
 * Format a frequency value for display: up to 8 significant digits by default,
 * thousands separators for everyday magnitudes, compact exponent notation
 * below 1e-9 or from 1e15 upwards, and "—" for anything non-finite so the UI
 * never prints NaN.
 */
export function formatFrequency(value: number, significantDigits = 8): string {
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
 * Convert `value` from one frequency unit to another through hertz.
 * Returns NaN for non-finite input, unknown unit ids or results that overflow.
 */
export function convertFrequency(value: number, from: string, to: string): number {
  if (!Number.isFinite(value)) return NaN;
  const source = getFrequencyUnit(from);
  const target = getFrequencyUnit(to);
  if (!source || !target) return NaN;
  // Identical units pass through untouched, avoiding floating-point noise.
  if (source === target) return value === 0 ? 0 : value;
  const converted = (value * source.factor) / target.factor;
  if (!Number.isFinite(converted)) return NaN;
  return converted === 0 ? 0 : converted;
}

/**
 * Convert `value` into every supported frequency unit, in display order.
 * Returns an empty array for an unknown source unit; rows carry "—" when the
 * value is not finite or a particular conversion overflows.
 */
export function convertFrequencyAll(value: number, from: string): FrequencyConversionRow[] {
  const source = getFrequencyUnit(from);
  if (!source) return [];
  return FREQUENCY_UNITS.map((unit) => {
    const converted = convertFrequency(value, source.id, unit.id);
    return { unit, value: converted, formatted: formatFrequency(converted) };
  });
}

/**
 * A readable equation such as "60 Hz = 3,600 rpm".
 * Returns an empty string for an unknown unit or non-finite input/result.
 */
export function frequencyStatement(value: number, from: string, to: string): string {
  const source = getFrequencyUnit(from);
  const target = getFrequencyUnit(to);
  if (!source || !target || !Number.isFinite(value)) return '';
  const result = convertFrequency(value, source.id, target.id);
  if (!Number.isFinite(result)) return '';
  return `${formatFrequency(value)} ${source.symbol} = ${formatFrequency(result)} ${target.symbol}`;
}

/** The fixed unit relationship, e.g. "1 Hz = 60 rpm". */
export function frequencyRelation(from: string, to: string): string {
  return frequencyStatement(1, from, to);
}
