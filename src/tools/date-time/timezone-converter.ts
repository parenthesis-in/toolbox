/**
 * Pure time-zone conversion helpers (no React, no DOM).
 *
 * All zone maths goes through `Intl.DateTimeFormat#formatToParts` with an
 * explicit IANA `timeZone`, so daylight-saving transitions are respected for
 * every zone in the runtime's IANA database (Node 24 and current browsers ship
 * full ICU data).
 *
 * Model
 * -----
 * - A "wall time" is a calendar date and clock reading with no zone attached:
 *   { year, month (1–12), day (1–31), hour (0–23), minute (0–59) }.
 * - `getZoneOffsetMinutes(zone, date)` returns the offset of `zone` at that
 *   instant in minutes east of UTC (e.g. +330 for IST, −300 for EST, −240 for
 *   EDT). It is DST-aware because it reads the zone's wall clock at that exact
 *   instant.
 * - `zonedWallTimeToUtc(wall, zone)` finds the instant whose wall clock in
 *   `zone` reads `wall`. It uses a two-pass offset estimate and verifies the
 *   result by rendering it back:
 *     · spring-forward gap (a wall time that never happens, e.g. 02:30 in
 *       America/New_York on 2026-03-08) moves forward by the gap length, so it
 *       resolves to 03:30 EDT;
 *     · fall-back overlap (a wall time that happens twice, e.g. 01:30 on
 *       2026-11-01) resolves to the earlier occurrence, 01:30 EDT.
 * - `convertZonedTime(wall, fromZone, toZone)` reads `wall` in `fromZone` and
 *   renders the same instant in `toZone`.
 */

export interface WallTime {
  year: number;
  /** 1–12 */
  month: number;
  /** 1–31 */
  day: number;
  /** 0–23 */
  hour: number;
  /** 0–59 */
  minute: number;
}

export interface ZoneOption {
  /** IANA identifier, e.g. "Asia/Kolkata". */
  value: string;
  /** Short city or area label shown in the picker, e.g. "Kolkata". */
  label: string;
  /** Abbreviation during standard time, e.g. "IST". */
  abbr: string;
  /** Abbreviation during daylight saving time when it differs, e.g. "EDT". */
  dstAbbr?: string;
}

export interface ZoneGroup {
  region: string;
  zones: ZoneOption[];
}

/* ------------------------------------------------------------------ */
/* Curated zone list (grouped by region)                               */
/* ------------------------------------------------------------------ */

export const TIME_ZONE_GROUPS: ZoneGroup[] = [
  {
    region: 'UTC',
    zones: [{ value: 'UTC', label: 'Coordinated Universal Time', abbr: 'UTC' }],
  },
  {
    region: 'North America',
    zones: [
      { value: 'Pacific/Honolulu', label: 'Honolulu', abbr: 'HST' },
      { value: 'America/Anchorage', label: 'Anchorage', abbr: 'AKST', dstAbbr: 'AKDT' },
      { value: 'America/Los_Angeles', label: 'Los Angeles', abbr: 'PST', dstAbbr: 'PDT' },
      { value: 'America/Denver', label: 'Denver', abbr: 'MST', dstAbbr: 'MDT' },
      { value: 'America/Phoenix', label: 'Phoenix', abbr: 'MST' },
      { value: 'America/Chicago', label: 'Chicago', abbr: 'CST', dstAbbr: 'CDT' },
      { value: 'America/Mexico_City', label: 'Mexico City', abbr: 'CST' },
      { value: 'America/New_York', label: 'New York', abbr: 'EST', dstAbbr: 'EDT' },
      { value: 'America/Toronto', label: 'Toronto', abbr: 'EST', dstAbbr: 'EDT' },
      { value: 'America/Halifax', label: 'Halifax', abbr: 'AST', dstAbbr: 'ADT' },
      { value: 'America/St_Johns', label: 'St. John’s', abbr: 'NST', dstAbbr: 'NDT' },
    ],
  },
  {
    region: 'South America',
    zones: [
      { value: 'America/Bogota', label: 'Bogotá', abbr: 'COT' },
      { value: 'America/Lima', label: 'Lima', abbr: 'PET' },
      { value: 'America/Santiago', label: 'Santiago', abbr: 'CLT', dstAbbr: 'CLST' },
      { value: 'America/Argentina/Buenos_Aires', label: 'Buenos Aires', abbr: 'ART' },
      { value: 'America/Sao_Paulo', label: 'São Paulo', abbr: 'BRT' },
    ],
  },
  {
    region: 'Europe',
    zones: [
      { value: 'Europe/London', label: 'London', abbr: 'GMT', dstAbbr: 'BST' },
      { value: 'Europe/Dublin', label: 'Dublin', abbr: 'GMT', dstAbbr: 'IST' },
      { value: 'Europe/Lisbon', label: 'Lisbon', abbr: 'WET', dstAbbr: 'WEST' },
      { value: 'Europe/Paris', label: 'Paris', abbr: 'CET', dstAbbr: 'CEST' },
      { value: 'Europe/Berlin', label: 'Berlin', abbr: 'CET', dstAbbr: 'CEST' },
      { value: 'Europe/Madrid', label: 'Madrid', abbr: 'CET', dstAbbr: 'CEST' },
      { value: 'Europe/Rome', label: 'Rome', abbr: 'CET', dstAbbr: 'CEST' },
      { value: 'Europe/Amsterdam', label: 'Amsterdam', abbr: 'CET', dstAbbr: 'CEST' },
      { value: 'Europe/Stockholm', label: 'Stockholm', abbr: 'CET', dstAbbr: 'CEST' },
      { value: 'Europe/Athens', label: 'Athens', abbr: 'EET', dstAbbr: 'EEST' },
      { value: 'Europe/Istanbul', label: 'Istanbul', abbr: 'TRT' },
      { value: 'Europe/Moscow', label: 'Moscow', abbr: 'MSK' },
    ],
  },
  {
    region: 'Africa',
    zones: [
      { value: 'Africa/Cairo', label: 'Cairo', abbr: 'EET', dstAbbr: 'EEST' },
      { value: 'Africa/Lagos', label: 'Lagos', abbr: 'WAT' },
      { value: 'Africa/Nairobi', label: 'Nairobi', abbr: 'EAT' },
      { value: 'Africa/Johannesburg', label: 'Johannesburg', abbr: 'SAST' },
    ],
  },
  {
    region: 'Middle East',
    zones: [
      { value: 'Asia/Jerusalem', label: 'Jerusalem', abbr: 'IST', dstAbbr: 'IDT' },
      { value: 'Asia/Riyadh', label: 'Riyadh', abbr: 'AST' },
      { value: 'Asia/Tehran', label: 'Tehran', abbr: 'IRST' },
      { value: 'Asia/Dubai', label: 'Dubai', abbr: 'GST' },
    ],
  },
  {
    region: 'Asia',
    zones: [
      { value: 'Asia/Karachi', label: 'Karachi', abbr: 'PKT' },
      { value: 'Asia/Tashkent', label: 'Tashkent', abbr: 'UZT' },
      { value: 'Asia/Kolkata', label: 'Kolkata', abbr: 'IST' },
      { value: 'Asia/Colombo', label: 'Colombo', abbr: 'IST' },
      { value: 'Asia/Kathmandu', label: 'Kathmandu', abbr: 'NPT' },
      { value: 'Asia/Dhaka', label: 'Dhaka', abbr: 'BST' },
      { value: 'Asia/Almaty', label: 'Almaty', abbr: 'ALMT' },
      { value: 'Asia/Bangkok', label: 'Bangkok', abbr: 'ICT' },
      { value: 'Asia/Jakarta', label: 'Jakarta', abbr: 'WIB' },
      { value: 'Asia/Singapore', label: 'Singapore', abbr: 'SGT' },
      { value: 'Asia/Hong_Kong', label: 'Hong Kong', abbr: 'HKT' },
      { value: 'Asia/Shanghai', label: 'Shanghai', abbr: 'CST' },
      { value: 'Asia/Seoul', label: 'Seoul', abbr: 'KST' },
      { value: 'Asia/Tokyo', label: 'Tokyo', abbr: 'JST' },
    ],
  },
  {
    region: 'Oceania',
    zones: [
      { value: 'Australia/Perth', label: 'Perth', abbr: 'AWST' },
      { value: 'Australia/Adelaide', label: 'Adelaide', abbr: 'ACST', dstAbbr: 'ACDT' },
      { value: 'Australia/Brisbane', label: 'Brisbane', abbr: 'AEST' },
      { value: 'Australia/Sydney', label: 'Sydney', abbr: 'AEST', dstAbbr: 'AEDT' },
      { value: 'Australia/Melbourne', label: 'Melbourne', abbr: 'AEST', dstAbbr: 'AEDT' },
      { value: 'Pacific/Auckland', label: 'Auckland', abbr: 'NZST', dstAbbr: 'NZDT' },
    ],
  },
];

/** Flat list of the curated zones (57 entries), in picker order. */
export const COMMON_TIME_ZONES: ZoneOption[] = TIME_ZONE_GROUPS.flatMap((group) => group.zones);

const ZONE_BY_VALUE = new Map<string, ZoneOption>(COMMON_TIME_ZONES.map((zone) => [zone.value, zone]));

/** Zones shown in the "same instant around the world" table. */
export const MAJOR_ZONE_IDS: readonly string[] = [
  'UTC',
  'America/Los_Angeles',
  'America/New_York',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];

/* ------------------------------------------------------------------ */
/* Static calendar tables (locale-independent)                         */
/* ------------------------------------------------------------------ */

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/* ------------------------------------------------------------------ */
/* Formatting caches and low-level helpers                             */
/* ------------------------------------------------------------------ */

const fieldsFormatterCache = new Map<string, Intl.DateTimeFormat>();
const shortNameFormatterCache = new Map<string, Intl.DateTimeFormat>();
/** zone|year → standard offset in minutes, used to tell daylight from standard time. */
const dstCache = new Map<string, number>();

interface ZonedFields {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function getFieldsFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = fieldsFormatterCache.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    fieldsFormatterCache.set(timeZone, formatter);
  }
  return formatter;
}

function getZonedFields(timeZone: string, date: Date): ZonedFields {
  if (Number.isNaN(date.getTime())) throw new RangeError('Invalid date');
  const parts = getFieldsFormatter(timeZone).formatToParts(date);
  const fields: ZonedFields = { year: 0, month: 0, day: 0, hour: 0, minute: 0, second: 0 };
  for (const part of parts) {
    if (
      part.type === 'year' ||
      part.type === 'month' ||
      part.type === 'day' ||
      part.type === 'hour' ||
      part.type === 'minute' ||
      part.type === 'second'
    ) {
      fields[part.type] = Number(part.value);
    }
  }
  // Some ICU builds emit "24" for midnight even with h23; normalise it to 0.
  if (fields.hour === 24) fields.hour = 0;
  return fields;
}

/** UTC epoch milliseconds for a calendar date/time, safe for years 1–99. */
function utcMillis(year: number, month: number, day: number, hour = 0, minute = 0, second = 0): number {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, 0);
  return date.getTime();
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  if (month === 4 || month === 6 || month === 9 || month === 11) return 30;
  return 31;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

/** True when the runtime accepts `timeZone` as an IANA zone identifier. */
export function isValidTimeZone(timeZone: string): boolean {
  if (typeof timeZone !== 'string' || timeZone.trim() === '') return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** Returns a human-readable problem with `wall`, or null when every field is valid. */
export function validateWallTime(wall: WallTime): string | null {
  const { year, month, day, hour, minute } = wall;
  if (![year, month, day, hour, minute].every((value) => Number.isInteger(value))) {
    return 'Day, month, year, hour and minute must be whole numbers.';
  }
  if (year < 1 || year > 9999) return 'Year must be between 1 and 9999.';
  if (month < 1 || month > 12) return 'Month must be between 1 and 12.';
  if (day < 1 || day > daysInMonth(year, month)) {
    return `${day} is not a valid day for month ${month} in ${year}.`;
  }
  if (hour < 0 || hour > 23) return 'Hour must be between 0 and 23.';
  if (minute < 0 || minute > 59) return 'Minute must be between 0 and 59.';
  return null;
}

/* ------------------------------------------------------------------ */
/* Offsets and abbreviations                                           */
/* ------------------------------------------------------------------ */

/**
 * Offset of `timeZone` from UTC at the given instant, in minutes east of UTC.
 * +330 for Asia/Kolkata, −300 for America/New_York in January, −240 in July.
 * Throws RangeError for an unknown zone or an invalid date.
 */
export function getZoneOffsetMinutes(timeZone: string, date: Date): number {
  const fields = getZonedFields(timeZone, date);
  const wallAsUtc = utcMillis(fields.year, fields.month, fields.day, fields.hour, fields.minute, fields.second);
  const instant = Math.floor(date.getTime() / 1000) * 1000;
  return Math.round((wallAsUtc - instant) / 60000);
}

/** "UTC+05:30", "UTC-05:00", "UTC+00:00". */
export function formatOffsetLabel(offsetMinutes: number): string {
  const sign = offsetMinutes < 0 ? '-' : '+';
  const absolute = Math.abs(offsetMinutes);
  return `UTC${sign}${pad2(Math.floor(absolute / 60))}:${pad2(absolute % 60)}`;
}

/** The zone's standard (non-daylight) offset for the UTC year of `date`. */
function getStandardOffset(timeZone: string, date: Date): number {
  const year = date.getUTCFullYear();
  const key = `${timeZone}|${year}`;
  const cached = dstCache.get(key);
  if (cached !== undefined) return cached;
  const january = getZoneOffsetMinutes(timeZone, new Date(utcMillis(year, 1, 1)));
  const july = getZoneOffsetMinutes(timeZone, new Date(utcMillis(year, 7, 1)));
  // Daylight time always adds to the standard offset, in both hemispheres,
  // so the smaller of the January and July offsets is the standard one.
  const standardOffset = Math.min(january, july);
  dstCache.set(key, standardOffset);
  return standardOffset;
}

function isDaylightSaving(timeZone: string, date: Date, offset?: number): boolean {
  const current = offset ?? getZoneOffsetMinutes(timeZone, date);
  return current > getStandardOffset(timeZone, date);
}

function readShortZoneName(timeZone: string, date: Date): string | null {
  let formatter = shortNameFormatterCache.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'short' });
    shortNameFormatterCache.set(timeZone, formatter);
  }
  const part = formatter.formatToParts(date).find((item) => item.type === 'timeZoneName');
  return part ? part.value : null;
}

/**
 * Abbreviation shown for `timeZone` at `date`, e.g. "IST", "EST" in winter and
 * "EDT" in summer. Curated zones use a static table (chosen by comparing the
 * offset with the year's standard offset); unknown but valid zones fall back to
 * the runtime's short name when it is a real abbreviation, otherwise to the
 * UTC offset label such as "UTC+05:30".
 */
export function getZoneAbbreviation(timeZone: string, date: Date): string {
  const offset = getZoneOffsetMinutes(timeZone, date);
  const option = ZONE_BY_VALUE.get(timeZone);
  if (option) {
    if (option.dstAbbr && isDaylightSaving(timeZone, date, offset)) return option.dstAbbr;
    return option.abbr;
  }
  const shortName = readShortZoneName(timeZone, date);
  if (shortName && !/^(?:GMT|UTC)[+-]?\d/.test(shortName)) return shortName;
  return formatOffsetLabel(offset);
}

/** "Kolkata" for Asia/Kolkata when curated, otherwise the IANA identifier itself. */
export function getZoneLabel(timeZone: string): string {
  return ZONE_BY_VALUE.get(timeZone)?.label ?? timeZone;
}

/**
 * Older IANA aliases that browsers still report for a device's time zone
 * (Chromium returns "Asia/Calcutta" in Kolkata, for example) mapped to the
 * curated identifier that means the same place.
 */
const ZONE_ALIASES: Record<string, string> = {
  'Etc/UTC': 'UTC',
  'Etc/GMT': 'UTC',
  'Etc/Universal': 'UTC',
  GMT: 'UTC',
  Zulu: 'UTC',
  'US/Eastern': 'America/New_York',
  'US/Central': 'America/Chicago',
  'US/Mountain': 'America/Denver',
  'US/Pacific': 'America/Los_Angeles',
  'US/Alaska': 'America/Anchorage',
  'US/Hawaii': 'Pacific/Honolulu',
  'Canada/Eastern': 'America/Toronto',
  'Canada/Atlantic': 'America/Halifax',
  'America/Montreal': 'America/Toronto',
  'America/Buenos_Aires': 'America/Argentina/Buenos_Aires',
  'Asia/Calcutta': 'Asia/Kolkata',
  'Asia/Katmandu': 'Asia/Kathmandu',
  'Asia/Dacca': 'Asia/Dhaka',
  'Asia/Tel_Aviv': 'Asia/Jerusalem',
  'Asia/Istanbul': 'Europe/Istanbul',
  'Asia/Chongqing': 'Asia/Shanghai',
  'Australia/ACT': 'Australia/Sydney',
  'Australia/NSW': 'Australia/Sydney',
  'Australia/Victoria': 'Australia/Melbourne',
  'Australia/Queensland': 'Australia/Brisbane',
  'Australia/South': 'Australia/Adelaide',
  'Australia/West': 'Australia/Perth',
};

/**
 * Curated identifier for a time zone reported by the runtime, or null when it
 * is not one of the 57 zones offered in the pickers. Known aliases (such as
 * "Asia/Calcutta" → "Asia/Kolkata") are resolved first.
 */
export function matchCuratedTimeZone(timeZone: string): string | null {
  if (ZONE_BY_VALUE.has(timeZone)) return timeZone;
  const canonical = ZONE_ALIASES[timeZone];
  return canonical && ZONE_BY_VALUE.has(canonical) ? canonical : null;
}

/* ------------------------------------------------------------------ */
/* Wall time ↔ instant                                                 */
/* ------------------------------------------------------------------ */

/**
 * The UTC instant at which `timeZone`'s wall clock reads `wall`.
 *
 * Two-pass estimate: convert the wall time as if it were UTC, subtract the
 * zone's offset at that guess, then re-read the offset at the adjusted instant
 * and correct once more if it changed (a DST boundary between guess and
 * answer). The candidate is verified by rendering it back into the zone:
 * ambiguous fall-back times pick the earlier (daylight) occurrence, and
 * non-existent spring-forward times shift forward by the gap.
 *
 * Throws RangeError for invalid wall fields or an unknown zone.
 */
export function zonedWallTimeToUtc(wall: WallTime, timeZone: string): Date {
  const problem = validateWallTime(wall);
  if (problem) throw new RangeError(problem);
  // Validate the zone before doing arithmetic (also throws RangeError).
  if (!isValidTimeZone(timeZone)) throw new RangeError(`Unknown time zone "${timeZone}".`);

  const guess = utcMillis(wall.year, wall.month, wall.day, wall.hour, wall.minute, 0);
  const offset1 = getZoneOffsetMinutes(timeZone, new Date(guess));
  const candidate1 = guess - offset1 * 60000;

  const matches = (instantMs: number): boolean => {
    const fields = getZonedFields(timeZone, new Date(instantMs));
    return (
      fields.year === wall.year &&
      fields.month === wall.month &&
      fields.day === wall.day &&
      fields.hour === wall.hour &&
      fields.minute === wall.minute
    );
  };

  if (matches(candidate1)) return new Date(candidate1);

  const offset2 = getZoneOffsetMinutes(timeZone, new Date(candidate1));
  const candidate2 = guess - offset2 * 60000;
  if (matches(candidate2)) return new Date(candidate2);

  // No instant shows this wall time (spring-forward gap): candidate1 is the
  // later of the two estimates and lands just after the transition.
  return new Date(candidate1);
}

export interface ZonedDateTimeInfo {
  year: number;
  /** 1–12 */
  month: number;
  day: number;
  hour: number;
  minute: number;
  /** "Thursday" */
  weekday: string;
  /** "Thu" */
  weekdayShort: string;
  /** Zone abbreviation, e.g. "IST". */
  zoneAbbr: string;
  /** Offset in minutes east of UTC (330 for IST). */
  offsetMinutes: number;
  /** "UTC+05:30" */
  offsetLabel: string;
  /** Calendar date in the zone, "YYYY-MM-DD". */
  dateIso: string;
  /** 24-hour clock time in the zone, "HH:mm". */
  time: string;
  /** "Thu, 15 Jan 2026, 19:30 IST (UTC+05:30)" */
  formatted: string;
}

/** Render an instant (Date) as a broken-down date and time in `timeZone`. */
export function formatInstantInZone(date: Date, timeZone: string): ZonedDateTimeInfo {
  const fields = getZonedFields(timeZone, date);
  const offsetMinutes = getZoneOffsetMinutes(timeZone, date);
  const zoneAbbr = getZoneAbbreviation(timeZone, date);
  const offsetLabel = formatOffsetLabel(offsetMinutes);
  const weekdayIndex = new Date(utcMillis(fields.year, fields.month, fields.day)).getUTCDay();
  const weekday = WEEKDAY_LONG[weekdayIndex];
  const weekdayShort = WEEKDAY_SHORT[weekdayIndex];
  const dateIso = `${String(fields.year).padStart(4, '0')}-${pad2(fields.month)}-${pad2(fields.day)}`;
  const time = `${pad2(fields.hour)}:${pad2(fields.minute)}`;

  return {
    year: fields.year,
    month: fields.month,
    day: fields.day,
    hour: fields.hour,
    minute: fields.minute,
    weekday,
    weekdayShort,
    zoneAbbr,
    offsetMinutes,
    offsetLabel,
    dateIso,
    time,
    formatted: `${weekdayShort}, ${fields.day} ${MONTH_SHORT[fields.month - 1]} ${fields.year}, ${time} ${zoneAbbr} (${offsetLabel})`,
  };
}

export interface ConvertedZonedTime extends ZonedDateTimeInfo {
  ok: true;
  /** The same instant as an ISO 8601 UTC string, e.g. "2026-01-15T14:00:00.000Z". */
  instantUtcIso: string;
  /** Echo of the source wall time that was converted. */
  source: WallTime;
  fromZone: string;
  toZone: string;
}

export interface ConvertZonedTimeFailure {
  ok: false;
  error: string;
}

export type ConvertZonedTimeResult = ConvertedZonedTime | ConvertZonedTimeFailure;

/**
 * Read `wall` as a clock reading in `fromZone` and show that instant in
 * `toZone`. Never throws: bad fields or unknown zones produce { ok: false, error }.
 *
 *   convertZonedTime({ year: 2026, month: 1, day: 15, hour: 9, minute: 0 },
 *     'America/New_York', 'Asia/Kolkata')
 *     → { ok: true, year: 2026, month: 1, day: 15, hour: 19, minute: 30,
 *         weekday: 'Thursday', zoneAbbr: 'IST', offsetLabel: 'UTC+05:30', … }
 */
export function convertZonedTime(wall: WallTime, fromZone: string, toZone: string): ConvertZonedTimeResult {
  const problem = validateWallTime(wall);
  if (problem) return { ok: false, error: problem };
  if (!isValidTimeZone(fromZone)) {
    return { ok: false, error: `The “From” time zone “${fromZone}” is not recognised. Pick one from the list.` };
  }
  if (!isValidTimeZone(toZone)) {
    return { ok: false, error: `The “To” time zone “${toZone}” is not recognised. Pick one from the list.` };
  }
  const instant = zonedWallTimeToUtc(wall, fromZone);
  const info = formatInstantInZone(instant, toZone);
  return {
    ok: true,
    ...info,
    instantUtcIso: instant.toISOString(),
    source: { ...wall },
    fromZone,
    toZone,
  };
}
