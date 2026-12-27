import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DATE_PATTERN,
  FORMAT_TOKENS,
  buildFormatOutputs,
  formatDatePattern,
  formatOffset,
  formatOffsetLabel,
  isValidDate,
} from './date-format-converter';

const SAMPLE_UTC = new Date(Date.UTC(2026, 0, 15, 14, 5, 9, 250)); // Thursday, 15 January 2026, 14:05:09.250 UTC

describe('formatDatePattern — UTC tokens', () => {
  const utc = { utc: true };

  it('formats the default pattern', () => {
    expect(formatDatePattern(SAMPLE_UTC, 'YYYY-MM-DD HH:mm:ss', utc)).toBe('2026-01-15 14:05:09');
  });

  it('formats years, months, days and names', () => {
    expect(formatDatePattern(SAMPLE_UTC, 'YYYY', utc)).toBe('2026');
    expect(formatDatePattern(SAMPLE_UTC, 'YY', utc)).toBe('26');
    expect(formatDatePattern(SAMPLE_UTC, 'MMMM MMM MM M', utc)).toBe('January Jan 01 1');
    expect(formatDatePattern(SAMPLE_UTC, 'DD D', utc)).toBe('15 15');
    expect(formatDatePattern(SAMPLE_UTC, 'dddd ddd', utc)).toBe('Thursday Thu');
    expect(formatDatePattern(SAMPLE_UTC, 'YYYY-MM-DD', utc)).toBe('2026-01-15');
    // Single-digit day, month and minute are not padded for the short tokens.
    const single = new Date(Date.UTC(2026, 2, 5, 9, 7, 3));
    expect(formatDatePattern(single, 'YYYY-M-D H:m:s', utc)).toBe('2026-3-5 9:7:3');
    expect(formatDatePattern(single, 'YY MMMM MMM MM DD ddd', utc)).toBe('26 March Mar 03 05 Thu');
  });

  it('formats hours with both the 24-hour and 12-hour clocks', () => {
    expect(formatDatePattern(SAMPLE_UTC, 'HH H hh h', utc)).toBe('14 14 02 2');
    expect(formatDatePattern(SAMPLE_UTC, 'A a', utc)).toBe('PM pm');
    expect(formatDatePattern(new Date(Date.UTC(2026, 0, 15, 13, 5, 0)), 'hh:mm A', utc)).toBe('01:05 PM');
    expect(formatDatePattern(new Date(Date.UTC(2026, 0, 15, 0, 0, 0)), 'hh:mm:ss A', utc)).toBe('12:00:00 AM');
    expect(formatDatePattern(new Date(Date.UTC(2026, 0, 15, 9, 30, 45)), 'h:mm:ss a', utc)).toBe('9:30:45 am');
  });

  it('handles midnight and noon 12-hour edges', () => {
    const midnight = new Date(Date.UTC(2026, 0, 15, 0, 0, 0));
    expect(formatDatePattern(midnight, 'hh h HH H A a', utc)).toBe('12 12 00 0 AM am');
    const noon = new Date(Date.UTC(2026, 0, 15, 12, 0, 0));
    expect(formatDatePattern(noon, 'hh h HH H A a', utc)).toBe('12 12 12 12 PM pm');
    expect(formatDatePattern(noon, 'mm m ss s', utc)).toBe('00 0 00 0');
    const justBeforeNoon = new Date(Date.UTC(2026, 0, 15, 11, 59, 59));
    expect(formatDatePattern(justBeforeNoon, 'hh:mm:ss A', utc)).toBe('11:59:59 AM');
    const justAfterNoon = new Date(Date.UTC(2026, 0, 15, 12, 0, 1));
    expect(formatDatePattern(justAfterNoon, 'hh:mm:ss A', utc)).toBe('12:00:01 PM');
  });

  it('formats UTC offsets as +00:00 and +0000', () => {
    expect(formatDatePattern(SAMPLE_UTC, 'Z ZZ', utc)).toBe('+00:00 +0000');
  });

  it('keeps literal characters and bracket-escaped words', () => {
    expect(formatDatePattern(SAMPLE_UTC, 'dddd, MMMM D, YYYY [at] h:mm A', utc)).toBe(
      'Thursday, January 15, 2026 at 2:05 PM',
    );
    expect(formatDatePattern(SAMPLE_UTC, '[Weekday:] dddd [month:] MMMM', utc)).toBe('Weekday: Thursday month: January');
    expect(formatDatePattern(SAMPLE_UTC, 'D[th of] MMMM', utc)).toBe('15th of January');
    expect(formatDatePattern(SAMPLE_UTC, '[]YYYY[]', utc)).toBe('2026');
    // Letters such as D, a, h and m are tokens unless wrapped in brackets.
    expect(formatDatePattern(SAMPLE_UTC, '[Date:] YYYY / MM / DD', utc)).toBe('Date: 2026 / 01 / 15');
    expect(formatDatePattern(SAMPLE_UTC, '', utc)).toBe('');
    expect(formatDatePattern(SAMPLE_UTC, '[hello world]', utc)).toBe('hello world');
    expect(formatDatePattern(SAMPLE_UTC, '--- :: //', utc)).toBe('--- :: //');
  });

  it('does not re-interpret replacement text as tokens', () => {
    // "MMMM" → "January"; the "a" inside January must not become "am"/"pm".
    expect(formatDatePattern(SAMPLE_UTC, 'MMMM', utc)).toBe('January');
    // "dddd" → "Thursday"; the "s", "d" and "a" inside must stay untouched.
    expect(formatDatePattern(SAMPLE_UTC, 'dddd', utc)).toBe('Thursday');
    expect(formatDatePattern(SAMPLE_UTC, 'MMM ddd', utc)).toBe('Jan Thu');
  });

  it('returns an empty string for an invalid date', () => {
    expect(formatDatePattern(new Date('not a date'), 'YYYY')).toBe('');
    expect(isValidDate(new Date('not a date'))).toBe(false);
    expect(isValidDate(SAMPLE_UTC)).toBe(true);
  });
});

describe('formatDatePattern — local versus UTC', () => {
  it('renders UTC-labelled dates purely in UTC when utc is true', () => {
    // 31 December 2026, 23:30 UTC is already 1 January 2027 in zones east of UTC.
    const newYearsEve = new Date(Date.UTC(2026, 11, 31, 23, 30, 15));
    expect(formatDatePattern(newYearsEve, 'YYYY-MM-DD HH:mm:ss dddd', { utc: true })).toBe(
      '2026-12-31 23:30:15 Thursday',
    );
  });

  it('formats local dates with local getters when utc is false or omitted', () => {
    // Built from local calendar parts, so the expected wall time holds in every time zone.
    const local = new Date(2026, 0, 15, 9, 5, 3);
    expect(formatDatePattern(local, 'YYYY-MM-DD HH:mm:ss dddd')).toBe('2026-01-15 09:05:03 Thursday');
    expect(formatDatePattern(local, 'YYYY-MM-DD HH:mm:ss dddd', { utc: false })).toBe('2026-01-15 09:05:03 Thursday');
    expect(formatDatePattern(local, 'hh:mm A Z', { utc: false })).toBe(
      `09:05 AM ${formatOffset(-local.getTimezoneOffset(), true)}`,
    );
  });

  it('formats local tokens from the device getters for an arbitrary instant', () => {
    const date = new Date(Date.UTC(2026, 6, 4, 18, 45, 30));
    const pad = (n: number) => String(n).padStart(2, '0');
    const expected = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(
      date.getMinutes(),
    )}:${pad(date.getSeconds())}`;
    expect(formatDatePattern(date, 'YYYY-MM-DD HH:mm:ss')).toBe(expected);
    // The local UTC offset token matches the runtime's own offset for that instant.
    expect(formatDatePattern(date, 'Z')).toBe(formatOffset(-date.getTimezoneOffset(), true));
    expect(formatDatePattern(date, 'ZZ')).toBe(formatOffset(-date.getTimezoneOffset(), false));
  });

  it('produces the same UTC text regardless of the runtime time zone', () => {
    const date = new Date(Date.UTC(2026, 0, 15, 14, 5, 9));
    expect(formatDatePattern(date, 'dddd, D MMMM YYYY HH:mm:ss Z', { utc: true })).toBe(
      'Thursday, 15 January 2026 14:05:09 +00:00',
    );
  });
});

describe('offset helpers', () => {
  it('formats positive, negative, zero and fractional offsets', () => {
    expect(formatOffset(330, true)).toBe('+05:30');
    expect(formatOffset(330, false)).toBe('+0530');
    expect(formatOffset(-300, true)).toBe('-05:00');
    expect(formatOffset(-300, false)).toBe('-0500');
    expect(formatOffset(-210, true)).toBe('-03:30');
    expect(formatOffset(345, true)).toBe('+05:45');
    expect(formatOffset(0, true)).toBe('+00:00');
    expect(formatOffset(0, false)).toBe('+0000');
    expect(formatOffsetLabel(330)).toBe('UTC+05:30');
    expect(formatOffsetLabel(-240)).toBe('UTC-04:00');
    expect(formatOffsetLabel(0)).toBe('UTC+00:00');
  });
});

describe('FORMAT_TOKENS cheat sheet', () => {
  it('lists the documented tokens in display order', () => {
    expect(FORMAT_TOKENS.map((item) => item.token)).toEqual([
      'YYYY',
      'YY',
      'MMMM',
      'MMM',
      'MM',
      'M',
      'DD',
      'D',
      'dddd',
      'ddd',
      'HH',
      'H',
      'hh',
      'h',
      'mm',
      'm',
      'ss',
      's',
      'A',
      'a',
      'Z',
      'ZZ',
    ]);
    for (const item of FORMAT_TOKENS) {
      expect(item.meaning.length, item.token).toBeGreaterThan(5);
      expect(item.example.length, item.token).toBeGreaterThan(0);
    }
  });

  it('formats every non-offset token to its documented example on the sample date', () => {
    // Local sample: Thursday, 15 January 2026, 19:30:45.
    const sample = new Date(2026, 0, 15, 19, 30, 45);
    for (const item of FORMAT_TOKENS) {
      if (item.token === 'Z' || item.token === 'ZZ') continue;
      expect(formatDatePattern(sample, item.token), item.token).toBe(item.example);
    }
    expect(formatDatePattern(SAMPLE_UTC, 'Z', { utc: true })).toBe('+00:00');
    expect(formatDatePattern(SAMPLE_UTC, 'ZZ', { utc: true })).toBe('+0000');
  });
});

describe('buildFormatOutputs', () => {
  it('builds all eight representations for a UTC instant', () => {
    const outputs = buildFormatOutputs(SAMPLE_UTC, { utc: true });
    expect(outputs.map((output) => output.id)).toEqual([
      'iso-utc',
      'iso-offset',
      'unix-seconds',
      'unix-milliseconds',
      'rfc2822',
      'local-long',
      'utc-long',
      'custom',
    ]);
    const byId = new Map(outputs.map((output) => [output.id, output]));
    expect(byId.get('iso-utc')?.value).toBe('2026-01-15T14:05:09.250Z');
    expect(byId.get('unix-seconds')?.value).toBe('1768485909');
    expect(byId.get('unix-milliseconds')?.value).toBe('1768485909250');
    expect(byId.get('rfc2822')?.value).toBe('Thu, 15 Jan 2026 14:05:09 GMT');
    expect(byId.get('utc-long')?.value).toBe('Thursday, 15 January 2026 at 14:05:09 (UTC)');
    expect(byId.get('custom')?.value).toBe('2026-01-15 14:05:09');
    for (const output of outputs) {
      expect(output.label.length).toBeGreaterThan(3);
      expect(output.value.length).toBeGreaterThan(0);
    }
  });

  it('renders the custom entry in local time when utc is false', () => {
    const outputs = buildFormatOutputs(SAMPLE_UTC, { utc: false });
    const custom = outputs.find((output) => output.id === 'custom');
    expect(custom?.value).toBe(formatDatePattern(SAMPLE_UTC, DEFAULT_DATE_PATTERN, { utc: false }));
    const outputsDefault = buildFormatOutputs(SAMPLE_UTC);
    expect(outputsDefault.find((output) => output.id === 'custom')?.value).toBe(custom?.value);
  });

  it('carries the device’s local offset in the ISO-with-offset entry', () => {
    const date = new Date(Date.UTC(2026, 0, 15, 14, 5, 9, 250));
    const outputs = buildFormatOutputs(date, { utc: true });
    const byId = new Map(outputs.map((output) => [output.id, output]));
    const pad = (n: number, length = 2) => String(n).padStart(length, '0');
    const expected = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(
      date.getMinutes(),
    )}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}${formatOffset(-date.getTimezoneOffset(), true)}`;
    expect(byId.get('iso-offset')?.value).toBe(expected);
    expect(formatOffsetLabel(-date.getTimezoneOffset())).toMatch(/^UTC[+-]\d{2}:\d{2}$/);
  });

  it('renders the local-long entry with the device zone label and weekday', () => {
    const outputs = buildFormatOutputs(SAMPLE_UTC, {});
    const localLong = outputs.find((output) => output.id === 'local-long')?.value ?? '';
    expect(localLong).toBe(
      `${formatDatePattern(SAMPLE_UTC, 'dddd, D MMMM YYYY [at] HH:mm:ss', { utc: false })} (${formatOffsetLabel(
        -SAMPLE_UTC.getTimezoneOffset(),
      )})`,
    );
    expect(localLong.endsWith(')')).toBe(true);
  });

  it('returns an empty array for an invalid date', () => {
    expect(buildFormatOutputs(new Date('nope'))).toEqual([]);
  });
});
