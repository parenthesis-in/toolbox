'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CheckboxField,
  ErrorNote,
  Field,
  StatCard,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { formatDisplayDate, formatNumber, isoDate } from '@/lib/utils';
import { calculateDateDifference, shiftIsoDate } from '@/tools/calculators/date-difference-calculator';

const DEFAULT_SPAN_DAYS = 30;

function plural(count: number, singular: string): string {
  return count === 1 ? singular : `${singular}s`;
}

export default function DateDifferenceCalculatorTool() {
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [includeEnd, setIncludeEnd] = useState(false);

  // Defaults are filled in after mount so the statically exported HTML and the
  // first client render match even when the page was built on a different day.
  useEffect(() => {
    const today = isoDate();
    const later = shiftIsoDate(today, DEFAULT_SPAN_DAYS) ?? today;
    setStart((current) => current || today);
    setEnd((current) => current || later);
  }, []);

  const bothChosen = start !== '' && end !== '';
  const result = useMemo(
    () => (bothChosen ? calculateDateDifference(start, end, { includeEndDate: includeEnd }) : null),
    [bothChosen, start, end, includeEnd],
  );
  const diff = result?.ok ? result : null;
  const failure = result && !result.ok ? result : null;
  useToolUsed('date-difference-calculator', Boolean(diff));

  const liveSummary = useDebouncedValue(
    diff
      ? `${diff.years} ${plural(diff.years, 'year')}, ${diff.months} ${plural(diff.months, 'month')} and ${diff.days} ${plural(
          diff.days,
          'day',
        )} from ${formatDisplayDate(start)} to ${formatDisplayDate(end)}${
          diff.includeEndDate ? ', including the end date' : ''
        }. Total ${formatNumber(diff.totalDays)} ${plural(diff.totalDays, 'day')} and ${formatNumber(diff.weekdays)} weekdays.`
      : '',
    600,
  );

  function swapDates() {
    setStart(end);
    setEnd(start);
  }

  function loadDefaultRange() {
    const today = isoDate();
    setStart(today);
    setEnd(shiftIsoDate(today, DEFAULT_SPAN_DAYS) ?? today);
  }

  function resetAll() {
    loadDefaultRange();
    setIncludeEnd(false);
  }

  const weekendDays = diff ? diff.totalDays - diff.weekdays : 0;

  const calendarText = diff
    ? `${formatNumber(diff.years)} ${plural(diff.years, 'year')}, ${formatNumber(diff.months)} ${plural(
        diff.months,
        'month',
      )}, ${formatNumber(diff.days)} ${plural(diff.days, 'day')}`
    : '—';

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-900">Dates</p>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={swapDates}
            disabled={start === '' && end === ''}
          >
            Swap dates
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={loadDefaultRange}>
            Today → +{DEFAULT_SPAN_DAYS} days
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={resetAll}>
            Reset
          </button>
        </div>
      </div>

      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Field label="Start date" htmlFor="dd-start" hint="The first day of the period you are measuring.">
          <input
            id="dd-start"
            type="date"
            className="input tabular-nums"
            value={start}
            onChange={(event) => setStart(event.target.value)}
            aria-invalid={failure ? true : undefined}
          />
        </Field>
        <Field
          label="End date"
          htmlFor="dd-end"
          hint="Choose a date on or after the start date. If the range is backwards, use Swap dates."
        >
          <input
            id="dd-end"
            type="date"
            className="input tabular-nums"
            value={end}
            min={start || undefined}
            onChange={(event) => setEnd(event.target.value)}
            aria-invalid={failure ? true : undefined}
          />
        </Field>
      </div>

      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
        <CheckboxField
          label="Include the end date"
          checked={includeEnd}
          onChange={setIncludeEnd}
          hint="Counts the last day as a full day, adding 1 to total days, hours and the calendar difference and including that date in the weekday count."
        />
      </div>

      {failure ? (
        <ErrorNote className="mt-3">{failure.error}</ErrorNote>
      ) : !bothChosen ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-500">
          {start === '' && end === ''
            ? 'Choose a start date and an end date to see the difference.'
            : start === ''
              ? 'Choose a start date to complete the range.'
              : 'Choose an end date to complete the range.'}
        </p>
      ) : null}

      <p className="sr-only" role="status" aria-live="polite">
        {liveSummary}
      </p>

      <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {diff
            ? `Calendar difference — ${diff.includeEndDate ? 'end date included' : 'end date excluded'}`
            : 'Calendar difference'}
        </p>
        <p className="mt-1 break-words text-xl font-bold leading-tight text-slate-900 sm:text-3xl">{calendarText}</p>
        {diff ? (
          <p className="mt-1.5 text-sm text-slate-600">
            {formatDisplayDate(start)} → {formatDisplayDate(end)}
            {diff.includeEndDate ? ', both dates counted' : ', end date not counted'}
          </p>
        ) : !failure ? (
          <p className="mt-1.5 text-sm text-slate-500">Pick two dates to see the gap in years, months and days.</p>
        ) : null}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total days"
          value={diff ? formatNumber(diff.totalDays) : '—'}
          hint={diff ? (diff.includeEndDate ? 'end − start + 1' : 'end − start') : 'every day counted'}
          className="ring-2 ring-brand-500/25"
        />
        <StatCard
          label="Weeks + days"
          value={
            diff
              ? `${formatNumber(diff.weeks)} ${plural(diff.weeks, 'week')}, ${formatNumber(diff.remainingDays)} ${plural(
                  diff.remainingDays,
                  'day',
                )}`
              : '—'
          }
          hint={
            diff
              ? `${formatNumber(diff.totalDays)} ÷ 7 = ${formatNumber(diff.weeks)} ${plural(diff.weeks, 'week')} and ${formatNumber(diff.remainingDays)} ${plural(diff.remainingDays, 'day')} left over`
              : 'total days broken into weeks'
          }
        />
        <StatCard label="Total hours (approx.)" value={diff ? formatNumber(diff.totalHours) : '—'} hint="total days × 24" />
        <StatCard
          label="Weekdays (Mon–Fri)"
          value={diff ? formatNumber(diff.weekdays) : '—'}
          hint={
            diff
              ? `${formatNumber(weekendDays)} weekend ${plural(weekendDays, 'day')} in the same range`
              : 'Saturdays and Sundays are not counted'
          }
        />
      </div>

      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Method: dates are read as UTC midnights, so time zones and daylight saving never add or drop a day. The
        calendar figure counts whole months from the start date, clamping to the last day of a shorter month
        (31 January + 1 month = 28 February), then counts leftover days. Ticking &ldquo;Include the end date&rdquo;
        moves the end forward one day before any figure is worked out. Total hours = total days × 24; weekdays counts
        Monday to Friday dates in the counted range, without deducting public holidays.
      </p>
    </div>
  );
}
