'use client';

import { useMemo } from 'react';
import { ErrorNote, Field, StatCard, useDebouncedValue, useReset, useToolUsed } from '@/components/tool-ui';
import { cn, formatINR, formatNumber, toNumber } from '@/lib/utils';
import {
  TAX_REGIME_LABEL,
  calculateSalary,
  type SalaryBreakdown,
} from '@/tools/calculators/salary-calculator';

const DEFAULT_CTC = '1200000';
const PRESETS = [
  { label: '₹12L', value: '1200000' },
  { label: '₹20L', value: '2000000' },
  { label: '₹30L', value: '3000000' },
];

type Evaluation =
  | { status: 'empty' }
  | { status: 'error'; error: string }
  | { status: 'ok'; breakdown: SalaryBreakdown };

interface BreakdownRow {
  label: string;
  annual: number;
  /** Render as a deduction with a leading minus sign. */
  negative?: boolean;
  /** Subtotal row (bold, shaded). */
  emphasis?: boolean;
  /** Final take-home row (highlighted). */
  total?: boolean;
}

interface BreakdownGroup {
  title: string;
  rows: BreakdownRow[];
}

function buildGroups(b: SalaryBreakdown): BreakdownGroup[] {
  return [
    {
      title: 'CTC and gross salary',
      rows: [
        { label: 'Basic salary (50% of CTC)', annual: b.basic },
        { label: 'HRA (50% of basic)', annual: b.hra },
        { label: 'Special allowance (balancing figure)', annual: b.specialAllowance },
        { label: 'Employer PF (12% of basic)', annual: b.employerPf },
        { label: 'Gross salary (CTC − employer PF)', annual: b.gross, emphasis: true },
      ],
    },
    {
      title: 'Income tax — new regime',
      rows: [
        { label: 'Standard deduction', annual: b.standardDeduction, negative: true },
        { label: 'Taxable income (gross − standard deduction)', annual: b.taxableIncome, emphasis: true },
        { label: 'Slab tax', annual: b.slabTax },
        { label: 'Section 87A rebate', annual: b.rebate, negative: true },
        { label: 'Health & education cess (4%)', annual: b.cess },
        { label: 'Income tax payable', annual: b.incomeTax, emphasis: true },
      ],
    },
    {
      title: 'Take-home pay',
      rows: [
        { label: 'Gross salary', annual: b.gross },
        { label: 'Employee PF (12% of basic)', annual: b.employeePf, negative: true },
        { label: 'Professional tax (assumed)', annual: b.professionalTax, negative: true },
        { label: 'Income tax (incl. cess)', annual: b.incomeTax, negative: true },
        { label: 'Annual take-home (in-hand)', annual: b.annualInHand, total: true },
      ],
    },
  ];
}

function formatSignedINR(value: number, negative?: boolean): string {
  return negative && value > 0 ? `− ${formatINR(value)}` : formatINR(value);
}

export default function SalaryCalculatorTool() {
  const [ctcInput, setCtcInput, resetCtc] = useReset(DEFAULT_CTC);

  const evaluation = useMemo<Evaluation>(() => {
    if (ctcInput.trim() === '') return { status: 'empty' };
    const ctc = toNumber(ctcInput);
    if (!Number.isFinite(ctc)) {
      return { status: 'error', error: 'Enter a valid annual CTC in rupees, for example 1200000.' };
    }
    if (ctc < 0) return { status: 'error', error: 'Annual CTC cannot be negative.' };

    const breakdown = calculateSalary(ctc);
    if (!Number.isFinite(breakdown.annualInHand) || !Number.isFinite(breakdown.taxableIncome)) {
      return { status: 'error', error: 'That CTC is too large to estimate. Try a smaller amount.' };
    }
    return { status: 'ok', breakdown };
  }, [ctcInput]);

  const breakdown = evaluation.status === 'ok' ? evaluation.breakdown : null;
  useToolUsed('salary-calculator', Boolean(breakdown));

  const liveSummary = useDebouncedValue(
    breakdown
      ? `For an annual CTC of ${formatINR(breakdown.annualCtc)}: estimated monthly take-home ${formatINR(breakdown.monthlyInHand)}, annual take-home ${formatINR(breakdown.annualInHand)}, annual income tax ${formatINR(breakdown.incomeTax)}.`
      : '',
    600,
  );

  const groups = breakdown ? buildGroups(breakdown) : [];

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <Field
          label="Annual CTC (₹)"
          htmlFor="sal-ctc"
          hint="Total cost to company per year, including employer PF. Loaded with the default example of ₹12,00,000."
        >
          <input
            id="sal-ctc"
            type="number"
            inputMode="decimal"
            min={0}
            step={10000}
            placeholder="1200000"
            className="input tabular-nums sm:max-w-md"
            value={ctcInput}
            onChange={(event) => setCtcInput(event.target.value)}
            aria-invalid={evaluation.status === 'error' ? true : undefined}
          />
        </Field>
        <div className="flex flex-wrap items-center gap-1.5 pb-0.5">
          {PRESETS.map((preset) => {
            const active = ctcInput === preset.value;
            return (
              <button
                key={preset.value}
                type="button"
                className={cn('btn btn-sm', active ? 'btn-primary' : 'btn-secondary')}
                aria-pressed={active}
                onClick={() => setCtcInput(preset.value)}
              >
                {preset.label}
              </button>
            );
          })}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={resetCtc}
            disabled={ctcInput === DEFAULT_CTC}
          >
            Reset
          </button>
        </div>
      </div>

      {evaluation.status === 'error' ? <ErrorNote>{evaluation.error}</ErrorNote> : null}
      {evaluation.status === 'empty' ? (
        <p className="mt-4 text-sm text-slate-500">
          Enter an annual CTC to see an estimated monthly and annual take-home breakdown.
        </p>
      ) : null}

      <p className="sr-only" role="status" aria-live="polite">
        {liveSummary}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Monthly in-hand"
          value={breakdown ? formatINR(breakdown.monthlyInHand) : '—'}
          hint={breakdown ? 'After employee PF, tax and professional tax' : undefined}
        />
        <StatCard
          label="Annual in-hand"
          value={breakdown ? formatINR(breakdown.annualInHand) : '—'}
          hint={
            breakdown
              ? breakdown.annualCtc > 0
                ? `${formatNumber((breakdown.annualInHand / breakdown.annualCtc) * 100, 1)}% of CTC`
                : '0% of CTC'
              : undefined
          }
        />
        <StatCard
          label="Income tax (annual)"
          value={breakdown ? formatINR(breakdown.incomeTax) : '—'}
          hint={
            breakdown
              ? breakdown.incomeTax === 0
                ? 'Nil — section 87A rebate covers the slab tax'
                : `Includes ${formatINR(breakdown.cess)} cess at 4%`
              : undefined
          }
        />
        <StatCard
          label="Taxable income"
          value={breakdown ? formatINR(breakdown.taxableIncome) : '—'}
          hint={breakdown ? `Gross ${formatINR(breakdown.gross)} − standard deduction ${formatINR(breakdown.standardDeduction)}` : undefined}
        />
      </div>

      <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
        <strong className="font-semibold">Estimate only</strong> — actual salary structure, exemptions (HRA, NPS under
        80CCD(2)), state professional tax and surcharge can change the result. Verify with the latest Income Tax
        Department rules or a tax adviser.
      </p>

      {breakdown ? (
        <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[480px] text-sm tabular-nums">
            <caption className="sr-only">
              Estimated annual and monthly salary breakdown for an annual CTC of {formatINR(breakdown.annualCtc)}
            </caption>
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-semibold">Component</th>
                <th scope="col" className="px-4 py-2.5 text-right font-semibold">Annual</th>
                <th scope="col" className="px-4 py-2.5 text-right font-semibold">Monthly</th>
              </tr>
            </thead>
            {groups.map((group) => (
              <tbody key={group.title} className="divide-y divide-slate-100 border-t border-slate-100">
                <tr>
                  <th
                    colSpan={3}
                    scope="colgroup"
                    className="px-4 pb-1 pt-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    {group.title}
                  </th>
                </tr>
                {group.rows.map((row) => (
                  <tr key={row.label} className={cn(row.total ? 'bg-emerald-50/70' : row.emphasis ? 'bg-slate-50' : undefined)}>
                    <th
                      scope="row"
                      className={cn(
                        'px-4 py-2 text-left font-normal text-slate-700',
                        row.emphasis && 'font-semibold text-slate-900',
                        row.total && 'font-semibold text-emerald-900',
                      )}
                    >
                      {row.label}
                    </th>
                    <td
                      className={cn(
                        'whitespace-nowrap px-4 py-2 text-right text-slate-900',
                        row.emphasis && 'font-semibold',
                        row.total && 'font-semibold text-emerald-900',
                      )}
                    >
                      {formatSignedINR(row.annual, row.negative)}
                    </td>
                    <td
                      className={cn(
                        'whitespace-nowrap px-4 py-2 text-right text-slate-600',
                        row.emphasis && 'font-semibold text-slate-900',
                        row.total && 'font-semibold text-emerald-900',
                      )}
                    >
                      {formatSignedINR(row.annual / 12, row.negative)}
                    </td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      ) : null}

      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Assumptions: basic = 50% of CTC, HRA = 50% of basic, employer PF and employee PF = 12% of basic each, and special
        allowance is the balancing figure. Gross salary = CTC − employer PF. Income tax uses the new regime for{' '}
        {TAX_REGIME_LABEL}: standard deduction ₹75,000; slabs 0–4L nil, 4–8L 5%, 8–12L 10%, 12–16L 15%, 16–20L 20%,
        20–24L 25% and above 24L 30%; section 87A rebate up to ₹60,000 when taxable income is ≤ ₹12,00,000 (marginal
        relief not modelled); health and education cess 4%. Professional tax is assumed at ₹2,400 a year (₹200 a month).
        Annual in-hand = gross − employee PF − professional tax − income tax; monthly in-hand = annual in-hand ÷ 12.
        Monthly figures in the table are rounded to the nearest rupee, so they may not add up exactly.
      </p>
    </div>
  );
}
