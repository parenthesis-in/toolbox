/**
 * Pure day-of-week helpers (no React, no DOM, no time zones).
 *
 * Dates are YYYY-MM-DD calendar strings. Arithmetic runs on whole-day counts
 * from a UTC midnight epoch (day 0 = 1970-01-01, a Thursday), so results never
 * depend on the device clock, daylight saving or the local time zone.
 *
 * Weekday indices use JavaScript's convention: 0 = Sunday, 1 = Monday, …
 * 6 = Saturday. `isoNumber` converts that to the ISO 8601 weekday number
 * (1 = Monday … 7 = Sunday).
 */

export interface WeekdayInfo {
  /** 0 = Sunday … 6 = Saturday. */
  index: number;
  /** "Thursday" */
  name: string;
  /** "Thu" */
  short: string;
  /** ISO 8601 weekday number: 1 = Monday … 7 = Sunday. */
  isoNumber: number;
}

export const WEEKDAYS: readonly WeekdayInfo[] = [
  { index: 0, name: 'Sunday', short: 'Sun', isoNumber: 7 },
  { index: 1, name: 'Monday', short: 'Mon', isoNumber: 1 },
  { index: 2, name: 'Tuesday', short: 'Tue', isoNumber: 2 },
  { index: 3, name: 'Wednesday', short: 'Wed', isoNumber: 3 },
  { index: 4, name: 'Thursday', short: 'Thu', isoNumber: 4 },
  { index: 5, name: 'Friday', short: 'Fri', isoNumber: 5 },
  { index: 6, name: 'Saturday', short: 'Sat', isoNumber: 6 },
];

export interface ParsedDate {
  year: number;
  /** 1–12 */
  month: number;
  /** 1–31 */
  day: number;
}

export interface NextWeekdayOptions {
  /** When true, a date that already falls on the weekday counts as 0 days away. Defaults to false. */
  includeToday?: boolean;
}

export interface DateInsight {
  ok: true;
  dateIso: string;
  weekday: WeekdayInfo;
  /** Day of the year (1–366). */
  dayOfYear: number;
  daysInYear: number;
  /** 1–4 */
  quarter: number;
  /** ISO week number 1–53. */
  isoWeek: number;
  isoYear: number;
  /** "Sunday, 27 December 2026" */
  formatted: string;
  /** "Sun, 27 Dec 2026" */
  formattedShort: string;
}

export interface NextWeekdayInsight {
  ok: true;
  weekday: WeekdayInfo;
  dateIso: string;
  /** Whole days from the starting date to the result (0 when today is included and matches). */
  daysAway: number;
  includeToday: boolean;
  isToday: boolean;
  dayOfYear: number;
  formatted: string;
  formattedShort: string;
}

export interface DayOfWeekFailure {
  ok: false;
  error: string;
}

export type DateInsightOutcome = DateInsight | DayOfWeekFailure;
export type NextWeekdayOutcome = NextWeekdayInsight | DayOfWeekFailure;

const MS_PER_DAY = 86_400_000;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MIN_YEAR = 1;
const MAX_YEAR = 9999;
// ISO strings avoid Date.UTC's 1900 offset for two-digit years.
const MIN_DAY_NUMBER = Math.round(Date.parse('0001-01-01T00:00:00.000Z') / MS_PER_DAY);
const MAX_DAY_NUMBER = Math.round(Date.parse('9999-12-31T00:00:00.000Z') / MS_PER_DAY);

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

function pad(value: number, length = 2): string {
  return String(value).padStart(length, '0');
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
  const check = new Date(0);
  check.setUTCFullYear(year, month - 1, day);
  check.setUTCHours(0, 0, 0, 0);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return { year, month, day };
}

function requireIsoDate(iso: string, label: string): ParsedDate {
  const parsed = parseIsoDate(iso);
  if (!parsed) throw new RangeError(`${label} must be a valid date in YYYY-MM-DD format (received "${iso}").`);
  return parsed;
}

function dayNumberFromParsed(parsed: ParsedDate): number {
  const date = new Date(0);
  date.setUTCFullYear(parsed.year, parsed.month - 1, parsed.day);
  date.setUTCHours(0, 0, 0, 0);
  return Math.round(date.getTime() / MS_PER_DAY);
}

function isoFromDayNumber(day: number): string {
  const date = new Date(day * MS_PER_DAY);
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

function weekdayFromDayNumber(day: number): WeekdayInfo {
  // Day 0 (1970-01-01) was a Thursday (index 4); the epoch weekday keeps this exact for any day.
  const index = (((day + 4) % 7) + 7) % 7;
  return WEEKDAYS[index];
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInYear(year: number): number {
  return isLeapYear(year) ? 366 : 365;
}

function formatLong(parsed: ParsedDate, weekday: WeekdayInfo): string {
  return `${weekday.name}, ${parsed.day} ${MONTH_NAMES[parsed.month - 1]} ${parsed.year}`;
}

function formatShort(parsed: ParsedDate, weekday: WeekdayInfo): string {
  return `${weekday.short}, ${parsed.day} ${MONTH_NAMES_SHORT[parsed.month - 1]} ${parsed.year}`;
}

function isoWeekFromParsed(parsed: ParsedDate): { year: number; week: number } {
  const day = dayNumberFromParsed(parsed);
  const isoWeekday = weekdayFromDayNumber(day).isoNumber; // Monday = 1 … Sunday = 7
  const thursdayDay = day + 4 - isoWeekday;
  const thursday = new Date(thursdayDay * MS_PER_DAY);
  const isoYear = thursday.getUTCFullYear();
  const jan1Day = dayNumberFromParsed({ year: isoYear, month: 1, day: 1 });
  const jan1Weekday = weekdayFromDayNumber(jan1Day).isoNumber;
  const firstThursdayDay = jan1Day + ((4 - jan1Weekday + 7) % 7);
  return { year: isoYear, week: Math.floor((thursdayDay - firstThursdayDay) / 7) + 1 };
}

/**
 * Weekday of a YYYY-MM-DD date.
 *
 *   getWeekday('2000-01-01') → { index: 6, name: 'Saturday', short: 'Sat', isoNumber: 6 }
 *   getWeekday('2026-12-27') → { index: 0, name: 'Sunday', short: 'Sun', isoNumber: 7 }
 *
 * Throws RangeError when the string is not a valid YYYY-MM-DD date.
 */
export function getWeekday(iso: string): WeekdayInfo {
  const parsed = requireIsoDate(iso, 'Date');
  return weekdayFromDayNumber(dayNumberFromParsed(parsed));
}

/**
 * Signed number of whole days from date `fromIso` to date `toIso`
 * (0 when equal, positive when `toIso` is later, negative when earlier).
 * Throws RangeError for invalid dates.
 */
export function daysBetweenIso(fromIso: string, toIso: string): number {
  const from = requireIsoDate(fromIso, 'Start date');
  const to = requireIsoDate(toIso, 'End date');
  return dayNumberFromParsed(to) - dayNumberFromParsed(from);
}

/**
 * The next date on or after `fromIso` that falls on `weekdayIndex`
 * (0 = Sunday … 6 = Saturday).
 *
 * - With `includeToday: false` (the default) the result is strictly after
 *   `fromIso`, so asking for the same weekday moves a full 7 days ahead.
 * - With `includeToday: true`, a date that already matches is returned as-is.
 *
 * Throws RangeError for invalid dates, an out-of-range weekday index, or a
 * result beyond 31 December 9999.
 */
export function nextWeekdayDate(fromIso: string, weekdayIndex: number, options: NextWeekdayOptions = {}): string {
  const from = requireIsoDate(fromIso, 'Start date');
  if (!Number.isInteger(weekdayIndex) || weekdayIndex < 0 || weekdayIndex > 6) {
    throw new RangeError('Weekday index must be a whole number from 0 (Sunday) to 6 (Saturday).');
  }
  const includeToday = options.includeToday === true;
  const startDay = dayNumberFromParsed(from);
  const currentIndex = weekdayFromDayNumber(startDay).index;
  let delta = ((weekdayIndex - currentIndex) % 7 + 7) % 7;
  if (delta === 0 && !includeToday) delta = 7;
  const targetDay = startDay + delta;
  if (targetDay > MAX_DAY_NUMBER || targetDay < MIN_DAY_NUMBER) {
    throw new RangeError('The next matching date falls outside the supported range of years 1 to 9999.');
  }
  return isoFromDayNumber(targetDay);
}

/** Full weekday breakdown for a date, with a friendly error object instead of throwing. */
export function getDateInsight(iso: string): DateInsightOutcome {
  const parsed = parseIsoDate(iso);
  if (!parsed) return { ok: false, error: 'Enter a valid date in YYYY-MM-DD format.' };
  const day = dayNumberFromParsed(parsed);
  const weekday = weekdayFromDayNumber(day);
  const jan1Day = dayNumberFromParsed({ year: parsed.year, month: 1, day: 1 });
  const week = isoWeekFromParsed(parsed);
  return {
    ok: true,
    dateIso: isoFromDayNumber(day),
    weekday,
    dayOfYear: day - jan1Day + 1,
    daysInYear: daysInYear(parsed.year),
    quarter: Math.floor((parsed.month - 1) / 3) + 1,
    isoWeek: week.week,
    isoYear: week.year,
    formatted: formatLong(parsed, weekday),
    formattedShort: formatShort(parsed, weekday),
  };
}

/** "Next <weekday>" finder with details, with a friendly error object instead of throwing. */
export function getNextWeekdayInsight(
  fromIso: string,
  weekdayIndex: number,
  options: NextWeekdayOptions = {},
): NextWeekdayOutcome {
  const from = parseIsoDate(fromIso);
  if (!from) return { ok: false, error: 'Enter a valid starting date in YYYY-MM-DD format.' };
  if (!Number.isInteger(weekdayIndex) || weekdayIndex < 0 || weekdayIndex > 6) {
    return { ok: false, error: 'Choose a weekday from Sunday to Saturday.' };
  }
  const includeToday = options.includeToday === true;
  let dateIso: string;
  try {
    dateIso = nextWeekdayDate(fromIso, weekdayIndex, { includeToday });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'The next matching date could not be worked out.' };
  }
  const parsed = parseIsoDate(dateIso);
  if (!parsed) return { ok: false, error: 'The next matching date could not be read.' };
  const day = dayNumberFromParsed(parsed);
  const startDay = dayNumberFromParsed(from);
  const weekday = WEEKDAYS[weekdayIndex];
  return {
    ok: true,
    weekday,
    dateIso,
    daysAway: day - startDay,
    includeToday,
    isToday: day === startDay,
    dayOfYear: day - dayNumberFromParsed({ year: parsed.year, month: 1, day: 1 }) + 1,
    formatted: formatLong(parsed, weekday),
    formattedShort: formatShort(parsed, weekday),
  };
}
