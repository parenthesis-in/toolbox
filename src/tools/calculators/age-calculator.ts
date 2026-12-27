/**
 * Pure, timezone-safe age calculator (no React, no DOM).
 *
 * All maths is done on UTC midnight timestamps built from the YYYY-MM-DD parts
 * by hand, so a user in IST, UTC or anywhere else gets the same answer and no
 * daylight-saving shift can add or remove an hour.
 *
 * Calendar rule
 * -------------
 * Age in years, months and days is found by counting whole calendar months from
 * the date of birth. Adding months keeps the day of the month, clamped to the
 * last day of a shorter month (31 January + 1 month = 28/29 February), and the
 * leftover days are counted from that anchor. This gives, for example,
 * 2000-01-31 → 2001-03-01 = 1 year, 1 month, 1 day.
 *
 * Leap-day births: 29 February is treated as falling on 28 February in
 * non-leap years, for both the age and the next-birthday countdown. So a person
 * born on 2000-02-29 is 25 years, 0 months, 0 days on 2025-02-28, and their
 * birthday is "today" on 2025-02-28.
 */

export const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export type Weekday = (typeof WEEKDAYS)[number];

export interface NextBirthday {
  /** Days from the "as on" date until the next birthday; 0 only if it is today. */
  days: number;
  /** Weekday on which the next birthday falls. */
  weekday: Weekday;
  /** Next birthday as YYYY-MM-DD. */
  date: string;
}

export interface AgeSuccess {
  ok: true;
  /** Completed calendar years. */
  years: number;
  /** Completed calendar months after the last full year (0–11). */
  months: number;
  /** Days after the last full month (0–30). */
  days: number;
  /** Whole days between the two dates. */
  totalDays: number;
  /** Completed weeks: floor(totalDays / 7). */
  totalWeeks: number;
  /** Completed months: years × 12 + months. */
  totalMonths: number;
  /** totalDays × 24. */
  totalHours: number;
  /** Day of the week on which the person was born. */
  bornWeekday: Weekday;
  /** Countdown to the next birthday, or null when the birthday is today. */
  nextBirthday: NextBirthday | null;
}

export interface AgeFailure {
  ok: false;
  error: string;
}

export type AgeResult = AgeSuccess | AgeFailure;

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

/** Whole days from `from` to `to` (negative when `to` is earlier). */
function diffDays(from: Ymd, to: Ymd): number {
  return Math.round((makeUtc(to.year, to.month, to.day).getTime() - makeUtc(from.year, from.month, from.day).getTime()) / MS_PER_DAY);
}

/** Add whole months to a date, clamping the day to the last day of the target month. */
function addMonthsClamped(ymd: Ymd, months: number): Ymd {
  const index = ymd.year * 12 + (ymd.month - 1) + months;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  return { year, month, day: Math.min(ymd.day, daysInMonth(year, month)) };
}

function calendarDiff(dob: Ymd, asOf: Ymd): { years: number; months: number; days: number } {
  // Estimate whole months from the Y/M difference, then correct using the anchor date.
  let totalMonths = Math.max(0, (asOf.year - dob.year) * 12 + (asOf.month - dob.month));
  while (totalMonths > 0 && diffDays(addMonthsClamped(dob, totalMonths), asOf) < 0) {
    totalMonths -= 1;
  }
  while (diffDays(addMonthsClamped(dob, totalMonths + 1), asOf) >= 0) {
    totalMonths += 1;
  }
  const anchor = addMonthsClamped(dob, totalMonths);
  return {
    years: Math.floor(totalMonths / 12),
    months: totalMonths % 12,
    days: diffDays(anchor, asOf),
  };
}

/** Birthday date in a given year: 29 February becomes 28 February in non-leap years. */
function birthdayInYear(year: number, dob: Ymd): Ymd {
  if (dob.month === 2 && dob.day === 29 && !isLeapYear(year)) {
    return { year, month: 2, day: 28 };
  }
  return { year, month: dob.month, day: dob.day };
}

function nextBirthdayFrom(dob: Ymd, asOf: Ymd): NextBirthday | null {
  let candidate = birthdayInYear(asOf.year, dob);
  const untilCandidate = diffDays(asOf, candidate);
  // Birthday today (29 February births land on 28 February in non-leap years).
  if (untilCandidate === 0) return null;
  if (untilCandidate < 0) {
    candidate = birthdayInYear(asOf.year + 1, dob);
  }
  const utc = makeUtc(candidate.year, candidate.month, candidate.day);
  return {
    days: diffDays(asOf, candidate),
    weekday: WEEKDAYS[utc.getUTCDay()],
    date: formatIso(candidate),
  };
}

/**
 * Calculate exact age and the next birthday countdown for a date of birth
 * (`YYYY-MM-DD`) as on a reference date (`YYYY-MM-DD`).
 */
export function calculateAge(dobIso: string, asOfIso: string): AgeResult {
  const dob = parseIsoDate(dobIso);
  if (!dob) return { ok: false, error: 'Enter a valid date of birth (YYYY-MM-DD).' };
  const asOf = parseIsoDate(asOfIso);
  if (!asOf) return { ok: false, error: 'Enter a valid “age as on” date (YYYY-MM-DD).' };

  const totalDays = diffDays(dob, asOf);
  if (totalDays < 0) {
    return { ok: false, error: 'Date of birth cannot be after the “age as on” date.' };
  }

  const { years, months, days } = calendarDiff(dob, asOf);
  const bornUtc = makeUtc(dob.year, dob.month, dob.day);

  return {
    ok: true,
    years,
    months,
    days,
    totalDays,
    totalWeeks: Math.floor(totalDays / 7),
    totalMonths: years * 12 + months,
    totalHours: totalDays * 24,
    bornWeekday: WEEKDAYS[bornUtc.getUTCDay()],
    nextBirthday: nextBirthdayFrom(dob, asOf),
  };
}
