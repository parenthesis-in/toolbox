/**
 * Pure power conversion logic for the Power Converter.
 * No React, no DOM — safe to import from tests and UI alike.
 *
 * The watt (W), one joule per second, is the SI derived unit of power and the
 * base for every factor below. Factors follow NIST SP 811 (Guide for the Use
 * of the SI), the BIPM SI Brochure (9th ed.) and exact customary definitions:
 *
 *   1 kW        = 1,000 W                              (exact)
 *   1 mechanical horsepower (hp) = 550 ft·lbf/s
 *               = 550 × 1.3558179483314004 W = 745.6998715822702 W (exact)
 *   1 metric horsepower (PS) = 75 kgf·m/s = 75 × 9.80665 W = 735.49875 W (exact)
 *   1 BTU/h     = 1,055.05585262 J / 3,600 s = 0.2930710701722222 W (exact, IT BTU)
 *   1 ft·lbf/s  = 1.3558179483314004 W                 (exact)
 *   1 cal/s     = 4.184 W                              (thermochemical calorie, exact)
 *   1 refrigeration ton (RT) = 12,000 BTU/h = 3,516.852842066667 W (exact)
 *
 * Three different "horsepower" values circulate, so the two listed here are
 * labelled in full: mechanical (imperial) horsepower and metric horsepower
 * (Pferdestärke). An imperial hp is about 1.4% larger than a metric PS.
 */

export type PowerUnitId = 'w' | 'kw' | 'mw' | 'gw' | 'hp' | 'ps' | 'btuh' | 'ftlbs' | 'cals' | 'tr';

export interface PowerUnit {
  id: PowerUnitId;
  /** Display name in the unit selector and reference table. */
  label: string;
  symbol: string;
  /** Heading used for the selector optgroups. */
  group: string;
  /** Exact number of watts in one of this unit. */
  factor: number;
  /** Optional caveat shown beneath the unit selectors. */
  note?: string;
}

export interface PowerConversionRow {
  unit: PowerUnit;
  /** Unrounded converted value (NaN when the input is not a finite number). */
  value: number;
  /** Display-ready value produced by formatPower, or "—". */
  formatted: string;
}

export const POWER_BASE_UNIT: PowerUnitId = 'w';
export const POWER_BASE_SYMBOL = 'W';
export const POWER_BASE_NAME = 'watts';

/** Exact watt value of one mechanical (imperial) horsepower. */
export const MECHANICAL_HP_WATTS = 745.6998715822702;
/** Exact watt value of one metric horsepower (Pferdestärke). */
export const METRIC_HP_WATTS = 735.49875;
/** Exact watt value of one International Table BTU per hour. */
export const BTU_PER_HOUR_WATTS = 1055.05585262 / 3600;
/** Exact watt value of one refrigeration ton (12,000 BTU IT per hour). */
export const REFRIGERATION_TON_WATTS = (12000 * 1055.05585262) / 3600;

export const MECHANICAL_HP_NOTE =
  'Mechanical (imperial) horsepower: 550 foot-pounds force per second, exactly 745.6998715822702 W. It is used for car engines in the US and UK.';

export const METRIC_HP_NOTE =
  'Metric horsepower (Pferdestärke, PS): 75 kgf·m/s, exactly 735.49875 W. It is about 1.4% smaller than mechanical horsepower and appears on European car badges.';

export const BTUH_NOTE =
  'International Table BTU per hour: 1,055.05585262 J ÷ 3,600 s = 0.29307107017222 W. Air-conditioner capacities are often quoted in BTU/h.';

export const REFRIGERATION_TON_NOTE =
  'One refrigeration ton is defined as 12,000 BTU (IT) per hour, exactly 3,516.8528420667 W — not a tonne of mass.';

export const POWER_UNITS: readonly PowerUnit[] = [
  { id: 'w', label: 'Watt', symbol: 'W', group: 'Metric', factor: 1 },
  { id: 'kw', label: 'Kilowatt', symbol: 'kW', group: 'Metric', factor: 1e3 },
  { id: 'mw', label: 'Megawatt', symbol: 'MW', group: 'Metric', factor: 1e6 },
  { id: 'gw', label: 'Gigawatt', symbol: 'GW', group: 'Metric', factor: 1e9 },
  {
    id: 'hp',
    label: 'Mechanical horsepower',
    symbol: 'hp',
    group: 'Horsepower',
    factor: MECHANICAL_HP_WATTS,
    note: MECHANICAL_HP_NOTE,
  },
  {
    id: 'ps',
    label: 'Metric horsepower',
    symbol: 'PS',
    group: 'Horsepower',
    factor: METRIC_HP_WATTS,
    note: METRIC_HP_NOTE,
  },
  {
    id: 'btuh',
    label: 'BTU per hour',
    symbol: 'BTU/h',
    group: 'Thermal & mechanical',
    factor: BTU_PER_HOUR_WATTS,
    note: BTUH_NOTE,
  },
  {
    id: 'ftlbs',
    label: 'Foot-pound per second',
    symbol: 'ft·lbf/s',
    group: 'Thermal & mechanical',
    factor: 1.3558179483314004,
  },
  {
    id: 'cals',
    label: 'Calorie per second',
    symbol: 'cal/s',
    group: 'Thermal & mechanical',
    factor: 4.184,
  },
  {
    id: 'tr',
    label: 'Refrigeration ton',
    symbol: 'RT',
    group: 'Thermal & mechanical',
    factor: REFRIGERATION_TON_WATTS,
    note: REFRIGERATION_TON_NOTE,
  },
];

const UNITS_BY_ID: ReadonlyMap<string, PowerUnit> = new Map(POWER_UNITS.map((unit) => [unit.id, unit]));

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

/** Look up a power unit by id. Returns undefined for unknown ids. */
export function getPowerUnit(id: string): PowerUnit | undefined {
  return UNITS_BY_ID.get(id);
}

/**
 * Format a power value for display: up to 8 significant digits by default,
 * thousands separators for everyday magnitudes, compact exponent notation
 * below 1e-9 or from 1e15 upwards, and "—" for anything non-finite so the UI
 * never prints NaN.
 */
export function formatPower(value: number, significantDigits = 8): string {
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
 * Convert `value` from one power unit to another through watts.
 * Returns NaN for non-finite input, unknown unit ids or results that overflow.
 */
export function convertPower(value: number, from: string, to: string): number {
  if (!Number.isFinite(value)) return NaN;
  const source = getPowerUnit(from);
  const target = getPowerUnit(to);
  if (!source || !target) return NaN;
  // Identical units pass through untouched, avoiding floating-point noise.
  if (source === target) return value === 0 ? 0 : value;
  const converted = (value * source.factor) / target.factor;
  if (!Number.isFinite(converted)) return NaN;
  return converted === 0 ? 0 : converted;
}

/**
 * Convert `value` into every supported power unit, in display order.
 * Returns an empty array for an unknown source unit; rows carry "—" when the
 * value is not finite or a particular conversion overflows.
 */
export function convertPowerAll(value: number, from: string): PowerConversionRow[] {
  const source = getPowerUnit(from);
  if (!source) return [];
  return POWER_UNITS.map((unit) => {
    const converted = convertPower(value, source.id, unit.id);
    return { unit, value: converted, formatted: formatPower(converted) };
  });
}

/**
 * A readable equation such as "1 kW = 1.3410221 hp".
 * Returns an empty string for an unknown unit or non-finite input/result.
 */
export function powerStatement(value: number, from: string, to: string): string {
  const source = getPowerUnit(from);
  const target = getPowerUnit(to);
  if (!source || !target || !Number.isFinite(value)) return '';
  const result = convertPower(value, source.id, target.id);
  if (!Number.isFinite(result)) return '';
  return `${formatPower(value)} ${source.symbol} = ${formatPower(result)} ${target.symbol}`;
}

/** The fixed unit relationship, e.g. "1 kW = 1.3410221 hp". */
export function powerRelation(from: string, to: string): string {
  return powerStatement(1, from, to);
}
