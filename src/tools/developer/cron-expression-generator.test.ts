import { describe, expect, it } from 'vitest';
import {
  CRON_PRESETS,
  DEFAULT_CRON,
  describeCron,
  formatRelativeTime,
  formatRunParts,
  getCronField,
  getNextRuns,
  parseCron,
  type ParsedCron,
} from './cron-expression-generator';

function mustParse(input: string): ParsedCron {
  const result = parseCron(input);
  expect(result.ok, result.ok ? '' : result.error).toBe(true);
  if (!result.ok) throw new Error(result.error);
  return result.cron;
}

function local(year: number, month: number, day: number, hour = 0, minute = 0, second = 0): Date {
  return new Date(year, month - 1, day, hour, minute, second, 0);
}

describe('parseCron', () => {
  it('parses the default expression and every preset', () => {
    const def = mustParse(DEFAULT_CRON);
    expect(def.normalized).toBe('*/15 * * * *');
    expect(def.minute.values).toEqual([0, 15, 30, 45]);

    for (const preset of CRON_PRESETS) {
      const result = parseCron(preset.expression);
      expect(result.ok, `${preset.label}: ${result.ok ? '' : result.error}`).toBe(true);
    }
    expect(CRON_PRESETS.length).toBe(8);
  });

  it('parses wildcards, lists, ranges and steps', () => {
    const cron = mustParse('1,15,30-35,59 0-23/2 * * *');
    expect(cron.minute.values).toEqual([1, 15, 30, 31, 32, 33, 34, 35, 59]);
    expect(cron.hour.values).toEqual([0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22]);
    expect(cron.normalized).toBe('1,15,30-35,59 */2 * * *');

    const rangeStep = mustParse('10-20/2 * * * *');
    expect(rangeStep.minute.values).toEqual([10, 12, 14, 16, 18, 20]);
    expect(rangeStep.normalized).toBe('10,12,14,16,18,20 * * * *');

    const everyFive = mustParse('*/5 * * * *');
    expect(everyFive.minute.values).toEqual([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
    expect(everyFive.normalized).toBe('*/5 * * * *');

    const singleStep = mustParse('5/15 * * * *');
    expect(singleStep.minute.values).toEqual([5, 20, 35, 50]);
  });

  it('accepts case-insensitive month and weekday names', () => {
    const cron = mustParse('0 9 * jan-mar mon-fri');
    expect(cron.month.values).toEqual([1, 2, 3]);
    expect(cron.dayOfWeek.values).toEqual([1, 2, 3, 4, 5]);
    expect(cron.normalized).toBe('0 9 * 1-3 1-5');

    const mixed = mustParse('30 8 * December SUN-WED');
    expect(mixed.month.values).toEqual([12]);
    expect(mixed.dayOfWeek.values).toEqual([0, 1, 2, 3]);
    expect(mixed.normalized).toBe('30 8 * 12 0-3');

    const fullNames = mustParse('0 0 1 January Monday');
    expect(fullNames.month.values).toEqual([1]);
    expect(fullNames.dayOfWeek.values).toEqual([1]);

    const listed = mustParse('0 0 * * MON,WED,FRI');
    expect(listed.dayOfWeek.values).toEqual([1, 3, 5]);
    expect(listed.normalized).toBe('0 0 * * 1,3,5');
  });

  it('treats 0 and 7 as Sunday and normalises 7 to 0', () => {
    const zero = mustParse('0 12 * * 0');
    const seven = mustParse('0 12 * * 7');
    expect(zero.dayOfWeek.values).toEqual([0]);
    expect(seven.dayOfWeek.values).toEqual([0]);
    expect(seven.normalized).toBe('0 12 * * 0');

    const namedSunday = mustParse('0 12 * * SUN');
    expect(namedSunday.dayOfWeek.values).toEqual([0]);

    const span = mustParse('0 12 * * 5-7');
    expect(span.dayOfWeek.values).toEqual([0, 5, 6]);
    expect(span.normalized).toBe('0 12 * * 0,5,6');

    const friSun = mustParse('0 12 * * FRI-SUN');
    expect(friSun.dayOfWeek.values).toEqual([0, 5, 6]);

    const monSun = mustParse('0 12 * * MON-SUN');
    expect(monSun.dayOfWeek.values).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(monSun.normalized).toBe('0 12 * * 0-6');
    expect(monSun.dayOfWeek.wildcard).toBe(false);
  });

  it('uses ? as an alias for * in the day fields only', () => {
    const both = mustParse('0 0 ? * ?');
    expect(both.dayOfMonth.wildcard).toBe(true);
    expect(both.dayOfWeek.wildcard).toBe(true);
    expect(both.dayOfMonth.normalized).toBe('*');
    expect(both.dayOfWeek.normalized).toBe('*');
    expect(both.normalized).toBe('0 0 * * *');

    const domQuestion = mustParse('0 0 ? * 1');
    expect(domQuestion.dayOfMonth.wildcard).toBe(true);
    expect(domQuestion.dayOfWeek.wildcard).toBe(false);
    expect(domQuestion.normalized).toBe('0 0 * * 1');

    const badMinute = parseCron('? 0 * * *');
    expect(badMinute.ok).toBe(false);
    if (!badMinute.ok) {
      expect(badMinute.field).toBe('minute');
      expect(badMinute.error).toMatch(/\?/);
    }

    const combined = parseCron('0 0 ?,1 * *');
    expect(combined.ok).toBe(false);
    if (!combined.ok) {
      expect(combined.field).toBe('dayOfMonth');
      expect(combined.error).toMatch(/on its own/i);
    }
  });

  it('normalises redundant fields and preserves day restriction semantics', () => {
    expect(mustParse('0-59 * * * *').normalized).toBe('* * * * *');
    expect(mustParse('0 9 * * MON-FRI').normalized).toBe('0 9 * * 1-5');
    expect(mustParse('0 0 * JAN-MAR *').normalized).toBe('0 0 * 1-3 *');
    expect(mustParse('0 0 1-31 * *').normalized).toBe('0 0 1-31 * *');
    // A full-range day field is not turned into *, because restriction affects Vixie OR semantics.
    expect(mustParse('0 0 1-31 * 0-6').normalized).toBe('0 0 1-31 * 0-6');
    expect(mustParse('0 0 * * */1').normalized).toBe('0 0 * * 0-6');
    expect(mustParse('0 0 * * *').normalized).toBe('0 0 * * *');
  });

  it('rejects empty input and wrong field counts with clear messages', () => {
    const empty = parseCron('   ');
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.error).toMatch(/Enter a cron expression/i);

    const four = parseCron('0 9 * *');
    expect(four.ok).toBe(false);
    if (!four.ok) expect(four.error).toMatch(/Expected 5 fields.*found 4/i);

    const six = parseCron('0 0 9 * * *');
    expect(six.ok).toBe(false);
    if (!six.ok) {
      expect(six.error).toMatch(/found 6/i);
      expect(six.error).toMatch(/seconds/i);
      expect(six.error).toMatch(/not supported/i);
    }

    const seven = parseCron('0 0 0 9 * * *');
    expect(seven.ok).toBe(false);
    if (!seven.ok) expect(seven.error).toMatch(/found 7/i);
  });

  it('reports field-specific range and character errors', () => {
    const cases: Array<[string, string, RegExp]> = [
      ['60 * * * *', 'minute', /Minute value 60 is out of range \(0–59\)/],
      ['-1 * * * *', 'minute', /Minute/],
      ['* 24 * * *', 'hour', /Hour value 24 is out of range \(0–23\)/],
      ['* * 0 * *', 'dayOfMonth', /Day of month value 0 is out of range \(1–31\)/],
      ['* * 32 * *', 'dayOfMonth', /Day of month value 32 is out of range \(1–31\)/],
      ['* * * 0 *', 'month', /Month value 0 is out of range \(1–12\)/],
      ['* * * 13 *', 'month', /Month value 13 is out of range \(1–12\)/],
      ['* * * * 8', 'dayOfWeek', /Day of week value 8 is out of range \(0–7/],
      ['abc * * * *', 'minute', /not a valid value/],
      ['* * * FOO *', 'month', /not a number or a valid name/],
      ['* * * * FUNDAY', 'dayOfWeek', /not a number or a valid name/],
      ['* * * * 1-5-7', 'dayOfWeek', /not a valid range/],
    ];

    for (const [input, field, pattern] of cases) {
      const result = parseCron(input);
      expect(result.ok, input).toBe(false);
      if (!result.ok) {
        expect(result.field, input).toBe(field);
        expect(result.error, input).toMatch(pattern);
      }
    }
  });

  it('rejects malformed ranges, steps and list items', () => {
    const reversed = parseCron('30-10 * * * *');
    expect(reversed.ok).toBe(false);
    if (!reversed.ok) {
      expect(reversed.field).toBe('minute');
      expect(reversed.error).toMatch(/reversed/i);
    }

    const reversedDow = parseCron('0 0 * * FRI-MON');
    expect(reversedDow.ok).toBe(false);
    if (!reversedDow.ok) expect(reversedDow.error).toMatch(/reversed/i);

    const zeroStep = parseCron('*/0 * * * *');
    expect(zeroStep.ok).toBe(false);
    if (!zeroStep.ok) expect(zeroStep.error).toMatch(/step must be at least 1/i);

    const badStep = parseCron('*/abc * * * *');
    expect(badStep.ok).toBe(false);
    if (!badStep.ok) expect(badStep.error).toMatch(/step "abc"/i);

    const doubleStep = parseCron('*/2/3 * * * *');
    expect(doubleStep.ok).toBe(false);
    if (!doubleStep.ok) expect(doubleStep.error).toMatch(/more than one/i);

    const emptyItem = parseCron('1,,5 * * * *');
    expect(emptyItem.ok).toBe(false);
    if (!emptyItem.ok) expect(emptyItem.error).toMatch(/empty item/i);

    const trailingComma = parseCron('1,5, * * * *');
    expect(trailingComma.ok).toBe(false);
    if (!trailingComma.ok) expect(trailingComma.error).toMatch(/empty item/i);

    const missingBase = parseCron('/5 * * * *');
    expect(missingBase.ok).toBe(false);
    if (!missingBase.ok) expect(missingBase.error).toMatch(/missing a value/i);
  });

  it('exposes fields by name', () => {
    const cron = mustParse('1 2 3 4 5');
    expect(getCronField(cron, 'minute').values).toEqual([1]);
    expect(getCronField(cron, 'hour').values).toEqual([2]);
    expect(getCronField(cron, 'dayOfMonth').values).toEqual([3]);
    expect(getCronField(cron, 'month').values).toEqual([4]);
    expect(getCronField(cron, 'dayOfWeek').values).toEqual([5]);
  });
});

describe('describeCron', () => {
  const cases: Array<[string, string]> = [
    ['* * * * *', 'Every minute, every day'],
    ['*/15 * * * *', 'Every 15 minutes, every day'],
    ['*/5 * * * *', 'Every 5 minutes, every day'],
    ['0 * * * *', 'Every hour, every day'],
    ['0 0 * * *', 'At 00:00, every day'],
    ['0 9 * * 1-5', 'At 09:00, on weekdays'],
    ['0 8 * * 1', 'At 08:00, on Monday'],
    ['0 0 1 * *', 'At 00:00, on day 1 of the month'],
    ['0 0 1 1 *', 'At 00:00, on day 1 of the month, in January'],
    ['30 3 * * 0', 'At 03:30, on Sunday'],
    ['30 3 * * 7', 'At 03:30, on Sunday'],
    ['0 0 1 * 1', 'At 00:00, on day 1 of the month or on Monday'],
    ['0 0 1,15 * *', 'At 00:00, on days 1 and 15 of the month'],
    ['5 4 * * 1,3,5', 'At 04:05, on Monday, Wednesday, and Friday'],
    ['0 9-17 * * 1-5', 'At minute 0 of hours 9 to 17, on weekdays'],
    ['0 */2 * * *', 'Every 2 hours, every day'],
    ['0 0 1 */3 *', 'At 00:00, on day 1 of the month, in January, April, July, and October'],
    ['* 9 * * *', 'Every minute during hour 9, every day'],
    ['0 9,17 * * *', 'At 09:00 and 17:00, every day'],
    ['0 12 * * 0,6', 'At 12:00, on weekends'],
    ['*/15 9-17 * * *', 'Every 15 minutes during hours 9 to 17, every day'],
    ['0 0 ? * 1', 'At 00:00, on Monday'],
    ['0 0 15 * ?', 'At 00:00, on day 15 of the month'],
  ];

  for (const [expression, expected] of cases) {
    it(`describes ${expression}`, () => {
      expect(describeCron(mustParse(expression))).toBe(expected);
    });
  }
});

describe('getNextRuns', () => {
  it('is strictly after the from instant and ordered chronologically', () => {
    const cron = mustParse('*/15 * * * *');
    const from = local(2026, 1, 5, 10, 7); // Monday 10:07 local
    const result = getNextRuns(cron, from, 8);
    expect(result.impossible).toBe(false);
    expect(result.runs).toHaveLength(8);

    const first = result.runs[0].date;
    expect(first.getFullYear()).toBe(2026);
    expect(first.getMonth()).toBe(0);
    expect(first.getDate()).toBe(5);
    expect(first.getHours()).toBe(10);
    expect(first.getMinutes()).toBe(15);
    expect(first.getSeconds()).toBe(0);
    expect(result.runs[0].relative).toBe('in 8 minutes');

    for (let i = 1; i < result.runs.length; i += 1) {
      expect(result.runs[i].date.getTime()).toBeGreaterThan(result.runs[i - 1].date.getTime());
    }
    const times = result.runs.map((run) => `${run.date.getHours()}:${run.date.getMinutes()}`);
    expect(times).toEqual(['10:15', '10:30', '10:45', '11:0', '11:15', '11:30', '11:45', '12:0']);
  });

  it('excludes a run exactly equal to the from instant', () => {
    const cron = mustParse('*/15 * * * *');
    const from = local(2026, 1, 5, 10, 15);
    const result = getNextRuns(cron, from, 1);
    expect(result.runs[0].date.getHours()).toBe(10);
    expect(result.runs[0].date.getMinutes()).toBe(30);
  });

  it('computes daily midnight runs across month ends', () => {
    const cron = mustParse('0 0 * * *');
    const from = local(2026, 1, 31, 23, 30);
    const result = getNextRuns(cron, from, 3);
    const dates = result.runs.map((run) => [
      run.date.getFullYear(),
      run.date.getMonth() + 1,
      run.date.getDate(),
      run.date.getHours(),
      run.date.getMinutes(),
    ]);
    expect(dates).toEqual([
      [2026, 2, 1, 0, 0],
      [2026, 2, 2, 0, 0],
      [2026, 2, 3, 0, 0],
    ]);
    expect(result.runs[0].relative).toBe('in 30 minutes');
  });

  it('computes weekday-only schedules and skips the weekend', () => {
    const cron = mustParse('0 9 * * 1-5');
    // Wednesday 7 January 2026, 10:00 local (after 09:00).
    const from = local(2026, 1, 7, 10, 0);
    const result = getNextRuns(cron, from, 4);
    const stamps = result.runs.map((run) => [
      run.date.getMonth() + 1,
      run.date.getDate(),
      run.date.getDay(),
      run.date.getHours(),
      run.date.getMinutes(),
    ]);
    expect(stamps).toEqual([
      [1, 8, 4, 9, 0], // Thursday
      [1, 9, 5, 9, 0], // Friday
      [1, 12, 1, 9, 0], // Monday
      [1, 13, 2, 9, 0], // Tuesday
    ]);
  });

  it('handles every-Monday schedules, including when the from time is earlier the same day', () => {
    const cron = mustParse('0 8 * * 1');
    const before = getNextRuns(cron, local(2026, 1, 5, 7, 0), 2);
    expect(before.runs.map((run) => [run.date.getDate(), run.date.getDay(), run.date.getHours()])).toEqual([
      [5, 1, 8],
      [12, 1, 8],
    ]);

    const after = getNextRuns(cron, local(2026, 1, 5, 8, 0), 1);
    expect(after.runs[0].date.getDate()).toBe(12);
  });

  it('applies Vixie OR semantics when both day fields are restricted', () => {
    const cron = mustParse('0 0 1 * 1');
    // Friday 2 January 2026 00:00 local.
    const from = local(2026, 1, 2, 0, 0);
    const result = getNextRuns(cron, from, 8);
    const stamps = result.runs.map((run) => [run.date.getMonth() + 1, run.date.getDate(), run.date.getDay()]);
    expect(stamps).toEqual([
      [1, 5, 1], // Monday via DOW
      [1, 12, 1],
      [1, 19, 1],
      [1, 26, 1],
      [2, 1, 0], // Sunday via DOM
      [2, 2, 1], // Monday via DOW
      [2, 9, 1],
      [2, 16, 1],
    ]);
    // No duplicate for a date that matches both (e.g. 1 Feb 2027 is Monday).
    const both = getNextRuns(cron, local(2027, 1, 31, 12, 0), 2);
    expect(both.runs[0].date.getMonth()).toBe(1);
    expect(both.runs[0].date.getDate()).toBe(1);
    expect(both.runs[1].date.getDate()).toBe(8);
  });

  it('lets the restricted day field decide when the other is wildcard', () => {
    const domOnly = mustParse('0 0 15 * *');
    const domRuns = getNextRuns(domOnly, local(2026, 1, 16, 0, 0), 3);
    expect(domRuns.runs.map((run) => [run.date.getMonth() + 1, run.date.getDate()])).toEqual([
      [2, 15],
      [3, 15],
      [4, 15],
    ]);

    const dowOnly = mustParse('0 0 * * 1');
    const dowRuns = getNextRuns(dowOnly, local(2026, 1, 6, 0, 0), 2);
    expect(dowRuns.runs.map((run) => [run.date.getDate(), run.date.getDay()])).toEqual([
      [12, 1],
      [19, 1],
    ]);

    // ? is a wildcard, so the other day field decides instead of using OR semantics.
    const questionDom = mustParse('0 0 ? * 1');
    const qRuns = getNextRuns(questionDom, local(2026, 1, 2, 0, 0), 2);
    expect(qRuns.runs.map((run) => [run.date.getMonth() + 1, run.date.getDate()])).toEqual([
      [1, 5],
      [1, 12],
    ]);

    const questionDow = mustParse('0 0 15 * ?');
    const qDowRuns = getNextRuns(questionDow, local(2026, 1, 16, 0, 0), 1);
    expect([qDowRuns.runs[0].date.getMonth() + 1, qDowRuns.runs[0].date.getDate()]).toEqual([2, 15]);
  });

  it('restricts runs by month and respects month names', () => {
    const cron = mustParse('0 0 1 1 *');
    const result = getNextRuns(cron, local(2026, 6, 15, 12, 0), 2);
    expect(result.runs.map((run) => [run.date.getFullYear(), run.date.getMonth() + 1, run.date.getDate()])).toEqual([
      [2027, 1, 1],
      [2028, 1, 1],
    ]);

    const named = mustParse('0 0 1 JAN *');
    expect(getNextRuns(named, local(2026, 6, 15, 12, 0), 1).runs[0].date.getFullYear()).toBe(2027);
  });

  it('reports impossible calendar dates as never running', () => {
    const cases: Array<[string, RegExp]> = [
      ['0 0 31 2 *', /never runs.*31 February/],
      ['0 0 30 2 *', /never runs/],
      ['0 0 31 4 *', /never runs.*31 April/],
      ['0 0 31 2,4,6,9,11 *', /never runs/],
      ['30 12 30,31 2 *', /never runs/],
      ['0 0 31 2 ?', /never runs.*31 February/],
    ];
    for (const [expression, pattern] of cases) {
      const result = getNextRuns(mustParse(expression), local(2026, 1, 1), 8);
      expect(result.impossible, expression).toBe(true);
      expect(result.runs).toEqual([]);
      expect(result.reason ?? '', expression).toMatch(pattern);
    }
  });

  it('treats 29 February as valid only in leap years', () => {
    const cron = mustParse('0 0 29 2 *');
    expect(getNextRuns(cron, local(2026, 3, 1), 1).impossible).toBe(false);

    const from2026 = getNextRuns(cron, local(2026, 3, 1), 2);
    expect(
      from2026.runs.map((run) => [run.date.getFullYear(), run.date.getMonth() + 1, run.date.getDate()]),
    ).toEqual([
      [2028, 2, 29],
      [2032, 2, 29],
    ]);

    const fromLeapDay = getNextRuns(cron, local(2028, 2, 29, 0, 0), 1);
    expect(fromLeapDay.runs[0].date.getFullYear()).toBe(2032);
    expect(fromLeapDay.runs[0].date.getMonth()).toBe(1);
    expect(fromLeapDay.runs[0].date.getDate()).toBe(29);
  });

  it('still runs on the weekday when only the impossible day field is restricted and DOW is restricted', () => {
    // 31 February never exists, but DOW=Monday matches because both fields are restricted (OR semantics).
    const cron = mustParse('0 0 31 2 1');
    const result = getNextRuns(cron, local(2026, 1, 1), 3);
    expect(result.impossible).toBe(false);
    expect(result.runs).toHaveLength(3);
    for (const run of result.runs) {
      expect(run.date.getMonth()).toBe(1); // February
      expect(run.date.getDay()).toBe(1); // Monday
    }
  });

  it('caps the search horizon and reports when nothing falls inside it', () => {
    const cron = mustParse('0 0 29 2 *');
    const result = getNextRuns(cron, local(2026, 3, 1), 8, 1);
    expect(result.runs).toEqual([]);
    expect(result.impossible).toBe(false);
    expect(result.reason).toMatch(/next 1 year/i);

    const twoYears = getNextRuns(cron, local(2026, 3, 1), 8, 2);
    expect(twoYears.runs).toHaveLength(1);
    expect(twoYears.runs[0].date.getFullYear()).toBe(2028);
  });

  it('handles count limits and invalid input safely', () => {
    const cron = mustParse('* * * * *');
    expect(getNextRuns(cron, local(2026, 1, 1, 0, 0), 0).runs).toEqual([]);
    expect(getNextRuns(cron, new Date(Number.NaN), 3)).toMatchObject({ runs: [], impossible: false });

    const five = getNextRuns(cron, local(2026, 1, 1, 0, 0), 5);
    expect(five.runs).toHaveLength(5);
    expect(five.runs.map((run) => run.date.getMinutes())).toEqual([1, 2, 3, 4, 5]);
  });

  it('supports day-of-week 7 as Sunday for next run calculation', () => {
    const cron7 = mustParse('0 12 * * 7');
    const cron0 = mustParse('0 12 * * 0');
    const from = local(2026, 1, 5, 13, 0); // Monday after noon
    const runs7 = getNextRuns(cron7, from, 2);
    const runs0 = getNextRuns(cron0, from, 2);
    expect(runs7.runs.map((run) => [run.date.getDate(), run.date.getDay(), run.date.getHours()])).toEqual([
      [11, 0, 12],
      [18, 0, 12],
    ]);
    expect(runs7.runs.map((run) => run.date.getTime())).toEqual(runs0.runs.map((run) => run.date.getTime()));
  });

  it('runs hourly, every N hours and multiple times per day in order', () => {
    const hourly = getNextRuns(mustParse('0 * * * *'), local(2026, 1, 1, 22, 30), 3);
    expect(hourly.runs.map((run) => [run.date.getDate(), run.date.getHours()])).toEqual([
      [1, 23],
      [2, 0],
      [2, 1],
    ]);

    const everyTwo = getNextRuns(mustParse('30 */2 * * *'), local(2026, 1, 1, 0, 0), 3);
    expect(everyTwo.runs.map((run) => `${run.date.getHours()}:${run.date.getMinutes()}`)).toEqual([
      '0:30',
      '2:30',
      '4:30',
    ]);

    const twiceDaily = getNextRuns(mustParse('5 9,17 * * *'), local(2026, 1, 1, 10, 0), 3);
    expect(twiceDaily.runs.map((run) => [run.date.getDate(), run.date.getHours(), run.date.getMinutes()])).toEqual([
      [1, 17, 5],
      [2, 9, 5],
      [2, 17, 5],
    ]);
  });
});

describe('formatRelativeTime', () => {
  const base = local(2026, 1, 1, 0, 0);

  it('formats minutes, hours, days, months and years', () => {
    expect(formatRelativeTime(new Date(base.getTime() + 30_000), base)).toBe('in less than a minute');
    expect(formatRelativeTime(new Date(base.getTime() + 60_000), base)).toBe('in 1 minute');
    expect(formatRelativeTime(new Date(base.getTime() + 5 * 60_000), base)).toBe('in 5 minutes');
    expect(formatRelativeTime(new Date(base.getTime() + 2 * 3_600_000), base)).toBe('in 2 hours');
    expect(formatRelativeTime(new Date(base.getTime() + 26 * 3_600_000), base)).toBe('in 1 day');
    expect(formatRelativeTime(new Date(base.getTime() + 4 * 86_400_000), base)).toBe('in 4 days');
    expect(formatRelativeTime(new Date(base.getTime() + 65 * 86_400_000), base)).toBe('in 2 months');
    expect(formatRelativeTime(new Date(base.getTime() + 800 * 86_400_000), base)).toBe('in 2 years');
  });

  it('returns now for equal or past instants', () => {
    expect(formatRelativeTime(base, base)).toBe('now');
    expect(formatRelativeTime(new Date(base.getTime() - 10_000), base)).toBe('now');
  });
});

describe('formatRunParts', () => {
  it('formats local weekday, date and 24-hour time', () => {
    // 29 December 2026 is a Tuesday.
    const parts = formatRunParts(local(2026, 12, 29, 7, 5));
    expect(parts).toEqual({ weekday: 'Tuesday', date: '29 Dec 2026', time: '07:05' });

    const sunday = formatRunParts(local(2026, 1, 4, 23, 59));
    expect(sunday).toEqual({ weekday: 'Sunday', date: '4 Jan 2026', time: '23:59' });
  });
});
