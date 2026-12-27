import { describe, expect, it } from 'vitest';
import { calculateAge, daysInMonth, isLeapYear, type AgeSuccess } from './age-calculator';

function expectOk(result: ReturnType<typeof calculateAge>): AgeSuccess {
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(result.error);
  return result;
}

describe('calculateAge — regular dates', () => {
  it('returns calendar years, months and days', () => {
    const r = expectOk(calculateAge('1990-05-15', '2026-12-27'));
    expect(r.years).toBe(36);
    expect(r.months).toBe(7);
    expect(r.days).toBe(12);
    expect(r.totalDays).toBe(13375);
    expect(r.totalWeeks).toBe(1910); // floor(13375 / 7)
    expect(r.totalMonths).toBe(36 * 12 + 7);
    expect(r.totalHours).toBe(13375 * 24);
    expect(r.bornWeekday).toBe('Tuesday');
  });

  it('works across a year boundary when the day-of-month has not been reached', () => {
    const r = expectOk(calculateAge('2000-12-20', '2001-01-10'));
    expect(r.years).toBe(0);
    expect(r.months).toBe(0);
    expect(r.days).toBe(21);
    expect(r.totalDays).toBe(21);
    expect(r.totalMonths).toBe(0);
  });

  it('returns 0 years, 0 months and 0 days on the same day', () => {
    const r = expectOk(calculateAge('2026-12-27', '2026-12-27'));
    expect(r.years).toBe(0);
    expect(r.months).toBe(0);
    expect(r.days).toBe(0);
    expect(r.totalDays).toBe(0);
    expect(r.totalWeeks).toBe(0);
    expect(r.totalHours).toBe(0);
    expect(r.nextBirthday).toBeNull();
  });

  it('counts a day short of the birthday as the previous year, 11 months, N days', () => {
    const r = expectOk(calculateAge('2000-06-15', '2026-06-14'));
    expect([r.years, r.months, r.days]).toEqual([25, 11, 30]);
    const next = expectOk(calculateAge('2000-06-15', '2026-06-14')).nextBirthday;
    expect(next).not.toBeNull();
    expect(next?.days).toBe(1);
    expect(next?.date).toBe('2026-06-15');
  });

  it('counts the full year when the birthday is today', () => {
    const r = expectOk(calculateAge('1990-05-15', '2026-05-15'));
    expect([r.years, r.months, r.days]).toEqual([36, 0, 0]);
    expect(r.totalMonths).toBe(432);
    expect(r.nextBirthday).toBeNull();
  });

  it('handles leap years and century rules in the day count (Feb 2000 vs Feb 1900 vs Feb 2024)', () => {
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);
    expect(isLeapYear(2024)).toBe(true);
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2025, 2)).toBe(28);
    expect(daysInMonth(2026, 4)).toBe(30);
    expect(daysInMonth(2026, 12)).toBe(31);

    const r = expectOk(calculateAge('2024-02-28', '2024-03-01'));
    expect([r.years, r.months, r.days]).toEqual([0, 0, 2]);

    const acrossLeapDay = expectOk(calculateAge('2024-02-01', '2024-03-01'));
    expect([acrossLeapDay.years, acrossLeapDay.months, acrossLeapDay.days]).toEqual([0, 1, 0]);
    expect(acrossLeapDay.totalDays).toBe(29);
  });
});

describe('calculateAge — month-end and clamped borrowing', () => {
  it('counts 2000-01-31 → 2001-03-01 as 1 year, 1 month, 1 day', () => {
    const r = expectOk(calculateAge('2000-01-31', '2001-03-01'));
    // 31 Jan + 1 month clamps to 28 Feb 2001; 1 more day reaches 1 March.
    expect([r.years, r.months, r.days]).toEqual([1, 1, 1]);
    expect(r.totalDays).toBe(395);
  });

  it('counts 2000-01-31 → 2001-02-28 as 1 year, 1 month, 0 days', () => {
    const r = expectOk(calculateAge('2000-01-31', '2001-02-28'));
    expect([r.years, r.months, r.days]).toEqual([1, 1, 0]);
    expect(r.totalDays).toBe(394);
  });

  it('clamps to 29 February in a leap year', () => {
    const r = expectOk(calculateAge('2000-01-31', '2000-02-29'));
    expect([r.years, r.months, r.days]).toEqual([0, 1, 0]);
    const nextDay = expectOk(calculateAge('2000-01-31', '2000-03-01'));
    expect([nextDay.years, nextDay.months, nextDay.days]).toEqual([0, 1, 1]);
  });

  it('clamps 31st-of-month births in short months and never returns negative parts', () => {
    const r = expectOk(calculateAge('2024-03-31', '2024-04-30'));
    expect([r.years, r.months, r.days]).toEqual([0, 1, 0]);
    const later = expectOk(calculateAge('2024-03-31', '2024-05-01'));
    expect([later.years, later.months, later.days]).toEqual([0, 1, 1]);
    const thirtyFirsts = expectOk(calculateAge('2024-01-31', '2024-03-31'));
    expect([thirtyFirsts.years, thirtyFirsts.months, thirtyFirsts.days]).toEqual([0, 2, 0]);
  });
});

describe('calculateAge — leap-day birthdays (born 29 February)', () => {
  it('treats 28 February as the birthday in non-leap years', () => {
    const r = expectOk(calculateAge('2000-02-29', '2025-02-28'));
    expect([r.years, r.months, r.days]).toEqual([25, 0, 0]);
    expect(r.totalDays).toBe(9131);
    expect(r.bornWeekday).toBe('Tuesday');
    expect(r.nextBirthday).toBeNull();
  });

  it('counts 1 March of a non-leap year as 25 years and 1 day', () => {
    const r = expectOk(calculateAge('2000-02-29', '2025-03-01'));
    expect([r.years, r.months, r.days]).toEqual([25, 0, 1]);
    expect(r.totalDays).toBe(9132);
    expect(r.nextBirthday?.date).toBe('2026-02-28');
    expect(r.nextBirthday?.days).toBe(364);
  });

  it('keeps the real 29 February birthday in leap years', () => {
    const onBirthday = expectOk(calculateAge('2000-02-29', '2024-02-29'));
    expect([onBirthday.years, onBirthday.months, onBirthday.days]).toEqual([24, 0, 0]);
    expect(onBirthday.nextBirthday).toBeNull();

    const dayBefore = expectOk(calculateAge('2000-02-29', '2024-02-28'));
    expect([dayBefore.years, dayBefore.months, dayBefore.days]).toEqual([23, 11, 30]);
    expect(dayBefore.nextBirthday).toEqual({ days: 1, weekday: 'Thursday', date: '2024-02-29' });
  });

  it('counts the next birthday from 27 February in a non-leap year as the very next day', () => {
    const r = expectOk(calculateAge('2000-02-29', '2025-02-27'));
    // 29 Jan 2025 + 29 days = 27 Feb 2025.
    expect([r.years, r.months, r.days]).toEqual([24, 11, 29]);
    expect(r.nextBirthday).toEqual({ days: 1, weekday: 'Friday', date: '2025-02-28' });
  });
});

describe('calculateAge — next birthday countdown', () => {
  it('returns the upcoming birthday with weekday and day count', () => {
    const r = expectOk(calculateAge('1990-05-15', '2026-12-27'));
    expect(r.nextBirthday).toEqual({ days: 139, weekday: 'Saturday', date: '2027-05-15' });
  });

  it('rolls over to next year the day after the birthday', () => {
    const r = expectOk(calculateAge('1990-05-15', '2026-05-16'));
    expect(r.nextBirthday).toEqual({ days: 364, weekday: 'Saturday', date: '2027-05-15' });
  });

  it('is 1 day away the day before the birthday', () => {
    const r = expectOk(calculateAge('1990-05-15', '2026-05-14'));
    expect(r.nextBirthday).toEqual({ days: 1, weekday: 'Friday', date: '2026-05-15' });
  });

  it('returns null on the birthday itself', () => {
    expect(expectOk(calculateAge('1990-05-15', '2026-05-15')).nextBirthday).toBeNull();
    expect(expectOk(calculateAge('2026-05-15', '2026-05-15')).nextBirthday).toBeNull();
  });
});

describe('calculateAge — validation', () => {
  it('rejects a date of birth after the "as on" date', () => {
    const r = calculateAge('2026-12-28', '2026-12-27');
    expect(r).toEqual({ ok: false, error: 'Date of birth cannot be after the “age as on” date.' });
  });

  it('rejects malformed and impossible dates', () => {
    for (const bad of ['', '27-12-2026', '2026/12/27', '2026-13-01', '2026-02-30', '2025-02-29', '2026-00-10', 'abcd-ef-gh']) {
      const r = calculateAge(bad, '2026-12-27');
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error).toContain('date of birth');
    }
    const badAsOf = calculateAge('1990-05-15', '2026-02-29');
    expect(badAsOf.ok).toBe(false);
    if (!badAsOf.ok) expect(badAsOf.error).toContain('age as on');
  });

  it('accepts 29 February only in leap years and accepts a future "as on" date', () => {
    expect(calculateAge('2000-02-29', '2026-12-27').ok).toBe(true);
    const future = expectOk(calculateAge('2000-01-01', '2030-01-01'));
    expect(future.years).toBe(30);
    expect(future.nextBirthday).toBeNull();
  });

  it('handles a very old date of birth without timezone drift', () => {
    const r = expectOk(calculateAge('1926-01-01', '2026-01-01'));
    expect([r.years, r.months, r.days]).toEqual([100, 0, 0]);
    expect(r.bornWeekday).toBe('Friday');
  });
});
