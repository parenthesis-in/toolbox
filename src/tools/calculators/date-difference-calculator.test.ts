import { describe, expect, it } from 'vitest';
import {
  calculateDateDifference,
  daysInMonth,
  isLeapYear,
  shiftIsoDate,
  type DateDifferenceSuccess,
} from './date-difference-calculator';

function expectOk(result: ReturnType<typeof calculateDateDifference>): DateDifferenceSuccess {
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(result.error);
  return result;
}

/** Brute-force reference: count Monday–Friday days in `count` days starting at `startIso`. */
function bruteForceWeekdays(startIso: string, count: number): number {
  const [y, m, d] = startIso.split('-').map(Number);
  let weekdays = 0;
  for (let i = 0; i < count; i += 1) {
    const day = new Date(Date.UTC(y, m - 1, d + i)).getUTCDay();
    if (day >= 1 && day <= 5) weekdays += 1;
  }
  return weekdays;
}

describe('calculateDateDifference — same day', () => {
  it('returns zeros for a single date without the end date', () => {
    const r = expectOk(calculateDateDifference('2026-12-27', '2026-12-27'));
    expect(r).toEqual({
      ok: true,
      years: 0,
      months: 0,
      days: 0,
      totalDays: 0,
      weeks: 0,
      remainingDays: 0,
      totalHours: 0,
      weekdays: 0,
      includeEndDate: false,
    });
  });

  it('counts one day for a same-day range when the end date is included', () => {
    // 2026-12-27 is a Sunday, so the single included day is a weekend day.
    const r = expectOk(calculateDateDifference('2026-12-27', '2026-12-27', { includeEndDate: true }));
    expect(r).toMatchObject({
      years: 0,
      months: 0,
      days: 1,
      totalDays: 1,
      weeks: 0,
      remainingDays: 1,
      totalHours: 24,
      weekdays: 0,
      includeEndDate: true,
    });
  });

  it('counts a same-day weekday when the end date is included', () => {
    // 2026-12-28 is a Monday.
    const r = expectOk(calculateDateDifference('2026-12-28', '2026-12-28', { includeEndDate: true }));
    expect(r).toMatchObject({ totalDays: 1, days: 1, weekdays: 1 });
  });
});

describe('calculateDateDifference — calendar breakdown and month-end borrowing', () => {
  it('gives 1 month and 1 day from 31 January to 1 March in a non-leap year', () => {
    const r = expectOk(calculateDateDifference('2025-01-31', '2025-03-01'));
    expect(r).toMatchObject({ years: 0, months: 1, days: 1, totalDays: 29, weeks: 4, remainingDays: 1 });
  });

  it('gives 1 month and 1 day from 31 January to 1 March in a leap year', () => {
    const r = expectOk(calculateDateDifference('2024-01-31', '2024-03-01'));
    expect(r).toMatchObject({ years: 0, months: 1, days: 1, totalDays: 30, weeks: 4, remainingDays: 2 });
  });

  it('treats 31 January to the last day of February as exactly one month', () => {
    expect(expectOk(calculateDateDifference('2025-01-31', '2025-02-28'))).toMatchObject({ years: 0, months: 1, days: 0, totalDays: 28 });
    expect(expectOk(calculateDateDifference('2024-01-31', '2024-02-29'))).toMatchObject({ years: 0, months: 1, days: 0, totalDays: 29 });
  });

  it('clamps 31 March plus one month to 30 April', () => {
    expect(expectOk(calculateDateDifference('2025-03-31', '2025-04-30'))).toMatchObject({ years: 0, months: 1, days: 0, totalDays: 30 });
  });

  it('counts whole years, months and leftover days across a year boundary', () => {
    const r = expectOk(calculateDateDifference('2023-01-15', '2024-03-10'));
    expect(r).toMatchObject({ years: 1, months: 1, days: 24, totalDays: 420 });
    expect(r.totalHours).toBe(420 * 24);
    expect(r.weeks).toBe(60);
    expect(r.remainingDays).toBe(0);
  });

  it('gives 0 months and the plain day count within the same month', () => {
    expect(expectOk(calculateDateDifference('2026-01-05', '2026-01-20'))).toMatchObject({ years: 0, months: 0, days: 15, totalDays: 15 });
  });
});

describe('calculateDateDifference — leap years', () => {
  it('counts the 29th of February in a leap year', () => {
    expect(expectOk(calculateDateDifference('2024-02-28', '2024-03-01'))).toMatchObject({ years: 0, months: 0, days: 2, totalDays: 2 });
    expect(expectOk(calculateDateDifference('2023-02-28', '2023-03-01'))).toMatchObject({ years: 0, months: 0, days: 1, totalDays: 1 });
  });

  it('counts a full year from 29 February to 28 February', () => {
    const r = expectOk(calculateDateDifference('2024-02-29', '2025-02-28'));
    expect(r).toMatchObject({ years: 1, months: 0, days: 0, totalDays: 365 });
  });

  it('counts four years between leap days, including the extra day', () => {
    const r = expectOk(calculateDateDifference('2024-02-29', '2028-02-29'));
    expect(r).toMatchObject({ years: 4, months: 0, days: 0, totalDays: 1461 });
  });

  it('handles the century leap-year rule', () => {
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);
    expect(isLeapYear(2100)).toBe(false);
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2025)).toBe(false);
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2025, 2)).toBe(28);
    // 1900 is not a leap year, so Feb 28 → Mar 1 is one day.
    expect(expectOk(calculateDateDifference('1900-02-28', '1900-03-01'))).toMatchObject({ totalDays: 1 });
    // 2000 is a leap year, so Feb 28 → Mar 1 is two days.
    expect(expectOk(calculateDateDifference('2000-02-28', '2000-03-01'))).toMatchObject({ totalDays: 2 });
  });
});

describe('calculateDateDifference — weekdays and weeks', () => {
  it('counts zero weekdays across a weekend-only range', () => {
    // Saturday 2026-01-03 and Sunday 2026-01-04, ending on Monday 2026-01-05.
    const r = expectOk(calculateDateDifference('2026-01-03', '2026-01-05'));
    expect(r).toMatchObject({ totalDays: 2, weekdays: 0, weeks: 0, remainingDays: 2, days: 2 });
  });

  it('includes Monday when the end date is included', () => {
    const r = expectOk(calculateDateDifference('2026-01-03', '2026-01-05', { includeEndDate: true }));
    expect(r).toMatchObject({ years: 0, months: 0, days: 3, totalDays: 3, weekdays: 1, weeks: 0, remainingDays: 3 });
  });

  it('counts weekdays from a weekday start correctly', () => {
    // Thursday 2026-01-01 for 30 days (Jan 1–30): 22 weekdays.
    const r = expectOk(calculateDateDifference('2026-01-01', '2026-01-31'));
    expect(r).toMatchObject({ totalDays: 30, weekdays: 22, weeks: 4, remainingDays: 2 });
  });

  it('adds one day to every figure when the end date is included', () => {
    const without = expectOk(calculateDateDifference('2026-01-01', '2026-01-31'));
    const withEnd = expectOk(calculateDateDifference('2026-01-01', '2026-01-31', { includeEndDate: true }));
    expect(without).toMatchObject({ years: 0, months: 0, days: 30, totalDays: 30, totalHours: 720, weekdays: 22 });
    expect(withEnd).toMatchObject({
      years: 0,
      months: 1,
      days: 0,
      totalDays: 31,
      weeks: 4,
      remainingDays: 3,
      totalHours: 744,
      weekdays: 22,
      includeEndDate: true,
    });
  });

  it('matches a brute-force weekday count over several ranges', () => {
    const ranges: Array<[string, string]> = [
      ['2024-01-01', '2024-12-31'],
      ['2025-01-31', '2025-03-01'],
      ['2026-12-27', '2027-01-26'],
      ['2020-02-29', '2020-03-15'],
      ['2019-07-04', '2020-07-04'],
      ['1999-12-31', '2000-03-01'],
    ];
    for (const [start, end] of ranges) {
      for (const includeEndDate of [false, true]) {
        const r = expectOk(calculateDateDifference(start, end, { includeEndDate }));
        expect(r.weekdays).toBe(bruteForceWeekdays(start, r.totalDays));
        expect(r.weeks).toBe(Math.floor(r.totalDays / 7));
        expect(r.remainingDays).toBe(r.totalDays % 7);
        expect(r.totalHours).toBe(r.totalDays * 24);
      }
    }
  });

  it('handles a multi-decade span', () => {
    const r = expectOk(calculateDateDifference('2000-01-01', '2050-01-01'));
    expect(r.years).toBe(50);
    expect(r.months).toBe(0);
    expect(r.days).toBe(0);
    // 50 years with 13 leap days (2000, 2004, …, 2048 — 2100 is outside the range).
    expect(r.totalDays).toBe(50 * 365 + 13);
    expect(r.weekdays).toBe(bruteForceWeekdays('2000-01-01', r.totalDays));
  });
});

describe('calculateDateDifference — reversed and invalid dates', () => {
  it('rejects an end date that falls before the start date', () => {
    const r = calculateDateDifference('2026-02-01', '2026-01-01');
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error).toContain('earlier than the start date');
      expect(r.error).toContain('Swap');
    }
  });

  it('rejects malformed or impossible dates', () => {
    for (const bad of ['', '27-12-2026', '2026-2-3', '2026-13-01', '2026-00-10', '2026-02-30', '2025-02-29', 'not-a-date', '2026-01-01T00:00']) {
      expect(calculateDateDifference(bad, '2026-12-31').ok).toBe(false);
      expect(calculateDateDifference('2026-01-01', bad).ok).toBe(false);
    }
    const invalidStart = calculateDateDifference('nope', '2026-12-31');
    expect(invalidStart.ok).toBe(false);
    if (!invalidStart.ok) expect(invalidStart.error).toContain('start date');
  });

  it('defaults includeEndDate to false when options are omitted or empty', () => {
    expect(expectOk(calculateDateDifference('2026-01-01', '2026-01-10', {})).includeEndDate).toBe(false);
    expect(expectOk(calculateDateDifference('2026-01-01', '2026-01-10')).totalDays).toBe(9);
  });
});

describe('shiftIsoDate', () => {
  it('moves dates forwards and backwards across month and year boundaries', () => {
    expect(shiftIsoDate('2026-12-27', 30)).toBe('2027-01-26');
    expect(shiftIsoDate('2026-01-01', -1)).toBe('2025-12-31');
    expect(shiftIsoDate('2024-02-28', 1)).toBe('2024-02-29');
    expect(shiftIsoDate('2025-02-28', 1)).toBe('2025-03-01');
    expect(shiftIsoDate('2026-12-27', 0)).toBe('2026-12-27');
  });

  it('returns null for invalid dates or non-integer day counts', () => {
    expect(shiftIsoDate('2026-02-30', 1)).toBeNull();
    expect(shiftIsoDate('', 1)).toBeNull();
    expect(shiftIsoDate('2026-01-01', 1.5)).toBeNull();
  });
});
