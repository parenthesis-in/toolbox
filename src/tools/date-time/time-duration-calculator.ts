/**
 * Pure time-duration arithmetic (no React, no DOM, no clock reads).
 *
 * All values are wall-clock times on a 24-hour day, so the module works with
 * plain minute counts and never touches time zones or daylight saving.
 *
 * Rules
 * -----
 * - `parseTimeToMinutes('09:30')` → 570. The input must look like H:MM or
 *   HH:MM with hours 0–23 and minutes 0–59; anything else returns null.
 * - `durationBetweenTimes({ start, end, breakMinutes, nextDay })`:
 *     - With nextDay = false, end must be on or after start. Equal times give
 *       a zero-length duration; an earlier end is an error.
 *     - With nextDay = true the end clock time is read as tomorrow's, which
 *       adds 24 hours. This also works when end is later than start (for
 *       example 09:00 → 17:00 the next day is 32 hours).
 *     - The break is deducted from the gross span and may be zero. A break
 *       longer than the span is an error; a break equal to the span leaves a
 *       zero duration.
 * - `addDurationToTime(start, hours, minutes)` adds whole hours and minutes
 *   to a clock time and wraps past midnight, reporting how many days were
 *   crossed.
 */

export interface DurationInput {
  /** Start clock time as HH:MM (24-hour). */
  start: string;
  /** End clock time as HH:MM (24-hour). */
  end: string;
  /** Unpaid break in whole minutes, deducted from the span. Defaults to 0. */
  breakMinutes?: number;
  /** Read the end time as tomorrow's clock time (+24 hours). Defaults to false. */
  nextDay?: boolean;
}

export interface DurationSuccess {
  ok: true;
  /** Gross span minus the break, in minutes. */
  totalMinutes: number;
  /** Whole hours in the net duration: floor(totalMinutes / 60). */
  hours: number;
  /** Minutes left after the whole hours: totalMinutes % 60. */
  minutes: number;
  /** Net duration expressed in decimal hours (totalMinutes / 60, unrounded). */
  decimalHours: number;
  /** Net duration as H:MM, e.g. "8:00" or "0:45". */
  hhmm: string;
  /** Net duration in seconds: totalMinutes × 60. */
  totalSeconds: number;
  /** Span between start and end before the break was deducted. */
  grossMinutes: number;
  /** Break that was deducted (whole minutes). */
  breakMinutes: number;
  /** Whether the end time was treated as tomorrow's. */
  nextDay: boolean;
}

export interface DurationFailure {
  ok: false;
  error: string;
}

export type DurationResult = DurationSuccess | DurationFailure;

export interface AddDurationSuccess {
  ok: true;
  /** Resulting clock time as HH:MM on a 24-hour clock. */
  time: string;
  /** Total minutes from midnight of the starting day (start + added). */
  minutes: number;
  /** How many midnights were crossed (0 for same-day results). */
  daysAdded: number;
}

export interface AddDurationFailure {
  ok: false;
  error: string;
}

export type AddDurationResult = AddDurationSuccess | AddDurationFailure;

const MINUTES_PER_DAY = 1440;
const TIME_RE = /^(\d{1,2}):(\d{2})$/;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Parse a 24-hour clock time ("9:05" or "09:05") into minutes from midnight.
 * Returns null for malformed strings or out-of-range hours/minutes.
 */
export function parseTimeToMinutes(hhmm: string): number | null {
  const match = TIME_RE.exec(hhmm.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

/**
 * Format a duration in minutes as H:MM (hours are not zero-padded, minutes are).
 * Non-finite or negative values are treated as zero.
 *
 *   formatHM(480) → "8:00"
 *   formatHM(45)  → "0:45"
 */
export function formatHM(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '0:00';
  const rounded = Math.round(minutes);
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  return `${hours}:${pad2(mins)}`;
}

/**
 * Duration between two clock times, optionally spread over midnight and with a
 * break deducted.
 *
 *   durationBetweenTimes({ start: '09:00', end: '17:30', breakMinutes: 30 })
 *     → { ok: true, totalMinutes: 480, hours: 8, minutes: 0, decimalHours: 8,
 *         hhmm: '8:00', totalSeconds: 28800, grossMinutes: 510, breakMinutes: 30, nextDay: false }
 */
export function durationBetweenTimes(input: DurationInput): DurationResult {
  const startMinutes = parseTimeToMinutes(input.start);
  if (startMinutes === null) {
    return { ok: false, error: 'Enter a valid start time between 00:00 and 23:59.' };
  }
  const endMinutes = parseTimeToMinutes(input.end);
  if (endMinutes === null) {
    return { ok: false, error: 'Enter a valid end time between 00:00 and 23:59.' };
  }

  const rawBreak = input.breakMinutes ?? 0;
  if (!Number.isFinite(rawBreak) || rawBreak < 0) {
    return { ok: false, error: 'Break minutes must be zero or a positive number.' };
  }
  const breakMinutes = Math.round(rawBreak);

  const nextDay = input.nextDay === true;
  let grossMinutes: number;
  if (nextDay) {
    grossMinutes = endMinutes + MINUTES_PER_DAY - startMinutes;
  } else if (endMinutes < startMinutes) {
    return {
      ok: false,
      error:
        'The end time is earlier than the start time. Tick "End time is on the next day" or swap the two times.',
    };
  } else {
    grossMinutes = endMinutes - startMinutes;
  }

  if (breakMinutes > grossMinutes) {
    return {
      ok: false,
      error: `The break (${breakMinutes} min) is longer than the ${formatHM(
        grossMinutes,
      )} between start and end. Shorten the break or widen the time range.`,
    };
  }

  const totalMinutes = grossMinutes - breakMinutes;
  return {
    ok: true,
    totalMinutes,
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
    decimalHours: totalMinutes / 60,
    hhmm: formatHM(totalMinutes),
    totalSeconds: totalMinutes * 60,
    grossMinutes,
    breakMinutes,
    nextDay,
  };
}

/**
 * Add whole hours and minutes to a clock time, wrapping past midnight.
 *
 *   addDurationToTime('23:30', 1, 0) → { ok: true, time: '00:30', minutes: 1470, daysAdded: 1 }
 *   addDurationToTime('09:00', 2, 30) → { ok: true, time: '11:30', minutes: 690, daysAdded: 0 }
 */
export function addDurationToTime(start: string, hours: number, minutes: number): AddDurationResult {
  const startMinutes = parseTimeToMinutes(start);
  if (startMinutes === null) {
    return { ok: false, error: 'Enter a valid start time between 00:00 and 23:59.' };
  }
  if (!Number.isFinite(hours) || !Number.isInteger(hours) || hours < 0) {
    return { ok: false, error: 'Hours must be a whole number of zero or more.' };
  }
  if (!Number.isFinite(minutes) || !Number.isInteger(minutes) || minutes < 0) {
    return { ok: false, error: 'Extra minutes must be a whole number of zero or more.' };
  }

  const total = startMinutes + hours * 60 + minutes;
  const daysAdded = Math.floor(total / MINUTES_PER_DAY);
  const minutesInDay = total % MINUTES_PER_DAY;
  const resultHours = Math.floor(minutesInDay / 60);
  const resultMinutes = minutesInDay % 60;

  return {
    ok: true,
    time: `${pad2(resultHours)}:${pad2(resultMinutes)}`,
    minutes: total,
    daysAdded,
  };
}
