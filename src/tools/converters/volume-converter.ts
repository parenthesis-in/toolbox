/**
 * Pure volume conversion logic — no React, no DOM, no side effects.
 *
 * The litre (L) is the base unit. Every unit stores how many litres one of it
 * represents, so converting is simply `value × from.factor ÷ to.factor`.
 *
 * US customary units use the international definitions anchored to the US
 * liquid gallon (231 in³ = 3.785411784 L). The imperial gallon is the UK
 * definition of 4.54609 L. Cubic inches and cubic feet are identical in both
 * systems. All conversion factors below are exact by definition.
 */

export type VolumeUnit =
  | 'ml'
  | 'l'
  | 'cm3'
  | 'm3'
  | 'in3'
  | 'ft3'
  | 'us-tsp'
  | 'us-tbsp'
  | 'us-floz'
  | 'us-cup'
  | 'us-pt'
  | 'us-qt'
  | 'us-gal'
  | 'imp-gal';

export interface VolumeUnitDef {
  id: VolumeUnit;
  label: string;
  symbol: string;
  /** Heading used for the selector optgroups and the reference table. */
  group: string;
  /** Number of litres in one of this unit. */
  factor: number;
}

export interface VolumeConversionRow {
  unit: VolumeUnit;
  label: string;
  symbol: string;
  group: string;
  /** Full-precision converted value in this unit. */
  value: number;
  /** Display-ready string produced by formatVolume. */
  formatted: string;
}

export const VOLUME_BASE_UNIT: VolumeUnit = 'l';

export const VOLUME_UNITS: readonly VolumeUnitDef[] = [
  { id: 'ml', label: 'Millilitres', symbol: 'mL', group: 'Metric', factor: 0.001 },
  { id: 'l', label: 'Litres', symbol: 'L', group: 'Metric', factor: 1 },
  { id: 'cm3', label: 'Cubic centimetres', symbol: 'cm³', group: 'Metric', factor: 0.001 },
  { id: 'm3', label: 'Cubic metres', symbol: 'm³', group: 'Metric', factor: 1000 },
  { id: 'in3', label: 'Cubic inches', symbol: 'in³', group: 'Cubic (US & Imperial)', factor: 0.016387064 },
  { id: 'ft3', label: 'Cubic feet', symbol: 'ft³', group: 'Cubic (US & Imperial)', factor: 28.316846592 },
  {
    id: 'us-tsp',
    label: 'US teaspoons',
    symbol: 'US tsp',
    group: 'US customary',
    factor: 0.00492892159375,
  },
  {
    id: 'us-tbsp',
    label: 'US tablespoons',
    symbol: 'US tbsp',
    group: 'US customary',
    factor: 0.01478676478125,
  },
  {
    id: 'us-floz',
    label: 'US fluid ounces',
    symbol: 'US fl oz',
    group: 'US customary',
    factor: 0.0295735295625,
  },
  { id: 'us-cup', label: 'US cups', symbol: 'US cup', group: 'US customary', factor: 0.2365882365 },
  { id: 'us-pt', label: 'US pints', symbol: 'US pt', group: 'US customary', factor: 0.473176473 },
  { id: 'us-qt', label: 'US quarts', symbol: 'US qt', group: 'US customary', factor: 0.946352946 },
  { id: 'us-gal', label: 'US gallons', symbol: 'US gal', group: 'US customary', factor: 3.785411784 },
  { id: 'imp-gal', label: 'Imperial gallons', symbol: 'Imp gal', group: 'Imperial (UK)', factor: 4.54609 },
];

const UNITS_BY_ID: ReadonlyMap<string, VolumeUnitDef> = new Map(VOLUME_UNITS.map((unit) => [unit.id, unit]));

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
 * Format a converted value for display: up to 8 significant digits by default,
 * thousands separators for everyday magnitudes, scientific notation for very
 * large or very tiny values, and "—" for anything that is not a finite number.
 */
export function formatVolume(value: number, significantDigits = 8): string {
  if (!Number.isFinite(value)) return DASH;
  if (value === 0) return '0'; // also normalises -0
  const digits = Number.isFinite(significantDigits)
    ? Math.min(15, Math.max(1, Math.trunc(significantDigits)))
    : 8;

  // Safe integers are printed exactly so 1 GB → 1,000,000,000 bytes keeps every digit.
  if (Number.isSafeInteger(value)) return integerFormatter.format(value);

  const magnitude = Math.abs(value);
  // Outside the range where fixed notation stays readable, switch to "1.5e-7" style.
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
export function getVolumeUnit(id: string): VolumeUnitDef | undefined {
  return UNITS_BY_ID.get(id);
}

/** Runtime guard for ids coming from the DOM. */
export function isVolumeUnit(id: string): id is VolumeUnit {
  return UNITS_BY_ID.has(id);
}

/**
 * Convert `value` from one volume unit to another.
 * Returns null for non-finite values, unknown units or results that overflow.
 */
export function convertVolume(value: number, from: string, to: string): number | null {
  if (!Number.isFinite(value)) return null;
  const source = UNITS_BY_ID.get(from);
  const target = UNITS_BY_ID.get(to);
  if (!source || !target) return null;
  // Identical units pass through untouched, avoiding noise such as 7.250000000000001.
  if (source === target) return tidyZero(value);
  const converted = (value * source.factor) / target.factor;
  return Number.isFinite(converted) ? tidyZero(converted) : null;
}

/**
 * Convert `value` into every supported volume unit, in display order.
 * Returns null for non-finite input, unknown units, or when any result overflows.
 */
export function convertVolumeAll(value: number, from: string): VolumeConversionRow[] | null {
  if (!Number.isFinite(value)) return null;
  const source = UNITS_BY_ID.get(from);
  if (!source) return null;
  const baseValue = value * source.factor;
  if (!Number.isFinite(baseValue)) return null;

  const rows: VolumeConversionRow[] = [];
  for (const unit of VOLUME_UNITS) {
    const converted = baseValue / unit.factor;
    if (!Number.isFinite(converted)) return null;
    rows.push({
      unit: unit.id,
      label: unit.label,
      symbol: unit.symbol,
      group: unit.group,
      value: tidyZero(converted),
      formatted: formatVolume(converted),
    });
  }
  return rows;
}
