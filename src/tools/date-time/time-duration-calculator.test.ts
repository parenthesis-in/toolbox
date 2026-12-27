import { describe, expect, it } from 'vitest';
import {
  addDurationToTime,
  durationBetweenTimes,
  formatHM,
  parseTimeToMinutes,
  type DurationSuccess,
} from './time-duration-calculator';

function expectOk(result: ReturnType<typeof durationBetweenTimes>): DurationSuccess {
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(result.error);
  return result;
}

describe('parseTimeToMinutes', () => {
  it('parses 24-hour clock strings with one or two hour digits', () => {
    expect(parseTimeToMinutes('00:00')).toBe(0);
    expect(parseTimeToMinutes('09:30')).toBe(570);
    expect(parseTimeToMinutes('9:05')).toBe(545);
    expect(parseTimeToMinutes('17:30')).toBe(1050);
    expect(parseTimeToMinutes('23:59')).toBe(1439);
    expect(parseTimeToMinutes(' 08:15 ')).toBe(495);
  });

  it('rejects malformed or out-of-range times', () => {
    for (const bad of ['', '24:00', '23:60', '9:5', '09', '09:30:00', 'ab:cd', '-1:00', '12:345', '9.30']) {
      expect(parseTimeToMinutes(bad), bad).toBeNull();
    }
  });
});

describe('formatHM', () => {
  it('formats durations as H:MM', () => {
    expect(formatHM(0)).toBe('0:00');
    expect(formatHM(45)).toBe('0:45');
    expect(formatHM(60)).toBe('1:00');
    expect(formatHM(480)).toBe('8:00');
    expect(formatHM(510)).toBe('8:30');
    expect(formatHM(1500)).toBe('25:00');
    expect(formatHM(60 * 100 + 7)).toBe('100:07');
  });

  it('guards negative and non-finite input', () => {
    expect(formatHM(-30)).toBe('0:00');
    expect(formatHM(Number.NaN)).toBe('0:00');
    expect(formatHM(Number.POSITIVE_INFINITY)).toBe('0:00');
  });
});

describe('durationBetweenTimes — same day', () => {
  it('computes a standard working day with a break deducted', () => {
    const r = expectOk(durationBetweenTimes({ start: '09:00', end: '17:30', breakMinutes: 30 }));
    expect(r).toEqual({
      ok: true,
      totalMinutes: 480,
      hours: 8,
      minutes: 0,
      decimalHours: 8,
      hhmm: '8:00',
      totalSeconds: 28_800,
      grossMinutes: 510,
      breakMinutes: 30,
      nextDay: false,
    });
  });

  it('treats the break as optional and accepts zero', () => {
    const omitted = expectOk(durationBetweenTimes({ start: '10:15', end: '11:00' }));
    expect(omitted).toMatchObject({ totalMinutes: 45, hours: 0, minutes: 45, hhmm: '0:45', grossMinutes: 45, breakMinutes: 0 });
    const zero = expectOk(durationBetweenTimes({ start: '10:15', end: '11:00', breakMinutes: 0 }));
    expect(zero.totalMinutes).toBe(45);
    expect(omitted.decimalHours).toBeCloseTo(0.75, 10);
    expect(omitted.totalSeconds).toBe(2700);
  });

  it('handles short durations without padding the hours', () => {
    const r = expectOk(durationBetweenTimes({ start: '09:00', end: '09:07', breakMinutes: 0 }));
    expect(r).toMatchObject({ totalMinutes: 7, hours: 0, minutes: 7, hhmm: '0:07' });
  });

  it('allows a break equal to the whole span, leaving zero', () => {
    const r = expectOk(durationBetweenTimes({ start: '10:00', end: '11:00', breakMinutes: 60 }));
    expect(r).toMatchObject({ totalMinutes: 0, hours: 0, minutes: 0, hhmm: '0:00', grossMinutes: 60, breakMinutes: 60 });
    expect(r.decimalHours).toBe(0);
  });

  it('rejects a break longer than the span', () => {
    const r = durationBetweenTimes({ start: '09:00', end: '10:00', breakMinutes: 61 });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error).toContain('longer than the 1:00');
      expect(r.error).toContain('61');
    }
  });
});

describe('durationBetweenTimes — overnight and next day', () => {
  it('adds 24 hours when the end time is on the next day', () => {
    const r = expectOk(durationBetweenTimes({ start: '22:00', end: '06:00', nextDay: true }));
    expect(r).toMatchObject({
      totalMinutes: 480,
      hours: 8,
      minutes: 0,
      hhmm: '8:00',
      grossMinutes: 480,
      nextDay: true,
    });
  });

  it('deducts a break from an overnight shift', () => {
    const r = expectOk(durationBetweenTimes({ start: '22:00', end: '06:00', breakMinutes: 30, nextDay: true }));
    expect(r).toMatchObject({ totalMinutes: 450, hours: 7, minutes: 30, hhmm: '7:30', decimalHours: 7.5, totalSeconds: 27_000 });
  });

  it('adds 24 hours even when the next-day end is later than the start', () => {
    const r = expectOk(durationBetweenTimes({ start: '09:00', end: '17:00', nextDay: true }));
    expect(r).toMatchObject({ totalMinutes: 32 * 60, hhmm: '32:00', grossMinutes: 1920 });
  });

  it('rejects an earlier end time when nextDay is not set', () => {
    const r = durationBetweenTimes({ start: '22:00', end: '06:00' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('next day');
  });

  it('returns a full 24 hours for equal times when the next-day box is ticked', () => {
    const r = expectOk(durationBetweenTimes({ start: '09:00', end: '09:00', nextDay: true }));
    expect(r).toMatchObject({ totalMinutes: 1440, hours: 24, minutes: 0, hhmm: '24:00', totalSeconds: 86_400, nextDay: true });
  });
});

describe('durationBetweenTimes — equal times and validation', () => {
  it('returns zero for equal times without the next-day flag', () => {
    const r = expectOk(durationBetweenTimes({ start: '12:00', end: '12:00' }));
    expect(r).toMatchObject({ totalMinutes: 0, hours: 0, minutes: 0, hhmm: '0:00', totalSeconds: 0, grossMinutes: 0 });
    expect(r.decimalHours).toBe(0);
  });

  it('rejects a break when the span is zero', () => {
    const r = durationBetweenTimes({ start: '12:00', end: '12:00', breakMinutes: 15 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('longer than the 0:00');
  });

  it('rejects invalid start and end times', () => {
    const badStart = durationBetweenTimes({ start: '25:00', end: '17:00' });
    expect(badStart.ok).toBe(false);
    if (!badStart.ok) expect(badStart.error).toContain('start time');

    const badEnd = durationBetweenTimes({ start: '09:00', end: '' });
    expect(badEnd.ok).toBe(false);
    if (!badEnd.ok) expect(badEnd.error).toContain('end time');
  });

  it('rejects negative or non-numeric break values', () => {
    for (const breakMinutes of [-1, -0.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const r = durationBetweenTimes({ start: '09:00', end: '17:00', breakMinutes });
      expect(r.ok, String(breakMinutes)).toBe(false);
      if (!r.ok) expect(r.error).toContain('Break minutes');
    }
  });

  it('rounds fractional break minutes to whole minutes', () => {
    const r = expectOk(durationBetweenTimes({ start: '09:00', end: '10:00', breakMinutes: 14.6 }));
    expect(r).toMatchObject({ breakMinutes: 15, totalMinutes: 45 });
  });
});

describe('addDurationToTime', () => {
  it('adds hours and minutes within the same day', () => {
    expect(addDurationToTime('09:00', 2, 30)).toEqual({ ok: true, time: '11:30', minutes: 690, daysAdded: 0 });
    expect(addDurationToTime('14:45', 0, 45)).toEqual({ ok: true, time: '15:30', minutes: 930, daysAdded: 0 });
    expect(addDurationToTime('08:00', 0, 0)).toEqual({ ok: true, time: '08:00', minutes: 480, daysAdded: 0 });
  });

  it('wraps past midnight and reports one day added', () => {
    expect(addDurationToTime('23:30', 1, 0)).toEqual({ ok: true, time: '00:30', minutes: 1470, daysAdded: 1 });
    expect(addDurationToTime('23:59', 0, 1)).toEqual({ ok: true, time: '00:00', minutes: 1440, daysAdded: 1 });
  });

  it('lands exactly on midnight and reports the day rollover', () => {
    expect(addDurationToTime('22:00', 2, 0)).toEqual({ ok: true, time: '00:00', minutes: 1440, daysAdded: 1 });
    expect(addDurationToTime('17:30', 6, 30)).toEqual({ ok: true, time: '00:00', minutes: 1440, daysAdded: 1 });
  });

  it('reports multiple days for long durations', () => {
    expect(addDurationToTime('09:00', 30, 15)).toEqual({ ok: true, time: '15:15', minutes: 30 * 60 + 15 + 540, daysAdded: 1 });
    expect(addDurationToTime('00:00', 48, 0)).toEqual({ ok: true, time: '00:00', minutes: 2880, daysAdded: 2 });
  });

  it('rejects invalid inputs', () => {
    for (const [start, hours, minutes] of [
      ['24:00', 1, 0],
      ['', 1, 0],
      ['09:00', -1, 0],
      ['09:00', 1.5, 0],
      ['09:00', 1, -5],
      ['09:00', 1, Number.NaN],
    ] as Array<[string, number, number]>) {
      const r = addDurationToTime(start, hours, minutes);
      expect(r.ok, `${start} + ${hours}h ${minutes}m`).toBe(false);
    }
  });
});
