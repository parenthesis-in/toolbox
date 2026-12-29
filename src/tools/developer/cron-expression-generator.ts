/**
 * Pure cron-expression utilities: parsing, validation, normalisation, English
 * descriptions and local-time next-run computation for standard 5-field cron
 * expressions (minute hour day-of-month month day-of-week).
 *
 * Everything here is deterministic and free of React/DOM access so it can be
 * unit-tested in Node. Next-run computation takes an explicit `from` date and
 * steps with local Date getters/setters, which keeps results aligned with the
 * user's wall clock and makes tests independent of the machine's time zone.
 */

export type CronFieldName = 'minute' | 'hour' | 'dayOfMonth' | 'month' | 'dayOfWeek';

export interface CronField {
  /** The token exactly as written by the user (trimmed). */
  raw: string;
  /** Sorted, de-duplicated values. Day-of-week uses 0–6 with 0 = Sunday. */
  values: number[];
  /** True only when the field was written as `*` (or `?` in a day field). */
  wildcard: boolean;
  /** Canonical numeric form of this field. */
  normalized: string;
}

export interface ParsedCron {
  minute: CronField;
  hour: CronField;
  dayOfMonth: CronField;
  month: CronField;
  dayOfWeek: CronField;
  /** Canonical 5-field expression joined with single spaces. */
  normalized: string;
}

export type ParseCronResult =
  | { ok: true; cron: ParsedCron }
  | { ok: false; error: string; field?: CronFieldName };

export interface CronPreset {
  label: string;
  expression: string;
}

export interface CronRun {
  date: Date;
  /** Human-friendly distance from the `from` date, e.g. "in 2 hours". */
  relative: string;
}

export interface NextRunsResult {
  runs: CronRun[];
  /** True when the day/month combination can never exist on any calendar. */
  impossible: boolean;
  /** Explanation when the schedule never runs or no run falls inside the horizon. */
  reason?: string;
}

export const DEFAULT_CRON = '*/15 * * * *';

/** Maximum number of years searched when looking for upcoming run times. */
export const CRON_HORIZON_YEARS = 8;

export const CRON_PRESETS: CronPreset[] = [
  { label: 'Every minute', expression: '* * * * *' },
  { label: 'Every 5 minutes', expression: '*/5 * * * *' },
  { label: 'Hourly', expression: '0 * * * *' },
  { label: 'Daily at midnight', expression: '0 0 * * *' },
  { label: 'Weekdays at 9:00', expression: '0 9 * * 1-5' },
  { label: 'Every Monday 08:00', expression: '0 8 * * 1' },
  { label: 'Monthly on the 1st', expression: '0 0 1 * *' },
  { label: 'Yearly on Jan 1', expression: '0 0 1 1 *' },
];

export interface CronBuilderField {
  name: CronFieldName;
  label: string;
  hint: string;
  placeholder: string;
}

/** Field metadata in cron order, used by the builder inputs in the UI. */
export const CRON_BUILDER_FIELDS: CronBuilderField[] = [
  { name: 'minute', label: 'Minute', hint: '0–59', placeholder: '*/15' },
  { name: 'hour', label: 'Hour', hint: '0–23', placeholder: '*' },
  { name: 'dayOfMonth', label: 'Day of month', hint: '1–31', placeholder: '*' },
  { name: 'month', label: 'Month', hint: '1–12 or JAN–DEC', placeholder: '*' },
  { name: 'dayOfWeek', label: 'Day of week', hint: '0–7 or SUN–SAT', placeholder: '*' },
];

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTH_NAMES = [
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
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

const MONTH_NAME_VALUES: Record<string, number> = {
  JAN: 1,
  JANUARY: 1,
  FEB: 2,
  FEBRUARY: 2,
  MAR: 3,
  MARCH: 3,
  APR: 4,
  APRIL: 4,
  MAY: 5,
  JUN: 6,
  JUNE: 6,
  JUL: 7,
  JULY: 7,
  AUG: 8,
  AUGUST: 8,
  SEP: 9,
  SEPT: 9,
  SEPTEMBER: 9,
  OCT: 10,
  OCTOBER: 10,
  NOV: 11,
  NOVEMBER: 11,
  DEC: 12,
  DECEMBER: 12,
};

const DOW_NAME_VALUES: Record<string, number> = {
  SUN: 0,
  SUNDAY: 0,
  MON: 1,
  MONDAY: 1,
  TUE: 2,
  TUES: 2,
  TUESDAY: 2,
  WED: 3,
  WEDNESDAY: 3,
  THU: 4,
  THUR: 4,
  THURS: 4,
  THURSDAY: 4,
  FRI: 5,
  FRIDAY: 5,
  SAT: 6,
  SATURDAY: 6,
};

interface FieldSpec {
  name: CronFieldName;
  label: string;
  min: number;
  /** Largest value accepted during parsing (day-of-week accepts 7 = Sunday). */
  rawMax: number;
  /** Largest internal value after normalisation (day-of-week: 6). */
  max: number;
  names?: Record<string, number>;
  nameRange?: string;
  allowQuestion?: boolean;
  sundaySeven?: boolean;
}

const FIELD_SPECS: FieldSpec[] = [
  { name: 'minute', label: 'Minute', min: 0, rawMax: 59, max: 59 },
  { name: 'hour', label: 'Hour', min: 0, rawMax: 23, max: 23 },
  { name: 'dayOfMonth', label: 'Day of month', min: 1, rawMax: 31, max: 31, allowQuestion: true },
  {
    name: 'month',
    label: 'Month',
    min: 1,
    rawMax: 12,
    max: 12,
    names: MONTH_NAME_VALUES,
    nameRange: 'JAN–DEC',
  },
  {
    name: 'dayOfWeek',
    label: 'Day of week',
    min: 0,
    rawMax: 7,
    max: 6,
    names: DOW_NAME_VALUES,
    nameRange: 'SUN–SAT',
    allowQuestion: true,
    sundaySeven: true,
  },
];

/** Highest day number that exists in each month across any year (February includes leap day). */
const MAX_DAYS_IN_MONTH = [0, 31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function joinList(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

function sameValues(values: number[], expected: number[]): boolean {
  return values.length === expected.length && values.every((value, index) => value === expected[index]);
}

function isFull(values: number[], min: number, max: number): boolean {
  if (values.length !== max - min + 1) return false;
  for (let i = 0; i < values.length; i += 1) {
    if (values[i] !== min + i) return false;
  }
  return true;
}

/**
 * If `values` is an arithmetic progression starting at `min` with step > 1 that
 * reaches the end of the field (so the next value would exceed `max`), return
 * the step. This recognises `* /n` patterns after expansion.
 */
function stepFromMin(values: number[], min: number, max: number): number | null {
  if (values.length < 2) return null;
  const step = values[1] - values[0];
  if (step <= 1 || values[0] !== min) return null;
  for (let i = 2; i < values.length; i += 1) {
    if (values[i] - values[i - 1] !== step) return null;
  }
  if (values[values.length - 1] + step <= max) return null;
  return step;
}

function compressRanges(values: number[]): string {
  const parts: string[] = [];
  let i = 0;
  while (i < values.length) {
    let j = i;
    while (j + 1 < values.length && values[j + 1] === values[j] + 1) j += 1;
    const runLength = j - i + 1;
    if (runLength >= 3) {
      parts.push(`${values[i]}-${values[j]}`);
    } else {
      for (let k = i; k <= j; k += 1) parts.push(String(values[k]));
    }
    i = j + 1;
  }
  return parts.join(',');
}

function normalizeValues(values: number[], spec: FieldSpec, isDayField: boolean): string {
  if (!isDayField && isFull(values, spec.min, spec.max)) return '*';
  const step = stepFromMin(values, spec.min, spec.max);
  if (step !== null) return `*/${step}`;
  return compressRanges(values);
}

function outOfRangeMessage(spec: FieldSpec, value: number): string {
  if (spec.sundaySeven) {
    return `${spec.label} value ${value} is out of range (0–7; 0 and 7 are Sunday).`;
  }
  return `${spec.label} value ${value} is out of range (${spec.min}–${spec.rawMax}).`;
}

type ValueParse = { ok: true; value: number } | { ok: false; error: string };

function parseValueToken(token: string, spec: FieldSpec): ValueParse {
  const text = token.trim();
  if (!text) return { ok: false, error: `${spec.label} contains an empty value.` };
  if (/^\d+$/.test(text)) {
    const value = Number(text);
    if (value < spec.min || value > spec.rawMax) {
      return { ok: false, error: outOfRangeMessage(spec, value) };
    }
    return { ok: true, value };
  }
  if (spec.names) {
    const named = spec.names[text.toUpperCase()];
    if (named !== undefined) return { ok: true, value: named };
    return {
      ok: false,
      error: `${spec.label}: "${text}" is not a number or a valid name (${spec.nameRange}).`,
    };
  }
  return { ok: false, error: `${spec.label}: "${text}" is not a valid value.` };
}

type FieldParse =
  | { ok: true; field: CronField }
  | { ok: false; error: string; field: CronFieldName };

function parseField(rawField: string, spec: FieldSpec): FieldParse {
  const raw = rawField.trim();
  const fail = (error: string): FieldParse => ({ ok: false, error, field: spec.name });
  const isDayField = spec.allowQuestion === true;

  if (!raw) return fail(`${spec.label} is empty.`);

  if (raw === '?') {
    if (!isDayField) {
      return fail('The "?" wildcard is only allowed in the day-of-month and day-of-week fields.');
    }
    const values: number[] = [];
    for (let v = spec.min; v <= spec.max; v += 1) values.push(v);
    return { ok: true, field: { raw, values, wildcard: true, normalized: '*' } };
  }

  if (raw.includes('?')) {
    if (!isDayField) {
      return fail('The "?" wildcard is only allowed in the day-of-month and day-of-week fields.');
    }
    return fail(`${spec.label}: "?" must be used on its own, not combined with other values.`);
  }

  if (raw === '*') {
    const values: number[] = [];
    for (let v = spec.min; v <= spec.max; v += 1) values.push(v);
    return { ok: true, field: { raw, values, wildcard: true, normalized: '*' } };
  }

  const segments = raw.split(',');
  if (segments.some((segment) => segment.trim() === '')) {
    return fail(`${spec.label} has an empty item in the list "${raw}".`);
  }

  const rawValues: number[] = [];

  for (const segment of segments) {
    const item = segment.trim();
    const slashParts = item.split('/');
    if (slashParts.length > 2) {
      return fail(`${spec.label}: "${item}" has more than one "/" step.`);
    }
    const hasStep = slashParts.length === 2;
    const base = slashParts[0].trim();
    const stepToken = hasStep ? slashParts[1].trim() : undefined;

    let step = 1;
    if (stepToken !== undefined) {
      if (!/^\d+$/.test(stepToken)) {
        return fail(`${spec.label}: step "${stepToken}" must be a positive whole number.`);
      }
      step = Number(stepToken);
      if (step < 1) {
        return fail(`${spec.label}: step must be at least 1.`);
      }
    }

    if (!base) {
      return fail(`${spec.label}: "${item}" is missing a value before "/".`);
    }

    if (base === '*') {
      for (let v = spec.min; v <= spec.rawMax; v += step) rawValues.push(v);
      continue;
    }

    if (base.includes('-')) {
      const bounds = base.split('-');
      if (bounds.length !== 2 || bounds[0].trim() === '' || bounds[1].trim() === '') {
        return fail(`${spec.label}: "${item}" is not a valid range.`);
      }
      const startParsed = parseValueToken(bounds[0], spec);
      if (!startParsed.ok) return fail(startParsed.error);
      const endParsed = parseValueToken(bounds[1], spec);
      if (!endParsed.ok) return fail(endParsed.error);
      const start = startParsed.value;
      let end = endParsed.value;
      // Allow MON-SUN and FRI-SUN to wrap to Sunday as 7 at the end of a range.
      if (spec.sundaySeven && end === 0 && start > 0) end = 7;
      if (start > end) {
        return fail(`${spec.label}: range "${base}" is reversed (${start} comes after ${end}).`);
      }
      for (let v = start; v <= end; v += step) rawValues.push(v);
      continue;
    }

    const single = parseValueToken(base, spec);
    if (!single.ok) return fail(single.error);
    const start = single.value;
    const end = hasStep ? spec.rawMax : start;
    for (let v = start; v <= end; v += step) rawValues.push(v);
  }

  const mapped = rawValues.map((value) => (spec.sundaySeven ? value % 7 : value));
  const values = Array.from(new Set(mapped)).sort((a, b) => a - b);
  const normalized = normalizeValues(values, spec, isDayField);
  return { ok: true, field: { raw, values, wildcard: false, normalized } };
}

/**
 * Parse and validate a standard 5-field cron expression.
 *
 * Supports `*`, lists (`1,15`), ranges (`1-5`), steps (`* /5`, `10-20/2`),
 * case-insensitive month and day names, and `?` as an alias for `*` in the two
 * day fields. Six-field (seconds) expressions are rejected with a clear hint.
 */
export function parseCron(input: string): ParseCronResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Enter a cron expression with 5 fields: minute hour day-of-month month day-of-week.',
    };
  }

  const fields = trimmed.split(/\s+/);
  if (fields.length === 6) {
    return {
      ok: false,
      error:
        'Expected 5 fields, but found 6. Six-field cron expressions with a seconds field are not supported — remove the seconds field.',
    };
  }
  if (fields.length !== 5) {
    return {
      ok: false,
      error: `Expected 5 fields (minute hour day-of-month month day-of-week), but found ${fields.length}.`,
    };
  }

  const parsedFields: Partial<Record<CronFieldName, CronField>> = {};
  for (let index = 0; index < FIELD_SPECS.length; index += 1) {
    const spec = FIELD_SPECS[index];
    const result = parseField(fields[index], spec);
    if (!result.ok) return result;
    parsedFields[spec.name] = result.field;
  }

  const minute = parsedFields.minute as CronField;
  const hour = parsedFields.hour as CronField;
  const dayOfMonth = parsedFields.dayOfMonth as CronField;
  const month = parsedFields.month as CronField;
  const dayOfWeek = parsedFields.dayOfWeek as CronField;
  const normalized = [minute, hour, dayOfMonth, month, dayOfWeek].map((field) => field.normalized).join(' ');

  return {
    ok: true,
    cron: { minute, hour, dayOfMonth, month, dayOfWeek, normalized },
  };
}

/** Look up a field on a parsed expression by name. */
export function getCronField(cron: ParsedCron, name: CronFieldName): CronField {
  switch (name) {
    case 'minute':
      return cron.minute;
    case 'hour':
      return cron.hour;
    case 'dayOfMonth':
      return cron.dayOfMonth;
    case 'month':
      return cron.month;
    default:
      return cron.dayOfWeek;
  }
}

function numberRanges(values: number[]): string {
  const parts: string[] = [];
  let i = 0;
  while (i < values.length) {
    let j = i;
    while (j + 1 < values.length && values[j + 1] === values[j] + 1) j += 1;
    if (j - i >= 2) {
      parts.push(`${values[i]} to ${values[j]}`);
    } else {
      for (let k = i; k <= j; k += 1) parts.push(String(values[k]));
    }
    i = j + 1;
  }
  return joinList(parts);
}

function hoursPhrase(values: number[]): string {
  const label = values.length === 1 ? 'hour' : 'hours';
  return `${label} ${numberRanges(values)}`;
}

function describeTime(minute: CronField, hour: CronField): string {
  const fullMin = isFull(minute.values, 0, 59);
  const fullHour = isFull(hour.values, 0, 23);
  const minuteStep = stepFromMin(minute.values, 0, 59);
  const hourStep = stepFromMin(hour.values, 0, 23);

  if (fullMin) {
    if (fullHour) return 'Every minute';
    if (hourStep !== null) return `Every minute during every ${hourStep} hours`;
    return `Every minute during ${hoursPhrase(hour.values)}`;
  }

  if (minuteStep !== null) {
    if (fullHour) return `Every ${minuteStep} minutes`;
    if (hourStep !== null) return `Every ${minuteStep} minutes during every ${hourStep} hours`;
    return `Every ${minuteStep} minutes during ${hoursPhrase(hour.values)}`;
  }

  if (fullHour) {
    if (minute.values.length === 1) {
      const m = minute.values[0];
      return m === 0 ? 'Every hour' : `Every hour at minute ${m}`;
    }
    return `Every hour at minutes ${joinList(minute.values.map(String))}`;
  }

  if (hourStep !== null) {
    if (minute.values.length === 1) {
      const m = minute.values[0];
      return m === 0 ? `Every ${hourStep} hours` : `Every ${hourStep} hours at minute ${m}`;
    }
    return `Every ${hourStep} hours at minutes ${joinList(minute.values.map(String))}`;
  }

  const times: string[] = [];
  for (const h of hour.values) {
    for (const m of minute.values) times.push(`${pad2(h)}:${pad2(m)}`);
  }

  if (times.length <= 4 || (hour.values.length === 1 && times.length <= 6)) {
    return `At ${joinList(times)}`;
  }
  if (minute.values.length === 1) {
    return `At minute ${minute.values[0]} of ${hoursPhrase(hour.values)}`;
  }
  return `At minutes ${joinList(minute.values.map(String))} of ${hoursPhrase(hour.values)}`;
}

function describeDom(dom: CronField): string {
  if (dom.values.length === 1) return `on day ${dom.values[0]} of the month`;
  return `on days ${joinList(dom.values.map(String))} of the month`;
}

function describeDow(dow: CronField): string {
  if (sameValues(dow.values, [1, 2, 3, 4, 5])) return 'on weekdays';
  if (sameValues(dow.values, [0, 6])) return 'on weekends';
  return `on ${joinList(dow.values.map((value) => WEEKDAY_NAMES[value]))}`;
}

function describeDay(dayOfMonth: CronField, dayOfWeek: CronField): string {
  const domRestricted = !dayOfMonth.wildcard;
  const dowRestricted = !dayOfWeek.wildcard;
  if (!domRestricted && !dowRestricted) return 'every day';
  if (domRestricted && dowRestricted) return `${describeDom(dayOfMonth)} or ${describeDow(dayOfWeek)}`;
  if (domRestricted) return describeDom(dayOfMonth);
  return describeDow(dayOfWeek);
}

function describeMonth(month: CronField): string {
  if (isFull(month.values, 1, 12)) return '';
  const names = month.values.map((value) => MONTH_NAMES[value - 1]);
  if (names.length === 1) return `in ${names[0]}`;
  return `in ${joinList(names)}`;
}

/** Build a plain-English sentence describing a parsed cron expression. */
export function describeCron(cron: ParsedCron): string {
  const time = describeTime(cron.minute, cron.hour);
  const day = describeDay(cron.dayOfMonth, cron.dayOfWeek);
  const month = describeMonth(cron.month);
  return month ? `${time}, ${day}, ${month}` : `${time}, ${day}`;
}

/** Human-readable distance between two instants, e.g. "in 2 hours". */
export function formatRelativeTime(target: Date, from: Date): string {
  const diff = target.getTime() - from.getTime();
  if (diff <= 0) return 'now';
  if (diff < 60_000) return 'in less than a minute';

  const minutes = Math.round(diff / 60_000);
  if (minutes < 60) return `in ${minutes} minute${minutes === 1 ? '' : 's'}`;

  const totalHours = diff / 3_600_000;
  if (totalHours < 24) {
    const hours = Math.max(1, Math.round(totalHours));
    if (hours < 24) return `in ${hours} hour${hours === 1 ? '' : 's'}`;
    return 'in 1 day';
  }

  const days = diff / 86_400_000;
  if (days < 30) {
    const rounded = Math.round(days);
    return `in ${rounded} day${rounded === 1 ? '' : 's'}`;
  }
  if (days < 365) {
    const months = Math.round(days / 30);
    return `in ${months} month${months === 1 ? '' : 's'}`;
  }
  const years = Math.round(days / 365);
  return `in ${years} year${years === 1 ? '' : 's'}`;
}

/** Format a run date using local-time components: weekday, date and 24h time. */
export function formatRunParts(date: Date): { weekday: string; date: string; time: string } {
  return {
    weekday: WEEKDAY_NAMES[date.getDay()],
    date: `${date.getDate()} ${MONTH_SHORT[date.getMonth()]} ${date.getFullYear()}`,
    time: `${pad2(date.getHours())}:${pad2(date.getMinutes())}`,
  };
}

/** Short weekday/date helpers kept for consumers that prefer compact labels. */
export const CRON_WEEKDAY_SHORT = WEEKDAY_SHORT;

function calendarPossible(cron: ParsedCron): boolean {
  return cron.month.values.some((month) =>
    cron.dayOfMonth.values.some((day) => day <= MAX_DAYS_IN_MONTH[month]),
  );
}

function impossibleReason(cron: ParsedCron): string {
  const days = cron.dayOfMonth.values;
  const months = cron.month.values;
  if (days.length === 1 && months.length === 1) {
    return `This schedule never runs: ${days[0]} ${MONTH_NAMES[months[0] - 1]} does not exist on the calendar.`;
  }
  return 'This schedule never runs: none of the selected day-of-month and month combinations exist on the calendar.';
}

/**
 * Compute the next `count` run times strictly after `from`, using local-time
 * Date getters/setters. Implements Vixie-cron day semantics: when both
 * day-of-month and day-of-week are restricted (not `*`/`?`), either may match;
 * when one is wildcard, the other decides.
 *
 * The search stops after `horizonYears` (default 8) and reports impossible
 * calendar dates such as 31 February as "never runs" instead of looping.
 */
export function getNextRuns(
  cron: ParsedCron,
  from: Date,
  count = 8,
  horizonYears: number = CRON_HORIZON_YEARS,
): NextRunsResult {
  if (Number.isNaN(from.getTime())) {
    return { runs: [], impossible: false, reason: 'Invalid start date.' };
  }
  if (count <= 0) return { runs: [], impossible: false };

  const domRestricted = !cron.dayOfMonth.wildcard;
  const dowRestricted = !cron.dayOfWeek.wildcard;

  if (domRestricted && !dowRestricted && !calendarPossible(cron)) {
    return { runs: [], impossible: true, reason: impossibleReason(cron) };
  }

  const domSet = new Set(cron.dayOfMonth.values);
  const dowSet = new Set(cron.dayOfWeek.values);
  const monthSet = new Set(cron.month.values);
  const years = Number.isFinite(horizonYears) && horizonYears > 0 ? Math.ceil(horizonYears) : CRON_HORIZON_YEARS;

  const startTime = from.getTime();
  const horizon = new Date(
    from.getFullYear() + years,
    from.getMonth(),
    from.getDate(),
    from.getHours(),
    from.getMinutes(),
    from.getSeconds(),
    from.getMilliseconds(),
  ).getTime();

  const runs: CronRun[] = [];
  let cursor = new Date(from.getFullYear(), from.getMonth(), from.getDate());

  while (cursor.getTime() <= horizon) {
    const dayOfMonth = cursor.getDate();
    const dayOfWeek = cursor.getDay();
    const domMatch = domSet.has(dayOfMonth);
    const dowMatch = dowSet.has(dayOfWeek);

    let dayMatches: boolean;
    if (domRestricted && dowRestricted) dayMatches = domMatch || dowMatch;
    else if (domRestricted) dayMatches = domMatch;
    else if (dowRestricted) dayMatches = dowMatch;
    else dayMatches = true;

    if (monthSet.has(cursor.getMonth() + 1) && dayMatches) {
      for (const hour of cron.hour.values) {
        for (const minute of cron.minute.values) {
          const candidate = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate(), hour, minute, 0, 0);
          // Skip local times that do not exist on a DST spring-forward day.
          if (candidate.getHours() !== hour || candidate.getMinutes() !== minute) continue;
          const candidateTime = candidate.getTime();
          if (candidateTime <= startTime || candidateTime > horizon) continue;
          runs.push({ date: candidate, relative: formatRelativeTime(candidate, from) });
          if (runs.length >= count) return { runs, impossible: false };
        }
      }
    }

    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1);
  }

  if (runs.length === 0) {
    return {
      runs,
      impossible: false,
      reason: `No run times fall within the next ${years} year${years === 1 ? '' : 's'}.`,
    };
  }
  return { runs, impossible: false };
}
