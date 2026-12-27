/**
 * Pure file-size conversion and transfer-time estimation — no React, no DOM,
 * no side effects.
 *
 * The byte is the base unit and there are eleven units in two families:
 *   - Decimal SI:  B, KB, MB, GB, TB, PB — each step multiplies by 1,000
 *   - Binary IEC:  KiB, MiB, GiB, TiB, PiB — each step multiplies by 1,024
 *
 * Every unit records how many bytes it holds, so a conversion is just
 * `value × from.bytes ÷ to.bytes`. Transfer times use the networking rule of
 * thumb that one byte needs eight bits on the wire:
 *
 *   seconds = bytes × 8 ÷ (megabits per second × 1,000,000)
 *
 * Link speeds are always quoted in decimal megabits (1 Mbps = 1,000,000
 * bits/s), never mebibits, so the divisor is a power of ten.
 */

export type FileSizeUnit =
  | 'b'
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

export type FileSizeSystem = 'Decimal SI' | 'Binary IEC';

export interface FileSizeUnitDef {
  id: FileSizeUnit;
  /** Human name, e.g. "Kilobyte". */
  label: string;
  /** Short symbol shown next to numbers, e.g. "KB". */
  symbol: string;
  /** Which family the unit belongs to. */
  system: FileSizeSystem;
  /** Number of bytes in exactly one of this unit. */
  bytes: number;
  /** Ratio between neighbouring units in the same family: 1,000 or 1,024. */
  step: 1000 | 1024;
}

export interface FileSizeConversionRow {
  unit: FileSizeUnit;
  label: string;
  symbol: string;
  system: FileSizeSystem;
  /** Full-precision converted value. */
  value: number;
  /** Display string produced by formatFileSizeNumber. */
  formatted: string;
}

export interface TransferSpeed {
  id: string;
  /** Short label for the connection, e.g. "1 Gbps". */
  label: string;
  /** Line rate in decimal megabits per second. */
  mbps: number;
  /** Plain-language name of the connection class. */
  connection: string;
}

const DASH = '—';

export const FILE_SIZE_UNITS: readonly FileSizeUnitDef[] = [
  { id: 'b', label: 'Byte', symbol: 'B', system: 'Decimal SI', bytes: 1, step: 1000 },
  { id: 'kb', label: 'Kilobyte', symbol: 'KB', system: 'Decimal SI', bytes: 1e3, step: 1000 },
  { id: 'mb', label: 'Megabyte', symbol: 'MB', system: 'Decimal SI', bytes: 1e6, step: 1000 },
  { id: 'gb', label: 'Gigabyte', symbol: 'GB', system: 'Decimal SI', bytes: 1e9, step: 1000 },
  { id: 'tb', label: 'Terabyte', symbol: 'TB', system: 'Decimal SI', bytes: 1e12, step: 1000 },
  { id: 'pb', label: 'Petabyte', symbol: 'PB', system: 'Decimal SI', bytes: 1e15, step: 1000 },
  { id: 'kib', label: 'Kibibyte', symbol: 'KiB', system: 'Binary IEC', bytes: 1024, step: 1024 },
  { id: 'mib', label: 'Mebibyte', symbol: 'MiB', system: 'Binary IEC', bytes: 1024 ** 2, step: 1024 },
  { id: 'gib', label: 'Gibibyte', symbol: 'GiB', system: 'Binary IEC', bytes: 1024 ** 3, step: 1024 },
  { id: 'tib', label: 'Tebibyte', symbol: 'TiB', system: 'Binary IEC', bytes: 1024 ** 4, step: 1024 },
  { id: 'pib', label: 'Pebibyte', symbol: 'PiB', system: 'Binary IEC', bytes: 1024 ** 5, step: 1024 },
];

/** Common broadband and mobile line rates, slowest first. */
export const TRANSFER_SPEEDS: readonly TransferSpeed[] = [
  { id: '5', label: '5 Mbps', mbps: 5, connection: 'Slow mobile or old DSL' },
  { id: '25', label: '25 Mbps', mbps: 25, connection: 'Basic fibre or 4G' },
  { id: '50', label: '50 Mbps', mbps: 50, connection: 'Typical home broadband' },
  { id: '100', label: '100 Mbps', mbps: 100, connection: 'Fast cable or fibre' },
  { id: '500', label: '500 Mbps', mbps: 500, connection: 'Gigabit-class fibre' },
  { id: '1000', label: '1 Gbps', mbps: 1000, connection: 'Full gigabit fibre' },
];

const UNITS_BY_ID: ReadonlyMap<string, FileSizeUnitDef> = new Map(
  FILE_SIZE_UNITS.map((unit) => [unit.id, unit]),
);

const wholeNumberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const eightDigitFormat = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 8 });

/** Look up a unit definition by id. Returns undefined for unknown ids. */
export function getFileSizeUnit(id: string): FileSizeUnitDef | undefined {
  return UNITS_BY_ID.get(id);
}

/** Runtime guard for unit ids read from the DOM. */
export function isFileSizeUnit(id: string): id is FileSizeUnit {
  return UNITS_BY_ID.has(id);
}

/** Normalise -0 to 0 so results never display as "-0". */
function withoutNegativeZero(value: number): number {
  return value === 0 ? 0 : value;
}

/**
 * Format a file-size number for display: up to eight significant digits,
 * thousands separators for everyday magnitudes, exponent notation for values
 * at or beyond 1e15 or below 1e-6, and "—" for anything non-finite.
 */
export function formatFileSizeNumber(value: number): string {
  if (!Number.isFinite(value)) return DASH;
  if (value === 0) return '0';
  // Whole numbers that fit exactly in a double keep every digit: 1 PB is
  // 1,000,000,000,000,000 bytes and 1 PiB is 1,125,899,906,842,624 bytes.
  if (Number.isSafeInteger(value)) return wholeNumberFormat.format(value);
  const magnitude = Math.abs(value);
  if (magnitude >= 1e15 || magnitude < 1e-6) {
    const [mantissa, exponent] = value.toExponential(7).split('e');
    return `${mantissa.replace(/\.?0+$/, '')}e${exponent}`;
  }
  return eightDigitFormat.format(value);
}

/**
 * Convert `value` from one file-size unit to another.
 * Returns null for non-finite input, unknown unit ids or overflowing results.
 */
export function convertFileSize(value: number, from: string, to: string): number | null {
  if (!Number.isFinite(value)) return null;
  const source = UNITS_BY_ID.get(from);
  const target = UNITS_BY_ID.get(to);
  if (!source || !target) return null;
  if (source.id === target.id) return withoutNegativeZero(value);
  const converted = (value * source.bytes) / target.bytes;
  return Number.isFinite(converted) ? withoutNegativeZero(converted) : null;
}

/**
 * Convert `value` into every supported file-size unit, in display order
 * (decimal SI first, then binary IEC). Returns null for non-finite input,
 * unknown units or when any row would overflow.
 */
export function convertFileSizeAll(value: number, from: string): FileSizeConversionRow[] | null {
  if (!Number.isFinite(value)) return null;
  const source = UNITS_BY_ID.get(from);
  if (!source) return null;
  const totalBytes = value * source.bytes;
  if (!Number.isFinite(totalBytes)) return null;

  const rows: FileSizeConversionRow[] = [];
  for (const unit of FILE_SIZE_UNITS) {
    const converted = totalBytes / unit.bytes;
    if (!Number.isFinite(converted)) return null;
    rows.push({
      unit: unit.id,
      label: unit.label,
      symbol: unit.symbol,
      system: unit.system,
      value: withoutNegativeZero(converted),
      formatted: formatFileSizeNumber(converted),
    });
  }
  return rows;
}

/**
 * Seconds needed to move `bytes` over a link rated at `megabitsPerSecond`.
 * One byte costs eight bits, and Mbps is decimal (1,000,000 bits per second).
 * Returns null for negative sizes, non-positive or non-finite speeds, or
 * non-finite sizes.
 */
export function transferSeconds(bytes: number, megabitsPerSecond: number): number | null {
  if (!Number.isFinite(bytes) || !Number.isFinite(megabitsPerSecond)) return null;
  if (bytes < 0 || megabitsPerSecond <= 0) return null;
  const seconds = (bytes * 8) / (megabitsPerSecond * 1_000_000);
  return Number.isFinite(seconds) ? withoutNegativeZero(seconds) : null;
}

/**
 * Render a duration in seconds as a compact transfer time:
 *   "3.2 s" · "45.0 s" · "2 min 13 s" · "1 h 42 min" · "3 d 4 h"
 * Sub-minute values keep one decimal, minute values keep whole seconds, and
 * hour values keep whole minutes. Days are rounded to hours and grouped with
 * thousands separators. Non-finite or negative input returns "—".
 */
export function formatTransferTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return DASH;
  if (seconds === 0) return '0 s';
  if (seconds < 0.05) return '< 0.1 s';
  if (seconds < 59.95) return `${seconds.toFixed(1)} s`;

  // From one minute upward the display is rounded to whole seconds first,
  // so "59 min 59 s" never drifts into a mismatched "59 min 60 s".
  const wholeSeconds = Math.round(seconds);
  if (wholeSeconds < 3600) {
    const mins = Math.floor(wholeSeconds / 60);
    const secs = wholeSeconds % 60;
    return secs === 0 ? `${mins} min` : `${mins} min ${secs} s`;
  }

  const totalMinutes = Math.round(wholeSeconds / 60);
  const totalHours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (totalHours < 24) {
    return minutes === 0 ? `${totalHours} h` : `${totalHours} h ${minutes} min`;
  }

  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const dayText = `${wholeNumberFormat.format(days)} d`;
  return hours === 0 ? dayText : `${dayText} ${hours} h`;
}
