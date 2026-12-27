/**
 * Pure Unix timestamp helpers for the Unix Timestamp Converter tool.
 *
 * A Unix timestamp counts time since 1970-01-01T00:00:00Z. This module converts
 * in both directions without touching the network, using explicit ranges and
 * a documented auto-detect rule instead of guessing silently.
 */

export type TimestampUnit = 'auto' | 'seconds' | 'milliseconds';

export type ResolvedUnit = 'seconds' | 'milliseconds';

/** Values with an absolute value at or above this are treated as milliseconds in Auto mode. */
export const MILLISECONDS_AUTO_THRESHOLD = 1e11;

/** ECMAScript Date range: ±8.64e15 ms (roughly 271,821 BCE to 275,760 CE). */
export const MAX_DATE_MILLISECONDS = 8.64e15;

const NUMERIC_RE = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/;
const LOCAL_DATE_TIME_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/;

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const MONTH_DAYS = 30.44;
const YEAR_DAYS = 365.25;

const OUT_OF_RANGE_ERROR =
  'Timestamp is out of range. Supported dates run from about 271,821 BCE to 275,760 CE.';

export interface UnixConversionSuccess {
  ok: true;
  /** Epoch milliseconds (integer). */
  milliseconds: number;
  /** Epoch seconds; fractional when the input had sub-second precision. */
  seconds: number;
  /** The unit that was actually applied after auto-detection. */
  resolvedUnit: ResolvedUnit;
  /** ISO 8601 in UTC, e.g. 2023-11-14T22:13:20.000Z. */
  iso: string;
  /** Compact UTC rendering, e.g. 2023-11-14 22:13:20 UTC. */
  utc: string;
  /** English weekday name in UTC, e.g. Tuesday. */
  weekday: string;
  /** Human relative phrase against `now`, e.g. "in 3 days" or "5 years ago". */
  relative: string;
}

export interface UnixConversionFailure {
  ok: false;
  error: string;
}

export type UnixConversionResult = UnixConversionSuccess | UnixConversionFailure;

export interface ZonedParts {
  weekday: string;
  /** e.g. "14 Nov 2023" */
  date: string;
  /** 24-hour clock, e.g. "22:13:20" */
  time: string;
  /** Short zone label, e.g. "UTC" or "GMT+5:30". */
  timeZoneName: string;
}

export interface DateTimestampSuccess {
  ok: true;
  milliseconds: number;
  seconds: number;
  iso: string;
  utc: string;
  weekday: string;
}

export interface DateTimestampFailure {
  ok: false;
  error: string;
}

export type DateTimestampResult = DateTimestampSuccess | DateTimestampFailure;

/** Compact UTC rendering derived from an ISO 8601 string. */
export function formatUtcDateTime(iso: string): string {
  const [datePart, timePart = ''] = iso.split('T');
  return `${datePart} ${timePart.slice(0, 8)} UTC`;
}

/** Weekday name in UTC, independent of the device time zone. */
export function utcWeekday(milliseconds: number): string {
  return new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' }).format(new Date(milliseconds));
}

/**
 * Calendar fields for an instant in a chosen time zone. Omit `timeZone` for the
 * device's local zone. Uses formatToParts so the output is stable across locales.
 */
export function getZonedParts(
  milliseconds: number,
  timeZone?: string,
  locale = 'en-US',
): ZonedParts {
  const formatter = new Intl.DateTimeFormat(locale, {
    timeZone,
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    timeZoneName: 'short',
  });
  const parts = formatter.formatToParts(new Date(milliseconds));
  const pick = (type: Intl.DateTimeFormatPartTypes): string => parts.find((part) => part.type === type)?.value ?? '';
  return {
    weekday: pick('weekday'),
    date: `${pick('day')} ${pick('month')} ${pick('year')}`,
    time: `${pick('hour')}:${pick('minute')}:${pick('second')}`,
    timeZoneName: pick('timeZoneName'),
  };
}

/**
 * Approximate relative phrase between two instants.
 * Seconds, minutes, hours and days are floored; months and years are rounded.
 */
export function formatRelativeTime(targetMs: number, nowMs: number): string {
  if (!Number.isFinite(targetMs) || !Number.isFinite(nowMs)) return '';
  const diff = targetMs - nowMs;
  const abs = Math.abs(diff);
  if (abs < SECOND) return 'just now';

  const future = diff > 0;
  const days = abs / DAY;
  let value: number;
  let unit: 'second' | 'minute' | 'hour' | 'day' | 'month' | 'year';

  if (abs < MINUTE) {
    value = Math.floor(abs / SECOND);
    unit = 'second';
  } else if (abs < HOUR) {
    value = Math.floor(abs / MINUTE);
    unit = 'minute';
  } else if (abs < DAY) {
    value = Math.floor(abs / HOUR);
    unit = 'hour';
  } else if (days < 30) {
    value = Math.floor(days);
    unit = 'day';
  } else if (days < 365) {
    const months = Math.round(days / MONTH_DAYS);
    if (months < 12) {
      value = Math.max(1, months);
      unit = 'month';
    } else {
      value = Math.max(1, Math.round(days / YEAR_DAYS));
      unit = 'year';
    }
  } else {
    value = Math.max(1, Math.round(days / YEAR_DAYS));
    unit = 'year';
  }

  const phrase = `${value} ${unit}${value === 1 ? '' : 's'}`;
  return future ? `in ${phrase}` : `${phrase} ago`;
}

function outOfRange(): UnixConversionFailure {
  return { ok: false, error: OUT_OF_RANGE_ERROR };
}

/**
 * Convert a Unix timestamp (seconds or milliseconds) to readable forms.
 *
 * Auto mode: an absolute value of 100,000,000,000 (1e11) or more is read as
 * milliseconds, anything smaller as seconds. That puts 10-digit values in
 * seconds (until year 5138) and 13-digit values in milliseconds (since 1973).
 * Negative values count backwards from 1970-01-01T00:00:00Z.
 */
export function convertUnixTimestamp(
  input: string | number,
  unit: TimestampUnit = 'auto',
  now: number | Date = Date.now(),
): UnixConversionResult {
  let value: number;
  if (typeof input === 'number') {
    value = input;
  } else {
    const trimmed = input.trim();
    if (trimmed === '') return { ok: false, error: 'Enter a Unix timestamp, for example 1700000000.' };
    if (!NUMERIC_RE.test(trimmed)) {
      const shown = trimmed.length > 24 ? `${trimmed.slice(0, 24)}…` : trimmed;
      return {
        ok: false,
        error: `“${shown}” is not a Unix timestamp. Use digits only (an optional minus sign is allowed), for example 1700000000.`,
      };
    }
    value = Number(trimmed);
  }

  if (!Number.isFinite(value)) return outOfRange();

  const resolvedUnit: ResolvedUnit =
    unit === 'auto' ? (Math.abs(value) >= MILLISECONDS_AUTO_THRESHOLD ? 'milliseconds' : 'seconds') : unit;

  const milliseconds = Math.trunc(resolvedUnit === 'seconds' ? value * 1000 : value);
  if (!Number.isFinite(milliseconds) || Math.abs(milliseconds) > MAX_DATE_MILLISECONDS) return outOfRange();

  const date = new Date(milliseconds);
  if (Number.isNaN(date.getTime())) return outOfRange();

  const iso = date.toISOString();
  const nowMs = now instanceof Date ? now.getTime() : now;
  return {
    ok: true,
    milliseconds,
    seconds: milliseconds / 1000,
    resolvedUnit,
    iso,
    utc: formatUtcDateTime(iso),
    weekday: utcWeekday(milliseconds),
    relative: formatRelativeTime(milliseconds, nowMs),
  };
}

/** Convert a Date to Unix seconds and milliseconds (UTC-safe). */
export function dateToTimestamp(date: Date): DateTimestampResult {
  const milliseconds = date instanceof Date ? date.getTime() : Number.NaN;
  if (!Number.isFinite(milliseconds)) {
    return { ok: false, error: 'That date is not valid. Pick a date and time to convert.' };
  }
  const iso = date.toISOString();
  return {
    ok: true,
    milliseconds,
    seconds: Math.floor(milliseconds / 1000),
    iso,
    utc: formatUtcDateTime(iso),
    weekday: utcWeekday(milliseconds),
  };
}

/**
 * Parse the value of an <input type="datetime-local"> as local time.
 * Returns null for impossible dates such as 2023-02-30 or 25:00.
 */
export function parseDateTimeLocal(value: string): Date | null {
  const match = LOCAL_DATE_TIME_RE.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = match[6] === undefined ? 0 : Number(match[6]);
  const millisecond = match[7] === undefined ? 0 : Number(match[7].padEnd(3, '0'));
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) return null;

  const date = new Date(year, month - 1, day, hour, minute, second, millisecond);
  if (year >= 0 && year < 100) date.setFullYear(year);
  // Reject dates that rolled over, e.g. February 30 becoming March 2.
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date;
}

/** Format a Date as a local datetime-local input value (YYYY-MM-DDTHH:mm:ss). */
export function toDateTimeLocalValue(date: Date): string {
  const pad = (value: number, length = 2): string => String(value).padStart(length, '0');
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
