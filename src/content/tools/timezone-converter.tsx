'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CopyButton,
  ErrorNote,
  Field,
  OutputBox,
  StatCard,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import {
  MAJOR_ZONE_IDS,
  TIME_ZONE_GROUPS,
  convertZonedTime,
  formatInstantInZone,
  getZoneLabel,
  matchCuratedTimeZone,
} from '@/tools/date-time/timezone-converter';

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^(\d{2}):(\d{2})(?::\d{2})?$/;

interface ParsedFields {
  date: string;
  time: string;
  fromZone: string;
  toZone: string;
}

/** Pick a sensible starting zone (the device zone when curated, aliases resolved) and the current wall time there. */
function buildDefaults(): ParsedFields {
  let deviceZone = 'UTC';
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const matched = resolved ? matchCuratedTimeZone(resolved) : null;
    if (matched) deviceZone = matched;
  } catch {
    deviceZone = 'UTC';
  }
  const now = new Date();
  const wall = formatInstantInZone(now, deviceZone);
  const toZone = deviceZone === 'America/New_York' ? 'Asia/Kolkata' : 'America/New_York';
  return { date: wall.dateIso, time: wall.time, fromZone: deviceZone, toZone };
}

function ZoneSelect({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label} htmlFor={id}>
      <select id={id} className="select" value={value} onChange={(event) => onChange(event.target.value)}>
        {TIME_ZONE_GROUPS.map((group) => (
          <optgroup key={group.region} label={group.region}>
            {group.zones.map((zone) => (
              <option key={zone.value} value={zone.value}>
                {zone.label} ({zone.abbr})
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </Field>
  );
}

export default function TimeZoneConverterTool() {
  const [dateInput, setDateInput] = useState('');
  const [timeInput, setTimeInput] = useState('');
  const [fromZone, setFromZone] = useState('UTC');
  const [toZone, setToZone] = useState('America/New_York');

  // "Now" and the device zone are applied after mount so the static HTML and
  // the first client render match even when the page was built elsewhere.
  useEffect(() => {
    const defaults = buildDefaults();
    setDateInput(defaults.date);
    setTimeInput(defaults.time);
    setFromZone(defaults.fromZone);
    setToZone(defaults.toZone);
  }, []);

  const parsed = useMemo(() => {
    const dateMatch = DATE_RE.exec(dateInput.trim());
    const timeMatch = TIME_RE.exec(timeInput.trim());
    if (!dateMatch || !timeMatch) return null;
    return {
      year: Number(dateMatch[1]),
      month: Number(dateMatch[2]),
      day: Number(dateMatch[3]),
      hour: Number(timeMatch[1]),
      minute: Number(timeMatch[2]),
    };
  }, [dateInput, timeInput]);

  const result = useMemo(() => {
    if (!parsed) return null;
    return convertZonedTime(parsed, fromZone, toZone);
  }, [parsed, fromZone, toZone]);

  const converted = result?.ok ? result : null;
  const failure = result && !result.ok ? result : null;

  const instant = useMemo(
    () => (converted ? new Date(converted.instantUtcIso) : null),
    [converted],
  );

  const majorRows = useMemo(() => {
    if (!instant) return [];
    return MAJOR_ZONE_IDS.map((id) => ({ id, label: getZoneLabel(id), info: formatInstantInZone(instant, id) }));
  }, [instant]);

  const sourceInfo = useMemo(() => (instant && converted ? formatInstantInZone(instant, fromZone) : null), [instant, converted, fromZone]);

  useToolUsed('timezone-converter', Boolean(converted));

  const liveSummary = useDebouncedValue(
    converted ? `${converted.formatted}. That is the time in ${getZoneLabel(toZone)} when it is ${sourceInfo?.time ?? converted.time} in ${getZoneLabel(fromZone)}.` : '',
    600,
  );

  function handleNow() {
    const wall = formatInstantInZone(new Date(), fromZone);
    setDateInput(wall.dateIso);
    setTimeInput(wall.time);
  }

  function handleSwap() {
    if (converted) {
      // Carry the converted wall time across so the swap shows the reverse conversion.
      setDateInput(converted.dateIso);
      setTimeInput(converted.time);
    }
    setFromZone(toZone);
    setToZone(fromZone);
  }

  function handleReset() {
    const defaults = buildDefaults();
    setDateInput(defaults.date);
    setTimeInput(defaults.time);
    setFromZone(defaults.fromZone);
    setToZone(defaults.toZone);
  }

  const missingInputs = !parsed && !failure;

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-900">Pick a date, a clock time and two zones</p>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleNow}>
            Now
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleReset}>
            Reset
          </button>
        </div>
      </div>

      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Field label="Date" htmlFor="tz-date" hint="The calendar date at the place you are converting from.">
          <input
            id="tz-date"
            type="date"
            className="input tabular-nums"
            value={dateInput}
            onChange={(event) => setDateInput(event.target.value)}
            aria-invalid={failure ? true : undefined}
          />
        </Field>
        <Field label="Time (24-hour)" htmlFor="tz-time" hint="Wall-clock time in the “From” zone; seconds are not needed.">
          <input
            id="tz-time"
            type="time"
            step={60}
            className="input tabular-nums"
            value={timeInput}
            onChange={(event) => setTimeInput(event.target.value)}
            aria-invalid={failure ? true : undefined}
          />
        </Field>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-end sm:gap-4">
        <ZoneSelect id="tz-from" label="From time zone" value={fromZone} onChange={setFromZone} />
        <button
          type="button"
          className="btn btn-secondary order-3 h-[42px] sm:order-none sm:px-3"
          onClick={handleSwap}
          aria-label="Swap the From and To time zones"
          title="Swap the From and To time zones"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M8 3 4 7l4 4" />
            <path d="M4 7h16" />
            <path d="m16 21 4-4-4-4" />
            <path d="M20 17H4" />
          </svg>
          Swap zones
        </button>
        <ZoneSelect id="tz-to" label="To time zone" value={toZone} onChange={setToZone} />
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
        The date and time above are read in the From zone and shown in the To zone. Abbreviations in the picker are the
        standard-time names; daylight-saving abbreviations are applied automatically in the result.
      </p>

      {failure ? <ErrorNote>{failure.error}</ErrorNote> : null}

      <p className="sr-only" role="status" aria-live="polite">
        {liveSummary}
      </p>

      {missingInputs ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-5 text-center text-sm text-slate-500">
          {!dateInput && !timeInput
            ? 'Choose a date and a time, then pick the From and To zones to see the converted time.'
            : !dateInput
              ? 'Choose a date to complete the conversion.'
              : !timeInput
                ? 'Choose a time to complete the conversion.'
                : 'That date and time could not be read. Enter a date as YYYY-MM-DD and a time as HH:mm.'}
        </p>
      ) : null}

      {converted ? (
        <section aria-label="Converted time" className="mt-5 rounded-xl border border-brand-100 bg-brand-50/50 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-700">
                {getZoneLabel(toZone)} · {toZone}
              </p>
              <p className="mt-1 break-words text-2xl font-bold leading-tight text-slate-900 sm:text-3xl">{converted.formatted}</p>
              <p className="mt-1.5 break-words text-sm text-slate-600">
                {sourceInfo ? `From ${sourceInfo.formatted}` : `From ${fromZone}`}
              </p>
            </div>
            <CopyButton text={converted.formatted} label="Copy result" />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Date in target zone" value={converted.dateIso} hint={converted.weekday} className="bg-white" />
            <StatCard label="Time in target zone" value={converted.time} hint="24-hour clock" className="bg-white" />
            <StatCard label="Zone abbreviation" value={converted.zoneAbbr} hint={`${getZoneLabel(toZone)} (${toZone})`} className="bg-white" />
            <StatCard label="UTC offset" value={converted.offsetLabel} hint={`${converted.offsetMinutes} minutes from UTC`} className="bg-white" />
          </div>

          <div className="mt-3">
            <OutputBox
              label="ISO 8601 instant (UTC)"
              value={converted.instantUtcIso}
              placeholder="ISO instant will appear here."
              copyLabel="Copy ISO instant"
              minHeight="min-h-[52px]"
            />
          </div>
        </section>
      ) : null}

      <section aria-labelledby="tz-world-heading" className="mt-6">
        <h3 id="tz-world-heading" className="text-base font-semibold text-slate-900">
          Same instant around the world
        </h3>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
          One moment in time shown in nine major zones, each with its own daylight-saving rule. The target zone is highlighted.
        </p>
        <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">Zone</th>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">Date</th>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">Time</th>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">UTC offset</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {majorRows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-3.5 py-5 text-center text-sm text-slate-500">
                    Choose a date and time above to fill this table.
                  </td>
                </tr>
              ) : (
                majorRows.map((row) => (
                  <tr key={row.id} className={row.id === toZone ? 'bg-brand-50/70' : undefined}>
                    <th scope="row" className="px-3.5 py-2.5 font-medium text-slate-900">
                      <span className="block">{row.label}</span>
                      <span className="block text-xs font-normal text-slate-500">{row.id}</span>
                    </th>
                    <td className="whitespace-nowrap px-3.5 py-2.5 tabular-nums text-slate-700">
                      {row.info.weekdayShort}, {row.info.dateIso}
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-mono font-semibold tabular-nums text-slate-900">
                      {row.info.time} <span className="font-sans text-xs font-medium text-slate-500">{row.info.zoneAbbr}</span>
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 tabular-nums text-slate-600">{row.info.offsetLabel}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">
        Conversion uses the browser&rsquo;s built-in IANA time-zone database through <code className="font-mono">Intl.DateTimeFormat</code>.
        Each zone&rsquo;s offset is evaluated at the instant itself, so summer time is applied automatically on both sides — an
        impossible clock reading in a spring-forward gap moves forward by the size of the gap, and a repeated autumn hour
        resolves to its first occurrence. All arithmetic happens locally in this tab; the date and time you enter are never
        sent anywhere.
      </p>
    </div>
  );
}
