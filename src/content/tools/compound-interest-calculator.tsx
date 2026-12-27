'use client';

import { useMemo, useState } from 'react';
import {
  CheckboxField,
  ErrorNote,
  Field,
  StatCard,
  useDebouncedValue,
  useReset,
  useToolUsed,
} from '@/components/tool-ui';
import { formatINR, formatNumber, toNumber } from '@/lib/utils';
import {
  COMPOUNDING_OPTIONS,
  calculateCompoundInterest,
  frequencyLabel,
  type CompoundInterestResult,
  type CompoundingFrequency,
} from '@/tools/calculators/compound-interest-calculator';

const INITIAL_INPUTS = { principal: '100000', rate: '8', years: '10', contribution: '0' };

interface Evaluation {
  status: 'empty' | 'error' | 'ok';
  result?: CompoundInterestResult;
  error?: string;
}

function formatYearLabel(year: number): string {
  return Number.isInteger(year) ? `Year ${year}` : `Up to ${formatNumber(year, 2)} yrs`;
}

export default function CompoundInterestCalculatorTool() {
  const [inputs, setInputs, resetInputs] = useReset(INITIAL_INPUTS);
  const [frequency, setFrequency] = useState<CompoundingFrequency>(1);
  const [showSchedule, setShowSchedule] = useState(true);

  const evaluation = useMemo<Evaluation>(() => {
    if (inputs.principal.trim() === '' || inputs.rate.trim() === '' || inputs.years.trim() === '') {
      return { status: 'empty' };
    }
    const principal = toNumber(inputs.principal);
    const annualRate = toNumber(inputs.rate);
    const years = toNumber(inputs.years);
    const monthlyContribution = inputs.contribution.trim() === '' ? 0 : toNumber(inputs.contribution);

    if (![principal, annualRate, years, monthlyContribution].every(Number.isFinite)) {
      return { status: 'error', error: 'Enter valid numbers for principal, rate, time period and monthly contribution.' };
    }
    if (principal < 0) return { status: 'error', error: 'Principal amount cannot be negative.' };
    if (annualRate < 0) return { status: 'error', error: 'Annual interest rate cannot be negative.' };
    if (years <= 0) return { status: 'error', error: 'Time period must be greater than 0 years.' };
    if (monthlyContribution < 0) return { status: 'error', error: 'Monthly contribution cannot be negative.' };

    const result = calculateCompoundInterest({ principal, annualRate, years, frequency, monthlyContribution });
    if (!Number.isFinite(result.maturity)) {
      return { status: 'error', error: 'These inputs give a value too large to display. Try a shorter period or a lower rate.' };
    }
    return { status: 'ok', result };
  }, [inputs, frequency]);

  const result = evaluation.status === 'ok' ? evaluation.result : undefined;
  const hasResult = Boolean(result);
  useToolUsed('compound-interest-calculator', hasResult);

  const annualRate = toNumber(inputs.rate);
  const years = toNumber(inputs.years);
  const contributed = result ? result.totalInvested - toNumber(inputs.principal) : 0;

  const liveSummary = useDebouncedValue(
    result
      ? `Maturity value ${formatINR(result.maturity)}. Total interest ${formatINR(result.totalInterest)}. Total invested ${formatINR(result.totalInvested)}. Effective annual yield ${formatNumber(result.effectiveAnnualYield, 2)} percent.`
      : '',
    600,
  );

  function resetAll() {
    resetInputs();
    setFrequency(1);
    setShowSchedule(true);
  }

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-900">Investment details</p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={resetAll}>
          Reset to defaults
        </button>
      </div>

      <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Principal amount (₹)" htmlFor="ci-principal" hint="One-time lump sum invested at the start.">
          <input
            id="ci-principal"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            className="input tabular-nums"
            value={inputs.principal}
            onChange={(event) => setInputs({ ...inputs, principal: event.target.value })}
            aria-invalid={evaluation.status === 'error' ? true : undefined}
          />
        </Field>

        <Field label="Annual interest rate (%)" htmlFor="ci-rate" hint="Nominal rate per year — enter 8 for 8%.">
          <input
            id="ci-rate"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            className="input tabular-nums"
            value={inputs.rate}
            onChange={(event) => setInputs({ ...inputs, rate: event.target.value })}
            aria-invalid={evaluation.status === 'error' ? true : undefined}
          />
        </Field>

        <Field label="Time period (years)" htmlFor="ci-years" hint="Decimals are welcome: 2.5 means 30 months.">
          <input
            id="ci-years"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            className="input tabular-nums"
            value={inputs.years}
            onChange={(event) => setInputs({ ...inputs, years: event.target.value })}
            aria-invalid={evaluation.status === 'error' ? true : undefined}
          />
        </Field>

        <Field label="Compounding frequency" htmlFor="ci-frequency" hint="How often interest is added to the balance each year.">
          <select
            id="ci-frequency"
            className="select"
            value={frequency}
            onChange={(event) => setFrequency(Number(event.target.value) as CompoundingFrequency)}
          >
            {COMPOUNDING_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="Monthly contribution (₹)"
          htmlFor="ci-contribution"
          optional
          hint="Added at the end of each month and starts earning the next month."
        >
          <input
            id="ci-contribution"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            placeholder="0"
            className="input tabular-nums"
            value={inputs.contribution}
            onChange={(event) => setInputs({ ...inputs, contribution: event.target.value })}
          />
        </Field>
      </div>

      {evaluation.status === 'error' && evaluation.error ? <ErrorNote>{evaluation.error}</ErrorNote> : null}

      {evaluation.status === 'empty' ? (
        <p className="mt-4 text-sm text-slate-500">
          Enter a principal amount, annual rate and time period to see the projection.
        </p>
      ) : null}

      <p className="sr-only" role="status" aria-live="polite">
        {liveSummary}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Maturity value"
          value={result ? formatINR(result.maturity, 2) : '—'}
          hint={result ? `After ${formatNumber(years, 2)} years` : undefined}
        />
        <StatCard
          label="Total interest earned"
          value={result ? formatINR(result.totalInterest, 2) : '—'}
          hint={
            result && result.totalInvested > 0
              ? `${formatNumber((result.totalInterest / result.totalInvested) * 100, 1)}% of invested`
              : result
                ? 'Nothing invested yet'
                : undefined
          }
        />
        <StatCard
          label="Total invested"
          value={result ? formatINR(result.totalInvested, 2) : '—'}
          hint={result ? `Principal + ${formatINR(contributed)} contributed` : undefined}
        />
        <StatCard
          label="Effective annual yield"
          value={result ? `${formatNumber(result.effectiveAnnualYield, 2)}%` : '—'}
          hint={result ? `Nominal ${formatNumber(annualRate, 2)}%, compounded ${frequencyLabel(frequency).toLowerCase()}` : undefined}
        />
      </div>

      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Formula: lump sum A = P(1 + r/n)<sup>nt</sup>. With contributions, the balance is stepped month by month at the
        equivalent monthly rate m = (1 + r/(100n))<sup>n/12</sup> − 1, and each contribution is added at month end so it
        earns from the next month. Effective annual yield = (1 + r/(100n))<sup>n</sup> − 1. Projections are nominal —
        before tax and inflation — and assume the rate stays fixed for the whole period.
      </p>

      <div className="mt-4 border-t border-slate-100 pt-4">
        <CheckboxField
          label="Show year-by-year growth table"
          checked={showSchedule}
          onChange={setShowSchedule}
          hint="Interest is cumulative: balance at each year end minus everything invested so far."
        />
      </div>

      {showSchedule && result && result.schedule.length > 0 ? (
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
          <table className="min-w-full text-sm tabular-nums">
            <caption className="sr-only">Year-by-year balance and cumulative interest</caption>
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="whitespace-nowrap px-4 py-2.5 font-semibold">Period</th>
                <th scope="col" className="whitespace-nowrap px-4 py-2.5 text-right font-semibold">Balance</th>
                <th scope="col" className="whitespace-nowrap px-4 py-2.5 text-right font-semibold">Interest earned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.schedule.map((row) => (
                <tr key={row.year}>
                  <th scope="row" className="whitespace-nowrap px-4 py-2 text-left font-medium text-slate-700">
                    {formatYearLabel(row.year)}
                  </th>
                  <td className="whitespace-nowrap px-4 py-2 text-right text-slate-900">{formatINR(row.balance, 2)}</td>
                  <td className="whitespace-nowrap px-4 py-2 text-right text-slate-700">{formatINR(row.interest, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
