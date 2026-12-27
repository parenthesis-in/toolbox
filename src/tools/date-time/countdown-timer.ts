/**
 * Pure countdown maths (no React, no DOM, no hidden clock reads).
 *
 * Every function takes the current time (`nowMs`) as an argument so the same
 * inputs always produce the same output and tests can pin a fixed instant.
 *
 * - `getRemaining(targetMs, nowMs)` splits the milliseconds left into whole
 *   days, hours, minutes and seconds. A target at or before `nowMs` is done.
 * - `formatCountdown(remaining)` renders "HH:MM:SS", or "Dd HH:MM:SS" once at
 *   least one full day is left.
 * - `parseTarget(dateStr, timeStr)` builds a timestamp from a YYYY-MM-DD date
 *   and an HH:MM (optionally HH:MM:SS) time in the viewer's local time zone.
 *   It returns null for malformed or impossible dates such as 2026-02-30.
 * - `progressFraction(startMs, targetMs, nowMs)` is the share of the wait that
 *   has already passed, clamped to the 0–1 range.
 */

export interface CountdownRemaining {
  /** True once the target moment has arrived or passed. */
  done: boolean;
  /** Milliseconds left (0 when done). */
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export interface LocalDateTimeParts {
  /** YYYY-MM-DD in local time. */
  date: string;
  /** HH:MM in local time (24-hour). */
  time: string;
}

const MS_PER_SECOND = 1000;
const MS_PER_MINUTE = 60 * MS_PER_SECOND;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Break the wait between `nowMs` and `targetMs` into days, hours, minutes and
 * seconds. Partial seconds are floored, so 1 500 ms left reads as 1 second.
 */
export function getRemaining(targetMs: number, nowMs: number): CountdownRemaining {
  if (!Number.isFinite(targetMs) || !Number.isFinite(nowMs)) {
    return { done: true, totalMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const totalMs = targetMs - nowMs;
  if (totalMs <= 0) {
    return { done: true, totalMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  return {
    done: false,
    totalMs,
    days: Math.floor(totalMs / MS_PER_DAY),
    hours: Math.floor((totalMs % MS_PER_DAY) / MS_PER_HOUR),
    minutes: Math.floor((totalMs % MS_PER_HOUR) / MS_PER_MINUTE),
    seconds: Math.floor((totalMs % MS_PER_MINUTE) / MS_PER_SECOND),
  };
}

/**
 * Format a remaining-time breakdown for labels and copyable summaries.
 *
 *   { days: 0, hours: 1, minutes: 2, seconds: 3 } → "01:02:03"
 *   { days: 2, hours: 3, minutes: 4, seconds: 5 } → "2d 03:04:05"
 */
export function formatCountdown(remaining: Pick<CountdownRemaining, 'days' | 'hours' | 'minutes' | 'seconds'>): string {
  const days = Math.max(0, Math.floor(remaining.days));
  const hours = Math.max(0, Math.floor(remaining.hours));
  const minutes = Math.max(0, Math.floor(remaining.minutes));
  const seconds = Math.max(0, Math.floor(remaining.seconds));
  const clock = `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  return days > 0 ? `${days}d ${clock}` : clock;
}

/**
 * Turn a YYYY-MM-DD date and an HH:MM (or HH:MM:SS) time into a local-time
 * epoch timestamp in milliseconds. Returns null when either part is invalid.
 */
export function parseTarget(dateStr: string, timeStr: string): number | null {
  const dateMatch = DATE_RE.exec(dateStr.trim());
  const timeMatch = TIME_RE.exec(timeStr.trim());
  if (!dateMatch || !timeMatch) return null;

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2]);
  const seconds = timeMatch[3] === undefined ? 0 : Number(timeMatch[3]);

  if (year < 100 || year > 9999) return null;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  if (hours > 23 || minutes > 59 || seconds > 59) return null;

  const date = new Date(year, month - 1, day, hours, minutes, seconds, 0);
  // Reject dates that JavaScript silently rolled over (e.g. 31 February).
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  const ms = date.getTime();
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Share of the wait that has already elapsed, from 0 (just started) to 1
 * (target reached). Never returns NaN, even for a zero-length or backwards wait.
 */
export function progressFraction(startMs: number, targetMs: number, nowMs: number): number {
  if (!Number.isFinite(startMs) || !Number.isFinite(targetMs) || !Number.isFinite(nowMs)) return 0;
  const total = targetMs - startMs;
  if (total <= 0) return nowMs >= targetMs ? 1 : 0;
  const elapsed = nowMs - startMs;
  if (elapsed <= 0) return 0;
  if (elapsed >= total) return 1;
  return elapsed / total;
}

/** Split an epoch timestamp into local YYYY-MM-DD and HH:MM strings. */
export function splitLocalDateTime(ms: number): LocalDateTimeParts {
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) return { date: '', time: '' };
  return {
    date: `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`,
    time: `${pad2(date.getHours())}:${pad2(date.getMinutes())}`,
  };
}

/** Local timestamp for 09:00 tomorrow relative to `nowMs`. */
export function tomorrowAtNine(nowMs: number): number {
  if (!Number.isFinite(nowMs)) return Number.NaN;
  const now = new Date(nowMs);
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0, 0, 0).getTime();
}

/** Local timestamp for midnight on 1 January of the next calendar year. */
export function nextNewYear(nowMs: number): number {
  if (!Number.isFinite(nowMs)) return Number.NaN;
  const now = new Date(nowMs);
  return new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0, 0).getTime();
}
