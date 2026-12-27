/**
 * Pure, timezone-safe date-difference calculator (no React, no DOM).
 *
 * All maths runs on UTC midnight timestamps built from the YYYY-MM-DD parts by
 * hand, so a user in IST, UTC or anywhere else gets the same answer and no
 * daylight-saving shift can add or remove a day.
 *
 * What is counted
 * ---------------
 * - By default the range runs from the start date up to, but not including,
 *   the end date: totalDays = end − start. A start and end on the same day give
 *   zero days.
 * - With { includeEndDate: true } the end date counts as a full day, so the
 *   effective end moves forward by one day before any figure is worked out:
 *   totalDays = end − start + 1.
 * - The calendar breakdown (years, months, days) counts whole months from the
 *   start date, clamping to the last day of a shorter month (31 January +
 *   1 month = 28 or 29 February), then counts leftover days from that anchor.
 *   For example, 31 January 2025 → 1 March 2025 is 1 month and 1 day.
 * - Weekdays are the Monday–Friday dates in the counted range (start included,
 *   effective end excluded). Weekends and public holidays are not weekdays.
 * - totalHours = totalDays × 24 (an approximation that ignores DST shifts).
 */

export interface DateDifferenceOptions {
  /** Count the end date as a full day (+1 day). Defaults to false. */
  includeEndDate?: boolean;
}

export interface DateDifferenceSuccess {
  ok: true;
  /** Completed calendar years from the start date. */
  years: number;
  /** Completed calendar months after the last full year (0–11). */
  months: number;
  /** Leftover days after the last full month (0–30). */
  days: number;
  /** Whole days in the counted range. */
  totalDays: number;
  /** Completed weeks: floor(totalDays / 7). */
  weeks: number;
  /** Days left after the completed weeks: totalDays % 7. */
  remainingDays: number;
  /** totalDays × 24. */
  totalHours: number;
  /** Monday–Friday dates inside the counted range. */
  weekdays: number;
  /** Whether the end date was included as a full day. */
  includeEndDate: boolean;
}

export interface DateDifferenceFailure {
  ok: false;
  error: string;
}

export type DateDifferenceResult = DateDifferenceSuccess | DateDifferenceFailure;

interface Ymd {
  year: number;
  /** 1–12 (not the zero-based JS month). */
  month: number;
  /** 1–31 */
  day: number;
}

const MS_PER_DAY = 86_400_000;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** Number of days in a month; `month` is 1–12. */
export function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  if (month === 4 || month === 6 || month === 9 || month === 11) return 30;
  return 31;
}

/** UTC midnight for a calendar date. Uses setUTCFullYear so years 1–99 are not mapped to 19xx. */
function makeUtc(year: number, month: number, day: number): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

function parseIsoDate(value: string): Ymd | null {
  const match = ISO_DATE_RE.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || year > 9999) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

function formatIso(ymd: Ymd): string {
  return `${String(ymd.year).padStart(4, '0')}-${String(ymd.month).padStart(2, '0')}-${String(ymd.day).padStart(2, '0')}`;
}

function ymdFromUtc(date: Date): Ymd {
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
function diffDays(from: Ymd, to: Ymd): number {
  return Math.round(
    (makeUtc(to.year, to.month, to.day).getTime() - makeUtc(from.year, from.month, from.day).getTime()) / MS_PER_DAY,
  );
}

/** Add whole months to a date, clamping the day to the last day of the target month. */
function addMonthsClamped(ymd: Ymd, months: number): Ymd {
  const index = ymd.year * 12 + (ymd.month - 1) + months;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  return { year, month, day: Math.min(ymd.day, daysInMonth(year, month)) };
}

function calendarDiff(from: Ymd, to: Ymd): { years: number; months: number; days: number } {
  // Estimate whole months from the year/month gap, then correct using the clamped anchor date.
  let totalMonths = (to.year - from.year) * 12 + (to.month - from.month);
  while (totalMonths > 0 && diffDays(addMonthsClamped(from, totalMonths), to) < 0) {
    totalMonths -= 1;
  }
  while (diffDays(addMonthsClamped(from, totalMonths + 1), to) >= 0) {
    totalMonths += 1;
  }
  const anchor = addMonthsClamped(from, totalMonths);
  return {
    years: Math.floor(totalMonths / 12),
    months: totalMonths % 12,
    days: diffDays(anchor, to),
  };
}

/** Count Monday–Friday dates in `totalDays` consecutive days starting at `startMs` (UTC midnight). */
function countWeekdays(startMs: number, totalDays: number): number {
  if (totalDays <= 0) return 0;
  const startWeekday = new Date(startMs).getUTCDay(); // 0 = Sunday … 6 = Saturday
  const fullWeeks = Math.floor(totalDays / 7);
  const leftover = totalDays % 7;
  let weekdays = fullWeeks * 5;
  for (let offset = 0; offset < leftover; offset += 1) {
    const weekday = (startWeekday + offset) % 7;
    if (weekday >= 1 && weekday <= 5) weekdays += 1;
  }
  return weekdays;
}

/**
 * Move a YYYY-MM-DD date by a whole number of days (negative moves backwards).
 * Returns the resulting ISO date, or null when the input is not a valid date.
 *
 *   shiftIsoDate('2026-12-27', 30) → '2027-01-26'
 */
export function shiftIsoDate(iso: string, days: number): string | null {
  const parsed = parseIsoDate(iso);
  if (!parsed || !Number.isInteger(days)) return null;
  const shifted = new Date(makeUtc(parsed.year, parsed.month, parsed.day).getTime() + days * MS_PER_DAY);
  if (Number.isNaN(shifted.getTime())) return null;
  return formatIso(ymdFromUtc(shifted));
}

/**
 * Difference between two calendar dates given as YYYY-MM-DD strings.
 *
 *   calculateDateDifference('2026-01-01', '2026-01-31')
 *     → { ok: true, years: 0, months: 0, days: 30, totalDays: 30, weeks: 4,
 *         remainingDays: 2, totalHours: 720, weekdays: 22, includeEndDate: false }
 *
 *   calculateDateDifference('2026-01-01', '2026-01-31', { includeEndDate: true })
 *     → { ..., years: 0, months: 1, days: 0, totalDays: 31, weeks: 4, remainingDays: 3, ... }
 *
 * Returns { ok: false, error } for malformed dates or when the end date is
 * earlier than the start date.
 */
export function calculateDateDifference(
  startIso: string,
  endIso: string,
  options: DateDifferenceOptions = {},
): DateDifferenceResult {
  const includeEndDate = options.includeEndDate === true;

  const start = parseIsoDate(startIso);
  if (!start) return { ok: false, error: 'Enter a valid start date in YYYY-MM-DD format.' };
  const end = parseIsoDate(endIso);
  if (!end) return { ok: false, error: 'Enter a valid end date in YYYY-MM-DD format.' };

  const startMs = makeUtc(start.year, start.month, start.day).getTime();
  let endMs = makeUtc(end.year, end.month, end.day).getTime();
  if (endMs < startMs) {
    return {
      ok: false,
      error: 'The end date is earlier than the start date. Swap the two dates so the end falls on or after the start.',
    };
  }
  if (includeEndDate) endMs += MS_PER_DAY;

  const totalDays = Math.round((endMs - startMs) / MS_PER_DAY);
  const { years, months, days } = calendarDiff(start, ymdFromUtc(new Date(endMs)));

  return {
    ok: true,
    years,
    months,
    days,
    totalDays,
    weeks: Math.floor(totalDays / 7),
    remainingDays: totalDays % 7,
    totalHours: totalDays * 24,
    weekdays: countWeekdays(startMs, totalDays),
    includeEndDate,
  };
}
