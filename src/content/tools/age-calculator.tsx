'use client';

import { useEffect, useMemo, useState } from 'react';
import { ErrorNote, Field, StatCard, useDebouncedValue, useToolUsed } from '@/components/tool-ui';
import { formatDisplayDate, formatNumber, isoDate } from '@/lib/utils';
import { calculateAge } from '@/tools/calculators/age-calculator';

const SAMPLE_DOB = '1995-08-15';

export default function AgeCalculatorTool() {
  const [dob, setDob] = useState('');
  const [asOf, setAsOf] = useState('');

  // Today's date is filled in after mount so the exported HTML and the first
  // client render match even when the page was statically built on another day.
  useEffect(() => {
    setAsOf((current) => current || isoDate());
  }, []);

  const result = useMemo(
    () => (dob.trim() !== '' && asOf !== '' ? calculateAge(dob, asOf) : null),
    [dob, asOf],
  );
  const age = result?.ok ? result : null;
  const failure = result && !result.ok ? result : null;
  useToolUsed('age-calculator', Boolean(age));

  const nextBirthday = age?.nextBirthday ?? null;
  const liveSummary = useDebouncedValue(
    age
      ? `Age on ${formatDisplayDate(asOf)}: ${age.years} years, ${age.months} months and ${age.days} days. Total days ${age.totalDays}. Born on a ${age.bornWeekday}. ${
          nextBirthday
            ? `Next birthday in ${nextBirthday.days} days, on ${nextBirthday.weekday}, ${formatDisplayDate(nextBirthday.date)}.`
            : 'Today is your birthday.'
        }`
      : '',
    600,
  );

  function loadSample() {
    setDob(SAMPLE_DOB);
    setAsOf(isoDate());
  }

  function useToday() {
    setAsOf(isoDate());
  }

  function resetAll() {
    setDob('');
    setAsOf(isoDate());
  }

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-900">Dates</p>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className="btn btn-ghost btn-sm" onClick={loadSample}>
            Load sample
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={useToday}>
            Use today
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={resetAll}>
            Reset
          </button>
        </div>
      </div>

      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Field label="Date of birth" htmlFor="age-dob" hint="Type it in or use the calendar picker. It cannot be after the “age as on” date.">
          <input
            id="age-dob"
            type="date"
            className="input tabular-nums"
            value={dob}
            max={asOf || undefined}
            onChange={(event) => setDob(event.target.value)}
            aria-invalid={failure ? true : undefined}
          />
        </Field>

        <Field label="Age as on" htmlFor="age-as-on" hint="Defaults to today. Pick any cut-off date — past or future — to check eligibility.">
          <input
            id="age-as-on"
            type="date"
            className="input tabular-nums"
            value={asOf}
            onChange={(event) => setAsOf(event.target.value)}
            aria-invalid={failure ? true : undefined}
          />
        </Field>
      </div>

      {failure ? <ErrorNote className="mt-3">{failure.error}</ErrorNote> : null}

      <p className="sr-only" role="status" aria-live="polite">
        {liveSummary}
      </p>

      <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Age as on {asOf ? formatDisplayDate(asOf) : '—'}
        </p>
        <p className="mt-1 text-2xl font-bold leading-tight text-slate-900 sm:text-3xl">
          {age ? `${formatNumber(age.years)} years, ${age.months} months, ${age.days} days` : '—'}
        </p>
        {!age ? (
          <p className="mt-1.5 text-sm text-slate-500">
            {asOf === ''
              ? 'Choose an “age as on” date to see the age.'
              : dob.trim() === ''
                ? 'Enter your date of birth to see your exact age in years, months and days.'
                : 'Choose a date of birth on or before the “age as on” date to see the result.'}
          </p>
        ) : null}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total months" value={age ? formatNumber(age.totalMonths) : '—'} hint={age ? 'Completed calendar months' : undefined} />
        <StatCard label="Total weeks" value={age ? formatNumber(age.totalWeeks) : '—'} hint={age ? 'Whole weeks lived' : undefined} />
        <StatCard label="Total days" value={age ? formatNumber(age.totalDays) : '—'} hint={age ? 'Every day counted' : undefined} />
        <StatCard
          label="Total hours"
          value={age ? formatNumber(age.totalHours) : '—'}
          hint={age ? 'Approx. — total days × 24' : undefined}
        />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <StatCard
          label="Day you were born"
          value={age ? age.bornWeekday : '—'}
          hint={age ? formatDisplayDate(dob) : undefined}
        />
        <StatCard
          label="Next birthday"
          value={
            age
              ? nextBirthday
                ? `${formatNumber(nextBirthday.days)} ${nextBirthday.days === 1 ? 'day' : 'days'}`
                : 'Today!'
              : '—'
          }
          hint={
            age
              ? nextBirthday
                ? `${nextBirthday.weekday}, ${formatDisplayDate(nextBirthday.date)}`
                : 'Happy birthday — today is your birthday.'
              : undefined
          }
        />
      </div>

      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Method: age counts whole calendar months from your date of birth, with leftover days measured from that anchor.
        When a month has fewer days than your birth date, it completes on its last day (31 January + 1 month = 28 or 29
        February). A 29 February birthday is observed on 28 February in non-leap years. Dates are compared as UTC
        midnights, so time zones and daylight saving never add or drop a day. Total hours = total days × 24.
      </p>
    </div>
  );
}
