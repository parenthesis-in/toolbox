import { describe, expect, it } from 'vitest';
import {
  formatCountdown,
  getRemaining,
  nextNewYear,
  parseTarget,
  progressFraction,
  splitLocalDateTime,
  tomorrowAtNine,
} from './countdown-timer';

const FIXED_NOW = 1_800_000_000_000; // 2027-01-15T08:00:00.000Z

describe('getRemaining', () => {
  it('breaks a future target into days, hours, minutes and seconds', () => {
    const target = FIXED_NOW + ((1 * 24 + 2) * 3600 + 3 * 60 + 4) * 1000;
    expect(getRemaining(target, FIXED_NOW)).toEqual({
      done: false,
      totalMs: 93_784_000,
      days: 1,
      hours: 2,
      minutes: 3,
      seconds: 4,
    });
  });

  it('returns only hours, minutes and seconds when less than a day is left', () => {
    const target = FIXED_NOW + (5 * 3600 + 6 * 60 + 7) * 1000;
    expect(getRemaining(target, FIXED_NOW)).toEqual({
      done: false,
      totalMs: 18_367_000,
      days: 0,
      hours: 5,
      minutes: 6,
      seconds: 7,
    });
  });

  it('floors partial seconds so the displayed second does not round up', () => {
    const r = getRemaining(FIXED_NOW + 1900, FIXED_NOW);
    expect(r).toMatchObject({ done: false, totalMs: 1900, hours: 0, minutes: 0, seconds: 1 });
    expect(getRemaining(FIXED_NOW + 999, FIXED_NOW).seconds).toBe(0);
  });

  it('is done exactly at the target with all fields zero', () => {
    expect(getRemaining(FIXED_NOW, FIXED_NOW)).toEqual({
      done: true,
      totalMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
  });

  it('stays done and never negative for a target in the past', () => {
    const r = getRemaining(FIXED_NOW - 5 * 60_000, FIXED_NOW);
    expect(r).toEqual({ done: true, totalMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0 });
  });

  it('handles invalid timestamps as done', () => {
    expect(getRemaining(Number.NaN, FIXED_NOW).done).toBe(true);
    expect(getRemaining(FIXED_NOW, Number.POSITIVE_INFINITY).done).toBe(true);
  });

  it('handles multi-day waits', () => {
    const target = FIXED_NOW + 10 * 86_400_000 + 90_000;
    expect(getRemaining(target, FIXED_NOW)).toMatchObject({ done: false, days: 10, hours: 0, minutes: 1, seconds: 30 });
  });
});

describe('formatCountdown', () => {
  it('formats under a day as HH:MM:SS', () => {
    expect(formatCountdown({ days: 0, hours: 0, minutes: 0, seconds: 0 })).toBe('00:00:00');
    expect(formatCountdown({ days: 0, hours: 1, minutes: 2, seconds: 3 })).toBe('01:02:03');
    expect(formatCountdown({ days: 0, hours: 23, minutes: 59, seconds: 59 })).toBe('23:59:59');
  });

  it('prefixes days once a full day is left', () => {
    expect(formatCountdown({ days: 1, hours: 0, minutes: 0, seconds: 0 })).toBe('1d 00:00:00');
    expect(formatCountdown({ days: 12, hours: 7, minutes: 8, seconds: 9 })).toBe('12d 07:08:09');
  });

  it('guards negative and fractional fields', () => {
    expect(formatCountdown({ days: -1, hours: -2, minutes: -3, seconds: -4 })).toBe('00:00:00');
    expect(formatCountdown({ days: 0, hours: 1.9, minutes: 2.5, seconds: 3.7 })).toBe('01:02:03');
  });

  it('works directly with the output of getRemaining', () => {
    const target = FIXED_NOW + (3 * 86_400 + 4 * 3600 + 5 * 60 + 6) * 1000;
    expect(formatCountdown(getRemaining(target, FIXED_NOW))).toBe('3d 04:05:06');
  });
});

describe('parseTarget', () => {
  it('parses a local date and time into epoch milliseconds', () => {
    const ms = parseTarget('2027-03-15', '14:30');
    expect(ms).not.toBeNull();
    if (ms === null) return;
    const d = new Date(ms);
    expect(d.getFullYear()).toBe(2027);
    expect(d.getMonth()).toBe(2);
    expect(d.getDate()).toBe(15);
    expect(d.getHours()).toBe(14);
    expect(d.getMinutes()).toBe(30);
    expect(d.getSeconds()).toBe(0);
    expect(d.getMilliseconds()).toBe(0);
  });

  it('accepts optional seconds and single-digit hours', () => {
    const ms = parseTarget('2027-03-15', '9:05:07');
    expect(ms).not.toBeNull();
    if (ms === null) return;
    const d = new Date(ms);
    expect([d.getHours(), d.getMinutes(), d.getSeconds()]).toEqual([9, 5, 7]);
  });

  it('handles leap days and year boundaries', () => {
    expect(parseTarget('2028-02-29', '00:00')).not.toBeNull();
    expect(parseTarget('2026-12-31', '23:59')).not.toBeNull();
    expect(parseTarget('2027-01-01', '00:00')).toBe((parseTarget('2026-12-31', '23:59') ?? 0) + 60_000);
  });

  it('rejects malformed or impossible dates and times', () => {
    expect(parseTarget('', '10:00')).toBeNull();
    expect(parseTarget('2027-03-15', '')).toBeNull();
    expect(parseTarget('15-03-2027', '10:00')).toBeNull();
    expect(parseTarget('2027-3-15', '10:00')).toBeNull();
    expect(parseTarget('2027-02-30', '10:00')).toBeNull();
    expect(parseTarget('2027-13-01', '10:00')).toBeNull();
    expect(parseTarget('2027-00-10', '10:00')).toBeNull();
    expect(parseTarget('2026-02-29', '10:00')).toBeNull();
    expect(parseTarget('2027-03-15', '24:00')).toBeNull();
    expect(parseTarget('2027-03-15', '12:60')).toBeNull();
    expect(parseTarget('2027-03-15', '12:30:60')).toBeNull();
    expect(parseTarget('not-a-date', '10:00')).toBeNull();
  });

  it('round-trips with splitLocalDateTime', () => {
    const ms = parseTarget('2027-07-04', '08:45');
    expect(ms).not.toBeNull();
    expect(splitLocalDateTime(ms ?? 0)).toEqual({ date: '2027-07-04', time: '08:45' });
  });
});

describe('progressFraction', () => {
  it('is 0 at the start and 1 at or past the target', () => {
    const start = FIXED_NOW;
    const target = start + 10_000;
    expect(progressFraction(start, target, start)).toBe(0);
    expect(progressFraction(start, target, start + 2500)).toBeCloseTo(0.25, 10);
    expect(progressFraction(start, target, start + 5000)).toBeCloseTo(0.5, 10);
    expect(progressFraction(start, target, target)).toBe(1);
    expect(progressFraction(start, target, target + 99_000)).toBe(1);
  });

  it('clamps to 0 before the start and 1 after the target', () => {
    const start = FIXED_NOW;
    const target = start + 1000;
    expect(progressFraction(start, target, start - 5000)).toBe(0);
  });

  it('handles zero-length and backwards waits without NaN', () => {
    expect(progressFraction(FIXED_NOW, FIXED_NOW, FIXED_NOW)).toBe(1);
    expect(progressFraction(FIXED_NOW, FIXED_NOW, FIXED_NOW - 1)).toBe(0);
    expect(progressFraction(FIXED_NOW, FIXED_NOW - 1000, FIXED_NOW)).toBe(1);
    expect(progressFraction(FIXED_NOW, FIXED_NOW - 1000, FIXED_NOW - 2000)).toBe(0);
    expect(progressFraction(Number.NaN, FIXED_NOW, FIXED_NOW)).toBe(0);
  });
});

describe('presets and local-time helpers', () => {
  it('splitLocalDateTime pads months, days, hours and minutes', () => {
    const ms = new Date(2027, 0, 5, 7, 8, 59).getTime();
    expect(splitLocalDateTime(ms)).toEqual({ date: '2027-01-05', time: '07:08' });
    expect(splitLocalDateTime(Number.NaN)).toEqual({ date: '', time: '' });
  });

  it('tomorrowAtNine returns 09:00 on the following local calendar day', () => {
    const now = new Date(2026, 11, 31, 23, 30, 0, 0).getTime();
    const target = tomorrowAtNine(now);
    const d = new Date(target);
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()]).toEqual([2027, 0, 1, 9, 0]);
    expect(target).toBe(new Date(2027, 0, 1, 9, 0, 0, 0).getTime());
  });

  it('nextNewYear returns local midnight on 1 January of the next year', () => {
    const now = new Date(2026, 11, 27, 18, 0, 0, 0).getTime();
    const target = nextNewYear(now);
    const d = new Date(target);
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()]).toEqual([
      2027, 0, 1, 0, 0, 0,
    ]);
    expect(target - now).toBe((4 * 24 + 6) * 3600 * 1000);
  });

  it('preset helpers return NaN for invalid input', () => {
    expect(Number.isNaN(tomorrowAtNine(Number.NaN))).toBe(true);
    expect(Number.isNaN(nextNewYear(Number.NaN))).toBe(true);
  });
});
