/**
 * Pure time conversion logic — no React, no DOM, no side effects.
 *
 * The second (s) is the base unit. Every unit stores how many seconds one of
 * it represents, so converting is simply `value × from.factor ÷ to.factor`.
 *
 * Sub-second units and everything up to weeks use exact SI definitions
 * (1 ms = 0.001 s, 1 day = 86,400 s, 1 week = 604,800 s). Calendar units use
 * the average Gregorian year of 365.2425 days, so one month is exactly one
 * twelfth of that year: 30.436875 days = 2,629,746 s, and one year is
 * 31,556,952 s. A specific calendar month (28–31 days) is not modelled here.
 */

export type TimeUnit =
  | 'ns'
  | 'us'
  | 'ms'
  | 's'
  | 'min'
  | 'h'
  | 'd'
  | 'wk'
  | 'mo'
  | 'yr'
  | 'dec'
  | 'cent';

export interface TimeUnitDef {
  id: TimeUnit;
  label: string;
  symbol: string;
  /** Heading used for the selector optgroups and the reference table. */
  group: string;
  /** Number of seconds in one of this unit. */
  factor: number;
  /** Optional caveat shown beneath the unit selectors. */
  note?: string;
}

export interface TimeConversionRow {
  unit: TimeUnit;
  label: string;
  symbol: string;
  group: string;
  /** Full-precision converted value in this unit. */
  value: number;
  /** Display-ready string produced by formatTime. */
  formatted: string;
}

export const TIME_BASE_UNIT: TimeUnit = 's';

/** Average Gregorian month: 30.436875 days. */
export const SECONDS_PER_MONTH = 2_629_746;
/** Average Gregorian year: 365.2425 days. */
export const SECONDS_PER_YEAR = 31_556_952;
export const SECONDS_PER_DAY = 86_400;

export const CALENDAR_NOTE =
  'Months and years use the average Gregorian calendar: 1 month = 30.436875 days (2,629,746 s) and 1 year = 365.2425 days (31,556,952 s). Real calendar months last 28 to 31 days, so use the date difference calculator for exact dates.';

export const TIME_UNITS: readonly TimeUnitDef[] = [
  { id: 'ns', label: 'Nanoseconds', symbol: 'ns', group: 'Sub-second', factor: 1e-9 },
  { id: 'us', label: 'Microseconds', symbol: 'µs', group: 'Sub-second', factor: 1e-6 },
  { id: 'ms', label: 'Milliseconds', symbol: 'ms', group: 'Sub-second', factor: 1e-3 },
  { id: 's', label: 'Seconds', symbol: 's', group: 'Fixed length', factor: 1 },
  { id: 'min', label: 'Minutes', symbol: 'min', group: 'Fixed length', factor: 60 },
  { id: 'h', label: 'Hours', symbol: 'h', group: 'Fixed length', factor: 3_600 },
  { id: 'd', label: 'Days', symbol: 'd', group: 'Fixed length', factor: SECONDS_PER_DAY },
  { id: 'wk', label: 'Weeks', symbol: 'wk', group: 'Fixed length', factor: 604_800 },
  {
    id: 'mo',
    label: 'Months (average Gregorian)',
    symbol: 'mo',
    group: 'Average Gregorian',
    factor: SECONDS_PER_MONTH,
    note: CALENDAR_NOTE,
  },
  {
    id: 'yr',
    label: 'Years (Gregorian)',
    symbol: 'yr',
    group: 'Average Gregorian',
    factor: SECONDS_PER_YEAR,
    note: CALENDAR_NOTE,
  },
  {
    id: 'dec',
    label: 'Decades',
    symbol: 'dec',
    group: 'Average Gregorian',
    factor: SECONDS_PER_YEAR * 10,
    note: CALENDAR_NOTE,
  },
  {
    id: 'cent',
    label: 'Centuries',
    symbol: 'cent',
    group: 'Average Gregorian',
    factor: SECONDS_PER_YEAR * 100,
    note: CALENDAR_NOTE,
  },
];

const UNITS_BY_ID: ReadonlyMap<string, TimeUnitDef> = new Map(TIME_UNITS.map((unit) => [unit.id, unit]));

const DASH = '—';
const integerFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const significantFormatters = new Map<number, Intl.NumberFormat>();

function significantFormatter(digits: number): Intl.NumberFormat {
  let formatter = significantFormatters.get(digits);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', { maximumSignificantDigits: digits });
    significantFormatters.set(digits, formatter);
  }
  return formatter;
}

/**
 * Format a converted duration for display: up to 8 significant digits by
 * default, thousands separators for everyday magnitudes, scientific notation
 * for very large or very tiny values, and "—" for non-finite numbers.
 */
export function formatTime(value: number, significantDigits = 8): string {
  if (!Number.isFinite(value)) return DASH;
  if (value === 0) return '0'; // also normalises -0
  const digits = Number.isFinite(significantDigits)
    ? Math.min(15, Math.max(1, Math.trunc(significantDigits)))
    : 8;

  if (Number.isSafeInteger(value)) return integerFormatter.format(value);

  const magnitude = Math.abs(value);
  if (magnitude >= 1e15 || magnitude < 1e-6) {
    const [mantissa, exponent] = value.toExponential(digits - 1).split('e');
    return `${mantissa.replace(/\.?0+$/, '')}e${exponent}`;
  }

  return significantFormatter(digits).format(value);
}

/** Normalise -0 to 0 so results never display as "-0". */
function tidyZero(value: number): number {
  return value === 0 ? 0 : value;
}

/** Look up a unit definition by id. Returns undefined for unknown ids. */
export function getTimeUnit(id: string): TimeUnitDef | undefined {
  return UNITS_BY_ID.get(id);
}

/** Runtime guard for ids coming from the DOM. */
export function isTimeUnit(id: string): id is TimeUnit {
  return UNITS_BY_ID.has(id);
}

/**
 * Convert `value` from one time unit to another.
 * Returns null for non-finite values, unknown units or results that overflow.
 */
export function convertTime(value: number, from: string, to: string): number | null {
  if (!Number.isFinite(value)) return null;
  const source = UNITS_BY_ID.get(from);
  const target = UNITS_BY_ID.get(to);
  if (!source || !target) return null;
  // Identical units pass through untouched, avoiding floating noise.
  if (source === target) return tidyZero(value);
  const converted = (value * source.factor) / target.factor;
  return Number.isFinite(converted) ? tidyZero(converted) : null;
}

/**
 * Convert `value` into every supported time unit, in display order.
 * Returns null for non-finite input, unknown units, or when any result overflows.
 */
export function convertTimeAll(value: number, from: string): TimeConversionRow[] | null {
  if (!Number.isFinite(value)) return null;
  const source = UNITS_BY_ID.get(from);
  if (!source) return null;
  const baseValue = value * source.factor;
  if (!Number.isFinite(baseValue)) return null;

  const rows: TimeConversionRow[] = [];
  for (const unit of TIME_UNITS) {
    const converted = baseValue / unit.factor;
    if (!Number.isFinite(converted)) return null;
    rows.push({
      unit: unit.id,
      label: unit.label,
      symbol: unit.symbol,
      group: unit.group,
      value: tidyZero(converted),
      formatted: formatTime(converted),
    });
  }
  return rows;
}
