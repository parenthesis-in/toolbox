/**
 * Pure calendar date arithmetic (no React, no DOM, no time zones).
 *
 * Every date is a YYYY-MM-DD calendar date handled as UTC midnight built from
 * its parts, so daylight saving and device time zones can never add or drop a
 * day.
 *
 * Sign model
 * ----------
 * The four shift fields (years, months, weeks, days) are whole numbers, each
 * multiplied by `direction`: `1` adds and `−1` subtracts. Negative field values
 * simply reverse that one component (so subtracting −3 days adds 3 days).
 *
 * Order of operations
 * -------------------
 * 1. Years and months are combined into whole months and applied together to
 *    the year/month, clamping the day to the last day of the target month:
 *    31 January + 1 month = 28 February (29 February in a leap year);
 *    29 February 2024 + 1 year = 28 February 2025.
 * 2. Weeks and days are then added as exact calendar days (weeks × 7 + days).
 *
 *    addToDate('2024-01-31', { years: 0, months: 1, weeks: 0, days: 1 }) → '2024-03-01'
 *    addToDate('2024-03-31', { years: 0, months: 1, weeks: 0, days: 0 }, -1) → '2024-02-29'
 */

export interface ShiftParts {
  years: number;
  months: number;
  weeks: number;
  days: number;
}

export interface ParsedDate {
  year: number;
  /** 1–12 */
  month: number;
  /** 1–31 */
  day: number;
}

export interface DateShiftSuccess {
  ok: true;
  startIso: string;
  resultIso: string;
  /** 1 = added, −1 = subtracted. */
  direction: 1 | -1;
  /** Magnitudes as supplied (before applying direction). */
  shift: ShiftParts;
  /** Signed whole calendar days between start and result (result − start). */
  totalDays: number;
  /** Day of the year of the result (1–366). */
  dayOfYear: number;
  /** 365 or 366 for the result's year. */
  daysInYear: number;
  /** 1–4 */
  quarter: number;
  /** Weekday of the result, e.g. "Thursday". */
  weekday: string;
  /** Weekday of the result, e.g. "Thu". */
  weekdayShort: string;
  /** "Thursday, 15 January 2026" */
  formatted: string;
  /** "Thu, 15 Jan 2026" */
  formattedShort: string;
  /** "January" */
  monthName: string;
  /** True when the result's year is a leap year. */
  isLeapYear: boolean;
}

export interface DateShiftFailure {
  ok: false;
  error: string;
}

export type DateShiftOutcome = DateShiftSuccess | DateShiftFailure;

const MS_PER_DAY = 86_400_000;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MIN_YEAR = 1;
const MAX_YEAR = 9999;
const MAX_PART = 1_000_000;

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Number of days in a month. `monthIndex` is zero-based like JavaScript's
 * Date#getMonth: 0 = January, 1 = February, …, 11 = December.
 *
 *   daysInMonth(2024, 1) → 29   (February 2024, leap year)
 *   daysInMonth(2025, 1) → 28
 *   daysInMonth(2026, 11) → 31
 */
export function daysInMonth(year: number, monthIndex: number): number {
  if (!Number.isInteger(year) || !Number.isInteger(monthIndex) || monthIndex < 0 || monthIndex > 11) {
    throw new RangeError('daysInMonth expects an integer year and a monthIndex between 0 and 11.');
  }
  if (monthIndex === 1) return isLeapYear(year) ? 29 : 28;
  if (monthIndex === 3 || monthIndex === 5 || monthIndex === 8 || monthIndex === 10) return 30;
  return 31;
}

/** Strictly parse YYYY-MM-DD; returns null for malformed or impossible dates. */
export function parseIsoDate(iso: string): ParsedDate | null {
  if (typeof iso !== 'string') return null;
  const match = ISO_DATE_RE.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < MIN_YEAR || year > MAX_YEAR) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > daysInMonth(year, month - 1)) return null;
  return { year, month, day };
}

/** Format calendar parts as YYYY-MM-DD. */
export function formatIsoDate(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** UTC midnight for a calendar date, safe for years 1–99. */
function utcDate(year: number, month: number, day: number): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

function utcMs(parsed: ParsedDate): number {
  return utcDate(parsed.year, parsed.month, parsed.day).getTime();
}

function ymdFromMs(ms: number): ParsedDate | null {
  if (!Number.isFinite(ms)) return null;
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) return null;
  const year = date.getUTCFullYear();
  if (year < MIN_YEAR || year > MAX_YEAR) return null;
  return { year, month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

/** Whole days from calendar date `a` to `b` (signed). */
function diffDays(a: ParsedDate, b: ParsedDate): number {
  return Math.round((utcMs(b) - utcMs(a)) / MS_PER_DAY);
}

interface NormalisedShift {
  years: number;
  months: number;
  weeks: number;
  days: number;
}

function normaliseShift(shift: Partial<ShiftParts> | null | undefined): NormalisedShift | null {
  const source = shift ?? {};
  const parts = {
    years: source.years ?? 0,
    months: source.months ?? 0,
    weeks: source.weeks ?? 0,
    days: source.days ?? 0,
  };
  for (const value of Object.values(parts)) {
    if (!Number.isInteger(value) || Math.abs(value) > MAX_PART) return null;
  }
  return parts;
}

function normaliseDirection(direction: number): 1 | -1 | null {
  if (direction === 1) return 1;
  if (direction === -1) return -1;
  return null;
}

/**
 * Add (direction 1) or subtract (direction −1) a shift to a YYYY-MM-DD date.
 * Returns the resulting YYYY-MM-DD string, or null when the date, the shift
 * parts, the direction or the result is invalid / outside years 1–9999.
 *
 *   addToDate('2026-01-15', { years: 1, months: 0, weeks: 2, days: 3 }) → '2027-02-01'
 *   addToDate('2024-02-29', { years: 1, months: 0, weeks: 0, days: 0 }) → '2025-02-28'
 *   addToDate('2026-03-01', { years: 0, months: 0, weeks: 0, days: 1 }, -1) → '2026-02-28'
 */
export function addToDate(
  iso: string,
  shift: Partial<ShiftParts> | null | undefined,
  direction = 1,
): string | null {
  const start = parseIsoDate(iso);
  if (!start) return null;
  const parts = normaliseShift(shift);
  if (!parts) return null;
  const sign = normaliseDirection(direction);
  if (sign === null) return null;

  // 1. Years and months together, clamping the day to the target month's length.
  const monthDelta = (parts.years * 12 + parts.months) * sign;
  const monthIndex = start.year * 12 + (start.month - 1) + monthDelta;
  const targetYear = Math.floor(monthIndex / 12);
  const targetMonth = ((monthIndex % 12) + 12) % 12 + 1; // 1–12
  if (targetYear < MIN_YEAR || targetYear > MAX_YEAR) return null;
  const clampedDay = Math.min(start.day, daysInMonth(targetYear, targetMonth - 1));

  // 2. Weeks and days as exact calendar days.
  const dayDelta = (parts.weeks * 7 + parts.days) * sign;
  const resultMs = utcDate(targetYear, targetMonth, clampedDay).getTime() + dayDelta * MS_PER_DAY;
  const result = ymdFromMs(resultMs);
  if (!result) return null;
  return formatIsoDate(result.year, result.month, result.day);
}

/** "Thursday, 15 January 2026" for a YYYY-MM-DD date, or '' when invalid. */
export function formatLongDate(iso: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return '';
  const date = utcDate(parsed.year, parsed.month, parsed.day);
  return `${WEEKDAY_NAMES[date.getUTCDay()]}, ${parsed.day} ${MONTH_NAMES[parsed.month - 1]} ${parsed.year}`;
}

/** "Thu, 15 Jan 2026" for a YYYY-MM-DD date, or '' when invalid. */
export function formatMediumDate(iso: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return '';
  const date = utcDate(parsed.year, parsed.month, parsed.day);
  const monthShort = MONTH_NAMES[parsed.month - 1].slice(0, 3);
  return `${WEEKDAY_SHORT[date.getUTCDay()]}, ${parsed.day} ${monthShort} ${parsed.year}`;
}

/**
 * Full date shift with facts for display. Never throws; invalid input returns
 * { ok: false, error }.
 */
export function calculateDateShift(
  iso: string,
  shift: Partial<ShiftParts> | null | undefined,
  direction = 1,
): DateShiftOutcome {
  const start = parseIsoDate(iso);
  if (!start) {
    return { ok: false, error: 'Enter a valid start date in YYYY-MM-DD format.' };
  }
  const parts = normaliseShift(shift);
  if (!parts) {
    return { ok: false, error: 'Years, months, weeks and days must be whole numbers (up to 1,000,000 each).' };
  }
  const sign = normaliseDirection(direction);
  if (sign === null) {
    return { ok: false, error: 'Direction must be 1 (add) or −1 (subtract).' };
  }
  const resultIso = addToDate(iso, parts, sign);
  if (!resultIso) {
    return { ok: false, error: 'The resulting date falls outside the supported range of years 1 to 9999.' };
  }
  const result = parseIsoDate(resultIso);
  if (!result) {
    return { ok: false, error: 'The resulting date could not be read.' };
  }

  const startDate = utcDate(start.year, start.month, start.day);
  const resultDate = utcDate(result.year, result.month, result.day);
  const yearStart = utcDate(result.year, 1, 1);
  const dayOfYear = Math.round((resultDate.getTime() - yearStart.getTime()) / MS_PER_DAY) + 1;
  const daysInYear = isLeapYear(result.year) ? 366 : 365;
  const totalDays = diffDays(start, result);
  const weekdayIndex = resultDate.getUTCDay();

  return {
    ok: true,
    startIso: formatIsoDate(start.year, start.month, start.day),
    resultIso,
    direction: sign,
    shift: { years: parts.years, months: parts.months, weeks: parts.weeks, days: parts.days },
    totalDays,
    dayOfYear,
    daysInYear,
    quarter: Math.floor((result.month - 1) / 3) + 1,
    weekday: WEEKDAY_NAMES[weekdayIndex],
    weekdayShort: WEEKDAY_SHORT[weekdayIndex],
    formatted: formatLongDate(resultIso),
    formattedShort: formatMediumDate(resultIso),
    monthName: MONTH_NAMES[result.month - 1],
    isLeapYear: isLeapYear(result.year),
  };
}
