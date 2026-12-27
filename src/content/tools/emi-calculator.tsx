'use client';

import { useMemo, useState } from 'react';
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
  buildAmortisationSchedule,
  calculateEmi,
  emiInputError,
  type EmiInput,
  type EmiResult,
} from '@/tools/calculators/emi-calculator';

type TenureUnit = 'years' | 'months';

interface EmiForm {
  principal: string;
  rate: string;
  tenure: string;
}

const DEFAULTS: EmiForm = { principal: '1000000', rate: '8.5', tenure: '5' };

const UNIT_OPTIONS: Array<{ value: TenureUnit; label: string }> = [
  { value: 'years', label: 'Years' },
  { value: 'months', label: 'Months' },
];

function buildWorking(result: EmiResult, input: EmiInput): string {
  if (input.annualRate === 0) {
    return `At 0% interest, EMI = principal ÷ months = ${formatINR(input.principal, 2)} ÷ ${formatNumber(input.months)} = ${formatINR(result.emi, 2)} per month, with no interest charged.`;
  }
  const r = input.annualRate / 12 / 100;
  const rText = String(Number(r.toPrecision(4)));
  return `EMI = P × r × (1 + r)^n ÷ ((1 + r)^n − 1), with P = ${formatINR(input.principal, 2)}, r = ${formatNumber(input.annualRate, 2)}% ÷ 12 ÷ 100 = ${rText}, n = ${formatNumber(input.months)} months.`;
}

export default function EmiCalculatorTool() {
  const [form, setForm, resetForm] = useReset<EmiForm>(DEFAULTS);
  const [unit, setUnit] = useState<TenureUnit>('years');
  const { principal: principalInput, rate: rateInput, tenure: tenureInput } = form;

  const ready = principalInput.trim() !== '' && rateInput.trim() !== '' && tenureInput.trim() !== '';
  const principal = toNumber(principalInput);
  const annualRate = toNumber(rateInput);
  const tenureValue = toNumber(tenureInput);
  const months = unit === 'years' ? Math.round(tenureValue * 12) : tenureValue;

  const input: EmiInput = useMemo(() => ({ principal, annualRate, months }), [principal, annualRate, months]);
  const error = ready ? emiInputError(principal, annualRate, months) : null;
  const result = useMemo(() => (ready && error === null ? calculateEmi(input) : null), [ready, error, input]);
  const schedule = useMemo(() => (result ? buildAmortisationSchedule(input) : []), [result, input]);

  useToolUsed('emi-calculator', Boolean(result));
  const liveMessage = useDebouncedValue(
    result
      ? `Monthly EMI ${formatINR(result.emi, 2)} for ${formatNumber(result.totalMonths)} months. Total interest ${formatINR(result.totalInterest, 0)}, total payment ${formatINR(result.totalPayment, 0)}.`
      : '',
    600,
  );

  const interestShare =
    result && result.totalPayment > 0 ? Math.round((result.totalInterest / result.totalPayment) * 1000) / 10 : 0;
  const principalShare = result ? Math.round((100 - interestShare) * 10) / 10 : 0;
  const working = result ? buildWorking(result, input) : '';

  const tenureHint =
    unit === 'years'
      ? Number.isFinite(tenureValue) && tenureValue > 0
        ? months < 1
          ? 'Too short — the minimum tenure is 1 month.'
          : `Equals ${formatNumber(months)} months.`
        : 'Enter the tenure in years; one year is 12 months.'
      : 'Enter whole months (12 months = 1 year).';

  function reset() {
    resetForm();
    setUnit('years');
  }

  function changeUnit(next: TenureUnit) {
    if (next === unit) return;
    if (tenureInput.trim() !== '' && Number.isFinite(tenureValue) && tenureValue > 0) {
      const converted =
        next === 'months' ? Math.round(tenureValue * 12) : Math.round((tenureValue / 12) * 100) / 100;
      setForm({ ...form, tenure: String(converted) });
    }
    setUnit(next);
  }

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-500">
          Enter the loan details to see your monthly instalment and the true cost of borrowing.
        </p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>
          Reset
        </button>
      </div>

      <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Loan amount (₹)" htmlFor="emi-principal" hint="The amount you borrow, before interest.">
          <input
            id="emi-principal"
            type="number"
            inputMode="decimal"
            min={0}
            step="1000"
            value={principalInput}
            onChange={(event) => setForm({ ...form, principal: event.target.value })}
            placeholder="1000000"
            aria-describedby="emi-principal-hint"
            aria-invalid={error ? true : undefined}
            className="input tabular-nums"
          />
        </Field>

        <Field
          label="Annual interest rate (%)"
          htmlFor="emi-rate"
          hint="The yearly rate quoted by the lender, for example 8.5%."
        >
          <input
            id="emi-rate"
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            step="0.05"
            value={rateInput}
            onChange={(event) => setForm({ ...form, rate: event.target.value })}
            placeholder="8.5"
            aria-describedby="emi-rate-hint"
            aria-invalid={error ? true : undefined}
            className="input tabular-nums"
          />
        </Field>

        <Field label="Tenure" htmlFor="emi-tenure" hint={tenureHint}>
          <div className="flex items-center gap-2">
            <input
              id="emi-tenure"
              type="number"
              inputMode="decimal"
              min={0}
              step={unit === 'years' ? 0.5 : 1}
              value={tenureInput}
              onChange={(event) => setForm({ ...form, tenure: event.target.value })}
              placeholder={unit === 'years' ? '5' : '60'}
              aria-describedby="emi-tenure-hint"
              aria-invalid={error ? true : undefined}
              className="input min-w-0 flex-1 tabular-nums"
            />
            <SegmentedControl ariaLabel="Tenure unit" options={UNIT_OPTIONS} value={unit} onChange={changeUnit} />
          </div>
        </Field>
      </div>

      {error ? (
        <ErrorNote>{error}</ErrorNote>
      ) : !ready ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-500">
          Fill in the loan amount, interest rate and tenure to calculate your EMI.
        </p>
      ) : null}

      {result ? (
        <>
          <p className="sr-only" role="status" aria-live="polite">
            {liveMessage}
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <StatCard
              label="Monthly EMI"
              value={formatINR(result.emi, 2)}
              hint={`${formatNumber(result.totalMonths)} monthly instalments`}
              className="ring-2 ring-brand-500/25"
            />
            <StatCard
              label="Total interest"
              value={formatINR(result.totalInterest, 0)}
              hint={`${formatNumber(interestShare, 1)}% of everything you repay`}
            />
            <StatCard
              label="Total payment"
              value={formatINR(result.totalPayment, 0)}
              hint={`principal ${formatINR(result.totalPayment - result.totalInterest, 0)} + interest`}
            />
          </div>

          <div className="mt-4">
            <div
              className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
              role="img"
              aria-label={`Repayment split: principal ${formatNumber(principalShare, 1)}%, interest ${formatNumber(interestShare, 1)}%`}
            >
              <div className="h-full bg-brand-600" style={{ width: `${principalShare}%` }} />
              <div className="h-full bg-amber-400" style={{ width: `${interestShare}%` }} />
            </div>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-brand-600" aria-hidden="true" />
                Principal {formatNumber(principalShare, 1)}%
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" aria-hidden="true" />
                Interest {formatNumber(interestShare, 1)}%
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="min-w-0 text-sm leading-relaxed text-slate-700">
              <span className="font-semibold text-slate-900">Working: </span>
              <span className="tabular-nums">{working}</span>
            </p>
            <CopyButton text={working} label="Copy working" />
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Assumes a fixed interest rate and one payment every month. The EMI is rounded to the nearest paisa, so
            total payment equals the EMI multiplied by the number of months. A floating-rate loan can change when
            its benchmark moves.
          </p>

          {schedule.length > 0 ? (
            <div className="mt-5">
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Yearly repayment schedule
                </p>
                <p className="text-xs text-slate-500">
                  Principal paid, interest paid and balance at the end of each loan year.
                </p>
              </div>
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <div className="max-h-80 overflow-auto">
                  <table className="w-full min-w-[420px] text-left text-xs sm:text-sm">
                    <caption className="sr-only">
                      Yearly loan repayment schedule: principal paid, interest paid and closing balance
                    </caption>
                    <thead className="sticky top-0 z-10 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th scope="col" className="px-3 py-2 font-semibold">
                          Year
                        </th>
                        <th scope="col" className="px-3 py-2 text-right font-semibold">
                          Principal paid
                        </th>
                        <th scope="col" className="px-3 py-2 text-right font-semibold">
                          Interest paid
                        </th>
                        <th scope="col" className="px-3 py-2 text-right font-semibold">
                          Balance
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums text-slate-700">
                      {schedule.map((row) => (
                        <tr key={row.year} className="even:bg-slate-50/60">
                          <th scope="row" className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">
                            Year {row.year}
                            {row.months !== 12 ? (
                              <span className="ml-1 text-xs font-normal text-slate-500">({row.months} mo)</span>
                            ) : null}
                          </th>
                          <td className="whitespace-nowrap px-3 py-2 text-right">
                            {formatINR(row.principalPaid, 0)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-right">
                            {formatINR(row.interestPaid, 0)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-right">{formatINR(row.balance, 0)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Yearly figures are rounded to the rupee and are indicative: the final instalment is adjusted by a
                few rupees so the outstanding balance closes at exactly zero. Scroll the table sideways on a small
                screen to see every column.
              </p>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
