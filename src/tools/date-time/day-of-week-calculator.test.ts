import { describe, expect, it } from 'vitest';
import {
  WEEKDAYS,
  daysBetweenIso,
  getDateInsight,
  getNextWeekdayInsight,
  getWeekday,
  nextWeekdayDate,
  parseIsoDate,
  type DateInsight,
} from './day-of-week-calculator';

const MS_PER_DAY = 86_400_000;

function utc(y: number, m: number, d: number): Date {
  const date = new Date(0);
  date.setUTCFullYear(y, m - 1, d);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

function isoOf(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function expectInsight(outcome: ReturnType<typeof getDateInsight>): DateInsight {
  expect(outcome.ok).toBe(true);
  if (!outcome.ok) throw new Error(outcome.error);
  return outcome;
}

describe('WEEKDAYS table', () => {
  it('lists Sunday to Saturday with JavaScript indexes and ISO numbers', () => {
    expect(WEEKDAYS.map((day) => day.name)).toEqual([
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ]);
    expect(WEEKDAYS.map((day) => day.short)).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
    expect(WEEKDAYS.map((day) => day.index)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(WEEKDAYS.map((day) => day.isoNumber)).toEqual([7, 1, 2, 3, 4, 5, 6]);
  });
});

describe('getWeekday — known dates', () => {
  it('2000-01-01 was a Saturday', () => {
    expect(getWeekday('2000-01-01')).toEqual({ index: 6, name: 'Saturday', short: 'Sat', isoNumber: 6 });
  });

  it('2026-12-27 is a Sunday', () => {
    expect(getWeekday('2026-12-27')).toEqual({ index: 0, name: 'Sunday', short: 'Sun', isoNumber: 7 });
  });

  it('matches a spread of well-known reference dates', () => {
    const cases: Array<[string, number, string, string]> = [
      ['1970-01-01', 4, 'Thursday', 'Thu'],
      ['1900-01-01', 1, 'Monday', 'Mon'],
      ['2024-02-29', 4, 'Thursday', 'Thu'],
      ['2026-01-01', 4, 'Thursday', 'Thu'],
      ['2026-01-15', 4, 'Thursday', 'Thu'],
      ['2026-07-15', 3, 'Wednesday', 'Wed'],
      ['2026-12-25', 5, 'Friday', 'Fri'],
      ['2026-12-31', 4, 'Thursday', 'Thu'],
      ['2027-01-01', 5, 'Friday', 'Fri'],
      ['2038-01-19', 2, 'Tuesday', 'Tue'],
      ['2100-01-01', 5, 'Friday', 'Fri'],
      ['2028-02-29', 2, 'Tuesday', 'Tue'],
    ];
    for (const [iso, index, name, short] of cases) {
      const weekday = getWeekday(iso);
      expect(weekday.index, iso).toBe(index);
      expect(weekday.name, iso).toBe(name);
      expect(weekday.short, iso).toBe(short);
      expect(weekday.isoNumber, iso).toBe(index === 0 ? 7 : index);
    }
  });

  it('agrees with the runtime UTC getter for every day from 1995 to 2040', () => {
    for (let ms = utc(1995, 1, 1).getTime(); ms <= utc(2040, 12, 31).getTime(); ms += MS_PER_DAY) {
      const date = new Date(ms);
      const iso = `${String(date.getUTCFullYear()).padStart(4, '0')}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(
        date.getUTCDate(),
      ).padStart(2, '0')}`;
      const expectedIndex = date.getUTCDay();
      const weekday = getWeekday(iso);
      expect(weekday.index, iso).toBe(expectedIndex);
      expect(weekday.index, iso).toBe(weekday.isoNumber % 7);
    }
  });

  it('throws RangeError for malformed or impossible dates', () => {
    for (const bad of ['', '2026-02-30', '2026-02-29', '27-12-2026', '2026-1-5', '2026-13-01', 'today']) {
      expect(() => getWeekday(bad), bad).toThrow(RangeError);
    }
  });
});

describe('daysBetweenIso', () => {
  it('counts signed whole days between two dates', () => {
    expect(daysBetweenIso('2026-01-01', '2026-01-31')).toBe(30);
    expect(daysBetweenIso('2026-01-31', '2026-01-01')).toBe(-30);
    expect(daysBetweenIso('2026-12-27', '2026-12-27')).toBe(0);
    expect(daysBetweenIso('2026-12-27', '2027-01-01')).toBe(5);
    expect(daysBetweenIso('2026-12-31', '2027-01-01')).toBe(1);
  });

  it('respects leap years', () => {
    expect(daysBetweenIso('2024-02-28', '2024-03-01')).toBe(2);
    expect(daysBetweenIso('2026-02-28', '2026-03-01')).toBe(1);
    expect(daysBetweenIso('2024-01-01', '2025-01-01')).toBe(366);
    expect(daysBetweenIso('2026-01-01', '2027-01-01')).toBe(365);
    expect(daysBetweenIso('2026-01-15', '2027-02-01')).toBe(382);
  });

  it('throws RangeError for invalid dates', () => {
    expect(() => daysBetweenIso('2026-01-01', '2026-02-30')).toThrow(RangeError);
    expect(() => daysBetweenIso('bad', '2026-01-01')).toThrow(RangeError);
  });
});

describe('nextWeekdayDate — strictly after today by default', () => {
  it('finds the next Monday from Sunday 27 December 2026', () => {
    expect(nextWeekdayDate('2026-12-27', 1)).toBe('2026-12-28');
    expect(nextWeekdayDate('2026-12-27', 2)).toBe('2026-12-29');
    expect(nextWeekdayDate('2026-12-27', 6)).toBe('2027-01-02');
  });

  it('moves a full seven days ahead when the start date already matches', () => {
    expect(nextWeekdayDate('2026-12-27', 0)).toBe('2027-01-03');
    expect(nextWeekdayDate('2026-01-15', 4)).toBe('2026-01-22');
    expect(nextWeekdayDate('2026-12-31', 4)).toBe('2027-01-07');
  });

  it('crosses year boundaries cleanly', () => {
    expect(nextWeekdayDate('2026-12-31', 5)).toBe('2027-01-01');
    expect(nextWeekdayDate('2026-12-28', 5)).toBe('2027-01-01');
    expect(nextWeekdayDate('2027-12-31', 1)).toBe('2028-01-03');
    expect(nextWeekdayDate('2024-02-28', 4)).toBe('2024-02-29');
    expect(nextWeekdayDate('2024-02-29', 5)).toBe('2024-03-01');
  });

  it('returns each weekday at the expected distance from a Thursday', () => {
    // 2026-01-15 is a Thursday (index 4).
    const expected: Record<number, string> = {
      4: '2026-01-22',
      5: '2026-01-16',
      6: '2026-01-17',
      0: '2026-01-18',
      1: '2026-01-19',
      2: '2026-01-20',
      3: '2026-01-21',
    };
    for (const [index, iso] of Object.entries(expected)) {
      const result = nextWeekdayDate('2026-01-15', Number(index));
      expect(result, index).toBe(iso);
      expect(daysBetweenIso('2026-01-15', result), index).toBeGreaterThanOrEqual(1);
      expect(daysBetweenIso('2026-01-15', result), index).toBeLessThanOrEqual(7);
      expect(getWeekday(result).index, index).toBe(Number(index));
    }
  });

  it('covers every weekday from every starting weekday', () => {
    for (let offset = 0; offset < 14; offset += 1) {
      const startDate = new Date(utc(2026, 12, 21).getTime() + offset * MS_PER_DAY);
      const startIso = `${startDate.getUTCFullYear()}-${String(startDate.getUTCMonth() + 1).padStart(2, '0')}-${String(
        startDate.getUTCDate(),
      ).padStart(2, '0')}`;
      const startIndex = startDate.getUTCDay();
      for (let target = 0; target < 7; target += 1) {
        const strict = nextWeekdayDate(startIso, target);
        const expectedDelta = ((target - startIndex + 7) % 7) || 7;
        expect(getWeekday(strict).index, `${startIso} → ${target}`).toBe(target);
        expect(daysBetweenIso(startIso, strict), `${startIso} → ${target}`).toBe(expectedDelta);

        const inclusive = nextWeekdayDate(startIso, target, { includeToday: true });
        const expectedInclusive = (target - startIndex + 7) % 7;
        expect(daysBetweenIso(startIso, inclusive), `${startIso} → ${target} inclusive`).toBe(expectedInclusive);
        expect(getWeekday(inclusive).index, `${startIso} → ${target} inclusive`).toBe(target);
      }
    }
  });

  it('returns the starting date when includeToday is true and the weekday matches', () => {
    expect(nextWeekdayDate('2026-12-27', 0, { includeToday: true })).toBe('2026-12-27');
    expect(nextWeekdayDate('2026-01-15', 4, { includeToday: true })).toBe('2026-01-15');
    // Without the option the same weekday wraps to next week.
    expect(nextWeekdayDate('2026-12-27', 0)).toBe('2027-01-03');
    expect(nextWeekdayDate('2026-12-27', 0, { includeToday: false })).toBe('2027-01-03');
  });

  it('leaves non-matching weekdays unchanged by includeToday', () => {
    expect(nextWeekdayDate('2026-12-27', 1, { includeToday: true })).toBe('2026-12-28');
    expect(nextWeekdayDate('2026-12-27', 1, { includeToday: false })).toBe('2026-12-28');
  });

  it('throws RangeError for bad dates, bad weekday indexes and range overflow', () => {
    expect(() => nextWeekdayDate('2026-02-30', 1)).toThrow(RangeError);
    expect(() => nextWeekdayDate('2026-01-15', 7)).toThrow(RangeError);
    expect(() => nextWeekdayDate('2026-01-15', -1)).toThrow(RangeError);
    expect(() => nextWeekdayDate('2026-01-15', 1.5)).toThrow(RangeError);
    expect(() => nextWeekdayDate('2026-01-15', Number.NaN)).toThrow(RangeError);
    // 9999-12-31 is a Friday: the next Saturday would fall in year 10000.
    expect(() => nextWeekdayDate('9999-12-31', 6)).toThrow(RangeError);
    expect(nextWeekdayDate('9999-12-31', 5, { includeToday: true })).toBe('9999-12-31');
  });
});

describe('getDateInsight', () => {
  it('breaks down Sunday 27 December 2026', () => {
    const insight = expectInsight(getDateInsight('2026-12-27'));
    expect(insight).toEqual({
      ok: true,
      dateIso: '2026-12-27',
      weekday: { index: 0, name: 'Sunday', short: 'Sun', isoNumber: 7 },
      dayOfYear: 361,
      daysInYear: 365,
      quarter: 4,
      isoWeek: 52,
      isoYear: 2026,
      formatted: 'Sunday, 27 December 2026',
      formattedShort: 'Sun, 27 Dec 2026',
    });
  });

  it('breaks down a leap day', () => {
    const insight = expectInsight(getDateInsight('2024-02-29'));
    expect(insight).toMatchObject({
      weekday: { index: 4, name: 'Thursday', short: 'Thu', isoNumber: 4 },
      dayOfYear: 60,
      daysInYear: 366,
      quarter: 1,
      isoWeek: 9,
      isoYear: 2024,
      formatted: 'Thursday, 29 February 2024',
      formattedShort: 'Thu, 29 Feb 2024',
    });
  });

  it('breaks down 1 January 2021 and 31 December 2026 across ISO week-years', () => {
    const newYear = expectInsight(getDateInsight('2021-01-01'));
    expect(newYear).toMatchObject({ isoYear: 2020, isoWeek: 53, dayOfYear: 1, quarter: 1, weekday: expect.objectContaining({ name: 'Friday' }) });
    const endOf2026 = expectInsight(getDateInsight('2026-12-31'));
    expect(endOf2026).toMatchObject({ isoYear: 2026, isoWeek: 53, dayOfYear: 365, quarter: 4, weekday: expect.objectContaining({ name: 'Thursday' }) });
  });

  it('returns an error object for invalid dates', () => {
    const outcome = getDateInsight('2026-02-29');
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.error).toMatch(/valid date/i);
  });
});

describe('getNextWeekdayInsight', () => {
  it('finds the next Monday after Sunday 27 December 2026', () => {
    const outcome = getNextWeekdayInsight('2026-12-27', 1);
    expect(outcome).toEqual({
      ok: true,
      weekday: { index: 1, name: 'Monday', short: 'Mon', isoNumber: 1 },
      dateIso: '2026-12-28',
      daysAway: 1,
      includeToday: false,
      isToday: false,
      dayOfYear: 362,
      formatted: 'Monday, 28 December 2026',
      formattedShort: 'Mon, 28 Dec 2026',
    });
  });

  it('wraps into the next year when asking for the same weekday strictly after today', () => {
    const strict = getNextWeekdayInsight('2026-12-27', 0);
    expect(strict).toMatchObject({
      ok: true,
      dateIso: '2027-01-03',
      daysAway: 7,
      isToday: false,
      includeToday: false,
      dayOfYear: 3,
      formatted: 'Sunday, 3 January 2027',
    });
  });

  it('returns today with zero days away when includeToday is true', () => {
    const inclusive = getNextWeekdayInsight('2026-12-27', 0, { includeToday: true });
    expect(inclusive).toMatchObject({
      ok: true,
      dateIso: '2026-12-27',
      daysAway: 0,
      isToday: true,
      includeToday: true,
      dayOfYear: 361,
      weekday: expect.objectContaining({ name: 'Sunday', short: 'Sun' }),
    });
  });

  it('handles year-end targets', () => {
    const outcome = getNextWeekdayInsight('2026-12-31', 5);
    expect(outcome).toMatchObject({
      ok: true,
      dateIso: '2027-01-01',
      daysAway: 1,
      dayOfYear: 1,
      formatted: 'Friday, 1 January 2027',
      weekday: expect.objectContaining({ index: 5, name: 'Friday' }),
    });
  });

  it('returns friendly errors for bad input instead of throwing', () => {
    expect(getNextWeekdayInsight('bad-date', 1).ok).toBe(false);
    expect(getNextWeekdayInsight('2026-12-27', 9).ok).toBe(false);
    expect(getNextWeekdayInsight('2026-12-27', -1).ok).toBe(false);
    const overflow = getNextWeekdayInsight('9999-12-31', 6);
    expect(overflow.ok).toBe(false);
    if (!overflow.ok) expect(overflow.error).toMatch(/outside the supported range/);
  });
});

describe('parseIsoDate', () => {
  it('validates strict dates', () => {
    expect(parseIsoDate('2026-12-27')).toEqual({ year: 2026, month: 12, day: 27 });
    expect(parseIsoDate(' 2024-02-29 ')).toEqual({ year: 2024, month: 2, day: 29 });
    expect(parseIsoDate('2026-02-29')).toBeNull();
    expect(parseIsoDate('2026-04-31')).toBeNull();
    expect(parseIsoDate('2026-13-01')).toBeNull();
    expect(parseIsoDate('')).toBeNull();
    expect(isoOf(2026, 12, 27)).toBe('2026-12-27');
  });
});
