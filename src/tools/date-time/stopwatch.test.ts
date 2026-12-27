import { describe, expect, it } from 'vitest';
import { formatLapTime, formatStopwatch, lapDelta } from './stopwatch';

describe('formatStopwatch', () => {
  it('formats zero as 00:00.00', () => {
    expect(formatStopwatch(0)).toBe('00:00.00');
  });

  it('formats sub-minute and sub-hour values as MM:SS.cc', () => {
    expect(formatStopwatch(1)).toBe('00:00.00');
    expect(formatStopwatch(10)).toBe('00:00.01');
    expect(formatStopwatch(1230)).toBe('00:01.23');
    expect(formatStopwatch(59_990)).toBe('00:59.99');
    expect(formatStopwatch(60_000)).toBe('01:00.00');
    expect(formatStopwatch(61_234)).toBe('01:01.23');
    expect(formatStopwatch(599_999)).toBe('09:59.99');
    expect(formatStopwatch(3_599_990)).toBe('59:59.99');
  });

  it('truncates centiseconds instead of rounding up', () => {
    expect(formatStopwatch(59_999)).toBe('00:59.99');
    expect(formatStopwatch(999)).toBe('00:00.99');
    expect(formatStopwatch(19)).toBe('00:00.01');
  });

  it('rolls over to H:MM:SS.cc at one hour', () => {
    expect(formatStopwatch(3_600_000)).toBe('1:00:00.00');
    expect(formatStopwatch(3_600_010)).toBe('1:00:00.01');
    expect(formatStopwatch(3_661_234)).toBe('1:01:01.23');
    expect(formatStopwatch(36_000_000)).toBe('10:00:00.00');
    expect(formatStopwatch(360_000_000)).toBe('100:00:00.00');
  });

  it('guards negative, NaN and infinite input', () => {
    expect(formatStopwatch(-1)).toBe('00:00.00');
    expect(formatStopwatch(-3_600_000)).toBe('00:00.00');
    expect(formatStopwatch(Number.NaN)).toBe('00:00.00');
    expect(formatStopwatch(Number.POSITIVE_INFINITY)).toBe('00:00.00');
    expect(formatStopwatch(Number.NEGATIVE_INFINITY)).toBe('00:00.00');
  });
});

describe('lapDelta', () => {
  it('returns the difference between consecutive lap totals', () => {
    expect(lapDelta(12_500, 10_000)).toBe(2_500);
    expect(lapDelta(10_000, 0)).toBe(10_000);
    expect(lapDelta(3_600_000, 0)).toBe(3_600_000);
  });

  it('guards against a smaller or invalid current total', () => {
    expect(lapDelta(5_000, 10_000)).toBe(0);
    expect(lapDelta(10_000, 10_000)).toBe(0);
    expect(lapDelta(Number.NaN, 10_000)).toBe(0);
    expect(lapDelta(10_000, Number.NaN)).toBe(0);
    expect(lapDelta(Number.POSITIVE_INFINITY, 0)).toBe(0);
  });
});

describe('formatLapTime', () => {
  it('matches the stopwatch display layout', () => {
    expect(formatLapTime(0)).toBe('00:00.00');
    expect(formatLapTime(12_340)).toBe('00:12.34');
    expect(formatLapTime(59_999)).toBe('00:59.99');
    expect(formatLapTime(3_661_234)).toBe(formatStopwatch(3_661_234));
    expect(formatLapTime(-50)).toBe('00:00.00');
  });
});
