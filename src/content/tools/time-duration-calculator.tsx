'use client';

import { useMemo, useState } from 'react';
import {
  CheckboxField,
  ErrorNote,
  Field,
  OutputBox,
  SegmentedControl,
  StatCard,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { formatNumber, toNumber } from '@/lib/utils';
import {
  addDurationToTime,
  durationBetweenTimes,
  formatHM,
  parseTimeToMinutes,
  type AddDurationResult,
  type DurationResult,
  type DurationSuccess,
} from '@/tools/date-time/time-duration-calculator';

type Mode = 'between' | 'add';

const DEFAULTS = {
  start: '09:00',
  end: '17:30',
  breakMinutes: '30',
  nextDay: false,
  addStart: '09:00',
  addHours: '2',
  addMinutes: '30',
};

function plural(count: number, unit: string): string {
  return `${formatNumber(count)} ${unit}${count === 1 ? '' : 's'}`;
}

/** Convert an HH:MM clock string to a 12-hour label such as "5:30 PM". */
function to12Hour(hhmm: string): string {
  const minutes = parseTimeToMinutes(hhmm);
  if (minutes === null) return hhmm;
  const hour24 = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const suffix = hour24 < 12 ? 'AM' : 'PM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${String(mins).padStart(2, '0')} ${suffix}`;
}

function optionalNumber(value: string): number {
  return value.trim() === '' ? 0 : toNumber(value);
}

function buildBetweenSummary(start: string, end: string, diff: DurationSuccess): string {
  const span = `${start} to ${end}${diff.nextDay ? ' (end on the next day)' : ''}`;
  return `Time from ${span}: ${formatHM(diff.grossMinutes)} = ${formatNumber(
    diff.grossMinutes,
  )} minutes. Break deducted: ${plural(diff.breakMinutes, 'minute')}. Net duration: ${diff.hhmm} = ${plural(
    diff.hours,
    'hour',
  )} ${plural(diff.minutes, 'minute')} = ${formatNumber(diff.decimalHours, 4)} decimal hours = ${formatNumber(
    diff.totalMinutes,
  )} minutes = ${formatNumber(diff.totalSeconds)} seconds.`;
}

export default function TimeDurationCalculatorTool() {
  const [mode, setMode] = useState<Mode>('between');

  // Duration between times
  const [start, setStart] = useState(DEFAULTS.start);
  const [end, setEnd] = useState(DEFAULTS.end);
  const [breakInput, setBreakInput] = useState(DEFAULTS.breakMinutes);
  const [nextDay, setNextDay] = useState(DEFAULTS.nextDay);

  // Add duration
  const [addStart, setAddStart] = useState(DEFAULTS.addStart);
  const [addHoursInput, setAddHoursInput] = useState(DEFAULTS.addHours);
  const [addMinutesInput, setAddMinutesInput] = useState(DEFAULTS.addMinutes);

  const breakMinutes = optionalNumber(breakInput);
  const betweenResult = useMemo<DurationResult>(
    () => durationBetweenTimes({ start, end, breakMinutes, nextDay }),
    [start, end, breakMinutes, nextDay],
  );
  const diff = betweenResult.ok ? betweenResult : null;
  const betweenFailure = betweenResult.ok ? null : betweenResult;

  const addHoursValue = optionalNumber(addHoursInput);
  const addMinutesValue = optionalNumber(addMinutesInput);
  const addResult = useMemo<AddDurationResult>(
    () => addDurationToTime(addStart, addHoursValue, addMinutesValue),
    [addStart, addHoursValue, addMinutesValue],
  );
  const added = addResult.ok ? addResult : null;
  const addFailure = addResult.ok ? null : addResult;

  const startMinutes = parseTimeToMinutes(start);
  const endMinutes = parseTimeToMinutes(end);
  const endBeforeStart = startMinutes !== null && endMinutes !== null && endMinutes < startMinutes;

  useToolUsed('time-duration-calculator', mode === 'between' ? Boolean(diff) : Boolean(added));

  const betweenSummary = diff ? buildBetweenSummary(start, end, diff) : '';

  const addedTotalMinutes = added ? addHoursValue * 60 + addMinutesValue : 0;
  const addedDurationText = added
    ? `${plural(addHoursValue, 'hour')} ${plural(addMinutesValue, 'minute')} (${formatNumber(addedTotalMinutes)} minutes)`
    : '';
  const addSummary = added
    ? `${addStart} plus ${addedDurationText} = ${added.time} (${to12Hour(added.time)})${
        added.daysAdded > 0
          ? `, which is ${plural(added.daysAdded, 'day')} later (+${added.daysAdded}).`
          : ' on the same day.'
      } Total minutes from midnight of the starting day: ${formatNumber(added.minutes)}.`
    : '';

  const liveSummary = useDebouncedValue(mode === 'between' ? betweenSummary : addSummary, 600);

  function recheckNextDay(nextStart: string, nextEnd: string) {
    const s = parseTimeToMinutes(nextStart);
    const e = parseTimeToMinutes(nextEnd);
    if (s !== null && e !== null && e < s) setNextDay(true);
  }

  function handleStartChange(value: string) {
    setStart(value);
    recheckNextDay(value, end);
  }

  function handleEndChange(value: string) {
    setEnd(value);
    recheckNextDay(start, value);
  }

  function swapTimes() {
    const nextStart = end;
    const nextEnd = start;
    setStart(nextStart);
    setEnd(nextEnd);
    const s = parseTimeToMinutes(nextStart);
    const e = parseTimeToMinutes(nextEnd);
    setNextDay(s !== null && e !== null && e < s);
  }

  function resetMode() {
    if (mode === 'between') {
      setStart(DEFAULTS.start);
      setEnd(DEFAULTS.end);
      setBreakInput(DEFAULTS.breakMinutes);
      setNextDay(DEFAULTS.nextDay);
    } else {
      setAddStart(DEFAULTS.addStart);
      setAddHoursInput(DEFAULTS.addHours);
      setAddMinutesInput(DEFAULTS.addMinutes);
    }
  }

  const overnightHint =
    endBeforeStart && nextDay
      ? 'The end time is earlier than the start, so it is counted as tomorrow’s clock time. Untick the box if you meant a same-day end, or swap the times.'
      : endBeforeStart
        ? 'The end time is earlier than the start. Tick this box to count it as tomorrow, or swap the two times.'
        : 'Tick when the end clock time belongs to tomorrow — for example a shift from 22:00 to 06:00.';

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl<Mode>
          options={[
            { value: 'between', label: 'Duration between times' },
            { value: 'add', label: 'Add duration' },
          ]}
          value={mode}
          onChange={setMode}
          ariaLabel="Calculation mode"
          className="max-w-full"
        />
        <button type="button" className="btn btn-ghost btn-sm" onClick={resetMode}>
          Reset
        </button>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {liveSummary}
      </p>

      {mode === 'between' ? (
        <>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Start time" htmlFor="td-start" hint="The clock time the period begins, on a 24-hour clock.">
              <input
                id="td-start"
                type="time"
                className="input tabular-nums"
                value={start}
                onChange={(event) => handleStartChange(event.target.value)}
                aria-invalid={betweenFailure ? true : undefined}
              />
            </Field>
            <Field
              label="End time"
              htmlFor="td-end"
              hint="The clock time the period finishes. Matching start and end gives 0:00 unless the next-day box is ticked."
            >
              <input
                id="td-end"
                type="time"
                className="input tabular-nums"
                value={end}
                onChange={(event) => handleEndChange(event.target.value)}
                aria-invalid={betweenFailure ? true : undefined}
              />
            </Field>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 sm:items-start">
            <Field
              label="Break to deduct (minutes)"
              htmlFor="td-break"
              hint="Unpaid break taken inside the period. Use 0 or leave it empty when there is no break."
            >
              <input
                id="td-break"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                className="input tabular-nums"
                value={breakInput}
                onChange={(event) => setBreakInput(event.target.value)}
                aria-invalid={betweenFailure ? true : undefined}
              />
            </Field>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
              <CheckboxField
                label="End time is on the next day"
                checked={nextDay}
                onChange={setNextDay}
                hint={overnightHint}
              />
              <button type="button" className="btn btn-secondary btn-sm mt-3" onClick={swapTimes}>
                Swap start and end
              </button>
            </div>
          </div>

          {betweenFailure ? <ErrorNote className="mt-3">{betweenFailure.error}</ErrorNote> : null}

          {diff ? (
            <>
              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Net duration</p>
                <p className="mt-1 break-words text-3xl font-bold leading-tight tabular-nums text-slate-900 sm:text-4xl">
                  {diff.hhmm}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {start} → {end}
                  {diff.nextDay ? ' (next day)' : ''} · {formatNumber(diff.grossMinutes)} min span −{' '}
                  {formatNumber(diff.breakMinutes)} min break = {plural(diff.hours, 'hour')}{' '}
                  {plural(diff.minutes, 'minute')}
                </p>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatCard
                  label="Duration (H:MM)"
                  value={diff.hhmm}
                  hint="hours : minutes"
                  className="ring-2 ring-brand-500/25"
                />
                <StatCard label="Decimal hours" value={formatNumber(diff.decimalHours, 4)} hint="total minutes ÷ 60" />
                <StatCard
                  label="Total minutes"
                  value={formatNumber(diff.totalMinutes)}
                  hint={`${formatNumber(diff.grossMinutes)} min span − ${formatNumber(diff.breakMinutes)} min break`}
                />
                <StatCard
                  label="Total seconds"
                  value={formatNumber(diff.totalSeconds)}
                  hint="total minutes × 60"
                />
              </div>

              <OutputBox
                className="mt-4"
                label="Copyable summary"
                value={betweenSummary}
                minHeight="min-h-[84px]"
                live={false}
              />
            </>
          ) : null}
        </>
      ) : (
        <>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <Field label="Start time" htmlFor="ad-start" hint="The clock time you are starting from.">
              <input
                id="ad-start"
                type="time"
                className="input tabular-nums"
                value={addStart}
                onChange={(event) => setAddStart(event.target.value)}
                aria-invalid={addFailure ? true : undefined}
              />
            </Field>
            <Field label="Hours to add" htmlFor="ad-hours" hint="Whole hours, 0 or more. Empty counts as 0.">
              <input
                id="ad-hours"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                className="input tabular-nums"
                value={addHoursInput}
                onChange={(event) => setAddHoursInput(event.target.value)}
                aria-invalid={addFailure ? true : undefined}
              />
            </Field>
            <Field label="Minutes to add" htmlFor="ad-minutes" hint="Whole minutes, 0 or more. Empty counts as 0.">
              <input
                id="ad-minutes"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                className="input tabular-nums"
                value={addMinutesInput}
                onChange={(event) => setAddMinutesInput(event.target.value)}
                aria-invalid={addFailure ? true : undefined}
              />
            </Field>
          </div>

          {addFailure ? <ErrorNote className="mt-3">{addFailure.error}</ErrorNote> : null}

          {added ? (
            <>
              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Resulting time</p>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <p className="text-3xl font-bold leading-tight tabular-nums text-slate-900 sm:text-4xl">
                    {added.time}
                  </p>
                  {added.daysAdded > 0 ? (
                    <span className="badge bg-amber-50 text-amber-800 ring-1 ring-amber-200">
                      +{added.daysAdded} {added.daysAdded === 1 ? 'day' : 'days'}
                    </span>
                  ) : (
                    <span className="badge bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">Same day</span>
                  )}
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {addStart} + {plural(addHoursValue, 'hour')} {plural(addMinutesValue, 'minute')} = {added.time} (
                  {to12Hour(added.time)})
                  {added.daysAdded > 0
                    ? added.daysAdded === 1
                      ? ', which falls on the following day'
                      : `, which falls ${added.daysAdded} days later`
                    : ', still on the same day'}
                </p>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatCard
                  label="Resulting time (24h)"
                  value={added.time}
                  hint="wraps past midnight"
                  className="ring-2 ring-brand-500/25"
                />
                <StatCard label="Resulting time (12h)" value={to12Hour(added.time)} hint="AM / PM clock" />
                <StatCard
                  label="Days added"
                  value={added.daysAdded === 0 ? '0' : `+${added.daysAdded}`}
                  hint="midnights crossed"
                />
                <StatCard
                  label="Duration added"
                  value={`${formatNumber(addedTotalMinutes)} min`}
                  hint={`${plural(addHoursValue, 'hour')} ${plural(addMinutesValue, 'minute')}`}
                />
              </div>

              <OutputBox
                className="mt-4"
                label="Copyable summary"
                value={addSummary}
                minHeight="min-h-[84px]"
                live={false}
              />
            </>
          ) : null}
        </>
      )}

      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        Method: clock times are converted to minutes after midnight on a 24-hour clock, so the arithmetic never depends
        on the calendar date, time zone or daylight saving. Adding a duration wraps around midnight with modulo 1440
        and reports the number of days crossed. A break is rounded to whole minutes and subtracted from the span; the
        tool reports an error instead of guessing when the break is longer than the span, or when the end time is
        earlier than the start and the next-day box is unticked.
      </p>
    </div>
  );
}
