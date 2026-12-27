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
import { formatNumber, isoDate } from '@/lib/utils';
import {
  getIsoWeekFromIso,
  getWeekDetails,
  getWeekRangeDetails,
  isoWeeksInYear,
} from '@/tools/date-time/week-number-calculator';

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function digitsOnly(raw: string, maxLength: number): string {
  return raw.replace(/[^\d]/g, '').slice(0, maxLength);
}

export default function WeekNumberCalculatorTool() {
  const [dateInput, setDateInput] = useState('');
  const [yearInput, setYearInput] = useState('');
  const [weekInput, setWeekInput] = useState('');

  // Default both panels to today after mount so the static HTML stays clock-independent.
  useEffect(() => {
    const today = isoDate();
    setDateInput((current) => current || today);
    try {
      const week = getIsoWeekFromIso(today);
      setYearInput((current) => current || String(week.year));
      setWeekInput((current) => current || String(week.week));
    } catch {
      setYearInput((current) => current || String(new Date().getFullYear()));
      setWeekInput((current) => current || '1');
    }
  }, []);

  const dateOutcome = useMemo(() => (dateInput ? getWeekDetails(dateInput) : null), [dateInput]);
  const dateDetails = dateOutcome?.ok ? dateOutcome : null;
  const dateFailure = dateOutcome && !dateOutcome.ok ? dateOutcome : null;

  const yearNumber = yearInput === '' ? Number.NaN : Number(yearInput);
  const weekNumber = weekInput === '' ? Number.NaN : Number(weekInput);
  const rangeOutcome = useMemo(() => {
    if (yearInput === '' || weekInput === '') return null;
    return getWeekRangeDetails(yearNumber, weekNumber);
  }, [yearInput, weekInput, yearNumber, weekNumber]);
  const rangeDetails = rangeOutcome?.ok ? rangeOutcome : null;
  const rangeFailure = rangeOutcome && !rangeOutcome.ok ? rangeOutcome : null;

  const weeksInTypedYear = useMemo(() => {
    if (!Number.isInteger(yearNumber) || yearNumber < 1 || yearNumber > 9999) return null;
    return isoWeeksInYear(yearNumber);
  }, [yearNumber]);

  useToolUsed('week-number-calculator', Boolean(dateDetails || rangeDetails));

  const liveSummary = useDebouncedValue(
    [
      dateDetails
        ? `${dateDetails.formatted} is in ISO week ${dateDetails.isoYear}-W${pad2(dateDetails.isoWeek)}, running ${dateDetails.startIso} to ${dateDetails.endIso}.`
        : '',
      rangeDetails ? `ISO week ${rangeDetails.year}-W${pad2(rangeDetails.week)} runs ${rangeDetails.formattedRange}.` : '',
    ]
      .filter(Boolean)
      .join(' '),
    600,
  );

  function handleToday() {
    const today = isoDate();
    setDateInput(today);
    try {
      const week = getIsoWeekFromIso(today);
      setYearInput(String(week.year));
      setWeekInput(String(week.week));
    } catch {
      /* the date picker value is always a valid ISO date, so this cannot happen in practice */
    }
  }

  function handleReset() {
    const today = isoDate();
    setDateInput(today);
    try {
      const week = getIsoWeekFromIso(today);
      setYearInput(String(week.year));
      setWeekInput(String(week.week));
    } catch {
      setYearInput(String(today.slice(0, 4)));
      setWeekInput('1');
    }
  }

  function openWeekInRange() {
    if (!dateDetails) return;
    setYearInput(String(dateDetails.isoYear));
    setWeekInput(String(dateDetails.isoWeek));
  }

  function openRangeInDate() {
    if (!rangeDetails) return;
    setDateInput(rangeDetails.startIso);
  }

  const weekCode = dateDetails ? `${dateDetails.isoYear}-W${pad2(dateDetails.isoWeek)}` : '';
  const rangeCode = rangeDetails ? `${rangeDetails.year}-W${pad2(rangeDetails.week)}` : '';

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <button type="button" className="btn btn-ghost btn-sm" onClick={handleReset}>
          Reset both to today
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
        {/* Direction A — date to ISO week */}
        <section aria-labelledby="wn-date-heading" className="min-w-0">
          <h3 id="wn-date-heading" className="text-base font-semibold text-slate-900">
            Date → ISO week
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
            Pick any calendar date to see its ISO week number, ISO week-year and the Monday-to-Sunday range it belongs to.
          </p>

          <Field
            label="Date"
            htmlFor="wn-date"
            hint="Read as a plain calendar date; no time zone is involved."
            className="mt-3"
          >
            <input
              id="wn-date"
              type="date"
              className="input tabular-nums"
              value={dateInput}
              onChange={(event) => setDateInput(event.target.value)}
              aria-invalid={dateFailure ? true : undefined}
            />
          </Field>

          {dateFailure ? <ErrorNote>{dateFailure.error}</ErrorNote> : null}

          {!dateInput && !dateFailure ? (
            <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-3.5 py-5 text-center text-sm text-slate-500">
              Choose a date, or press Today, to see its ISO week number.
            </p>
          ) : null}

          {dateDetails ? (
            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-brand-100 bg-brand-50/50 px-4 py-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-700">ISO week</p>
                <div className="mt-1 flex flex-wrap items-start justify-between gap-2">
                  <p className="break-words text-2xl font-bold leading-tight text-slate-900 sm:text-3xl">
                    Week {dateDetails.isoWeek} of {dateDetails.isoYear}
                  </p>
                  <CopyButton text={weekCode} label="Copy week code" />
                </div>
                <p className="mt-1.5 break-words text-sm text-slate-600">
                  {dateDetails.formatted} is a {dateDetails.weekday} in {weekCode}; the week runs {dateDetails.startIso} to{' '}
                  {dateDetails.endIso}.
                </p>
                <button type="button" className="btn btn-secondary btn-sm mt-2.5" onClick={openWeekInRange}>
                  Show this week’s dates →
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <StatCard
                  label="ISO week code"
                  value={weekCode}
                  hint={`Week ${dateDetails.isoWeek} of ${dateDetails.weeksInYear}`}
                  className="ring-2 ring-brand-500/25"
                />
                <StatCard label="Weekday" value={dateDetails.weekday} hint={dateDetails.formattedShort} />
                <StatCard
                  label="Day of year"
                  value={formatNumber(dateDetails.dayOfYear)}
                  hint={`of ${dateDetails.daysInYear} days in ${dateDetails.dateIso.slice(0, 4)}`}
                />
                <StatCard label="Quarter" value={`Q${dateDetails.quarter}`} hint={`of calendar year ${dateDetails.dateIso.slice(0, 4)}`} />
                <StatCard
                  label="Weeks remaining"
                  value={formatNumber(dateDetails.weeksRemaining)}
                  hint={`ISO weeks after this one in ${dateDetails.isoYear} (${dateDetails.weeksInYear} in total)`}
                  className="col-span-2"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Monday – Sunday range</p>
                <p className="mt-1 break-words text-sm font-semibold text-slate-900">
                  {dateDetails.startIso} <span className="font-normal text-slate-500">to</span> {dateDetails.endIso}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                  Week 1 of {dateDetails.isoYear} is the week containing 4 January {dateDetails.isoYear}; every later week
                  starts on the following Monday.
                </p>
              </div>

              <OutputBox
                label="ISO week code"
                value={weekCode}
                placeholder="Week code will appear here."
                copyLabel="Copy ISO week code"
                minHeight="min-h-[52px]"
              />
            </div>
          ) : null}
        </section>

        {/* Direction B — ISO week to date range */}
        <section
          aria-labelledby="wn-week-heading"
          className="min-w-0 border-t border-slate-100 pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0"
        >
          <h3 id="wn-week-heading" className="text-base font-semibold text-slate-900">
            ISO week → date range
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
            Enter an ISO year and week number to get the Monday and Sunday of that week. The week is checked against the
            year, so week 53 is rejected in a 52-week year.
          </p>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <Field label="ISO year" htmlFor="wn-year" hint="The week-year, which can differ from the calendar year.">
              <input
                id="wn-year"
                type="number"
                inputMode="numeric"
                min={1}
                max={9999}
                step={1}
                className="input tabular-nums"
                value={yearInput}
                onChange={(event) => setYearInput(digitsOnly(event.target.value, 4))}
                aria-invalid={rangeFailure ? true : undefined}
              />
            </Field>
            <Field
              label="Week number"
              htmlFor="wn-week"
              hint={
                weeksInTypedYear
                  ? `${weeksInTypedYear} weeks in ${yearNumber}: enter 1–${weeksInTypedYear}.`
                  : 'Enter a whole number from 1 to 53.'
              }
            >
              <input
                id="wn-week"
                type="number"
                inputMode="numeric"
                min={1}
                max={weeksInTypedYear ?? 53}
                step={1}
                className="input tabular-nums"
                value={weekInput}
                onChange={(event) => setWeekInput(digitsOnly(event.target.value, 2))}
                aria-invalid={rangeFailure ? true : undefined}
              />
            </Field>
          </div>

          {rangeFailure ? <ErrorNote>{rangeFailure.error}</ErrorNote> : null}

          {!rangeOutcome && !rangeFailure ? (
            <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-3.5 py-5 text-center text-sm text-slate-500">
              {yearInput === '' && weekInput === ''
                ? 'Enter an ISO year and week number to see the Monday-to-Sunday range.'
                : yearInput === ''
                  ? 'Enter an ISO year to complete the week range.'
                  : 'Enter a week number to complete the week range.'}
            </p>
          ) : null}

          {rangeDetails ? (
            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-brand-100 bg-brand-50/50 px-4 py-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-700">
                  ISO week {rangeDetails.year}-W{pad2(rangeDetails.week)}
                </p>
                <div className="mt-1 flex flex-wrap items-start justify-between gap-2">
                  <p className="break-words text-xl font-bold leading-tight text-slate-900 sm:text-2xl">
                    {rangeDetails.formattedRange}
                  </p>
                  <CopyButton text={`${rangeDetails.startIso} to ${rangeDetails.endIso}`} label="Copy date range" />
                </div>
                <p className="mt-1.5 break-words text-sm text-slate-600">
                  Monday {rangeDetails.startIso} to Sunday {rangeDetails.endIso}
                  {rangeDetails.startYear !== rangeDetails.endYear
                    ? ` — this week crosses from ${rangeDetails.startYear} into ${rangeDetails.endYear}.`
                    : '.'}
                </p>
                <button type="button" className="btn btn-secondary btn-sm mt-2.5" onClick={openRangeInDate}>
                  Use Monday in date → week
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <StatCard
                  label="Monday"
                  value={rangeDetails.startIso}
                  hint={`First day of week ${rangeDetails.week}`}
                  className="ring-2 ring-brand-500/25"
                />
                <StatCard label="Sunday" value={rangeDetails.endIso} hint={`Last day of week ${rangeDetails.week}`} />
                <StatCard
                  label="ISO week code"
                  value={rangeCode}
                  hint={`${rangeDetails.weeksInYear} ISO weeks in ${rangeDetails.year}`}
                />
                <StatCard
                  label="Weeks in ISO year"
                  value={String(rangeDetails.weeksInYear)}
                  hint={rangeDetails.weeksInYear === 53 ? 'Long year: week 53 exists' : '52-week year: week 53 does not exist'}
                />
              </div>

              <OutputBox
                label="Week dates (ISO)"
                value={`${rangeDetails.startIso} to ${rangeDetails.endIso}`}
                placeholder="Monday and Sunday dates will appear here."
                copyLabel="Copy week dates"
                minHeight="min-h-[52px]"
              />
            </div>
          ) : null}
        </section>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {liveSummary}
      </p>

      <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">
        ISO 8601 weeks start on Monday, and week 1 is the week containing the first Thursday of the year — the same week
        that always contains 4 January. Dates near New Year therefore belong to the adjacent ISO week-year: 1 January 2021
        falls in 2020-W53, while 29 December 2025 already sits in 2026-W01. Years have 52 or 53 weeks, and the week-to-date
        panel checks that before calculating. All date arithmetic is integer UTC day counting inside your browser, so the
        answers are identical in every time zone and need no network connection.
      </p>
    </div>
  );
}
