/**
 * Pure speed conversion logic — no React, no DOM, no side effects.
 *
 * The metre per second (m/s) is the base unit. Every unit stores how many
 * metres per second one of it represents, so converting is simply
 * `value × from.factor ÷ to.factor`.
 *
 * Exact factors: 1 km/h = 1000/3600 m/s, 1 mph = 0.44704 m/s,
 * 1 knot = 1852/3600 m/s (one nautical mile per hour), 1 ft/s = 0.3048 m/s.
 * Mach has no fixed value: the speed of sound changes with air temperature and
 * altitude, so this module uses the standard sea-level value of about
 * 340.29 m/s (15 °C) and labels every Mach result as an approximation.
 */

export type SpeedUnit = 'mps' | 'kmh' | 'mph' | 'kn' | 'fps' | 'mach';

export interface SpeedUnitDef {
  id: SpeedUnit;
  label: string;
  symbol: string;
  /** Heading used for the selector optgroups and the reference table. */
  group: string;
  /** Number of metres per second in one of this unit. */
  factor: number;
  /** Optional caveat shown beneath the unit selectors. */
  note?: string;
}

export interface SpeedConversionRow {
  unit: SpeedUnit;
  label: string;
  symbol: string;
  group: string;
  note?: string;
  /** Full-precision converted value in this unit. */
  value: number;
  /** Display-ready string produced by formatSpeed. */
  formatted: string;
}

export const SPEED_BASE_UNIT: SpeedUnit = 'mps';

/** Standard sea-level speed of sound used for Mach, in metres per second. */
export const MACH_SEA_LEVEL_MPS = 340.29;

export const MACH_NOTE =
  'Approximate: assumes the speed of sound at sea level (15 °C), about 340.29 m/s. Real Mach speed falls in colder air and rises in warmer air.';

export const SPEED_UNITS: readonly SpeedUnitDef[] = [
  { id: 'mps', label: 'Metres per second', symbol: 'm/s', group: 'Metric', factor: 1 },
  { id: 'kmh', label: 'Kilometres per hour', symbol: 'km/h', group: 'Metric', factor: 1000 / 3600 },
  { id: 'mph', label: 'Miles per hour', symbol: 'mph', group: 'US & Imperial', factor: 0.44704 },
  { id: 'kn', label: 'Knots', symbol: 'kn', group: 'Nautical', factor: 1852 / 3600 },
  { id: 'fps', label: 'Feet per second', symbol: 'ft/s', group: 'US & Imperial', factor: 0.3048 },
  { id: 'mach', label: 'Mach (approximate)', symbol: 'Ma', group: 'Aerospace', factor: MACH_SEA_LEVEL_MPS, note: MACH_NOTE },
];

const UNITS_BY_ID: ReadonlyMap<string, SpeedUnitDef> = new Map(SPEED_UNITS.map((unit) => [unit.id, unit]));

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
 * Format a converted speed for display: up to 8 significant digits by default,
 * thousands separators for everyday magnitudes, scientific notation for very
 * large or very tiny values, and "—" for anything that is not a finite number.
 */
export function formatSpeed(value: number, significantDigits = 8): string {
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
export function getSpeedUnit(id: string): SpeedUnitDef | undefined {
  return UNITS_BY_ID.get(id);
}

/** Runtime guard for ids coming from the DOM. */
export function isSpeedUnit(id: string): id is SpeedUnit {
  return UNITS_BY_ID.has(id);
}

/**
 * Convert `value` from one speed unit to another.
 * Returns null for non-finite values, unknown units or results that overflow.
 */
export function convertSpeed(value: number, from: string, to: string): number | null {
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
 * Convert `value` into every supported speed unit, in display order.
 * Returns null for non-finite input, unknown units, or when any result overflows.
 */
export function convertSpeedAll(value: number, from: string): SpeedConversionRow[] | null {
  if (!Number.isFinite(value)) return null;
  const source = UNITS_BY_ID.get(from);
  if (!source) return null;
  const baseValue = value * source.factor;
  if (!Number.isFinite(baseValue)) return null;

  const rows: SpeedConversionRow[] = [];
  for (const unit of SPEED_UNITS) {
    const converted = baseValue / unit.factor;
    if (!Number.isFinite(converted)) return null;
    const row: SpeedConversionRow = {
      unit: unit.id,
      label: unit.label,
      symbol: unit.symbol,
      group: unit.group,
      value: tidyZero(converted),
      formatted: formatSpeed(converted),
    };
    if (unit.note) row.note = unit.note;
    rows.push(row);
  }
  return rows;
}
