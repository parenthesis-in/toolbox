'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CheckboxField,
  CopyButton,
  ErrorNote,
  Field,
  OutputBox,
  StatCard,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { formatNumber, isoDate } from '@/lib/utils';
import {
  WEEKDAYS,
  daysBetweenIso,
  getDateInsight,
  getNextWeekdayInsight,
} from '@/tools/date-time/day-of-week-calculator';

function pluralDays(count: number): string {
  return Math.abs(count) === 1 ? 'day' : 'days';
}

function relativeToToday(diff: number | null): string {
  if (diff === null) return '—';
  if (diff === 0) return 'Today';
  if (diff > 0) return `In ${formatNumber(diff)} ${pluralDays(diff)}`;
  return `${formatNumber(Math.abs(diff))} ${pluralDays(diff)} ago`;
}

function daysAwayLabel(days: number): string {
  if (days === 0) return 'Today';
  if (days === 1) return '1 day';
  return `${formatNumber(days)} days`;
}

export default function DayOfWeekCalculatorTool() {
  const [dateInput, setDateInput] = useState('');
  const [todayIso, setTodayIso] = useState<string | null>(null);
  const [targetWeekday, setTargetWeekday] = useState(1); // Monday
  const [includeToday, setIncludeToday] = useState(false);

  // Today's date is only read after mount, so server HTML and first client render agree.
  useEffect(() => {
    const today = isoDate();
    setTodayIso(today);
    setDateInput((current) => current || today);
  }, []);

  const insightOutcome = useMemo(() => (dateInput ? getDateInsight(dateInput) : null), [dateInput]);
  const insight = insightOutcome?.ok ? insightOutcome : null;
  const failure = insightOutcome && !insightOutcome.ok ? insightOutcome : null;

  const daysFromToday = useMemo(() => {
    if (!insight || !todayIso) return null;
    return daysBetweenIso(todayIso, insight.dateIso);
  }, [insight, todayIso]);

  const nextOutcome = useMemo(() => {
    if (!dateInput) return null;
    return getNextWeekdayInsight(dateInput, targetWeekday, { includeToday });
  }, [dateInput, targetWeekday, includeToday]);
  const next = nextOutcome?.ok ? nextOutcome : null;
  const nextFailure = nextOutcome && !nextOutcome.ok ? nextOutcome : null;

  useToolUsed('day-of-week-calculator', Boolean(insight));

  const liveSummary = useDebouncedValue(
    [
      insight
        ? `${insight.formatted} is a ${insight.weekday.name} (${insight.weekday.short}), ISO weekday ${insight.weekday.isoNumber}, day ${insight.dayOfYear} of ${insight.daysInYear}.`
        : '',
      next ? `Next ${next.weekday.name} ${next.includeToday ? 'on or after' : 'after'} ${insight?.dateIso ?? dateInput}: ${next.formatted}, ${daysAwayLabel(next.daysAway)} away.` : '',
    ]
      .filter(Boolean)
      .join(' '),
    600,
  );

  function handleToday() {
    setDateInput(isoDate());
  }

  function handleReset() {
    setDateInput(isoDate());
    setTargetWeekday(1);
    setIncludeToday(false);
  }

  const selectedIsToday = Boolean(todayIso && insight && insight.dateIso === todayIso);
  const referenceLabel = selectedIsToday ? 'today' : insight ? insight.formatted : 'the selected date';
  const nextHeading = next
    ? next.includeToday
      ? `Next ${next.weekday.name} (on or after ${selectedIsToday ? 'today' : referenceLabel})`
      : `Next ${next.weekday.name} (after ${referenceLabel})`
    : `Next ${WEEKDAYS[targetWeekday].name}`;

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-900">Find the weekday of any date</p>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleToday}>
            Today
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleReset}>
            Reset
          </button>
        </div>
      </div>

      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Field label="Date" htmlFor="dw-date" hint="Pick the calendar date you want to look up. Weekdays are pure calendar facts.">
          <input
            id="dw-date"
            type="date"
            className="input tabular-nums"
            value={dateInput}
            onChange={(event) => setDateInput(event.target.value)}
            aria-invalid={failure ? true : undefined}
          />
        </Field>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs leading-relaxed text-slate-500">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">How weekdays are counted</p>
          <p className="mt-1">
            The calendar repeats every 400 years, so the weekday of any valid date is fixed. The weekday name, three-letter
            short form and ISO number (Monday = 1 … Sunday = 7) below all describe the date you picked, whatever time zone
            this device is in.
          </p>
        </div>
      </div>

      {failure ? <ErrorNote>{failure.error}</ErrorNote> : null}

      {!dateInput && !failure ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-5 text-center text-sm text-slate-500">
          Choose a date, or press Today, to see which day of the week it falls on.
        </p>
      ) : null}

      <p className="sr-only" role="status" aria-live="polite">
        {liveSummary}
      </p>

      {insight ? (
        <>
          <div className="mt-4 rounded-xl border border-brand-100 bg-brand-50/50 px-4 py-4 sm:px-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-700">Day of the week</p>
            <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
              <p className="min-w-0 break-words text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
                {insight.weekday.name}
              </p>
              <CopyButton text={`${insight.formatted} — ${insight.weekday.name}`} label="Copy weekday" />
            </div>
            <p className="mt-1.5 break-words text-sm text-slate-600">
              {insight.formatted} · {insight.dateIso}
              {daysFromToday !== null
                ? daysFromToday === 0
                  ? ' · that is today'
                  : daysFromToday > 0
                    ? ` · ${formatNumber(daysFromToday)} ${pluralDays(daysFromToday)} from today`
                    : ` · ${formatNumber(Math.abs(daysFromToday))} ${pluralDays(daysFromToday)} before today`
                : ''}
            </p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-3">
            <StatCard
              label="Weekday name"
              value={insight.weekday.name}
              hint="Full English name"
              className="ring-2 ring-brand-500/25"
            />
            <StatCard label="Short name" value={insight.weekday.short} hint="Three-letter abbreviation" />
            <StatCard
              label="Numeric day (1–7)"
              value={String(insight.weekday.isoNumber)}
              hint="ISO numbering: Monday = 1 … Sunday = 7"
            />
            <StatCard
              label="Days from today"
              value={relativeToToday(daysFromToday)}
              hint={
                daysFromToday === null
                  ? 'Compared with today’s date once the page loads'
                  : daysFromToday === 0
                    ? 'The selected date is today'
                    : daysFromToday > 0
                      ? 'The selected date is in the future'
                      : 'The selected date is in the past'
              }
            />
            <StatCard
              label="Day of year"
              value={formatNumber(insight.dayOfYear)}
              hint={`of ${insight.daysInYear} days in ${insight.dateIso.slice(0, 4)}`}
            />
            <StatCard
              label="ISO week"
              value={`${insight.isoYear}-W${String(insight.isoWeek).padStart(2, '0')}`}
              hint={`Q${insight.quarter} · ${insight.weekday.short}, ${insight.formattedShort.split(', ')[1]}`}
            />
          </div>

          <section aria-labelledby="dw-next-heading" className="mt-6 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <h3 id="dw-next-heading" className="text-base font-semibold text-slate-900">
              Next weekday finder
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              Choose a weekday to find its next occurrence counted from the date above. With the checkbox off the finder is
              strictly forward: if the date already falls on that weekday, the answer is seven days later. With it on, a
              matching date counts as zero days away.
            </p>

            <div className="mt-3 grid gap-4 sm:grid-cols-2 sm:items-end">
              <Field label="Weekday to find" htmlFor="dw-target">
                <select
                  id="dw-target"
                  className="select"
                  value={targetWeekday}
                  onChange={(event) => setTargetWeekday(Number(event.target.value))}
                >
                  {WEEKDAYS.map((day) => (
                    <option key={day.index} value={day.index}>
                      {day.name} ({day.short})
                    </option>
                  ))}
                </select>
              </Field>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3">
                <CheckboxField
                  label="Include the selected date if it matches"
                  checked={includeToday}
                  onChange={setIncludeToday}
                  hint="Off by default: the result is always 1–7 days after the selected date."
                />
              </div>
            </div>

            {nextFailure ? <ErrorNote>{nextFailure.error}</ErrorNote> : null}

            {next ? (
              <div className="mt-4 space-y-3">
                <div className="rounded-xl border border-brand-100 bg-brand-50/50 px-4 py-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-700">{nextHeading}</p>
                  <div className="mt-1 flex flex-wrap items-start justify-between gap-2">
                    <p className="min-w-0 break-words text-xl font-bold leading-tight text-slate-900 sm:text-2xl">
                      {next.formatted}
                    </p>
                    <CopyButton text={next.dateIso} label="Copy date" />
                  </div>
                  <p className="mt-1.5 text-sm text-slate-600">
                    {next.isToday
                      ? 'The selected date already falls on this weekday, so it is 0 days away.'
                      : next.daysAway === 1
                        ? 'That is 1 day after the selected date.'
                        : `That is ${formatNumber(next.daysAway)} days after the selected date.`}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <StatCard label="Next date (ISO)" value={next.dateIso} hint={next.formattedShort} />
                  <StatCard
                    label="Days away"
                    value={daysAwayLabel(next.daysAway)}
                    hint={next.includeToday ? 'Matching date counts as 0' : 'Strictly after the selected date'}
                  />
                  <StatCard
                    label="Day of year"
                    value={formatNumber(next.dayOfYear)}
                    hint={`${next.weekday.name}, ${next.dateIso.slice(0, 4)}`}
                    className="col-span-2 sm:col-span-1"
                  />
                </div>

                <OutputBox
                  label={`Next ${next.weekday.name} (ISO date)`}
                  value={next.dateIso}
                  placeholder="The next matching date will appear here."
                  copyLabel="Copy next date"
                  minHeight="min-h-[52px]"
                />
              </div>
            ) : (
              <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-3.5 py-4 text-center text-sm text-slate-500">
                Pick a valid date above to find the next {WEEKDAYS[targetWeekday].name}.
              </p>
            )}
          </section>
        </>
      ) : null}

      <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">
        Weekdays come from whole-day counts anchored to 1 January 1970, a Thursday, and are cross-checked against the
        Gregorian leap-year pattern, so dates such as 29 February are handled correctly. The days-from-today figure compares
        the selected date with this device&rsquo;s calendar date once the page has loaded. Every calculation runs locally
        in the tab and stays available without an internet connection after the page is cached.
      </p>
    </div>
  );
}
