import { describe, expect, it } from 'vitest';
import {
  CALENDAR_NOTE,
  SECONDS_PER_DAY,
  SECONDS_PER_MONTH,
  SECONDS_PER_YEAR,
  TIME_BASE_UNIT,
  TIME_UNITS,
  convertTime,
  convertTimeAll,
  formatTime,
  getTimeUnit,
  isTimeUnit,
} from './time-converter';

describe('TIME_UNITS', () => {
  it('lists all 12 time units in the documented order', () => {
    expect(TIME_UNITS.map((u) => u.id)).toEqual([
      'ns',
      'us',
      'ms',
      's',
      'min',
      'h',
      'd',
      'wk',
      'mo',
      'yr',
      'dec',
      'cent',
    ]);
    expect(new Set(TIME_UNITS.map((u) => u.symbol)).size).toBe(12);
    expect(TIME_UNITS.every((u) => u.label.length > 0 && u.factor > 0)).toBe(true);
    expect(TIME_BASE_UNIT).toBe('s');
  });

  it('uses exact SI factors for sub-second and fixed-length units', () => {
    expect(getTimeUnit('ns')?.factor).toBe(1e-9);
    expect(getTimeUnit('us')?.factor).toBe(1e-6);
    expect(getTimeUnit('ms')?.factor).toBe(1e-3);
    expect(getTimeUnit('s')?.factor).toBe(1);
    expect(getTimeUnit('min')?.factor).toBe(60);
    expect(getTimeUnit('h')?.factor).toBe(3600);
    expect(getTimeUnit('d')?.factor).toBe(86_400);
    expect(SECONDS_PER_DAY).toBe(86_400);
    expect(getTimeUnit('wk')?.factor).toBe(604_800);
  });

  it('uses the average Gregorian month and year for calendar units', () => {
    expect(SECONDS_PER_MONTH).toBe(2_629_746);
    expect(SECONDS_PER_YEAR).toBe(31_556_952);
    expect(2_629_746 / 86_400).toBeCloseTo(30.436875, 10);
    expect(31_556_952 / 86_400).toBeCloseTo(365.2425, 10);
    expect(getTimeUnit('mo')?.factor).toBe(2_629_746);
    expect(getTimeUnit('yr')?.factor).toBe(31_556_952);
    expect(getTimeUnit('dec')?.factor).toBe(315_569_520);
    expect(getTimeUnit('cent')?.factor).toBe(3_155_695_200);
  });

  it('documents the calendar convention on every calendar unit', () => {
    const calendarIds = TIME_UNITS.filter((u) => u.group === 'Average Gregorian').map((u) => u.id);
    expect(calendarIds).toEqual(['mo', 'yr', 'dec', 'cent']);
    for (const id of calendarIds) {
      expect(getTimeUnit(id)?.note).toBe(CALENDAR_NOTE);
      expect(getTimeUnit(id)?.note).toContain('30.436875 days');
      expect(getTimeUnit(id)?.note).toContain('365.2425 days');
    }
    expect(TIME_UNITS.filter((u) => u.group !== 'Average Gregorian' && u.note).length).toBe(0);
  });

  it('guards unit ids at runtime', () => {
    expect(isTimeUnit('min')).toBe(true);
    expect(isTimeUnit('cent')).toBe(true);
    expect(isTimeUnit('µs')).toBe(false);
    expect(isTimeUnit('hours')).toBe(false);
    expect(isTimeUnit('')).toBe(false);
    expect(getTimeUnit('fortnight')).toBeUndefined();
  });
});

describe('convertTime', () => {
  it('converts the sample conversion 90 minutes to hours and seconds', () => {
    expect(convertTime(90, 'min', 'h')).toBe(1.5);
    expect(convertTime(90, 'min', 's')).toBe(5400);
    expect(formatTime(convertTime(90, 'min', 'h')!)).toBe('1.5');
    expect(formatTime(convertTime(90, 'min', 's')!)).toBe('5,400');
  });

  it('handles sub-second and fixed-length relationships exactly', () => {
    expect(convertTime(1, 's', 'ms')).toBe(1000);
    expect(convertTime(1, 'ms', 'us')).toBeCloseTo(1000, 9);
    expect(convertTime(1, 'us', 'ns')).toBeCloseTo(1000, 9);
    expect(formatTime(convertTime(1, 'ms', 'us')!)).toBe('1,000');
    expect(formatTime(convertTime(1, 'us', 'ns')!)).toBe('1,000');
    expect(convertTime(1, 's', 'ms')).toBe(1000);
    expect(convertTime(1, 'ns', 's')).toBe(1e-9);
    expect(convertTime(1, 'h', 'min')).toBe(60);
    expect(convertTime(1, 'h', 's')).toBe(3600);
    expect(convertTime(1, 'd', 'h')).toBe(24);
    expect(convertTime(1, 'd', 'min')).toBe(1440);
    expect(convertTime(1, 'wk', 'd')).toBe(7);
    expect(convertTime(1, 'wk', 'h')).toBe(168);
    expect(convertTime(1, 'd', 'ms')).toBe(86_400_000);
  });

  it('uses the average Gregorian month and year for calendar conversions', () => {
    expect(convertTime(1, 'yr', 'mo')).toBe(12);
    expect(convertTime(1, 'mo', 'd')).toBe(30.436875);
    expect(convertTime(1, 'yr', 'd')).toBe(365.2425);
    expect(convertTime(1, 'yr', 's')).toBe(31_556_952);
    expect(convertTime(1, 'yr', 'h')).toBe(8765.82);
    expect(convertTime(365, 'd', 'yr')).toBeCloseTo(365 / 365.2425, 12);
    expect(convertTime(1, 'dec', 'yr')).toBe(10);
    expect(convertTime(1, 'cent', 'yr')).toBe(100);
    expect(convertTime(1, 'cent', 'd')).toBe(36_524.25);
    expect(convertTime(1, 'cent', 'dec')).toBe(10);
    expect(convertTime(90, 'min', 'mo')).toBeCloseTo(5400 / 2_629_746, 15);
    expect(formatTime(convertTime(90, 'min', 'mo')!)).toBe('0.0020534303');
  });

  it('does not treat a calendar month as a fixed 30 days', () => {
    expect(convertTime(30, 'd', 'mo')).not.toBe(1);
    expect(convertTime(30, 'd', 'mo')).toBeCloseTo(30 / 30.436875, 12);
    expect(convertTime(30, 'd', 'mo')!).toBeLessThan(1);
  });

  it('returns the value unchanged for identical units', () => {
    for (const unit of TIME_UNITS) {
      expect(convertTime(42.5, unit.id, unit.id)).toBe(42.5);
    }
  });

  it('round-trips across every pair of units', () => {
    for (const from of TIME_UNITS) {
      for (const to of TIME_UNITS) {
        const forward = convertTime(1, from.id, to.id)!;
        const back = convertTime(forward, to.id, from.id)!;
        expect(back).toBeCloseTo(1, 9);
      }
    }
  });

  it('handles zero and negative durations mathematically', () => {
    expect(convertTime(0, 'h', 's')).toBe(0);
    expect(convertTime(-90, 'min', 'h')).toBe(-1.5);
    expect(convertTime(-1, 'd', 'h')).toBe(-24);
    expect(Object.is(convertTime(-0, 'h', 'min'), 0)).toBe(true);
  });

  it('returns null for unknown units', () => {
    expect(convertTime(1, 'hours', 'min')).toBeNull();
    expect(convertTime(1, 'h', 'MIN')).toBeNull();
    expect(convertTime(1, '', 's')).toBeNull();
    expect(convertTime(1, 'µs', 's')).toBeNull();
    expect(convertTime(1, 'fortnight', 'd')).toBeNull();
  });

  it('returns null for non-finite values and overflowing results', () => {
    expect(convertTime(Number.NaN, 'min', 'h')).toBeNull();
    expect(convertTime(Number.POSITIVE_INFINITY, 'min', 'h')).toBeNull();
    expect(convertTime(Number.NEGATIVE_INFINITY, 'min', 'h')).toBeNull();
    expect(convertTime(1e308, 'cent', 'ns')).toBeNull();
    expect(convertTime(1e308, 'yr', 's')).toBeNull();
    // Still finite: 1e308 ns is 1e299 s.
    const tiny = convertTime(1e308, 'ns', 's');
    expect(tiny).not.toBeNull();
    expect(tiny!).toBeGreaterThan(9e298);
    expect(tiny!).toBeLessThan(1.1e299);
  });
});

describe('convertTimeAll', () => {
  it('returns one row per supported unit in display order', () => {
    const rows = convertTimeAll(90, 'min');
    expect(rows).not.toBeNull();
    expect(rows!.map((row) => row.unit)).toEqual(TIME_UNITS.map((unit) => unit.id));
    expect(rows!.map((row) => row.formatted)).toEqual([
      '5,400,000,000,000',
      '5,400,000,000',
      '5,400,000',
      '5,400',
      '90',
      '1.5',
      '0.0625',
      '0.0089285714',
      '0.0020534303',
      '0.00017111919',
      '0.000017111919',
      '0.0000017111919',
    ]);
  });

  it('produces the expected table for one average Gregorian year', () => {
    const rows = convertTimeAll(1, 'yr')!;
    const byUnit = Object.fromEntries(rows.map((row) => [row.unit, row]));
    expect(byUnit.s.value).toBe(31_556_952);
    expect(byUnit.s.formatted).toBe('31,556,952');
    expect(byUnit.mo.value).toBe(12);
    expect(byUnit.mo.formatted).toBe('12');
    expect(byUnit.d.value).toBe(365.2425);
    expect(byUnit.d.formatted).toBe('365.2425');
    expect(byUnit.h.formatted).toBe('8,765.82');
    expect(byUnit.dec.value).toBe(0.1);
    expect(byUnit.cent.value).toBe(0.01);
  });

  it('agrees with convertTime for every row', () => {
    const rows = convertTimeAll(2.5, 'h')!;
    for (const row of rows) {
      expect(row.value).toBeCloseTo(convertTime(2.5, 'h', row.unit)!, 12);
      expect(row.formatted).toBe(formatTime(row.value));
    }
  });

  it('returns zero rows for zero input', () => {
    const rows = convertTimeAll(0, 'cent')!;
    expect(rows).toHaveLength(12);
    expect(rows.every((row) => row.value === 0 && row.formatted === '0')).toBe(true);
  });

  it('returns null for invalid input, unknown units or overflow', () => {
    expect(convertTimeAll(5, 'minutes')).toBeNull();
    expect(convertTimeAll(Number.NaN, 'min')).toBeNull();
    expect(convertTimeAll(Number.POSITIVE_INFINITY, 'min')).toBeNull();
    expect(convertTimeAll(1e308, 'cent')).toBeNull();
  });
});

describe('formatTime', () => {
  it('formats ordinary durations with up to 8 significant digits', () => {
    expect(formatTime(0)).toBe('0');
    expect(formatTime(-0)).toBe('0');
    expect(formatTime(1.5)).toBe('1.5');
    expect(formatTime(5400)).toBe('5,400');
    expect(formatTime(0.1 + 0.2)).toBe('0.3');
    expect(formatTime(1 / 3)).toBe('0.33333333');
    expect(formatTime(30.436875)).toBe('30.436875');
    expect(formatTime(365.2425)).toBe('365.2425');
    expect(formatTime(-1.5)).toBe('-1.5');
  });

  it('keeps large integer durations exact', () => {
    expect(formatTime(86_400_000)).toBe('86,400,000');
    expect(formatTime(31_556_952)).toBe('31,556,952');
    expect(formatTime(3_155_695_200)).toBe('3,155,695,200');
    expect(formatTime(2 ** 53 - 1)).toBe('9,007,199,254,740,991');
  });

  it('uses scientific notation for tiny and huge magnitudes', () => {
    expect(formatTime(1e-9)).toBe('1e-9');
    expect(formatTime(1.5e-7)).toBe('1.5e-7');
    expect(formatTime(-2.5e-8)).toBe('-2.5e-8');
    expect(formatTime(1e-6)).toBe('0.000001');
    expect(formatTime(1.23456789e21)).toBe('1.2345679e+21');
  });

  it('honours a custom significant-digit count', () => {
    expect(formatTime(0.0020534302552413807, 4)).toBe('0.002053');
    expect(formatTime(8765.82, 3)).toBe('8,770');
    expect(formatTime(1.23456e-7, 3)).toBe('1.23e-7');
  });

  it('never returns NaN or Infinity for non-finite input', () => {
    expect(formatTime(Number.NaN)).toBe('—');
    expect(formatTime(Number.POSITIVE_INFINITY)).toBe('—');
    expect(formatTime(Number.NEGATIVE_INFINITY)).toBe('—');
  });
});
