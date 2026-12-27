import { describe, expect, it } from 'vitest';
import {
  COMMON_TIME_ZONES,
  MAJOR_ZONE_IDS,
  TIME_ZONE_GROUPS,
  convertZonedTime,
  formatInstantInZone,
  formatOffsetLabel,
  getZoneAbbreviation,
  getZoneLabel,
  getZoneOffsetMinutes,
  isValidTimeZone,
  matchCuratedTimeZone,
  validateWallTime,
  zonedWallTimeToUtc,
  type ConvertedZonedTime,
  type WallTime,
} from './timezone-converter';

const WALL_JAN_15_0900: WallTime = { year: 2026, month: 1, day: 15, hour: 9, minute: 0 };

function expectConverted(result: ReturnType<typeof convertZonedTime>): ConvertedZonedTime {
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(result.error);
  return result;
}

describe('curated zone list', () => {
  it('offers at least 50 zones grouped by region with unique IANA identifiers', () => {
    expect(COMMON_TIME_ZONES.length).toBeGreaterThanOrEqual(50);
    expect(TIME_ZONE_GROUPS.length).toBeGreaterThanOrEqual(6);
    expect(TIME_ZONE_GROUPS.flatMap((group) => group.zones)).toHaveLength(COMMON_TIME_ZONES.length);
    const ids = COMMON_TIME_ZONES.map((zone) => zone.value);
    expect(new Set(ids).size).toBe(ids.length);
    for (const group of TIME_ZONE_GROUPS) {
      expect(group.region.length).toBeGreaterThan(0);
      expect(group.zones.length).toBeGreaterThan(0);
    }
  });

  it('lists only identifiers the runtime accepts, plus the required favourites', () => {
    for (const zone of COMMON_TIME_ZONES) {
      expect(isValidTimeZone(zone.value), zone.value).toBe(true);
    }
    const ids = new Set(COMMON_TIME_ZONES.map((zone) => zone.value));
    for (const required of [
      'UTC',
      'America/Los_Angeles',
      'America/New_York',
      'Europe/London',
      'Europe/Berlin',
      'Asia/Kolkata',
      'Asia/Singapore',
      'Asia/Tokyo',
      'Australia/Sydney',
    ]) {
      expect(ids.has(required), required).toBe(true);
    }
  });

  it('covers every major zone used by the world-clock table', () => {
    const ids = new Set(COMMON_TIME_ZONES.map((zone) => zone.value));
    expect(MAJOR_ZONE_IDS).toHaveLength(9);
    for (const id of MAJOR_ZONE_IDS) expect(ids.has(id), id).toBe(true);
  });

  it('validates zone identifiers', () => {
    expect(isValidTimeZone('Asia/Kolkata')).toBe(true);
    expect(isValidTimeZone('UTC')).toBe(true);
    expect(isValidTimeZone('Mars/Phobos')).toBe(false);
    expect(isValidTimeZone('')).toBe(false);
    expect(isValidTimeZone('   ')).toBe(false);
  });
});

describe('matchCuratedTimeZone', () => {
  it('returns curated identifiers unchanged', () => {
    expect(matchCuratedTimeZone('Asia/Kolkata')).toBe('Asia/Kolkata');
    expect(matchCuratedTimeZone('America/New_York')).toBe('America/New_York');
    expect(matchCuratedTimeZone('UTC')).toBe('UTC');
  });

  it('resolves legacy aliases browsers report for device zones', () => {
    expect(matchCuratedTimeZone('Asia/Calcutta')).toBe('Asia/Kolkata');
    expect(matchCuratedTimeZone('Asia/Katmandu')).toBe('Asia/Kathmandu');
    expect(matchCuratedTimeZone('US/Eastern')).toBe('America/New_York');
    expect(matchCuratedTimeZone('US/Pacific')).toBe('America/Los_Angeles');
    expect(matchCuratedTimeZone('Etc/UTC')).toBe('UTC');
    expect(matchCuratedTimeZone('Australia/ACT')).toBe('Australia/Sydney');
    expect(matchCuratedTimeZone('America/Buenos_Aires')).toBe('America/Argentina/Buenos_Aires');
  });

  it('returns null for valid but uncurated zones and for unknown names', () => {
    expect(matchCuratedTimeZone('Pacific/Chatham')).toBeNull();
    expect(matchCuratedTimeZone('Europe/Kyiv')).toBeNull();
    expect(matchCuratedTimeZone('Mars/Phobos')).toBeNull();
    expect(matchCuratedTimeZone('')).toBeNull();
  });
});

describe('getZoneOffsetMinutes', () => {
  const january = new Date(Date.UTC(2026, 0, 15, 12, 0, 0));
  const july = new Date(Date.UTC(2026, 6, 15, 12, 0, 0));

  it('returns UTC as zero and IST as +330 all year (India has no DST)', () => {
    expect(getZoneOffsetMinutes('UTC', january)).toBe(0);
    expect(getZoneOffsetMinutes('Asia/Kolkata', january)).toBe(330);
    expect(getZoneOffsetMinutes('Asia/Kolkata', july)).toBe(330);
  });

  it('tracks daylight saving in New York (−300 in January, −240 in July)', () => {
    expect(getZoneOffsetMinutes('America/New_York', january)).toBe(-300);
    expect(getZoneOffsetMinutes('America/New_York', july)).toBe(-240);
  });

  it('tracks daylight saving in London, Berlin and Sydney', () => {
    expect(getZoneOffsetMinutes('Europe/London', january)).toBe(0);
    expect(getZoneOffsetMinutes('Europe/London', july)).toBe(60);
    expect(getZoneOffsetMinutes('Europe/Berlin', january)).toBe(60);
    expect(getZoneOffsetMinutes('Europe/Berlin', july)).toBe(120);
    // Southern hemisphere: Sydney is on daylight time in January and standard time in July.
    expect(getZoneOffsetMinutes('Australia/Sydney', january)).toBe(660);
    expect(getZoneOffsetMinutes('Australia/Sydney', july)).toBe(600);
  });

  it('handles fractional-hour offsets', () => {
    expect(getZoneOffsetMinutes('Asia/Kolkata', january)).toBe(330);
    expect(getZoneOffsetMinutes('Asia/Kathmandu', january)).toBe(345);
    expect(getZoneOffsetMinutes('America/St_Johns', january)).toBe(-210);
    expect(getZoneOffsetMinutes('America/St_Johns', july)).toBe(-150);
    expect(getZoneOffsetMinutes('Australia/Adelaide', january)).toBe(630);
    expect(getZoneOffsetMinutes('Australia/Adelaide', july)).toBe(570);
  });

  it('follows the DST transition hour in New York on 8 March 2026', () => {
    // Clocks jump from 02:00 EST (07:00 UTC) directly to 03:00 EDT.
    expect(getZoneOffsetMinutes('America/New_York', new Date(Date.UTC(2026, 2, 8, 6, 59)))).toBe(-300);
    expect(getZoneOffsetMinutes('America/New_York', new Date(Date.UTC(2026, 2, 8, 7, 0)))).toBe(-240);
    // Clocks fall back from 02:00 EDT (06:00 UTC) to 01:00 EST on 1 November 2026.
    expect(getZoneOffsetMinutes('America/New_York', new Date(Date.UTC(2026, 10, 1, 5, 59)))).toBe(-240);
    expect(getZoneOffsetMinutes('America/New_York', new Date(Date.UTC(2026, 10, 1, 6, 0)))).toBe(-300);
  });

  it('throws for an invalid zone and for an invalid date', () => {
    expect(() => getZoneOffsetMinutes('Mars/Phobos', january)).toThrow(RangeError);
    expect(() => getZoneOffsetMinutes('UTC', new Date('not a date'))).toThrow(RangeError);
  });
});

describe('formatOffsetLabel', () => {
  it('formats positive, negative, zero and fractional offsets', () => {
    expect(formatOffsetLabel(330)).toBe('UTC+05:30');
    expect(formatOffsetLabel(0)).toBe('UTC+00:00');
    expect(formatOffsetLabel(-300)).toBe('UTC-05:00');
    expect(formatOffsetLabel(-210)).toBe('UTC-03:30');
    expect(formatOffsetLabel(345)).toBe('UTC+05:45');
  });
});

describe('getZoneAbbreviation', () => {
  const january = new Date(Date.UTC(2026, 0, 15, 12, 0, 0));
  const july = new Date(Date.UTC(2026, 6, 15, 12, 0, 0));

  it('returns IST for Kolkata and EST/EDT for New York', () => {
    expect(getZoneAbbreviation('Asia/Kolkata', january)).toBe('IST');
    expect(getZoneAbbreviation('Asia/Kolkata', july)).toBe('IST');
    expect(getZoneAbbreviation('America/New_York', january)).toBe('EST');
    expect(getZoneAbbreviation('America/New_York', july)).toBe('EDT');
  });

  it('switches abbreviations across DST boundaries in both hemispheres', () => {
    expect(getZoneAbbreviation('Europe/London', january)).toBe('GMT');
    expect(getZoneAbbreviation('Europe/London', july)).toBe('BST');
    expect(getZoneAbbreviation('Europe/Berlin', january)).toBe('CET');
    expect(getZoneAbbreviation('Europe/Berlin', july)).toBe('CEST');
    expect(getZoneAbbreviation('Australia/Sydney', january)).toBe('AEDT');
    expect(getZoneAbbreviation('Australia/Sydney', july)).toBe('AEST');
    expect(getZoneAbbreviation('Pacific/Auckland', january)).toBe('NZDT');
    expect(getZoneAbbreviation('Pacific/Auckland', july)).toBe('NZST');
  });

  it('keeps fixed abbreviations for zones without DST', () => {
    expect(getZoneAbbreviation('UTC', january)).toBe('UTC');
    expect(getZoneAbbreviation('Asia/Tokyo', january)).toBe('JST');
    expect(getZoneAbbreviation('Asia/Dubai', july)).toBe('GST');
    expect(getZoneAbbreviation('America/Phoenix', july)).toBe('MST');
    expect(getZoneAbbreviation('Asia/Kolkata', january)).toBe('IST');
  });

  it('falls back to the UTC offset label for valid zones outside the curated table', () => {
    expect(getZoneAbbreviation('America/Caracas', january)).toBe('UTC-04:00');
    expect(getZoneAbbreviation('Pacific/Chatham', january)).toBe('UTC+13:45');
  });

  it('labels curated zones by city name and leaves unknown ones as their identifier', () => {
    expect(getZoneLabel('Asia/Kolkata')).toBe('Kolkata');
    expect(getZoneLabel('America/New_York')).toBe('New York');
    expect(getZoneLabel('Pacific/Chatham')).toBe('Pacific/Chatham');
  });
});

describe('validateWallTime', () => {
  it('accepts valid calendar fields and rejects impossible ones', () => {
    expect(validateWallTime(WALL_JAN_15_0900)).toBeNull();
    expect(validateWallTime({ year: 2024, month: 2, day: 29, hour: 23, minute: 59 })).toBeNull();
    expect(validateWallTime({ year: 2026, month: 2, day: 29, hour: 9, minute: 0 })).toMatch(/not a valid day/);
    expect(validateWallTime({ year: 2026, month: 13, day: 1, hour: 9, minute: 0 })).toMatch(/Month/);
    expect(validateWallTime({ year: 2026, month: 1, day: 1, hour: 24, minute: 0 })).toMatch(/Hour/);
    expect(validateWallTime({ year: 2026, month: 1, day: 1, hour: 9, minute: 60 })).toMatch(/Minute/);
    expect(validateWallTime({ year: 2026, month: 1, day: 1, hour: 9.5, minute: 0 })).toMatch(/whole numbers/);
    expect(validateWallTime({ year: 0, month: 1, day: 1, hour: 0, minute: 0 })).toMatch(/Year/);
  });
});

describe('zonedWallTimeToUtc', () => {
  it('converts a winter wall time in New York to UTC (EST, UTC−5)', () => {
    expect(zonedWallTimeToUtc(WALL_JAN_15_0900, 'America/New_York').toISOString()).toBe('2026-01-15T14:00:00.000Z');
  });

  it('converts a summer wall time in New York to UTC (EDT, UTC−4)', () => {
    const instant = zonedWallTimeToUtc({ year: 2026, month: 7, day: 15, hour: 9, minute: 0 }, 'America/New_York');
    expect(instant.toISOString()).toBe('2026-07-15T13:00:00.000Z');
  });

  it('converts Indian wall time to UTC (UTC+5:30)', () => {
    const instant = zonedWallTimeToUtc({ year: 2026, month: 1, day: 15, hour: 9, minute: 0 }, 'Asia/Kolkata');
    expect(instant.toISOString()).toBe('2026-01-15T03:30:00.000Z');
  });

  it('round-trips a UTC wall time without drifting', () => {
    const wall: WallTime = { year: 2026, month: 12, day: 31, hour: 23, minute: 45 };
    const instant = zonedWallTimeToUtc(wall, 'UTC');
    expect(instant.toISOString()).toBe('2026-12-31T23:45:00.000Z');
    const rendered = formatInstantInZone(instant, 'UTC');
    expect(rendered.year).toBe(wall.year);
    expect(rendered.month).toBe(wall.month);
    expect(rendered.day).toBe(wall.day);
    expect(rendered.hour).toBe(wall.hour);
    expect(rendered.minute).toBe(wall.minute);
  });

  it('round-trips wall times through every curated zone', () => {
    const wall: WallTime = { year: 2026, month: 7, day: 15, hour: 14, minute: 25 };
    for (const zone of COMMON_TIME_ZONES) {
      const instant = zonedWallTimeToUtc(wall, zone.value);
      const rendered = formatInstantInZone(instant, zone.value);
      expect(
        [rendered.year, rendered.month, rendered.day, rendered.hour, rendered.minute],
        zone.value,
      ).toEqual([wall.year, wall.month, wall.day, wall.hour, wall.minute]);
    }
  });

  it('handles both sides of the spring-forward gap in New York (8 March 2026)', () => {
    // 01:30 is still EST.
    expect(zonedWallTimeToUtc({ year: 2026, month: 3, day: 8, hour: 1, minute: 30 }, 'America/New_York').toISOString()).toBe(
      '2026-03-08T06:30:00.000Z',
    );
    // 03:30 is already EDT.
    expect(zonedWallTimeToUtc({ year: 2026, month: 3, day: 8, hour: 3, minute: 30 }, 'America/New_York').toISOString()).toBe(
      '2026-03-08T07:30:00.000Z',
    );
    // 02:30 never happens: it resolves forward to 03:30 EDT.
    const gap = zonedWallTimeToUtc({ year: 2026, month: 3, day: 8, hour: 2, minute: 30 }, 'America/New_York');
    expect(gap.toISOString()).toBe('2026-03-08T07:30:00.000Z');
    expect(formatInstantInZone(gap, 'America/New_York').time).toBe('03:30');
  });

  it('handles the fall-back overlap in New York (1 November 2026)', () => {
    // Just before the change: 00:30 is EDT.
    expect(zonedWallTimeToUtc({ year: 2026, month: 11, day: 1, hour: 0, minute: 30 }, 'America/New_York').toISOString()).toBe(
      '2026-11-01T04:30:00.000Z',
    );
    // 01:30 occurs twice; the earlier (EDT) occurrence wins.
    const overlap = zonedWallTimeToUtc({ year: 2026, month: 11, day: 1, hour: 1, minute: 30 }, 'America/New_York');
    expect(overlap.toISOString()).toBe('2026-11-01T05:30:00.000Z');
    expect(formatInstantInZone(overlap, 'America/New_York').zoneAbbr).toBe('EDT');
    // 02:30 is unambiguously EST again.
    expect(zonedWallTimeToUtc({ year: 2026, month: 11, day: 1, hour: 2, minute: 30 }, 'America/New_York').toISOString()).toBe(
      '2026-11-01T07:30:00.000Z',
    );
  });

  it('handles the European DST change on 29 March 2026', () => {
    // Berlin: 01:30 CET = 00:30 UTC; 03:30 CEST = 01:30 UTC.
    expect(zonedWallTimeToUtc({ year: 2026, month: 3, day: 29, hour: 1, minute: 30 }, 'Europe/Berlin').toISOString()).toBe(
      '2026-03-29T00:30:00.000Z',
    );
    expect(zonedWallTimeToUtc({ year: 2026, month: 3, day: 29, hour: 3, minute: 30 }, 'Europe/Berlin').toISOString()).toBe(
      '2026-03-29T01:30:00.000Z',
    );
  });

  it('throws RangeError for invalid wall fields or an unknown zone', () => {
    expect(() => zonedWallTimeToUtc({ year: 2026, month: 2, day: 30, hour: 9, minute: 0 }, 'UTC')).toThrow(RangeError);
    expect(() => zonedWallTimeToUtc(WALL_JAN_15_0900, 'Mars/Phobos')).toThrow(RangeError);
  });
});

describe('formatInstantInZone', () => {
  it('renders an instant with weekday, abbreviation and offset label', () => {
    const info = formatInstantInZone(new Date('2026-01-15T14:00:00.000Z'), 'Asia/Kolkata');
    expect(info).toEqual({
      year: 2026,
      month: 1,
      day: 15,
      hour: 19,
      minute: 30,
      weekday: 'Thursday',
      weekdayShort: 'Thu',
      zoneAbbr: 'IST',
      offsetMinutes: 330,
      offsetLabel: 'UTC+05:30',
      dateIso: '2026-01-15',
      time: '19:30',
      formatted: 'Thu, 15 Jan 2026, 19:30 IST (UTC+05:30)',
    });
  });

  it('renders the same instant across the major world zones in January', () => {
    const instant = new Date('2026-01-15T14:00:00.000Z');
    const expected: Record<string, string> = {
      UTC: 'Thu, 15 Jan 2026, 14:00 UTC (UTC+00:00)',
      'America/Los_Angeles': 'Thu, 15 Jan 2026, 06:00 PST (UTC-08:00)',
      'America/New_York': 'Thu, 15 Jan 2026, 09:00 EST (UTC-05:00)',
      'Europe/London': 'Thu, 15 Jan 2026, 14:00 GMT (UTC+00:00)',
      'Europe/Berlin': 'Thu, 15 Jan 2026, 15:00 CET (UTC+01:00)',
      'Asia/Kolkata': 'Thu, 15 Jan 2026, 19:30 IST (UTC+05:30)',
      'Asia/Singapore': 'Thu, 15 Jan 2026, 22:00 SGT (UTC+08:00)',
      'Asia/Tokyo': 'Thu, 15 Jan 2026, 23:00 JST (UTC+09:00)',
      'Australia/Sydney': 'Fri, 16 Jan 2026, 01:00 AEDT (UTC+11:00)',
    };
    for (const zone of MAJOR_ZONE_IDS) {
      expect(formatInstantInZone(instant, zone).formatted, zone).toBe(expected[zone]);
    }
  });

  it('reflects southern-hemisphere and northern-hemisphere summer time in July', () => {
    const instant = new Date('2026-07-15T14:00:00.000Z');
    expect(formatInstantInZone(instant, 'America/Los_Angeles').formatted).toBe('Wed, 15 Jul 2026, 07:00 PDT (UTC-07:00)');
    expect(formatInstantInZone(instant, 'America/New_York').formatted).toBe('Wed, 15 Jul 2026, 10:00 EDT (UTC-04:00)');
    expect(formatInstantInZone(instant, 'Europe/London').formatted).toBe('Wed, 15 Jul 2026, 15:00 BST (UTC+01:00)');
    expect(formatInstantInZone(instant, 'Europe/Berlin').formatted).toBe('Wed, 15 Jul 2026, 16:00 CEST (UTC+02:00)');
    expect(formatInstantInZone(instant, 'Asia/Kolkata').formatted).toBe('Wed, 15 Jul 2026, 19:30 IST (UTC+05:30)');
    expect(formatInstantInZone(instant, 'Australia/Sydney').formatted).toBe('Thu, 16 Jul 2026, 00:00 AEST (UTC+10:00)');
  });
});

describe('convertZonedTime', () => {
  it('2026-01-15 09:00 New York → 19:30 IST in Kolkata', () => {
    const result = expectConverted(convertZonedTime(WALL_JAN_15_0900, 'America/New_York', 'Asia/Kolkata'));
    expect(result).toMatchObject({
      ok: true,
      year: 2026,
      month: 1,
      day: 15,
      hour: 19,
      minute: 30,
      weekday: 'Thursday',
      weekdayShort: 'Thu',
      zoneAbbr: 'IST',
      offsetMinutes: 330,
      offsetLabel: 'UTC+05:30',
      dateIso: '2026-01-15',
      time: '19:30',
      formatted: 'Thu, 15 Jan 2026, 19:30 IST (UTC+05:30)',
      instantUtcIso: '2026-01-15T14:00:00.000Z',
      fromZone: 'America/New_York',
      toZone: 'Asia/Kolkata',
    });
    expect(result.source).toEqual(WALL_JAN_15_0900);
  });

  it('2026-07-15 09:00 New York (EDT) → 18:30 IST in Kolkata', () => {
    const result = expectConverted(
      convertZonedTime({ year: 2026, month: 7, day: 15, hour: 9, minute: 0 }, 'America/New_York', 'Asia/Kolkata'),
    );
    expect(result).toMatchObject({
      year: 2026,
      month: 7,
      day: 15,
      hour: 18,
      minute: 30,
      weekday: 'Wednesday',
      zoneAbbr: 'IST',
      offsetLabel: 'UTC+05:30',
      formatted: 'Wed, 15 Jul 2026, 18:30 IST (UTC+05:30)',
      instantUtcIso: '2026-07-15T13:00:00.000Z',
    });
  });

  it('rolls over to the next calendar day when the target zone is ahead', () => {
    const result = expectConverted(
      convertZonedTime({ year: 2026, month: 1, day: 15, hour: 22, minute: 0 }, 'America/New_York', 'Asia/Kolkata'),
    );
    expect(result).toMatchObject({
      year: 2026,
      month: 1,
      day: 16,
      hour: 8,
      minute: 30,
      weekday: 'Friday',
      dateIso: '2026-01-16',
      time: '08:30',
    });
  });

  it('rolls back to the previous calendar day when the target zone is behind', () => {
    const result = expectConverted(
      convertZonedTime({ year: 2026, month: 1, day: 15, hour: 2, minute: 0 }, 'Asia/Kolkata', 'America/Los_Angeles'),
    );
    expect(result).toMatchObject({
      year: 2026,
      month: 1,
      day: 14,
      hour: 12,
      minute: 30,
      weekday: 'Wednesday',
      zoneAbbr: 'PST',
      offsetLabel: 'UTC-08:00',
      dateIso: '2026-01-14',
      time: '12:30',
    });
  });

  it('applies the target zone’s DST rules at the converted instant', () => {
    const winter = expectConverted(
      convertZonedTime({ year: 2026, month: 1, day: 15, hour: 12, minute: 0 }, 'UTC', 'America/New_York'),
    );
    expect(winter).toMatchObject({ hour: 7, zoneAbbr: 'EST', offsetLabel: 'UTC-05:00' });
    const summer = expectConverted(
      convertZonedTime({ year: 2026, month: 7, day: 15, hour: 12, minute: 0 }, 'UTC', 'America/New_York'),
    );
    expect(summer).toMatchObject({ hour: 8, zoneAbbr: 'EDT', offsetLabel: 'UTC-04:00' });
  });

  it('handles half-hour and 45-minute offsets', () => {
    const kathmandu = expectConverted(
      convertZonedTime({ year: 2026, month: 1, day: 15, hour: 12, minute: 0 }, 'UTC', 'Asia/Kathmandu'),
    );
    expect(kathmandu).toMatchObject({ hour: 17, minute: 45, zoneAbbr: 'NPT', offsetLabel: 'UTC+05:45' });
    // 12:00 UTC → 22:30 Adelaide (ACDT, UTC+10:30 in January).
    const adelaide = expectConverted(
      convertZonedTime({ year: 2026, month: 1, day: 15, hour: 12, minute: 0 }, 'UTC', 'Australia/Adelaide'),
    );
    expect(adelaide).toMatchObject({ hour: 22, minute: 30, zoneAbbr: 'ACDT', offsetLabel: 'UTC+10:30' });
  });

  it('returns the same wall time when source and target zones match', () => {
    const same = expectConverted(
      convertZonedTime({ year: 2026, month: 10, day: 5, hour: 14, minute: 45 }, 'Europe/Berlin', 'Europe/Berlin'),
    );
    expect(same).toMatchObject({ year: 2026, month: 10, day: 5, hour: 14, minute: 45, time: '14:45' });
    expect(same.zoneAbbr).toBe('CEST');
    const utc = expectConverted(convertZonedTime({ year: 2026, month: 1, day: 1, hour: 0, minute: 0 }, 'UTC', 'UTC'));
    expect(utc).toMatchObject({ year: 2026, month: 1, day: 1, hour: 0, minute: 0, zoneAbbr: 'UTC' });
  });

  it('reports an error for an unknown source or target zone', () => {
    const badFrom = convertZonedTime(WALL_JAN_15_0900, 'Mars/Phobos', 'Asia/Kolkata');
    expect(badFrom.ok).toBe(false);
    if (!badFrom.ok) expect(badFrom.error).toContain('Mars/Phobos');
    const badTo = convertZonedTime(WALL_JAN_15_0900, 'Asia/Kolkata', 'Not/AZone');
    expect(badTo.ok).toBe(false);
    if (!badTo.ok) expect(badTo.error).toContain('Not/AZone');
  });

  it('reports an error for impossible dates and out-of-range clock fields', () => {
    const feb30 = convertZonedTime({ year: 2026, month: 2, day: 30, hour: 9, minute: 0 }, 'UTC', 'UTC');
    expect(feb30.ok).toBe(false);
    if (!feb30.ok) expect(feb30.error).toMatch(/not a valid day/);
    const hour25 = convertZonedTime({ year: 2026, month: 1, day: 15, hour: 25, minute: 0 }, 'UTC', 'UTC');
    expect(hour25.ok).toBe(false);
    if (!hour25.ok) expect(hour25.error).toMatch(/Hour/);
  });
});
