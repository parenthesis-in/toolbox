'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CopyButton,
  ErrorNote,
  Field,
  OutputBox,
  SegmentedControl,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import {
  DEFAULT_DATE_PATTERN,
  FORMAT_TOKENS,
  buildFormatOutputs,
  formatDatePattern,
} from '@/tools/date-time/date-format-converter';

type BaseZone = 'local' | 'utc';

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^(\d{2}):(\d{2})(?::(\d{2}))?$/;

const COPY_LABELS: Record<string, string> = {
  'iso-utc': 'Copy ISO UTC',
  'iso-offset': 'Copy ISO offset',
  'unix-seconds': 'Copy seconds',
  'unix-milliseconds': 'Copy milliseconds',
  rfc2822: 'Copy RFC 2822',
  'local-long': 'Copy local',
  'utc-long': 'Copy UTC long',
  custom: 'Copy custom',
};

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** Wall-clock date ("YYYY-MM-DD") and time ("HH:mm") of `date` in the chosen base zone. */
function wallParts(date: Date, utc: boolean): { date: string; time: string } {
  const year = utc ? date.getUTCFullYear() : date.getFullYear();
  const month = (utc ? date.getUTCMonth() : date.getMonth()) + 1;
  const day = utc ? date.getUTCDate() : date.getDate();
  const hour = utc ? date.getUTCHours() : date.getHours();
  const minute = utc ? date.getUTCMinutes() : date.getMinutes();
  return { date: `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`, time: `${pad2(hour)}:${pad2(minute)}` };
}

/**
 * Read the date and time fields as a wall clock in the base zone and return the
 * matching instant. Returns null when either field is empty or out of range.
 */
function parseWallInputs(dateInput: string, timeInput: string, baseZone: BaseZone): Date | null {
  const dateMatch = DATE_RE.exec(dateInput.trim());
  const timeMatch = TIME_RE.exec(timeInput.trim());
  if (!dateMatch || !timeMatch) return null;
  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  const second = timeMatch[3] ? Number(timeMatch[3]) : 0;
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  if (hour > 23 || minute > 59 || second > 59) return null;

  if (baseZone === 'utc') {
    const probe = new Date(0);
    probe.setUTCFullYear(year, month - 1, day);
    probe.setUTCHours(hour, minute, second, 0);
    if (probe.getUTCFullYear() !== year || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) return null;
    return probe;
  }

  const local = new Date(2000, 0, 1, 0, 0, 0, 0);
  local.setFullYear(year, month - 1, day);
  local.setHours(hour, minute, second, 0);
  if (local.getFullYear() !== year || local.getMonth() !== month - 1 || local.getDate() !== day) return null;
  return local;
}

export default function DateFormatConverterTool() {
  const [dateInput, setDateInput] = useState('');
  const [timeInput, setTimeInput] = useState('');
  const [baseZone, setBaseZone] = useState<BaseZone>('local');
  const [pattern, setPattern] = useState(DEFAULT_DATE_PATTERN);
  const [localZoneName, setLocalZoneName] = useState('');

  // "Now" and the device zone name are filled after mount to keep hydration deterministic.
  useEffect(() => {
    const now = new Date();
    const wall = wallParts(now, false);
    setDateInput((current) => current || wall.date);
    setTimeInput((current) => current || wall.time);
    try {
      setLocalZoneName(Intl.DateTimeFormat().resolvedOptions().timeZone || '');
    } catch {
      setLocalZoneName('');
    }
  }, []);

  const utc = baseZone === 'utc';
  const parsedDate = useMemo(() => parseWallInputs(dateInput, timeInput, baseZone), [dateInput, timeInput, baseZone]);

  const outputs = useMemo(() => (parsedDate ? buildFormatOutputs(parsedDate, { utc }) : []), [parsedDate, utc]);
  const customValue = useMemo(
    () => (parsedDate ? formatDatePattern(parsedDate, pattern, { utc }) : ''),
    [parsedDate, pattern, utc],
  );

  useToolUsed('date-format-converter', Boolean(parsedDate));

  const liveSummary = useDebouncedValue(
    parsedDate ? `ISO 8601 UTC: ${parsedDate.toISOString()}. Custom pattern preview: ${customValue || 'empty'}.` : '',
    600,
  );

  function handleUseCurrentTime() {
    const wall = wallParts(new Date(), utc);
    setDateInput(wall.date);
    setTimeInput(wall.time);
  }

  function handleReset() {
    const wall = wallParts(new Date(), false);
    setDateInput(wall.date);
    setTimeInput(wall.time);
    setBaseZone('local');
    setPattern(DEFAULT_DATE_PATTERN);
  }

  const bothFilled = dateInput !== '' && timeInput !== '';
  const invalid = bothFilled && parsedDate === null;

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-900">Date, time and base zone</p>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleUseCurrentTime}>
            Use current time
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleReset}>
            Reset
          </button>
        </div>
      </div>

      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Field label="Date" htmlFor="df-date" hint="The calendar date you want to format.">
          <input
            id="df-date"
            type="date"
            className="input tabular-nums"
            value={dateInput}
            onChange={(event) => setDateInput(event.target.value)}
            aria-invalid={invalid ? true : undefined}
          />
        </Field>
        <Field label="Time (24-hour)" htmlFor="df-time" hint="Hours and minutes; seconds default to 00.">
          <input
            id="df-time"
            type="time"
            step={60}
            className="input tabular-nums"
            value={timeInput}
            onChange={(event) => setTimeInput(event.target.value)}
            aria-invalid={invalid ? true : undefined}
          />
        </Field>
      </div>

      <div className="mt-4">
        <span className="label" id="df-base-label">
          Base zone for the date, time and custom pattern
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedControl
            ariaLabel="Base zone for reading the date and time"
            value={baseZone}
            onChange={setBaseZone}
            options={[
              { value: 'local', label: 'Local' },
              { value: 'utc', label: 'UTC' },
            ]}
          />
          <p className="text-xs leading-relaxed text-slate-500">
            {utc
              ? 'Reading the fields above as UTC (Coordinated Universal Time), independent of this device.'
              : `Reading the fields above in this device’s time zone${localZoneName ? ` (${localZoneName})` : ''}.`}
          </p>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
          Switching the base zone keeps the numbers in the fields and changes their meaning: the same 09:00 becomes a
          different instant when read as UTC instead of local time. The UTC and local rows below always show both views of
          whichever instant results.
        </p>
      </div>

      {invalid ? (
        <ErrorNote>That date and time could not be read. Check the day exists in the chosen month, or press Use current time.</ErrorNote>
      ) : null}

      {!bothFilled ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-5 text-center text-sm text-slate-500">
          Choose a date and a time, or press Use current time, to see every format at once.
        </p>
      ) : null}

      <p className="sr-only" role="status" aria-live="polite">
        {liveSummary}
      </p>

      {parsedDate ? (
        <>
          <section aria-labelledby="df-standard-heading" className="mt-5">
            <h3 id="df-standard-heading" className="text-base font-semibold text-slate-900">
              Standard formats
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              Each representation is derived from the same instant. RFC 2822 and ISO 8601 UTC are written in UTC; the local
              rows use this device&rsquo;s offset for that date, including any daylight saving.
            </p>
            <ul className="mt-3 space-y-2">
              {outputs.map((output) => (
                <li
                  key={output.id}
                  className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{output.label}</div>
                    <div className="mt-0.5 break-all font-mono text-sm font-semibold text-slate-900">{output.value}</div>
                  </div>
                  <CopyButton text={output.value} label={COPY_LABELS[output.id] ?? `Copy ${output.label}`} />
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="df-custom-heading" className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id="df-custom-heading" className="text-base font-semibold text-slate-900">
                Custom pattern
              </h3>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setPattern(DEFAULT_DATE_PATTERN)}
                disabled={pattern === DEFAULT_DATE_PATTERN}
              >
                Restore default pattern
              </button>
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              Type a pattern with the tokens from the cheat sheet. The preview updates as you type and is rendered in the
              base zone selected above ({utc ? 'UTC' : 'Local'}).
            </p>
            <Field
              label="Pattern"
              htmlFor="df-pattern"
              hint={`Default: ${DEFAULT_DATE_PATTERN}. Wrap literal words in square brackets so their letters are not read as tokens, e.g. [at] or [Weekday:].`}
              className="mt-3"
            >
              <input
                id="df-pattern"
                type="text"
                className="input font-mono"
                value={pattern}
                onChange={(event) => setPattern(event.target.value)}
                maxLength={140}
                placeholder={DEFAULT_DATE_PATTERN}
                autoComplete="off"
                spellCheck={false}
              />
            </Field>
            <div className="mt-3">
              <OutputBox
                label={`Live preview — ${utc ? 'UTC' : 'Local'}`}
                value={customValue}
                placeholder="Type a pattern to see the formatted date here."
                copyLabel="Copy formatted date"
                minHeight="min-h-[60px]"
              />
            </div>
          </section>

          <section aria-labelledby="df-tokens-heading" className="mt-5">
            <h3 id="df-tokens-heading" className="text-base font-semibold text-slate-900">
              Token cheat sheet
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              Examples use Thursday, 15 January 2026 at 19:30:45 with a +05:30 offset. Tokens are case-sensitive and the
              longest match wins, so MMMM is the full month name while MM is the two-digit number.
            </p>
            <dl className="mt-3 grid gap-x-6 gap-y-0 rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2 sm:grid-cols-2">
              {FORMAT_TOKENS.map((item) => (
                <div
                  key={item.token}
                  className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 border-b border-slate-100 py-2 last:border-b-0 sm:[&:nth-last-child(2)]:border-b-0"
                >
                  <dt className="w-14 shrink-0">
                    <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs font-semibold text-brand-700 ring-1 ring-slate-200">
                      {item.token}
                    </code>
                  </dt>
                  <dd className="min-w-0 flex-1 text-xs leading-relaxed text-slate-600">
                    {item.meaning}
                    <span className="ml-1.5 whitespace-nowrap font-mono text-[11px] text-slate-500">→ {item.example}</span>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Every other character is copied as written. Keep in mind that single letters like <code className="font-mono">a</code>,{' '}
              <code className="font-mono">d</code>, <code className="font-mono">h</code>, <code className="font-mono">m</code> and{' '}
              <code className="font-mono">s</code> are tokens, so write <code className="font-mono">[at]</code> rather than{' '}
              <code className="font-mono">at</code> when you want the word itself.
            </p>
          </section>
        </>
      ) : null}

      <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">
        Formatting happens in this tab with plain date arithmetic and built-in English month and weekday names, so the same
        input produces identical text on every device. Nothing you enter leaves the browser, and the page keeps working
        once it has been cached for offline use.
      </p>
    </div>
  );
}
