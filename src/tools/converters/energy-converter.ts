/**
 * Pure energy conversion logic for the Energy Converter.
 * No React, no DOM — safe to import from tests and UI alike.
 *
 * The joule (J), one newton-metre, is the SI derived unit of energy and the
 * base for every factor below. Factors follow NIST SP 811 (Guide for the Use
 * of the SI), the BIPM SI Brochure (9th ed., 2019) and exact customary
 * definitions:
 *
 *   1 cal    = 4.184 J                     (thermochemical calorie, exact)
 *   1 kcal   = 4,184 J                     (1,000 thermochemical calories; the
 *                                            dietary "Calorie" on food labels)
 *   1 Wh     = 3,600 J                     (1 W held for 3,600 s, exact)
 *   1 kWh    = 3,600,000 J                 (exact)
 *   1 MWh    = 3,600,000,000 J             (exact)
 *   1 eV     = 1.602176634e-19 J           (exact by the 2019 SI definition)
 *   1 BTU    = 1,055.05585262 J            (International Table BTU, exact)
 *   1 ft·lbf = 1.3558179483314004 J        (1 lbf × 1 ft = 4.4482216152605 N × 0.3048 m)
 *   1 therm  = 100,000 BTU = 105,505,585.262 J (EC therm, exact; US gas billing
 *                                            uses the slightly smaller US therm
 *                                            of 105,480,400 J instead)
 */

export type EnergyUnitId = 'j' | 'kj' | 'mj' | 'wh' | 'kwh' | 'mwh' | 'cal' | 'kcal' | 'ev' | 'btu' | 'ftlb' | 'therm';

export interface EnergyUnit {
  id: EnergyUnitId;
  /** Display name in the unit selector and reference table. */
  label: string;
  symbol: string;
  /** Heading used for the selector optgroups. */
  group: string;
  /** Exact number of joules in one of this unit. */
  factor: number;
  /** Optional caveat shown beneath the unit selectors. */
  note?: string;
}

export interface EnergyConversionRow {
  unit: EnergyUnit;
  /** Unrounded converted value (NaN when the input is not a finite number). */
  value: number;
  /** Display-ready value produced by formatEnergy, or "—". */
  formatted: string;
}

export const ENERGY_BASE_UNIT: EnergyUnitId = 'j';
export const ENERGY_BASE_SYMBOL = 'J';
export const ENERGY_BASE_NAME = 'joules';

/** Exact joule value of one International Table BTU. */
export const BTU_IT_JOULES = 1055.05585262;
/** Exact joule value of one thermochemical calorie. */
export const CALORIE_JOULES = 4.184;
/** Exact joule value of one electronvolt (2019 SI). */
export const ELECTRONVOLT_JOULES = 1.602176634e-19;
/** Exact joule value of one EC therm (100,000 BTU IT). */
export const THERM_EC_JOULES = 105505585.262;

export const CALORIE_NOTE =
  'Thermochemical calorie: exactly 4.184 J. The dietary Calorie (capital C) printed on food labels is a kilocalorie, 1,000 times larger.';

export const KCAL_NOTE =
  'One kilocalorie equals 1,000 thermochemical calories, or exactly 4,184 J. Nutrition labels and exercise trackers usually mean this unit.';

export const EV_NOTE =
  'Fixed by the 2019 SI definition: 1 eV = 1.602176634 × 10⁻¹⁹ J, the energy gained by one elementary charge across one volt.';

export const BTU_NOTE =
  'International Table (IT) BTU: exactly 1,055.05585262 J. Older thermochemical and 59 °F BTU variants differ by less than 0.1%.';

export const THERM_NOTE =
  'EC therm: exactly 100,000 BTU (IT), or 105,505,585.262 J. US natural-gas billing uses the slightly smaller US therm of 105,480,400 J.';

export const ENERGY_UNITS: readonly EnergyUnit[] = [
  { id: 'j', label: 'Joule', symbol: 'J', group: 'Metric', factor: 1 },
  { id: 'kj', label: 'Kilojoule', symbol: 'kJ', group: 'Metric', factor: 1e3 },
  { id: 'mj', label: 'Megajoule', symbol: 'MJ', group: 'Metric', factor: 1e6 },
  { id: 'wh', label: 'Watt-hour', symbol: 'Wh', group: 'Electrical', factor: 3600 },
  { id: 'kwh', label: 'Kilowatt-hour', symbol: 'kWh', group: 'Electrical', factor: 3.6e6 },
  { id: 'mwh', label: 'Megawatt-hour', symbol: 'MWh', group: 'Electrical', factor: 3.6e9 },
  {
    id: 'cal',
    label: 'Calorie (thermochemical)',
    symbol: 'cal',
    group: 'Calories',
    factor: CALORIE_JOULES,
    note: CALORIE_NOTE,
  },
  { id: 'kcal', label: 'Kilocalorie', symbol: 'kcal', group: 'Calories', factor: 4184, note: KCAL_NOTE },
  { id: 'ev', label: 'Electronvolt', symbol: 'eV', group: 'Atomic & scientific', factor: ELECTRONVOLT_JOULES, note: EV_NOTE },
  { id: 'btu', label: 'British thermal unit (IT)', symbol: 'BTU', group: 'US & Imperial', factor: BTU_IT_JOULES, note: BTU_NOTE },
  {
    id: 'ftlb',
    label: 'Foot-pound',
    symbol: 'ft·lbf',
    group: 'US & Imperial',
    factor: 1.3558179483314004,
  },
  { id: 'therm', label: 'Therm (EC)', symbol: 'therm', group: 'US & Imperial', factor: THERM_EC_JOULES, note: THERM_NOTE },
];

const UNITS_BY_ID: ReadonlyMap<string, EnergyUnit> = new Map(ENERGY_UNITS.map((unit) => [unit.id, unit]));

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

/** Look up an energy unit by id. Returns undefined for unknown ids. */
export function getEnergyUnit(id: string): EnergyUnit | undefined {
  return UNITS_BY_ID.get(id);
}

/**
 * Format an energy value for display: up to 8 significant digits by default,
 * thousands separators for everyday magnitudes, compact exponent notation
 * below 1e-9 or from 1e15 upwards (electronvolts need both ends), and "—" for
 * anything non-finite so the UI never prints NaN.
 */
export function formatEnergy(value: number, significantDigits = 8): string {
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
 * Convert `value` from one energy unit to another through joules.
 * Returns NaN for non-finite input, unknown unit ids or results that overflow.
 */
export function convertEnergy(value: number, from: string, to: string): number {
  if (!Number.isFinite(value)) return NaN;
  const source = getEnergyUnit(from);
  const target = getEnergyUnit(to);
  if (!source || !target) return NaN;
  // Identical units pass through untouched, avoiding floating-point noise.
  if (source === target) return value === 0 ? 0 : value;
  const converted = (value * source.factor) / target.factor;
  if (!Number.isFinite(converted)) return NaN;
  return converted === 0 ? 0 : converted;
}

/**
 * Convert `value` into every supported energy unit, in display order.
 * Returns an empty array for an unknown source unit; rows carry "—" when the
 * value is not finite or a particular conversion overflows.
 */
export function convertEnergyAll(value: number, from: string): EnergyConversionRow[] {
  const source = getEnergyUnit(from);
  if (!source) return [];
  return ENERGY_UNITS.map((unit) => {
    const converted = convertEnergy(value, source.id, unit.id);
    return { unit, value: converted, formatted: formatEnergy(converted) };
  });
}

/**
 * A readable equation such as "1 kWh = 3.6 MJ".
 * Returns an empty string for an unknown unit or non-finite input/result.
 */
export function energyStatement(value: number, from: string, to: string): string {
  const source = getEnergyUnit(from);
  const target = getEnergyUnit(to);
  if (!source || !target || !Number.isFinite(value)) return '';
  const result = convertEnergy(value, source.id, target.id);
  if (!Number.isFinite(result)) return '';
  return `${formatEnergy(value)} ${source.symbol} = ${formatEnergy(result)} ${target.symbol}`;
}

/** The fixed unit relationship, e.g. "1 kWh = 3.6 MJ". */
export function energyRelation(from: string, to: string): string {
  return energyStatement(1, from, to);
}
