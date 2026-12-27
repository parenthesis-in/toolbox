import { describe, expect, it } from 'vitest';
import {
  addToDate,
  calculateDateShift,
  daysInMonth,
  formatLongDate,
  formatMediumDate,
  isLeapYear,
  parseIsoDate,
  type DateShiftSuccess,
} from './date-calculator';

function expectShift(result: ReturnType<typeof calculateDateShift>): DateShiftSuccess {
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(result.error);
  return result;
}

describe('daysInMonth', () => {
  it('uses zero-based month indexes where 1 is February', () => {
    expect(daysInMonth(2024, 1)).toBe(29);
    expect(daysInMonth(2025, 1)).toBe(28);
    expect(daysInMonth(2026, 0)).toBe(31);
    expect(daysInMonth(2026, 2)).toBe(31);
    expect(daysInMonth(2026, 3)).toBe(30);
    expect(daysInMonth(2026, 4)).toBe(31);
    expect(daysInMonth(2026, 5)).toBe(30);
    expect(daysInMonth(2026, 6)).toBe(31);
    expect(daysInMonth(2026, 7)).toBe(31);
    expect(daysInMonth(2026, 8)).toBe(30);
    expect(daysInMonth(2026, 9)).toBe(31);
    expect(daysInMonth(2026, 10)).toBe(30);
    expect(daysInMonth(2026, 11)).toBe(31);
  });

  it('applies the full Gregorian leap-year rule', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2026)).toBe(false);
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);
    expect(isLeapYear(2100)).toBe(false);
    expect(isLeapYear(2400)).toBe(true);
    expect(daysInMonth(2000, 1)).toBe(29);
    expect(daysInMonth(1900, 1)).toBe(28);
    expect(daysInMonth(2100, 1)).toBe(28);
  });

  it('throws for month indexes outside 0–11 or non-integer input', () => {
    expect(() => daysInMonth(2026, 12)).toThrow(RangeError);
    expect(() => daysInMonth(2026, -1)).toThrow(RangeError);
    expect(() => daysInMonth(2026, 1.5)).toThrow(RangeError);
  });
});

describe('parseIsoDate', () => {
  it('parses valid calendar dates', () => {
    expect(parseIsoDate('2026-01-15')).toEqual({ year: 2026, month: 1, day: 15 });
    expect(parseIsoDate('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 });
    expect(parseIsoDate(' 2026-12-31 ')).toEqual({ year: 2026, month: 12, day: 31 });
    expect(parseIsoDate('0001-01-01')).toEqual({ year: 1, month: 1, day: 1 });
    expect(parseIsoDate('9999-12-31')).toEqual({ year: 9999, month: 12, day: 31 });
  });

  it('rejects malformed strings and impossible dates', () => {
    for (const bad of [
      '',
      '2026-1-5',
      '15-01-2026',
      '2026/01/15',
      '2026-01-15T00:00:00Z',
      '2026-00-10',
      '2026-13-01',
      '2026-01-00',
      '2026-01-32',
      '2026-02-29',
      '2026-04-31',
      '2026-06-31',
      '2026-09-31',
      '2026-11-31',
      '0000-01-01',
      '2026-02-30',
    ]) {
      expect(parseIsoDate(bad), bad).toBeNull();
    }
  });
});

describe('addToDate — zero and invalid input', () => {
  it('returns the same date for a zero shift in either direction', () => {
    expect(addToDate('2026-01-15', { years: 0, months: 0, weeks: 0, days: 0 })).toBe('2026-01-15');
    expect(addToDate('2026-01-15', {})).toBe('2026-01-15');
    expect(addToDate('2024-02-29', { years: 0, months: 0, weeks: 0, days: 0 }, -1)).toBe('2024-02-29');
  });

  it('returns null for invalid dates, invalid parts, invalid directions and out-of-range results', () => {
    expect(addToDate('2026-02-30', { days: 1 })).toBeNull();
    expect(addToDate('not-a-date', { days: 1 })).toBeNull();
    expect(addToDate('2026-01-15', { days: 1.5 })).toBeNull();
    expect(addToDate('2026-01-15', { months: Number.NaN })).toBeNull();
    expect(addToDate('2026-01-15', { weeks: Number.POSITIVE_INFINITY })).toBeNull();
    expect(addToDate('2026-01-15', { days: 1 }, 0)).toBeNull();
    expect(addToDate('2026-01-15', { days: 1 }, 2)).toBeNull();
    expect(addToDate('2026-01-15', null)).toBe('2026-01-15');
    expect(addToDate('9999-12-31', { days: 1 })).toBeNull();
    expect(addToDate('9999-12-01', { months: 1 })).toBeNull();
    expect(addToDate('0001-01-01', { days: 1 }, -1)).toBeNull();
    expect(addToDate('0001-01-15', { months: 1 }, -1)).toBeNull();
  });
});

describe('addToDate — month and year clamping', () => {
  it('clamps 31 January + 1 month to the last day of February', () => {
    expect(addToDate('2024-01-31', { months: 1 })).toBe('2024-02-29');
    expect(addToDate('2023-01-31', { months: 1 })).toBe('2023-02-28');
    expect(addToDate('2026-01-31', { months: 1 })).toBe('2026-02-28');
  });

  it('clamps to 30-day and 28/29-day months in both directions', () => {
    expect(addToDate('2026-05-31', { months: 1 })).toBe('2026-06-30');
    expect(addToDate('2026-08-31', { months: 6 })).toBe('2027-02-28');
    expect(addToDate('2024-08-31', { months: 6 })).toBe('2025-02-28');
    expect(addToDate('2024-03-31', { months: 1 }, -1)).toBe('2024-02-29');
    expect(addToDate('2025-03-31', { months: 1 }, -1)).toBe('2025-02-28');
    expect(addToDate('2026-07-31', { months: 1 }, -1)).toBe('2026-06-30');
    expect(addToDate('2026-03-31', { months: 1 }, -1)).toBe('2026-02-28');
  });

  it('clamps 29 February when adding or subtracting years', () => {
    expect(addToDate('2024-02-29', { years: 1 })).toBe('2025-02-28');
    expect(addToDate('2024-02-29', { years: 2 })).toBe('2026-02-28');
    expect(addToDate('2024-02-29', { years: 3 })).toBe('2027-02-28');
    expect(addToDate('2024-02-29', { years: 4 })).toBe('2028-02-29');
    expect(addToDate('2024-02-29', { years: 1 }, -1)).toBe('2023-02-28');
    expect(addToDate('2024-02-29', { years: 4 }, -1)).toBe('2020-02-29');
    expect(addToDate('2024-02-29', { months: 1 })).toBe('2024-03-29');
    expect(addToDate('2024-02-29', { months: 12 })).toBe('2025-02-28');
    expect(addToDate('2024-02-29', { months: 12 }, -1)).toBe('2023-02-28');
    expect(addToDate('2024-02-29', { years: 1, months: 0, days: 1 })).toBe('2025-03-01');
  });

  it('applies month clamping before adding leftover days', () => {
    expect(addToDate('2024-01-31', { months: 1, days: 1 })).toBe('2024-03-01');
    expect(addToDate('2023-01-31', { months: 1, days: 1 })).toBe('2023-03-01');
    expect(addToDate('2024-03-31', { months: 1, weeks: 0, days: 0 }, -1)).toBe('2024-02-29');
    expect(addToDate('2024-02-29', { months: 1, days: 0 }, -1)).toBe('2024-01-29');
  });

  it('handles multi-month and multi-year shifts across year boundaries', () => {
    expect(addToDate('2026-11-30', { months: 3 })).toBe('2027-02-28');
    expect(addToDate('2026-01-15', { months: 13 })).toBe('2027-02-15');
    expect(addToDate('2026-01-15', { months: 25 })).toBe('2028-02-15');
    expect(addToDate('2026-01-15', { months: 13 }, -1)).toBe('2024-12-15');
    expect(addToDate('2026-01-01', { years: 100 })).toBe('2126-01-01');
    expect(addToDate('2025-12-31', { years: 1, months: 1 })).toBe('2027-01-31');
  });
});

describe('addToDate — weeks and days, positive and negative', () => {
  it('adds and subtracts days across month and year boundaries', () => {
    expect(addToDate('2025-12-31', { days: 1 })).toBe('2026-01-01');
    expect(addToDate('2026-01-01', { days: 1 }, -1)).toBe('2025-12-31');
    expect(addToDate('2023-12-31', { days: 1 })).toBe('2024-01-01');
    expect(addToDate('2024-01-01', { days: 1 }, -1)).toBe('2023-12-31');
    expect(addToDate('2026-03-01', { days: 1 }, -1)).toBe('2026-02-28');
    expect(addToDate('2024-03-01', { days: 1 }, -1)).toBe('2024-02-29');
    expect(addToDate('2026-02-28', { days: 1 })).toBe('2026-03-01');
    expect(addToDate('2024-02-28', { days: 1 })).toBe('2024-02-29');
    expect(addToDate('2024-02-28', { days: 2 })).toBe('2024-03-01');
  });

  it('handles weeks as seven-day blocks', () => {
    expect(addToDate('2026-12-27', { weeks: 1 })).toBe('2027-01-03');
    expect(addToDate('2026-12-27', { weeks: 1 }, -1)).toBe('2026-12-20');
    expect(addToDate('2024-02-29', { weeks: 2 })).toBe('2024-03-14');
    expect(addToDate('2026-01-15', { weeks: 52 })).toBe('2027-01-14');
    expect(addToDate('2026-01-15', { weeks: 52 }, -1)).toBe('2025-01-16');
  });

  it('allow negative parts to reverse a single component', () => {
    expect(addToDate('2026-01-15', { days: -5 })).toBe('2026-01-10');
    expect(addToDate('2026-01-15', { days: -5 }, -1)).toBe('2026-01-20');
    expect(addToDate('2026-01-15', { months: -1 })).toBe('2025-12-15');
    expect(addToDate('2026-01-15', { months: -1, days: 20 }, -1)).toBe('2026-01-26');
  });

  it('combines years, months, weeks and days in order', () => {
    expect(addToDate('2026-01-15', { years: 1, months: 0, weeks: 2, days: 3 })).toBe('2027-02-01');
    expect(addToDate('2026-01-15', { years: 1, months: 0, weeks: 2, days: 3 }, -1)).toBe('2024-12-29');
    // +13 months clamps 31 January 2024 to 28 February 2025, then 1 week + 1 day = 8 days → 8 March 2025.
    expect(addToDate('2024-01-31', { years: 1, months: 1, weeks: 1, days: 1 })).toBe('2025-03-08');
  });
});

describe('calculateDateShift', () => {
  it('reports the result date and calendar facts for an addition', () => {
    const result = expectShift(calculateDateShift('2026-01-15', { years: 1, months: 0, weeks: 2, days: 3 }));
    expect(result).toMatchObject({
      ok: true,
      startIso: '2026-01-15',
      resultIso: '2027-02-01',
      direction: 1,
      shift: { years: 1, months: 0, weeks: 2, days: 3 },
      totalDays: 382,
      dayOfYear: 32,
      daysInYear: 365,
      quarter: 1,
      weekday: 'Monday',
      weekdayShort: 'Mon',
      formatted: 'Monday, 1 February 2027',
      formattedShort: 'Mon, 1 Feb 2027',
      monthName: 'February',
      isLeapYear: false,
    });
  });

  it('reports negative total days and a leap-year result for a subtraction', () => {
    const result = expectShift(calculateDateShift('2024-03-31', { years: 0, months: 1, weeks: 0, days: 0 }, -1));
    expect(result).toMatchObject({
      resultIso: '2024-02-29',
      direction: -1,
      totalDays: -31,
      dayOfYear: 60,
      daysInYear: 366,
      quarter: 1,
      weekday: 'Thursday',
      formatted: 'Thursday, 29 February 2024',
      monthName: 'February',
      isLeapYear: true,
    });
  });

  it('handles a zero shift and year-end shifts', () => {
    const zero = expectShift(calculateDateShift('2026-12-31', { years: 0, months: 0, weeks: 0, days: 0 }));
    expect(zero).toMatchObject({ resultIso: '2026-12-31', totalDays: 0, dayOfYear: 365, quarter: 4, weekday: 'Thursday' });
    const nextYear = expectShift(calculateDateShift('2026-12-31', { years: 0, months: 0, weeks: 0, days: 1 }));
    expect(nextYear).toMatchObject({
      resultIso: '2027-01-01',
      totalDays: 1,
      dayOfYear: 1,
      quarter: 1,
      weekday: 'Friday',
      formatted: 'Friday, 1 January 2027',
    });
  });

  it('returns friendly errors instead of throwing', () => {
    const badIso = calculateDateShift('15/01/2026', { days: 1 });
    expect(badIso.ok).toBe(false);
    if (!badIso.ok) expect(badIso.error).toMatch(/start date/i);

    const badPart = calculateDateShift('2026-01-15', { years: 0, months: 0, weeks: 0, days: 1.5 });
    expect(badPart.ok).toBe(false);
    if (!badPart.ok) expect(badPart.error).toMatch(/whole numbers/i);

    const badDirection = calculateDateShift('2026-01-15', { days: 1 }, 3);
    expect(badDirection.ok).toBe(false);
    if (!badDirection.ok) expect(badDirection.error).toMatch(/Direction/);

    const overflow = calculateDateShift('9999-12-31', { days: 1 });
    expect(overflow.ok).toBe(false);
    if (!overflow.ok) expect(overflow.error).toMatch(/outside the supported range/);
  });
});

describe('display formatters', () => {
  it('formats long and medium dates with weekday names', () => {
    expect(formatLongDate('2026-01-15')).toBe('Thursday, 15 January 2026');
    expect(formatLongDate('2024-02-29')).toBe('Thursday, 29 February 2024');
    expect(formatLongDate('2026-12-27')).toBe('Sunday, 27 December 2026');
    expect(formatMediumDate('2026-01-15')).toBe('Thu, 15 Jan 2026');
    expect(formatMediumDate('2026-12-27')).toBe('Sun, 27 Dec 2026');
    expect(formatLongDate('2026-02-30')).toBe('');
    expect(formatMediumDate('oops')).toBe('');
  });
});
