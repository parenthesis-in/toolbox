/**
 * Pure ISO 8601 week-number helpers (no React, no DOM).
 *
 * Rules implemented
 * -----------------
 * - Weeks run Monday (day 1) to Sunday (day 7).
 * - Week 1 of an ISO week-year is the week that contains 4 January, which is
 *   always the week containing the year's first Thursday. Equivalently, it is
 *   the first week with at least four days in that calendar year.
 * - A year has 53 ISO weeks when 1 January is a Thursday, or when it is a leap
 *   year starting on a Wednesday; otherwise it has 52.
 * - Dates near New Year can belong to the ISO week-year before or after their
 *   calendar year (1 January 2021 is 2020-W53; 29 December 2025 is 2026-W01).
 *
 * `getIsoWeek(date)` and `dayOfYear(date)` read the UTC calendar date of the
 * Date they receive. String helpers take YYYY-MM-DD dates and never involve a
 * time zone or the device clock.
 */

export interface IsoWeek {
  /** ISO week-year (may differ from the calendar year around New Year). */
  year: number;
  /** 1–53 */
  week: number;
}

export interface IsoWeekRange {
  /** Monday of the week, YYYY-MM-DD. */
  startIso: string;
  /** Sunday of the week, YYYY-MM-DD. */
  endIso: string;
}

export interface ParsedDate {
  year: number;
  /** 1–12 */
  month: number;
  /** 1–31 */
  day: number;
}

export interface DayOfYearInfo {
  dayOfYear: number;
  daysInYear: number;
}

export interface WeekDetails extends IsoWeekRange {
  ok: true;
  dateIso: string;
  isoYear: number;
  isoWeek: number;
  /** Total ISO weeks in `isoYear` (52 or 53). */
  weeksInYear: number;
  /** ISO weeks in `isoYear` that come after this one: weeksInYear − isoWeek. */
  weeksRemaining: number;
  dayOfYear: number;
  daysInYear: number;
  /** 1–4 */
  quarter: number;
  weekday: string;
  weekdayShort: string;
  /** "Thursday, 1 January 2026" */
  formatted: string;
  /** "Thu, 1 Jan 2026" */
  formattedShort: string;
}

export interface WeekDetailsFailure {
  ok: false;
  error: string;
}

export type WeekDetailsOutcome = WeekDetails | WeekDetailsFailure;

export interface WeekRangeDetails extends IsoWeekRange {
  ok: true;
  year: number;
  week: number;
  weeksInYear: number;
  /** "Mon 29 Dec 2025 – Sun 4 Jan 2026" */
  formattedRange: string;
  /** Calendar year of the Monday (may be the previous year). */
  startYear: number;
  /** Calendar year of the Sunday (may be the next year). */
  endYear: number;
}

export type WeekRangeOutcome = WeekRangeDetails | WeekDetailsFailure;

const MS_PER_DAY = 86_400_000;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MIN_YEAR = 1;
const MAX_YEAR = 9999;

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

export const MONTH_NAMES_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function pad(value: number, length = 2): string {
  return String(value).padStart(length, '0');
}

function formatIso(parsed: ParsedDate): string {
  return `${pad(parsed.year, 4)}-${pad(parsed.month)}-${pad(parsed.day)}`;
}

/** UTC midnight for a calendar date, safe for years 1–99. */
function utcDate(year: number, month: number, day: number): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

/** Strict YYYY-MM-DD parser; null for malformed or impossible dates. */
export function parseIsoDate(iso: string): ParsedDate | null {
  if (typeof iso !== 'string') return null;
  const match = ISO_DATE_RE.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < MIN_YEAR || year > MAX_YEAR || month < 1 || month > 12 || day < 1) return null;
  const probe = utcDate(year, month, day);
  if (probe.getUTCFullYear() !== year || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) return null;
  return { year, month, day };
}

function requireIsoDate(iso: string, label: string): ParsedDate {
  const parsed = parseIsoDate(iso);
  if (!parsed) throw new RangeError(`${label} must be a valid date in YYYY-MM-DD format (received "${iso}").`);
  return parsed;
}

function parsedFromDate(date: Date): ParsedDate {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) throw new RangeError('Invalid date');
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

function dayNumber(year: number, month: number, day: number): number {
  return Math.round(utcDate(year, month, day).getTime() / MS_PER_DAY);
}

function isoFromDayNumber(day: number): string {
  const date = new Date(day * MS_PER_DAY);
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

function isoWeekFromParsed(parsed: ParsedDate): IsoWeek {
  // ISO weekday: Monday = 1 … Sunday = 7.
  const isoWeekday = utcDate(parsed.year, parsed.month, parsed.day).getUTCDay() || 7;
  // The Thursday of this week determines the ISO week-year.
  const thursday = utcDate(parsed.year, parsed.month, parsed.day);
  thursday.setUTCDate(thursday.getUTCDate() + 4 - isoWeekday);
  const isoYear = thursday.getUTCFullYear();
  const jan1Weekday = utcDate(isoYear, 1, 1).getUTCDay() || 7;
  const firstThursdayDay = dayNumber(isoYear, 1, 1) + ((4 - jan1Weekday + 7) % 7);
  const thursdayDay = dayNumber(isoYear, thursday.getUTCMonth() + 1, thursday.getUTCDate());
  const week = Math.floor((thursdayDay - firstThursdayDay) / 7) + 1;
  return { year: isoYear, week };
}

/**
 * ISO week number and ISO week-year of the UTC calendar date of `date`.
 *
 *   getIsoWeek(new Date(Date.UTC(2021, 0, 1)))  → { year: 2020, week: 53 }
 *   getIsoWeek(new Date(Date.UTC(2025, 11, 29))) → { year: 2026, week: 1 }
 *   getIsoWeek(new Date(Date.UTC(2026, 0, 1)))  → { year: 2026, week: 1 }
 */
export function getIsoWeek(date: Date): IsoWeek {
  return isoWeekFromParsed(parsedFromDate(date));
}

/** ISO week number and ISO week-year for a YYYY-MM-DD string. Throws RangeError when invalid. */
export function getIsoWeekFromIso(iso: string): IsoWeek {
  return isoWeekFromParsed(requireIsoDate(iso, 'Date'));
}

/**
 * Number of ISO weeks in an ISO week-year: 53 when 1 January is a Thursday or
 * the year is a leap year starting on a Wednesday, otherwise 52.
 */
export function isoWeeksInYear(year: number): number {
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
    throw new RangeError('ISO year must be a whole number between 1 and 9999.');
  }
  // 28 December is always in the last ISO week of its year.
  return isoWeekFromParsed({ year, month: 12, day: 28 }).week;
}

/** Day of the year (1–366) of the UTC calendar date of `date`. */
export function dayOfYear(date: Date): number {
  const parsed = parsedFromDate(date);
  return dayNumber(parsed.year, parsed.month, parsed.day) - dayNumber(parsed.year, 1, 1) + 1;
}

/** Day of the year (1–366) for a YYYY-MM-DD string. Throws RangeError when invalid. */
export function dayOfYearFromIso(iso: string): number {
  return dayOfYear(utcDateFromParsed(requireIsoDate(iso, 'Date')));
}

function utcDateFromParsed(parsed: ParsedDate): Date {
  return utcDate(parsed.year, parsed.month, parsed.day);
}

/** Days in a calendar year: 366 in leap years, otherwise 365. */
export function daysInYear(year: number): number {
  return isLeapYear(year) ? 366 : 365;
}

/**
 * Monday–Sunday date range of a given ISO week.
 *
 *   getIsoWeekRange(2026, 1) → { startIso: '2025-12-29', endIso: '2026-01-04' }
 *
 * Throws RangeError when the year is out of range or the week does not exist in
 * that ISO year (for example week 53 of 2025, a 52-week year).
 */
export function getIsoWeekRange(year: number, week: number): IsoWeekRange {
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
    throw new RangeError('ISO year must be a whole number between 1 and 9999.');
  }
  const totalWeeks = isoWeeksInYear(year);
  if (!Number.isInteger(week) || week < 1 || week > totalWeeks) {
    throw new RangeError(
      `Week ${week} does not exist in ISO year ${year}: that year has ${totalWeeks} ISO weeks (1–${totalWeeks}).`,
    );
  }
  // Week 1 always contains 4 January; back up to the Monday of that week.
  const jan4 = utcDate(year, 1, 4);
  const jan4IsoWeekday = jan4.getUTCDay() || 7; // Monday = 1 … Sunday = 7
  const week1Monday = dayNumber(year, 1, 4) - (jan4IsoWeekday - 1);
  const startDay = week1Monday + (week - 1) * 7;
  return { startIso: isoFromDayNumber(startDay), endIso: isoFromDayNumber(startDay + 6) };
}

/** "Thu, 1 Jan 2026" for a YYYY-MM-DD string, or '' when invalid. */
export function formatReadableDate(iso: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return '';
  const weekdayShort = WEEKDAY_SHORT[utcDate(parsed.year, parsed.month, parsed.day).getUTCDay()];
  return `${weekdayShort}, ${parsed.day} ${MONTH_NAMES_SHORT[parsed.month - 1]} ${parsed.year}`;
}

/** "Thursday, 1 January 2026" for a YYYY-MM-DD string, or '' when invalid. */
export function formatLongDate(iso: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return '';
  const weekday = WEEKDAY_NAMES[utcDate(parsed.year, parsed.month, parsed.day).getUTCDay()];
  return `${weekday}, ${parsed.day} ${MONTH_NAMES[parsed.month - 1]} ${parsed.year}`;
}

/**
 * Date → ISO week: week number, ISO week-year, the Monday–Sunday range it
 * spans, day of year, quarter and how many ISO weeks remain in the week-year.
 * Never throws; invalid input returns { ok: false, error }.
 */
export function getWeekDetails(iso: string): WeekDetailsOutcome {
  const parsed = parseIsoDate(iso);
  if (!parsed) return { ok: false, error: 'Enter a valid date in YYYY-MM-DD format.' };
  const weekdayIndex = utcDate(parsed.year, parsed.month, parsed.day).getUTCDay();
  const week = isoWeekFromParsed(parsed);
  const range = getIsoWeekRange(week.year, week.week);
  const weeksInYear = isoWeeksInYear(week.year);
  const dateIso = formatIso(parsed);
  const dayNumberInYear = dayNumber(parsed.year, parsed.month, parsed.day) - dayNumber(parsed.year, 1, 1) + 1;

  return {
    ok: true,
    dateIso,
    isoYear: week.year,
    isoWeek: week.week,
    weeksInYear,
    weeksRemaining: weeksInYear - week.week,
    startIso: range.startIso,
    endIso: range.endIso,
    dayOfYear: dayNumberInYear,
    daysInYear: daysInYear(parsed.year),
    quarter: Math.floor((parsed.month - 1) / 3) + 1,
    weekday: WEEKDAY_NAMES[weekdayIndex],
    weekdayShort: WEEKDAY_SHORT[weekdayIndex],
    formatted: formatLongDate(dateIso),
    formattedShort: formatReadableDate(dateIso),
  };
}

/**
 * Week → date range: validate the ISO year/week pair and return the Monday and
 * Sunday dates with a readable range label. Never throws.
 */
export function getWeekRangeDetails(year: number, week: number): WeekRangeOutcome {
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
    return { ok: false, error: 'ISO year must be a whole number between 1 and 9999.' };
  }
  const weeksInYear = isoWeeksInYear(year);
  if (!Number.isInteger(week) || week < 1 || week > weeksInYear) {
    return {
      ok: false,
      error: `Week ${Number.isFinite(week) ? week : '—'} does not exist in ${year}. ISO year ${year} has ${weeksInYear} weeks, so choose a number from 1 to ${weeksInYear}.`,
    };
  }
  const range = getIsoWeekRange(year, week);
  return {
    ok: true,
    year,
    week,
    weeksInYear,
    startIso: range.startIso,
    endIso: range.endIso,
    startYear: Number(range.startIso.slice(0, 4)),
    endYear: Number(range.endIso.slice(0, 4)),
    formattedRange: `${formatReadableDate(range.startIso)} – ${formatReadableDate(range.endIso)}`,
  };
}
