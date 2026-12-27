'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CopyButton,
  ErrorNote,
  Field,
  OutputBox,
  SegmentedControl,
  StatCard,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { formatNumber, isoDate } from '@/lib/utils';
import { calculateDateShift, type DateShiftSuccess } from '@/tools/date-time/date-calculator';

type Direction = 'add' | 'subtract';

const MAX_PART = 999_999;

/** Normalise what was typed into a whole, non-negative magnitude: signs are dropped and decimals truncated. */
function toMagnitude(raw: string): string {
  if (raw.trim() === '') return '';
  const value = Number(raw);
  if (!Number.isFinite(value)) return '';
  return String(Math.min(MAX_PART, Math.abs(Math.trunc(value))));
}

function partValue(raw: string): number {
  if (raw === '') return 0;
  const value = Number(raw);
  return Number.isFinite(value) ? value : 0;
}

function signed(value: number): string {
  if (value > 0) return `+${formatNumber(value)}`;
  if (value < 0) return `\u2212${formatNumber(Math.abs(value))}`;
  return '0';
}

function describeShift(result: DateShiftSuccess): string {
  const parts: string[] = [];
  const push = (count: number, singular: string) => {
    if (count !== 0) parts.push(`${formatNumber(count)} ${singular}${count === 1 ? '' : 's'}`);
  };
  push(result.shift.years, 'year');
  push(result.shift.months, 'month');
  push(result.shift.weeks, 'week');
  push(result.shift.days, 'day');
  if (parts.length === 0) return 'no change';
  return `${result.direction === 1 ? 'plus' : 'minus'} ${parts.join(', ')}`;
}

export default function DateCalculatorTool() {
  const [start, setStart] = useState('');
  const [years, setYears] = useState('');
  const [months, setMonths] = useState('');
  const [weeks, setWeeks] = useState('');
  const [days, setDays] = useState('');
  const [direction, setDirection] = useState<Direction>('add');

  // Fill "today" after mount so the exported HTML and first client render agree.
  useEffect(() => {
    setStart((current) => current || isoDate());
  }, []);

  const outcome = useMemo(() => {
    if (!start) return null;
    return calculateDateShift(
      start,
      {
        years: partValue(years),
        months: partValue(months),
        weeks: partValue(weeks),
        days: partValue(days),
      },
      direction === 'add' ? 1 : -1,
    );
  }, [start, years, months, weeks, days, direction]);

  const result = outcome?.ok ? outcome : null;
  const failure = outcome && !outcome.ok ? outcome : null;
  useToolUsed('date-calculator', Boolean(result));

  const liveSummary = useDebouncedValue(
    result
      ? `${result.formatted}. ${describeShift(result)}, a shift of ${signed(result.totalDays)} ${
          Math.abs(result.totalDays) === 1 ? 'day' : 'days'
        } from ${result.startIso}. Day ${result.dayOfYear} of ${result.daysInYear}.`
      : '',
    600,
  );

  function handleUseToday() {
    const today = isoDate();
    setStart(today);
  }

  function handleReset() {
    setStart(isoDate());
    setYears('');
    setMonths('');
    setWeeks('');
    setDays('');
    setDirection('add');
  }

  const directionWord = direction === 'add' ? 'added to' : 'subtracted from';

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-900">Starting date and shift</p>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleUseToday}>
            Use today
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleReset}>
            Reset
          </button>
        </div>
      </div>

      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Field label="Start date" htmlFor="dc-start" hint="Pick the date you want to move forwards or backwards from.">
          <input
            id="dc-start"
            type="date"
            className="input tabular-nums"
            value={start}
            onChange={(event) => setStart(event.target.value)}
            aria-invalid={failure ? true : undefined}
          />
        </Field>
        <div>
          <span className="label" id="dc-direction-label">
            Operation
          </span>
          <SegmentedControl
            ariaLabel="Add or subtract the shift"
            value={direction}
            onChange={setDirection}
            options={[
              { value: 'add', label: '+ Add' },
              { value: 'subtract', label: '− Subtract' },
            ]}
          />
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Sets the sign for all four boxes below: the four shift values are added when <strong>+ Add</strong> is active and
            subtracted when <strong>− Subtract</strong> is active.
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Field label="Years" htmlFor="dc-years">
          <input
            id="dc-years"
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_PART}
            step={1}
            placeholder="0"
            className="input tabular-nums"
            value={years}
            onChange={(event) => setYears(toMagnitude(event.target.value))}
          />
        </Field>
        <Field label="Months" htmlFor="dc-months">
          <input
            id="dc-months"
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_PART}
            step={1}
            placeholder="0"
            className="input tabular-nums"
            value={months}
            onChange={(event) => setMonths(toMagnitude(event.target.value))}
          />
        </Field>
        <Field label="Weeks" htmlFor="dc-weeks">
          <input
            id="dc-weeks"
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_PART}
            step={1}
            placeholder="0"
            className="input tabular-nums"
            value={weeks}
            onChange={(event) => setWeeks(toMagnitude(event.target.value))}
          />
        </Field>
        <Field label="Days" htmlFor="dc-days">
          <input
            id="dc-days"
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_PART}
            step={1}
            placeholder="0"
            className="input tabular-nums"
            value={days}
            onChange={(event) => setDays(toMagnitude(event.target.value))}
          />
        </Field>
      </div>

      <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
        Enter whole numbers only; leave a box empty for zero. Any minus sign typed into a box is ignored, because the
        operation control above decides the direction. Years and months are applied first and the day is clamped to the
        target month&rsquo;s last day (31 January + 1 month = 28 or 29 February); weeks and days are then added as exact
        calendar days.
      </p>

      {failure ? <ErrorNote>{failure.error}</ErrorNote> : null}

      {!start && !failure ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-5 text-center text-sm text-slate-500">
          Choose a start date, or press Use today, to see the shifted date.
        </p>
      ) : null}

      <p className="sr-only" role="status" aria-live="polite">
        {liveSummary}
      </p>

      <div className="mt-5 rounded-xl border border-brand-100 bg-brand-50/50 px-4 py-4 sm:px-5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-700">Resulting date</p>
        <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
          <p className="min-w-0 break-words text-2xl font-bold leading-tight text-slate-900 sm:text-3xl">
            {result ? result.formatted : '—'}
          </p>
          {result ? <CopyButton text={result.formatted} label="Copy date" /> : null}
        </div>
        {result ? (
          <p className="mt-1.5 break-words text-sm text-slate-600">
            {result.startIso}, with {describeShift(result)} → {result.resultIso}
          </p>
        ) : (
          <p className="mt-1.5 text-sm text-slate-500">
            The resulting date appears here with its weekday in full, for example “Thursday, 15 January 2026”.
          </p>
        )}
        {!result && !failure && start ? (
          <p className="mt-1 text-xs text-slate-500">Enter a shift above to move the start date.</p>
        ) : null}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="ISO date"
          value={result ? result.resultIso : '—'}
          hint={result ? result.formattedShort : 'YYYY-MM-DD'}
        />
        <StatCard
          label="Day of week"
          value={result ? result.weekday : '—'}
          hint={result ? `Q${result.quarter} of ${result.resultIso.slice(0, 4)}` : 'weekday of the result'}
        />
        <StatCard
          label="Day of year"
          value={result ? formatNumber(result.dayOfYear) : '—'}
          hint={result ? `of ${result.daysInYear} days in ${result.resultIso.slice(0, 4)}` : 'day number in its year'}
        />
        <StatCard
          label="Total days shifted"
          value={result ? signed(result.totalDays) : '—'}
          hint={result ? `${result.startIso} → ${result.resultIso}` : 'signed days from start to result'}
          className="ring-2 ring-brand-500/25"
        />
      </div>

      <div className="mt-3">
        <OutputBox
          label="ISO date (YYYY-MM-DD)"
          value={result ? result.resultIso : ''}
          placeholder="The resulting ISO date will appear here."
          copyLabel="Copy ISO date"
          minHeight="min-h-[52px]"
        />
      </div>

      {result ? (
        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          {result.formatted} falls in Q{result.quarter} of {result.resultIso.slice(0, 4)}, which is{' '}
          {result.isLeapYear ? 'a leap year' : 'not a leap year'}. The shift is {directionWord} the start date; calendar
          arithmetic runs on UTC whole days, so time zones and daylight saving never change the answer.
        </p>
      ) : (
        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          Calendar arithmetic runs on UTC whole days, so time zones and daylight saving never change the answer. Total days
          shifted is the signed number of calendar days between the start date and the result, after month clamping.
        </p>
      )}
    </div>
  );
}
