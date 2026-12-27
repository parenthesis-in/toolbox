import { describe, expect, it } from 'vitest';
import {
  MAX_DATE_MILLISECONDS,
  MILLISECONDS_AUTO_THRESHOLD,
  convertUnixTimestamp,
  dateToTimestamp,
  formatRelativeTime,
  formatUtcDateTime,
  getZonedParts,
  parseDateTimeLocal,
  toDateTimeLocalValue,
  utcWeekday,
} from './unix-timestamp-converter';

const NOW = Date.UTC(2026, 11, 27, 12, 0, 0);

describe('convertUnixTimestamp — seconds and milliseconds', () => {
  it('converts the canonical 1700000000 seconds', () => {
    const result = convertUnixTimestamp('1700000000', 'seconds', NOW);
    expect(result).toEqual({
      ok: true,
      milliseconds: 1700000000000,
      seconds: 1700000000,
      resolvedUnit: 'seconds',
      iso: '2023-11-14T22:13:20.000Z',
      utc: '2023-11-14 22:13:20 UTC',
      weekday: 'Tuesday',
      relative: '3 years ago',
    });
  });

  it('converts milliseconds explicitly', () => {
    const result = convertUnixTimestamp('1700000000123', 'milliseconds', NOW);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.milliseconds).toBe(1700000000123);
      expect(result.seconds).toBe(1700000000.123);
      expect(result.iso).toBe('2023-11-14T22:13:20.123Z');
      expect(result.resolvedUnit).toBe('milliseconds');
    }
  });

  it('keeps sub-second precision for fractional seconds', () => {
    const result = convertUnixTimestamp('1700000000.25', 'seconds', NOW);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.milliseconds).toBe(1700000000250);
      expect(result.iso).toBe('2023-11-14T22:13:20.250Z');
    }
  });

  it('reads 1700000000 as milliseconds when the unit is forced', () => {
    const result = convertUnixTimestamp('1700000000', 'milliseconds', NOW);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.iso).toBe('1970-01-20T16:13:20.000Z');
  });

  it('honours a forced seconds unit even for 13-digit values that stay in range', () => {
    const result = convertUnixTimestamp('1700000000000', 'seconds', NOW);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.resolvedUnit).toBe('seconds');
      expect(result.milliseconds).toBe(1700000000000 * 1000);
      expect(result.iso).toBe('+055840-11-08T22:13:20.000Z');
    }
  });

  it('accepts numeric input and surrounding whitespace', () => {
    const fromNumber = convertUnixTimestamp(1700000000, 'auto', NOW);
    const fromString = convertUnixTimestamp('  1700000000  ', 'auto', NOW);
    expect(fromNumber.ok && fromString.ok).toBe(true);
    if (fromNumber.ok && fromString.ok) expect(fromNumber.iso).toBe(fromString.iso);
  });
});

describe('convertUnixTimestamp — auto detection', () => {
  it('treats values below the threshold as seconds', () => {
    const result = convertUnixTimestamp('1700000000', 'auto', NOW);
    expect(result.ok && result.resolvedUnit).toBe('seconds');
  });

  it('treats 13-digit values as milliseconds', () => {
    const result = convertUnixTimestamp('1700000000000', 'auto', NOW);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.resolvedUnit).toBe('milliseconds');
      expect(result.iso).toBe('2023-11-14T22:13:20.000Z');
    }
  });

  it('switches exactly at 1e11', () => {
    const below = convertUnixTimestamp(MILLISECONDS_AUTO_THRESHOLD - 1, 'auto', NOW);
    const at = convertUnixTimestamp(MILLISECONDS_AUTO_THRESHOLD, 'auto', NOW);
    expect(below.ok && below.resolvedUnit).toBe('seconds');
    expect(at.ok && at.resolvedUnit).toBe('milliseconds');
  });

  it('auto-detects negative millisecond timestamps by magnitude', () => {
    const result = convertUnixTimestamp('-1700000000000', 'auto', NOW);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.resolvedUnit).toBe('milliseconds');
      expect(result.iso).toBe('1916-02-18T01:46:40.000Z');
    }
  });
});

describe('convertUnixTimestamp — zero, negative and relative time', () => {
  it('converts zero to the Unix epoch', () => {
    const result = convertUnixTimestamp('0', 'auto', NOW);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.iso).toBe('1970-01-01T00:00:00.000Z');
      expect(result.weekday).toBe('Thursday');
      expect(result.milliseconds).toBe(0);
    }
  });

  it('handles negative seconds before the epoch', () => {
    const result = convertUnixTimestamp('-86400', 'auto', NOW);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.iso).toBe('1969-12-31T00:00:00.000Z');
      expect(result.weekday).toBe('Wednesday');
      expect(result.milliseconds).toBe(-86400000);
    }
  });

  it('reports a future timestamp relative to the supplied now', () => {
    const target = Math.floor(NOW / 1000) + 3 * 86400;
    const result = convertUnixTimestamp(target, 'seconds', NOW);
    expect(result.ok && result.relative).toBe('in 3 days');
  });

  it('reports five years in the past using a fixed now', () => {
    const fiveYearsAgo = Date.UTC(2021, 11, 27, 12, 0, 0);
    const result = convertUnixTimestamp(Math.floor(fiveYearsAgo / 1000), 'seconds', NOW);
    expect(result.ok && result.relative).toBe('5 years ago');
  });

  it('accepts a Date as now', () => {
    const result = convertUnixTimestamp(0, 'seconds', new Date(NOW));
    expect(result.ok && result.relative).toBe('57 years ago');
  });
});

describe('convertUnixTimestamp — invalid input', () => {
  it('rejects empty input', () => {
    const result = convertUnixTimestamp('   ', 'auto', NOW);
    expect(result).toEqual({ ok: false, error: 'Enter a Unix timestamp, for example 1700000000.' });
  });

  it.each(['abc', '12,345', '1e9', '1700-00-00', '12.34.56', '0x10'])('rejects %s', (input) => {
    const result = convertUnixTimestamp(input, 'auto', NOW);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/is not a Unix timestamp/);
  });

  it('truncates very long invalid input in the error message', () => {
    const result = convertUnixTimestamp('not-a-number-'.repeat(10), 'auto', NOW);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.length).toBeLessThan(140);
  });

  it('rejects values beyond the ECMAScript Date range', () => {
    const tooBig = convertUnixTimestamp(String(MAX_DATE_MILLISECONDS + 1), 'milliseconds', NOW);
    expect(tooBig.ok).toBe(false);
    if (!tooBig.ok) expect(tooBig.error).toMatch(/out of range/);

    const secondsTooBig = convertUnixTimestamp('99999999999999', 'seconds', NOW);
    expect(secondsTooBig.ok).toBe(false);

    const huge = convertUnixTimestamp('9'.repeat(400), 'auto', NOW);
    expect(huge.ok).toBe(false);
    if (!huge.ok) expect(huge.error).toMatch(/out of range/);
  });

  it('accepts the maximum representable instant', () => {
    const result = convertUnixTimestamp(String(MAX_DATE_MILLISECONDS), 'milliseconds', NOW);
    expect(result.ok && result.iso).toBe('+275760-09-13T00:00:00.000Z');
    const below = convertUnixTimestamp(String(MAX_DATE_MILLISECONDS + 1), 'milliseconds', NOW);
    expect(below.ok).toBe(false);
  });

  it('rejects NaN and Infinity passed as numbers', () => {
    expect(convertUnixTimestamp(Number.NaN, 'auto', NOW).ok).toBe(false);
    expect(convertUnixTimestamp(Number.POSITIVE_INFINITY, 'auto', NOW).ok).toBe(false);
  });
});

describe('formatRelativeTime', () => {
  const base = Date.UTC(2026, 11, 27, 12, 0, 0);

  it('handles sub-second differences', () => {
    expect(formatRelativeTime(base, base)).toBe('just now');
    expect(formatRelativeTime(base + 400, base)).toBe('just now');
    expect(formatRelativeTime(base - 999, base)).toBe('just now');
  });

  it('formats seconds, minutes and hours', () => {
    expect(formatRelativeTime(base + 5_000, base)).toBe('in 5 seconds');
    expect(formatRelativeTime(base - 1_000, base)).toBe('1 second ago');
    expect(formatRelativeTime(base + 60_000, base)).toBe('in 1 minute');
    expect(formatRelativeTime(base - 59 * 60_000, base)).toBe('59 minutes ago');
    expect(formatRelativeTime(base + 3_600_000, base)).toBe('in 1 hour');
    expect(formatRelativeTime(base - 23 * 3_600_000, base)).toBe('23 hours ago');
  });

  it('formats days, months and years with sensible boundaries', () => {
    const day = 86_400_000;
    expect(formatRelativeTime(base + 3 * day, base)).toBe('in 3 days');
    expect(formatRelativeTime(base - day, base)).toBe('1 day ago');
    expect(formatRelativeTime(base - 29 * day, base)).toBe('29 days ago');
    expect(formatRelativeTime(base - 30 * day, base)).toBe('1 month ago');
    expect(formatRelativeTime(base - 200 * day, base)).toBe('7 months ago');
    expect(formatRelativeTime(base - 335 * day, base)).toBe('11 months ago');
    expect(formatRelativeTime(base - 364 * day, base)).toBe('1 year ago');
    expect(formatRelativeTime(base - 730 * day, base)).toBe('2 years ago');
  });

  it('returns an empty string for non-finite inputs', () => {
    expect(formatRelativeTime(Number.NaN, base)).toBe('');
    expect(formatRelativeTime(base, Number.NaN)).toBe('');
  });
});

describe('dateToTimestamp and formatting helpers', () => {
  it('converts a fixed instant', () => {
    const date = new Date('2023-11-14T22:13:20.000Z');
    expect(dateToTimestamp(date)).toEqual({
      ok: true,
      milliseconds: 1700000000000,
      seconds: 1700000000,
      iso: '2023-11-14T22:13:20.000Z',
      utc: '2023-11-14 22:13:20 UTC',
      weekday: 'Tuesday',
    });
  });

  it('floors fractional seconds before the epoch', () => {
    const result = dateToTimestamp(new Date(-1));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.milliseconds).toBe(-1);
      expect(result.seconds).toBe(-1);
      expect(result.iso).toBe('1969-12-31T23:59:59.999Z');
    }
  });

  it('reports invalid dates', () => {
    const result = dateToTimestamp(new Date('not a date'));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/not valid/);
  });

  it('formats UTC and weekdays deterministically', () => {
    expect(formatUtcDateTime('2023-11-14T22:13:20.000Z')).toBe('2023-11-14 22:13:20 UTC');
    expect(utcWeekday(0)).toBe('Thursday');
    expect(utcWeekday(Date.UTC(2000, 1, 29, 12))).toBe('Tuesday');
  });

  it('returns calendar parts for an explicit time zone', () => {
    expect(getZonedParts(1700000000000, 'UTC')).toEqual({
      weekday: 'Tuesday',
      date: '14 Nov 2023',
      time: '22:13:20',
      timeZoneName: 'UTC',
    });
    expect(getZonedParts(1700000000000, 'Asia/Kolkata')).toEqual({
      weekday: 'Wednesday',
      date: '15 Nov 2023',
      time: '03:43:20',
      timeZoneName: 'GMT+5:30',
    });
  });

  it('renders midnight as 00:00:00', () => {
    const parts = getZonedParts(0, 'UTC');
    expect(parts.time).toBe('00:00:00');
    expect(parts.date).toBe('01 Jan 1970');
  });
});

describe('parseDateTimeLocal and toDateTimeLocalValue', () => {
  it('parses a datetime-local value as local time', () => {
    const parsed = parseDateTimeLocal('2023-11-14T22:13');
    expect(parsed).not.toBeNull();
    expect(parsed?.getTime()).toBe(new Date(2023, 10, 14, 22, 13, 0, 0).getTime());
  });

  it('supports seconds and fractional seconds', () => {
    expect(parseDateTimeLocal('2023-11-14T22:13:20')?.getTime()).toBe(new Date(2023, 10, 14, 22, 13, 20).getTime());
    expect(parseDateTimeLocal('2023-11-14T22:13:20.5')?.getTime()).toBe(
      new Date(2023, 10, 14, 22, 13, 20, 500).getTime(),
    );
  });

  it('rejects impossible or malformed values', () => {
    expect(parseDateTimeLocal('2023-02-30T10:00')).toBeNull();
    expect(parseDateTimeLocal('2023-11-14T25:00')).toBeNull();
    expect(parseDateTimeLocal('2023-13-01T10:00')).toBeNull();
    expect(parseDateTimeLocal('14/11/2023 22:13')).toBeNull();
    expect(parseDateTimeLocal('')).toBeNull();
    expect(parseDateTimeLocal('2023-11-14')).toBeNull();
  });

  it('round-trips through toDateTimeLocalValue', () => {
    const date = new Date(2024, 0, 5, 9, 7, 3);
    const value = toDateTimeLocalValue(date);
    expect(value).toBe('2024-01-05T09:07:03');
    expect(parseDateTimeLocal(value)?.getTime()).toBe(date.getTime());
  });
});
