'use client';

import { useMemo } from 'react';
import {
  CopyButton,
  ErrorNote,
  Field,
  SegmentedControl,
  StatCard,
  useDebouncedValue,
  useReset,
  useToolUsed,
} from '@/components/tool-ui';
import { formatINR, formatNumber, toNumber } from '@/lib/utils';
import {
  calculateSimpleInterest,
  validateSimpleInterestInputs,
} from '@/tools/calculators/simple-interest-calculator';

type TimeUnit = 'years' | 'months';

interface SimpleInterestForm {
  principal: string;
  rate: string;
  time: string;
  unit: TimeUnit;
}

const DEFAULTS: SimpleInterestForm = { principal: '100000', rate: '8', time: '3', unit: 'years' };

const UNIT_OPTIONS: Array<{ value: TimeUnit; label: string }> = [
  { value: 'years', label: 'Years' },
  { value: 'months', label: 'Months' },
];

export default function SimpleInterestCalculatorTool() {
  const [form, setForm, resetForm] = useReset<SimpleInterestForm>(DEFAULTS);
  const { principal: principalInput, rate: rateInput, time: timeInput, unit } = form;

  const ready = principalInput.trim() !== '' && rateInput.trim() !== '' && timeInput.trim() !== '';

  const principal = toNumber(principalInput);
  const rate = toNumber(rateInput);
  const time = toNumber(timeInput);
  const years = unit === 'years' ? time : time / 12;

  const error = ready ? validateSimpleInterestInputs({ principal, annualRate: rate, years }) : null;
  const result = useMemo(
    () => (ready && error === null ? calculateSimpleInterest({ principal, annualRate: rate, years }) : null),
    [ready, error, principal, rate, years],
  );

  useToolUsed('simple-interest-calculator', Boolean(result));

  const liveSummary = useDebouncedValue(
    result
      ? `Simple interest ${formatINR(result.interest, 2)}. Total amount ${formatINR(result.total, 2)}. Interest per year ${formatINR(result.perYear, 2)}.`
      : '',
    600,
  );

  const working = useMemo(() => {
    if (!result) return '';
    const period =
      unit === 'months'
        ? `${formatNumber(time, 4)} months = ${formatNumber(years, 4)} years; `
        : '';
    return `${period}SI = P × R × T ÷ 100 = ${formatINR(principal, 2)} × ${formatNumber(rate, 4)} × ${formatNumber(
      years,
      4,
    )} ÷ 100 = ${formatINR(result.interest, 2)}. Total = ${formatINR(principal, 2)} + ${formatINR(
      result.interest,
      2,
    )} = ${formatINR(result.total, 2)}. Interest per year = ${formatINR(principal, 2)} × ${formatNumber(
      rate,
      4,
    )} ÷ 100 = ${formatINR(result.perYear, 2)}.`;
  }, [result, unit, time, years, principal, rate]);

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="label">Time period unit</span>
          <SegmentedControl
            ariaLabel="Time period unit"
            options={UNIT_OPTIONS}
            value={unit}
            onChange={(next) => setForm({ ...form, unit: next })}
          />
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={resetForm}>
          Reset
        </button>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Field label="Principal (₹)" htmlFor="si-principal" hint="The lump sum deposited or borrowed.">
          <input
            id="si-principal"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={principalInput}
            onChange={(event) => setForm({ ...form, principal: event.target.value })}
            placeholder="100000"
            aria-describedby="si-principal-hint"
            aria-invalid={error ? true : undefined}
            className="input tabular-nums"
          />
        </Field>
        <Field label="Annual interest rate (%)" htmlFor="si-rate" hint="Per year, so 8 means 8% per annum.">
          <input
            id="si-rate"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            value={rateInput}
            onChange={(event) => setForm({ ...form, rate: event.target.value })}
            placeholder="8"
            aria-describedby="si-rate-hint"
            aria-invalid={error ? true : undefined}
            className="input tabular-nums"
          />
        </Field>
        <Field
          label={`Time period (${unit === 'years' ? 'years' : 'months'})`}
          htmlFor="si-time"
          hint={
            unit === 'years'
              ? 'Decimals are fine — 1.5 years is 18 months.'
              : 'Months are divided by 12 — 18 months is 1.5 years.'
          }
        >
          <input
            id="si-time"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            value={timeInput}
            onChange={(event) => setForm({ ...form, time: event.target.value })}
            placeholder="3"
            aria-describedby="si-time-hint"
            aria-invalid={error ? true : undefined}
            className="input tabular-nums"
          />
        </Field>
      </div>

      {error ? (
        <ErrorNote>{error}</ErrorNote>
      ) : !ready ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-500">
          Enter the principal, annual rate and time period to see the interest and total amount.
        </p>
      ) : null}

      <p className="sr-only" role="status" aria-live="polite">
        {liveSummary}
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Simple interest"
          value={result ? formatINR(result.interest, 2) : '—'}
          hint={
            result
              ? `over ${formatNumber(years, 4)} ${years === 1 ? 'year' : 'years'}`
              : 'interest earned or paid'
          }
          className="ring-2 ring-brand-500/25"
        />
        <StatCard
          label="Total amount"
          value={result ? formatINR(result.total, 2) : '—'}
          hint="principal plus interest"
        />
        <StatCard
          label="Interest per year"
          value={result ? formatINR(result.perYear, 2) : '—'}
          hint="fixed amount added each year"
        />
      </div>

      {result ? (
        <div className="mt-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="min-w-0 text-sm leading-relaxed text-slate-700">
              <span className="font-semibold text-slate-900">Working: </span>
              <span className="tabular-nums">{working}</span>
            </p>
            <CopyButton text={working} label="Copy working" />
          </div>
        </div>
      ) : null}

      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Method: simple interest is charged only on the original principal, so every year adds the same amount.
        Months are converted to years by dividing by 12 before applying SI = P × R × T ÷ 100. Rupee results are
        rounded to the nearest paisa; banks and deposits that compound interest will grow faster than this figure.
      </p>
    </div>
  );
}
