import { describe, expect, it } from 'vitest';
import {
  dayOfYear,
  dayOfYearFromIso,
  daysInYear,
  formatReadableDate,
  getIsoWeek,
  getIsoWeekFromIso,
  getIsoWeekRange,
  getWeekDetails,
  getWeekRangeDetails,
  isoWeeksInYear,
  parseIsoDate,
  type WeekDetails,
} from './week-number-calculator';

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

/** Independent reference: ISO week = position of the week's Thursday among the year's Thursdays. */
function referenceIsoWeek(y: number, m: number, d: number): { year: number; week: number } {
  const date = utc(y, m, d);
  const isoWeekday = date.getUTCDay() || 7;
  const thursday = new Date(date.getTime() + (4 - isoWeekday) * MS_PER_DAY);
  const isoYear = thursday.getUTCFullYear();
  const yearStart = utc(isoYear, 1, 1).getTime();
  const week = Math.ceil((((thursday.getTime() - yearStart) / MS_PER_DAY) + 1) / 7);
  return { year: isoYear, week };
}

function expectDetails(outcome: ReturnType<typeof getWeekDetails>): WeekDetails {
  expect(outcome.ok).toBe(true);
  if (!outcome.ok) throw new Error(outcome.error);
  return outcome;
}

describe('getIsoWeek — well-known edge cases', () => {
  it('1 January 2021 belongs to 2020-W53', () => {
    expect(getIsoWeek(utc(2021, 1, 1))).toEqual({ year: 2020, week: 53 });
  });

  it('31 December 2020 and 4 January 2021 close and open the same week-year', () => {
    expect(getIsoWeek(utc(2020, 12, 31))).toEqual({ year: 2020, week: 53 });
    expect(getIsoWeek(utc(2021, 1, 3))).toEqual({ year: 2020, week: 53 });
    expect(getIsoWeek(utc(2021, 1, 4))).toEqual({ year: 2021, week: 1 });
  });

  it('29 December 2025 already belongs to 2026-W01', () => {
    expect(getIsoWeek(utc(2025, 12, 29))).toEqual({ year: 2026, week: 1 });
    expect(getIsoWeek(utc(2025, 12, 31))).toEqual({ year: 2026, week: 1 });
    expect(getIsoWeek(utc(2026, 1, 1))).toEqual({ year: 2026, week: 1 });
    expect(getIsoWeek(utc(2026, 1, 4))).toEqual({ year: 2026, week: 1 });
    expect(getIsoWeek(utc(2026, 1, 5))).toEqual({ year: 2026, week: 2 });
  });

  it('31 December 2026 is 2026-W53 because 2026 starts on a Thursday', () => {
    // 1 January 2026 is a Thursday, so week 1 runs Mon 29 Dec 2025 – Sun 4 Jan 2026.
    // 52 weeks later, week 53 runs Mon 28 Dec 2026 – Sun 3 Jan 2027.
    expect(getIsoWeek(utc(2026, 1, 1))).toEqual({ year: 2026, week: 1 });
    expect(getIsoWeek(utc(2026, 12, 28))).toEqual({ year: 2026, week: 53 });
    expect(getIsoWeek(utc(2026, 12, 31))).toEqual({ year: 2026, week: 53 });
    expect(getIsoWeek(utc(2027, 1, 1))).toEqual({ year: 2026, week: 53 });
    expect(getIsoWeek(utc(2027, 1, 3))).toEqual({ year: 2026, week: 53 });
    expect(getIsoWeek(utc(2027, 1, 4))).toEqual({ year: 2027, week: 1 });
  });

  it('handles other boundary years', () => {
    expect(getIsoWeek(utc(2000, 1, 1))).toEqual({ year: 1999, week: 52 });
    expect(getIsoWeek(utc(2004, 12, 31))).toEqual({ year: 2004, week: 53 });
    expect(getIsoWeek(utc(2005, 1, 1))).toEqual({ year: 2004, week: 53 });
    expect(getIsoWeek(utc(2005, 1, 3))).toEqual({ year: 2005, week: 1 });
    expect(getIsoWeek(utc(2010, 1, 3))).toEqual({ year: 2009, week: 53 });
    expect(getIsoWeek(utc(2016, 1, 1))).toEqual({ year: 2015, week: 53 });
    expect(getIsoWeek(utc(2019, 12, 30))).toEqual({ year: 2020, week: 1 });
    expect(getIsoWeek(utc(2032, 12, 30))).toEqual({ year: 2032, week: 53 });
    expect(getIsoWeek(utc(2033, 1, 2))).toEqual({ year: 2032, week: 53 });
  });

  it('uses the UTC calendar date of the Date it receives', () => {
    expect(getIsoWeek(new Date('2026-01-01T00:00:00.000Z'))).toEqual({ year: 2026, week: 1 });
    expect(getIsoWeek(new Date('2025-12-29T23:59:59.999Z'))).toEqual({ year: 2026, week: 1 });
    expect(() => getIsoWeek(new Date('invalid'))).toThrow(RangeError);
  });

  it('matches the independent Thursday-based formula for every day from 1995 to 2040', () => {
    const start = utc(1995, 1, 1).getTime();
    const end = utc(2040, 12, 31).getTime();
    for (let ms = start; ms <= end; ms += MS_PER_DAY) {
      const date = new Date(ms);
      const expected = referenceIsoWeek(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
      const actual = getIsoWeek(date);
      if (actual.year !== expected.year || actual.week !== expected.week) {
        throw new Error(
          `Mismatch on ${date.toISOString().slice(0, 10)}: got ${actual.year}-W${actual.week}, expected ${expected.year}-W${expected.week}`,
        );
      }
    }
  });
});

describe('getIsoWeekFromIso', () => {
  it('parses ISO dates and throws on impossible ones', () => {
    expect(getIsoWeekFromIso('2021-01-01')).toEqual({ year: 2020, week: 53 });
    expect(getIsoWeekFromIso('2026-12-31')).toEqual({ year: 2026, week: 53 });
    expect(() => getIsoWeekFromIso('2026-02-29')).toThrow(RangeError);
    expect(() => getIsoWeekFromIso('01-01-2026')).toThrow(RangeError);
  });
});

describe('isoWeeksInYear', () => {
  it('returns 53 only for long ISO years and 52 for the rest', () => {
    const expected: Record<number, number> = {
      2015: 53,
      2016: 52,
      2019: 52,
      2020: 53,
      2021: 52,
      2024: 52,
      2025: 52,
      2026: 53,
      2027: 52,
      2028: 52,
      2029: 52,
      2030: 52,
      2031: 52,
      2032: 53,
      2033: 52,
      2037: 53,
    };
    for (const [year, weeks] of Object.entries(expected)) {
      expect(isoWeeksInYear(Number(year)), year).toBe(weeks);
    }
  });

  it('agrees with the weekday rule for every year from 1900 to 2100', () => {
    for (let year = 1900; year <= 2100; year += 1) {
      const jan1 = utc(year, 1, 1).getUTCDay();
      const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
      const longYear = jan1 === 4 || (leap && jan1 === 3);
      expect(isoWeeksInYear(year), String(year)).toBe(longYear ? 53 : 52);
    }
  });

  it('throws for years outside 1–9999 or non-integers', () => {
    expect(() => isoWeeksInYear(0)).toThrow(RangeError);
    expect(() => isoWeeksInYear(10000)).toThrow(RangeError);
    expect(() => isoWeeksInYear(2026.5)).toThrow(RangeError);
  });
});

describe('getIsoWeekRange', () => {
  it('returns the Monday–Sunday range of ISO weeks across year boundaries', () => {
    expect(getIsoWeekRange(2026, 1)).toEqual({ startIso: '2025-12-29', endIso: '2026-01-04' });
    expect(getIsoWeekRange(2026, 2)).toEqual({ startIso: '2026-01-05', endIso: '2026-01-11' });
    expect(getIsoWeekRange(2026, 53)).toEqual({ startIso: '2026-12-28', endIso: '2027-01-03' });
    expect(getIsoWeekRange(2020, 53)).toEqual({ startIso: '2020-12-28', endIso: '2021-01-03' });
    expect(getIsoWeekRange(2021, 1)).toEqual({ startIso: '2021-01-04', endIso: '2021-01-10' });
    expect(getIsoWeekRange(2025, 1)).toEqual({ startIso: '2024-12-30', endIso: '2025-01-05' });
    expect(getIsoWeekRange(2025, 52)).toEqual({ startIso: '2025-12-22', endIso: '2025-12-28' });
    expect(getIsoWeekRange(2027, 1)).toEqual({ startIso: '2027-01-04', endIso: '2027-01-10' });
    expect(getIsoWeekRange(2027, 52)).toEqual({ startIso: '2027-12-27', endIso: '2028-01-02' });
  });

  it('always starts on a Monday and ends on the following Sunday, six days later', () => {
    for (const year of [2020, 2021, 2024, 2025, 2026, 2027, 2032]) {
      for (let week = 1; week <= isoWeeksInYear(year); week += 1) {
        const { startIso, endIso } = getIsoWeekRange(year, week);
        const start = parseIsoDate(startIso);
        const end = parseIsoDate(endIso);
        expect(start, `${year}-W${week}`).not.toBeNull();
        expect(end, `${year}-W${week}`).not.toBeNull();
        if (!start || !end) continue;
        expect(utc(start.year, start.month, start.day).getUTCDay(), `${startIso} is Monday`).toBe(1);
        expect(utc(end.year, end.month, end.day).getUTCDay(), `${endIso} is Sunday`).toBe(0);
        expect((utc(end.year, end.month, end.day).getTime() - utc(start.year, start.month, start.day).getTime()) / MS_PER_DAY).toBe(6);
      }
    }
  });

  it('round-trips every date in 2019–2028 back to its ISO week', () => {
    const start = utc(2019, 1, 1).getTime();
    const end = utc(2028, 12, 31).getTime();
    for (let ms = start; ms <= end; ms += MS_PER_DAY) {
      const date = new Date(ms);
      const { year, week } = getIsoWeek(date);
      const { startIso, endIso } = getIsoWeekRange(year, week);
      const iso = date.toISOString().slice(0, 10);
      expect(iso >= startIso && iso <= endIso, `${iso} inside ${startIso}..${endIso}`).toBe(true);
      expect(getIsoWeekFromIso(startIso), `start of ${year}-W${week}`).toEqual({ year, week });
      expect(getIsoWeekFromIso(endIso), `end of ${year}-W${week}`).toEqual({ year, week });
    }
  });

  it('rejects week numbers that do not exist in a 52-week year', () => {
    expect(() => getIsoWeekRange(2025, 53)).toThrow(/52 ISO weeks/);
    expect(() => getIsoWeekRange(2021, 53)).toThrow(RangeError);
    expect(() => getIsoWeekRange(2026, 0)).toThrow(RangeError);
    expect(() => getIsoWeekRange(2026, 54)).toThrow(RangeError);
    expect(() => getIsoWeekRange(2026, 1.5)).toThrow(RangeError);
    expect(() => getIsoWeekRange(0, 1)).toThrow(RangeError);
    expect(() => getIsoWeekRange(10000, 1)).toThrow(RangeError);
    expect(() => getIsoWeekRange(2026, Number.NaN)).toThrow(RangeError);
    // Week 53 is valid in 2020 and 2026.
    expect(getIsoWeekRange(2020, 53).startIso).toBe('2020-12-28');
    expect(getIsoWeekRange(2026, 53).endIso).toBe('2027-01-03');
  });
});

describe('dayOfYear', () => {
  it('counts from 1 on 1 January and accounts for leap years', () => {
    expect(dayOfYear(utc(2026, 1, 1))).toBe(1);
    expect(dayOfYear(utc(2026, 1, 15))).toBe(15);
    expect(dayOfYear(utc(2026, 3, 1))).toBe(60);
    expect(dayOfYear(utc(2026, 12, 31))).toBe(365);
    expect(dayOfYear(utc(2024, 1, 1))).toBe(1);
    expect(dayOfYear(utc(2024, 2, 29))).toBe(60);
    expect(dayOfYear(utc(2024, 3, 1))).toBe(61);
    expect(dayOfYear(utc(2024, 12, 31))).toBe(366);
    expect(dayOfYearFromIso('2026-12-27')).toBe(361);
    expect(dayOfYearFromIso('2024-12-31')).toBe(366);
    expect(() => dayOfYearFromIso('2026-02-30')).toThrow(RangeError);
  });

  it('knows the length of each year', () => {
    expect(daysInYear(2026)).toBe(365);
    expect(daysInYear(2024)).toBe(366);
    expect(daysInYear(2000)).toBe(366);
    expect(daysInYear(1900)).toBe(365);
  });
});

describe('getWeekDetails — date to ISO week', () => {
  it('describes 1 January 2026 as 2026-W01', () => {
    const details = expectDetails(getWeekDetails('2026-01-01'));
    expect(details).toMatchObject({
      ok: true,
      dateIso: '2026-01-01',
      isoYear: 2026,
      isoWeek: 1,
      weeksInYear: 53,
      weeksRemaining: 52,
      startIso: '2025-12-29',
      endIso: '2026-01-04',
      dayOfYear: 1,
      daysInYear: 365,
      quarter: 1,
      weekday: 'Thursday',
      weekdayShort: 'Thu',
      formatted: 'Thursday, 1 January 2026',
      formattedShort: 'Thu, 1 Jan 2026',
    });
  });

  it('describes 1 January 2021 as the last week of 2020', () => {
    const details = expectDetails(getWeekDetails('2021-01-01'));
    expect(details).toMatchObject({
      isoYear: 2020,
      isoWeek: 53,
      weeksInYear: 53,
      weeksRemaining: 0,
      startIso: '2020-12-28',
      endIso: '2021-01-03',
      dayOfYear: 1,
      daysInYear: 365,
      quarter: 1,
      weekday: 'Friday',
    });
  });

  it('describes 31 December 2026 as 2026-W53 with no weeks remaining', () => {
    const details = expectDetails(getWeekDetails('2026-12-31'));
    expect(details).toMatchObject({
      isoYear: 2026,
      isoWeek: 53,
      weeksInYear: 53,
      weeksRemaining: 0,
      startIso: '2026-12-28',
      endIso: '2027-01-03',
      dayOfYear: 365,
      daysInYear: 365,
      quarter: 4,
      weekday: 'Thursday',
      formatted: 'Thursday, 31 December 2026',
    });
  });

  it('describes a leap-day mid-year date', () => {
    const details = expectDetails(getWeekDetails('2024-02-29'));
    expect(details).toMatchObject({
      isoYear: 2024,
      isoWeek: 9,
      weeksInYear: 52,
      weeksRemaining: 43,
      startIso: '2024-02-26',
      endIso: '2024-03-03',
      dayOfYear: 60,
      daysInYear: 366,
      quarter: 1,
      weekday: 'Thursday',
    });
  });

  it('returns an error object for invalid dates', () => {
    for (const bad of ['', '2026-02-29', '2026-13-01', '2026-1-1', 'tomorrow']) {
      const outcome = getWeekDetails(bad);
      expect(outcome.ok, bad).toBe(false);
      if (!outcome.ok) expect(outcome.error).toMatch(/valid date/i);
    }
  });
});

describe('getWeekRangeDetails — week to date range', () => {
  it('returns Monday–Sunday dates for a valid week', () => {
    const outcome = getWeekRangeDetails(2026, 1);
    expect(outcome).toMatchObject({
      ok: true,
      year: 2026,
      week: 1,
      weeksInYear: 53,
      startIso: '2025-12-29',
      endIso: '2026-01-04',
      startYear: 2025,
      endYear: 2026,
      formattedRange: 'Mon, 29 Dec 2025 – Sun, 4 Jan 2026',
    });
  });

  it('handles week 53 of a 53-week year that crosses into the next year', () => {
    const outcome = getWeekRangeDetails(2026, 53);
    expect(outcome).toMatchObject({
      ok: true,
      year: 2026,
      week: 53,
      weeksInYear: 53,
      startIso: '2026-12-28',
      endIso: '2027-01-03',
      startYear: 2026,
      endYear: 2027,
      formattedRange: 'Mon, 28 Dec 2026 – Sun, 3 Jan 2027',
    });
  });

  it('rejects week 53 in a 52-week year with a helpful message', () => {
    const outcome = getWeekRangeDetails(2025, 53);
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.error).toContain('52 weeks');
      expect(outcome.error).toContain('2025');
    }
  });

  it('rejects week 0, week 54, fractions and invalid years', () => {
    for (const [year, week] of [
      [2026, 0],
      [2026, 54],
      [2026, 1.5],
      [2026, Number.NaN],
      [0, 1],
      [10000, 1],
      [2026.5, 1],
    ] as Array<[number, number]>) {
      expect(getWeekRangeDetails(year, week).ok, `${year}-W${week}`).toBe(false);
    }
  });
});

describe('formatReadableDate and parseIsoDate', () => {
  it('formats a short weekday label', () => {
    expect(formatReadableDate('2025-12-29')).toBe('Mon, 29 Dec 2025');
    expect(formatReadableDate('2026-01-01')).toBe('Thu, 1 Jan 2026');
    expect(formatReadableDate('2027-01-03')).toBe('Sun, 3 Jan 2027');
    expect(formatReadableDate('2026-02-30')).toBe('');
  });

  it('validates strict ISO dates', () => {
    expect(parseIsoDate('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 });
    expect(parseIsoDate('2026-02-29')).toBeNull();
    expect(parseIsoDate('2026-04-31')).toBeNull();
    expect(parseIsoDate('2026-00-10')).toBeNull();
    expect(parseIsoDate('2026-01-00')).toBeNull();
    expect(parseIsoDate('0000-01-01')).toBeNull();
    expect(isoOf(2026, 1, 5)).toBe('2026-01-05');
  });
});
