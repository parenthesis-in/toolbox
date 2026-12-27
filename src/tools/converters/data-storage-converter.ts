/**
 * Pure digital data storage conversion logic — no React, no DOM, no side effects.
 *
 * The byte (B) is the base unit; 1 byte = 8 bits, so one bit is 0.125 bytes.
 * Every unit stores how many bytes one of it represents, so converting is
 * simply `value × from.factor ÷ to.factor`.
 *
 * Two decimal/binary families are kept deliberately separate:
 *   - Decimal SI:  KB = 1,000 B, MB = 1,000² B, GB = 1,000³ B, TB = 1,000⁴ B, PB = 1,000⁵ B
 *   - Binary IEC:  KiB = 1,024 B, MiB = 1,024² B, GiB = 1,024³ B, TiB = 1,024⁴ B, PiB = 1,024⁵ B
 * Mixing the two (for example treating 1 GB as 1,024 MB) understates or
 * overstates a size by about 2.4% per step, so every label names its family.
 */

export type DataStorageUnit =
  | 'bit'
  | 'byte'
  | 'kb'
  | 'mb'
  | 'gb'
  | 'tb'
  | 'pb'
  | 'kib'
  | 'mib'
  | 'gib'
  | 'tib'
  | 'pib';

export type DataStorageGroup = 'Base units' | 'Decimal (SI)' | 'Binary (IEC)';

export interface DataStorageUnitDef {
  id: DataStorageUnit;
  label: string;
  symbol: string;
  /** Which family the unit belongs to: base, decimal SI (1,000) or binary IEC (1,024). */
  group: DataStorageGroup;
  /** Number of bytes in one of this unit. */
  factor: number;
}

export interface DataStorageConversionRow {
  unit: DataStorageUnit;
  label: string;
  symbol: string;
  group: DataStorageGroup;
  /** Full-precision converted value in this unit. */
  value: number;
  /** Display-ready string produced by formatDataStorage. */
  formatted: string;
}

export const DATA_STORAGE_BASE_UNIT: DataStorageUnit = 'byte';

export const DATA_STORAGE_UNITS: readonly DataStorageUnitDef[] = [
  { id: 'bit', label: 'Bits', symbol: 'b', group: 'Base units', factor: 0.125 },
  { id: 'byte', label: 'Bytes', symbol: 'B', group: 'Base units', factor: 1 },
  { id: 'kb', label: 'Kilobytes (decimal)', symbol: 'KB', group: 'Decimal (SI)', factor: 1e3 },
  { id: 'mb', label: 'Megabytes (decimal)', symbol: 'MB', group: 'Decimal (SI)', factor: 1e6 },
  { id: 'gb', label: 'Gigabytes (decimal)', symbol: 'GB', group: 'Decimal (SI)', factor: 1e9 },
  { id: 'tb', label: 'Terabytes (decimal)', symbol: 'TB', group: 'Decimal (SI)', factor: 1e12 },
  { id: 'pb', label: 'Petabytes (decimal)', symbol: 'PB', group: 'Decimal (SI)', factor: 1e15 },
  { id: 'kib', label: 'Kibibytes (binary)', symbol: 'KiB', group: 'Binary (IEC)', factor: 1024 },
  { id: 'mib', label: 'Mebibytes (binary)', symbol: 'MiB', group: 'Binary (IEC)', factor: 1024 ** 2 },
  { id: 'gib', label: 'Gibibytes (binary)', symbol: 'GiB', group: 'Binary (IEC)', factor: 1024 ** 3 },
  { id: 'tib', label: 'Tebibytes (binary)', symbol: 'TiB', group: 'Binary (IEC)', factor: 1024 ** 4 },
  { id: 'pib', label: 'Pebibytes (binary)', symbol: 'PiB', group: 'Binary (IEC)', factor: 1024 ** 5 },
];

const UNITS_BY_ID: ReadonlyMap<string, DataStorageUnitDef> = new Map(
  DATA_STORAGE_UNITS.map((unit) => [unit.id, unit]),
);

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
 * Format a converted storage size for display: up to 8 significant digits by
 * default, thousands separators for everyday magnitudes, scientific notation
 * for very large or very tiny values, and "—" for non-finite numbers.
 */
export function formatDataStorage(value: number, significantDigits = 8): string {
  if (!Number.isFinite(value)) return DASH;
  if (value === 0) return '0'; // also normalises -0
  const digits = Number.isFinite(significantDigits)
    ? Math.min(15, Math.max(1, Math.trunc(significantDigits)))
    : 8;

  // Safe integers keep every digit: 1 GB → 1,000,000,000 B, 1 PiB → 1,125,899,906,842,624 B.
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
export function getDataStorageUnit(id: string): DataStorageUnitDef | undefined {
  return UNITS_BY_ID.get(id);
}

/** Runtime guard for ids coming from the DOM. */
export function isDataStorageUnit(id: string): id is DataStorageUnit {
  return UNITS_BY_ID.has(id);
}

/**
 * Convert `value` from one data storage unit to another.
 * Returns null for non-finite values, unknown units or results that overflow.
 */
export function convertDataStorage(value: number, from: string, to: string): number | null {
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
 * Convert `value` into every supported data storage unit, in display order.
 * Returns null for non-finite input, unknown units, or when any result overflows.
 */
export function convertDataStorageAll(value: number, from: string): DataStorageConversionRow[] | null {
  if (!Number.isFinite(value)) return null;
  const source = UNITS_BY_ID.get(from);
  if (!source) return null;
  const baseValue = value * source.factor;
  if (!Number.isFinite(baseValue)) return null;

  const rows: DataStorageConversionRow[] = [];
  for (const unit of DATA_STORAGE_UNITS) {
    const converted = baseValue / unit.factor;
    if (!Number.isFinite(converted)) return null;
    rows.push({
      unit: unit.id,
      label: unit.label,
      symbol: unit.symbol,
      group: unit.group,
      value: tidyZero(converted),
      formatted: formatDataStorage(converted),
    });
  }
  return rows;
}
