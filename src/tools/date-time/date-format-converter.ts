/**
 * Pure date formatting helpers (no React, no DOM).
 *
 * `formatDatePattern(date, pattern, { utc })` renders a Date with Moment-style
 * tokens, either in UTC or in the runtime's local time zone. Month and weekday
 * names come from static English tables, so output is identical in every
 * browser and locale.
 *
 * Tokens (longest match wins, scanning left to right)
 *   YYYY  4-digit year            YY   2-digit year
 *   MMMM  January                 MMM  Jan        MM  01–12   M  1–12
 *   DD    01–31                   D    1–31
 *   dddd  Thursday                ddd  Thu
 *   HH    00–23                   H    0–23       hh  01–12   h  1–12
 *   mm    00–59                   m    0–59       ss  00–59   s  0–59
 *   A     AM / PM                 a    am / pm
 *   Z     +05:30                  ZZ   +0530
 *
 * Characters that are not tokens are copied through unchanged. Because single
 * letters such as `a`, `d`, `s` and `m` are tokens, wrap literal words in
 * square brackets: `[at]` stays "at", so
 * `dddd, MMMM D, YYYY [at] h:mm A` → "Thursday, January 15, 2026 at 7:30 PM".
 */

export interface FormatPatternOptions {
  /** Render in UTC instead of the runtime's local time zone. Defaults to false. */
  utc?: boolean;
}

export interface FormatTokenInfo {
  token: string;
  meaning: string;
  /** Rendered value for the sample date Thursday, 15 January 2026, 19:30:45 +05:30. */
  example: string;
}

export interface FormatOutput {
  id: string;
  label: string;
  value: string;
}

/** Default custom pattern shown in the picker. */
export const DEFAULT_DATE_PATTERN = 'YYYY-MM-DD HH:mm:ss';

export const FORMAT_TOKENS: FormatTokenInfo[] = [
  { token: 'YYYY', meaning: 'Four-digit year', example: '2026' },
  { token: 'YY', meaning: 'Two-digit year', example: '26' },
  { token: 'MMMM', meaning: 'Full month name', example: 'January' },
  { token: 'MMM', meaning: 'Short month name', example: 'Jan' },
  { token: 'MM', meaning: 'Month number, two digits (01–12)', example: '01' },
  { token: 'M', meaning: 'Month number (1–12)', example: '1' },
  { token: 'DD', meaning: 'Day of month, two digits (01–31)', example: '15' },
  { token: 'D', meaning: 'Day of month (1–31)', example: '15' },
  { token: 'dddd', meaning: 'Full weekday name', example: 'Thursday' },
  { token: 'ddd', meaning: 'Short weekday name', example: 'Thu' },
  { token: 'HH', meaning: 'Hour, 24-hour clock, two digits (00–23)', example: '19' },
  { token: 'H', meaning: 'Hour, 24-hour clock (0–23)', example: '19' },
  { token: 'hh', meaning: 'Hour, 12-hour clock, two digits (01–12)', example: '07' },
  { token: 'h', meaning: 'Hour, 12-hour clock (1–12)', example: '7' },
  { token: 'mm', meaning: 'Minute, two digits (00–59)', example: '30' },
  { token: 'm', meaning: 'Minute (0–59)', example: '30' },
  { token: 'ss', meaning: 'Second, two digits (00–59)', example: '45' },
  { token: 's', meaning: 'Second (0–59)', example: '45' },
  { token: 'A', meaning: 'Uppercase AM or PM', example: 'PM' },
  { token: 'a', meaning: 'Lowercase am or pm', example: 'pm' },
  { token: 'Z', meaning: 'UTC offset with colon', example: '+05:30' },
  { token: 'ZZ', meaning: 'UTC offset without colon', example: '+0530' },
];

export const MONTH_NAMES_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const MONTH_NAMES_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const WEEKDAY_NAMES_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const WEEKDAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function isValidDate(date: Date): boolean {
  return date instanceof Date && !Number.isNaN(date.getTime());
}

interface DateFields {
  year: number;
  /** 1–12 */
  month: number;
  /** 1–31 */
  day: number;
  /** 0 = Sunday … 6 = Saturday */
  weekday: number;
  hour: number;
  minute: number;
  second: number;
  millisecond: number;
  /** Minutes east of UTC for the zone used (−date.getTimezoneOffset() locally, 0 in UTC). */
  offsetMinutes: number;
}

function getFields(date: Date, utc: boolean): DateFields {
  if (utc) {
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
      weekday: date.getUTCDay(),
      hour: date.getUTCHours(),
      minute: date.getUTCMinutes(),
      second: date.getUTCSeconds(),
      millisecond: date.getUTCMilliseconds(),
      offsetMinutes: 0,
    };
  }
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    weekday: date.getDay(),
    hour: date.getHours(),
    minute: date.getMinutes(),
    second: date.getSeconds(),
    millisecond: date.getMilliseconds(),
    offsetMinutes: -date.getTimezoneOffset(),
  };
}

function pad(value: number, length: number): string {
  return String(value).padStart(length, '0');
}

/** "+05:30" or "-0500" style offset for minutes east of UTC. */
export function formatOffset(minutes: number, colon: boolean): string {
  const sign = minutes < 0 ? '-' : '+';
  const absolute = Math.abs(minutes);
  const hours = pad(Math.floor(absolute / 60), 2);
  const mins = pad(absolute % 60, 2);
  return colon ? `${sign}${hours}:${mins}` : `${sign}${hours}${mins}`;
}

/** "UTC+05:30", "UTC-05:00", "UTC+00:00". */
export function formatOffsetLabel(minutes: number): string {
  return `UTC${formatOffset(minutes, true)}`;
}

function isoDatePart(fields: DateFields): string {
  return `${pad(fields.year, 4)}-${pad(fields.month, 2)}-${pad(fields.day, 2)}`;
}

function isoTimePart(fields: DateFields): string {
  return `${pad(fields.hour, 2)}:${pad(fields.minute, 2)}:${pad(fields.second, 2)}.${pad(fields.millisecond, 3)}`;
}

const TOKEN_RE =
  /\[([^\]]*)\]|YYYY|YY|MMMM|MMM|MM|M|DD|D|dddd|ddd|HH|H|hh|h|mm|m|ss|s|A|a|ZZ|Z/g;

/**
 * Format `date` using token `pattern`. Returns '' when `date` is invalid.
 *
 *   formatDatePattern(new Date(Date.UTC(2026, 0, 15, 0, 0, 0)), 'hh:mm A', { utc: true })
 *     → '12:00 AM'
 */
export function formatDatePattern(date: Date, pattern: string, options: FormatPatternOptions = {}): string {
  if (!isValidDate(date)) return '';
  const utc = options.utc === true;
  const fields = getFields(date, utc);
  const hour12 = fields.hour % 12 === 0 ? 12 : fields.hour % 12;

  return pattern.replace(TOKEN_RE, (match, escaped: string | undefined) => {
    if (escaped !== undefined) return escaped;
    switch (match) {
      case 'YYYY':
        return pad(fields.year, 4);
      case 'YY':
        return pad(Math.abs(fields.year) % 100, 2);
      case 'MMMM':
        return MONTH_NAMES_LONG[fields.month - 1];
      case 'MMM':
        return MONTH_NAMES_SHORT[fields.month - 1];
      case 'MM':
        return pad(fields.month, 2);
      case 'M':
        return String(fields.month);
      case 'DD':
        return pad(fields.day, 2);
      case 'D':
        return String(fields.day);
      case 'dddd':
        return WEEKDAY_NAMES_LONG[fields.weekday];
      case 'ddd':
        return WEEKDAY_NAMES_SHORT[fields.weekday];
      case 'HH':
        return pad(fields.hour, 2);
      case 'H':
        return String(fields.hour);
      case 'hh':
        return pad(hour12, 2);
      case 'h':
        return String(hour12);
      case 'mm':
        return pad(fields.minute, 2);
      case 'm':
        return String(fields.minute);
      case 'ss':
        return pad(fields.second, 2);
      case 's':
        return String(fields.second);
      case 'A':
        return fields.hour < 12 ? 'AM' : 'PM';
      case 'a':
        return fields.hour < 12 ? 'am' : 'pm';
      case 'Z':
        return formatOffset(fields.offsetMinutes, true);
      case 'ZZ':
        return formatOffset(fields.offsetMinutes, false);
      default:
        return match;
    }
  });
}

/**
 * Ready-made representations of an instant.
 *
 * `options.utc` only selects the zone used for the `custom` entry (the
 * default pattern rendered in UTC when true, local time when false). The
 * `local-long` entry always uses the device's local zone, `utc-long` and the
 * RFC 2822 string are always UTC, and `iso-offset` carries the device's local
 * offset.
 */
export function buildFormatOutputs(date: Date, options: FormatPatternOptions = {}): FormatOutput[] {
  if (!isValidDate(date)) return [];
  const utc = options.utc === true;
  const local = getFields(date, false);
  const localOffset = local.offsetMinutes;

  return [
    {
      id: 'iso-utc',
      label: 'ISO 8601 (UTC)',
      value: date.toISOString(),
    },
    {
      id: 'iso-offset',
      label: 'ISO 8601 with local offset',
      value: `${isoDatePart(local)}T${isoTimePart(local)}${formatOffset(localOffset, true)}`,
    },
    {
      id: 'unix-seconds',
      label: 'Unix timestamp (seconds)',
      value: String(Math.floor(date.getTime() / 1000)),
    },
    {
      id: 'unix-milliseconds',
      label: 'Unix timestamp (milliseconds)',
      value: String(date.getTime()),
    },
    {
      id: 'rfc2822',
      label: 'RFC 2822 / HTTP date',
      value: date.toUTCString(),
    },
    {
      id: 'local-long',
      label: 'Local long date & time',
      value: `${formatDatePattern(date, 'dddd, D MMMM YYYY [at] HH:mm:ss', { utc: false })} (${formatOffsetLabel(localOffset)})`,
    },
    {
      id: 'utc-long',
      label: 'UTC long date & time',
      value: `${formatDatePattern(date, 'dddd, D MMMM YYYY [at] HH:mm:ss', { utc: true })} (UTC)`,
    },
    {
      id: 'custom',
      label: `Custom pattern (${DEFAULT_DATE_PATTERN})`,
      value: formatDatePattern(date, DEFAULT_DATE_PATTERN, { utc }),
    },
  ];
}
