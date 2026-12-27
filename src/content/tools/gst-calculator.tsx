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
import { cn, formatINR, formatNumber, toNumber } from '@/lib/utils';
import {
  GST_RATES,
  calculateGst,
  gstInputError,
  type GstBreakdown,
  type GstMode,
  type GstSupply,
} from '@/tools/calculators/gst-calculator';

interface GstForm {
  amount: string;
  rateKey: string;
  customRate: string;
  mode: GstMode;
  supply: GstSupply;
}

const DEFAULTS: GstForm = { amount: '1000', rateKey: '18', customRate: '', mode: 'add', supply: 'intra' };

const RATE_OPTIONS: Array<{ value: string; label: string }> = [
  ...GST_RATES.map((rate) => ({ value: String(rate), label: `${rate}%` })),
  { value: 'custom', label: 'Custom' },
];

const MODE_OPTIONS: Array<{ value: GstMode; label: string }> = [
  { value: 'add', label: 'Add GST (exclusive)' },
  { value: 'remove', label: 'Remove GST (inclusive)' },
];

const SUPPLY_OPTIONS: Array<{ value: GstSupply; label: string }> = [
  { value: 'intra', label: 'Intra-state (CGST + SGST)' },
  { value: 'inter', label: 'Inter-state (IGST)' },
];

function buildWorking(result: GstBreakdown, mode: GstMode, supply: GstSupply): string {
  const rate = formatNumber(result.rate, 2);
  const split =
    supply === 'intra'
      ? `CGST ${formatINR(result.cgst, 2)} + SGST ${formatINR(result.sgst, 2)}`
      : `IGST ${formatINR(result.igst, 2)}`;
  if (mode === 'add') {
    return `GST @ ${rate}% = ${formatINR(result.base, 2)} × ${rate} ÷ 100 = ${formatINR(result.gst, 2)} → invoice total ${formatINR(result.total, 2)} (${split}).`;
  }
  return `Taxable value = ${formatINR(result.total, 2)} × 100 ÷ ${formatNumber(100 + result.rate, 2)} = ${formatINR(result.base, 2)} → GST @ ${rate}% = ${formatINR(result.gst, 2)} (${split}).`;
}

function TaxTile({
  label,
  value,
  note,
  className,
}: {
  label: string;
  value: string;
  note: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3',
        className,
      )}
    >
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-800">{label}</p>
        <p className="text-xs leading-relaxed text-slate-500">{note}</p>
      </div>
      <p className="shrink-0 text-lg font-bold tabular-nums text-slate-900">{value}</p>
    </div>
  );
}

export default function GstCalculatorTool() {
  const [form, setForm, resetForm] = useReset<GstForm>(DEFAULTS);
  const { amount: amountInput, rateKey, customRate, mode, supply } = form;

  const amount = toNumber(amountInput);
  const rate = rateKey === 'custom' ? toNumber(customRate) : Number(rateKey);
  const ready = amountInput.trim() !== '' && (rateKey !== 'custom' || customRate.trim() !== '');

  const error = ready ? gstInputError(amount, rate) : null;
  const result = useMemo(
    () => (ready && error === null ? calculateGst({ amount, rate, mode, supply }) : null),
    [ready, error, amount, rate, mode, supply],
  );

  useToolUsed('gst-calculator', Boolean(result));
  const liveMessage = useDebouncedValue(
    result
      ? `Invoice total ${formatINR(result.total, 2)} on a taxable value of ${formatINR(result.base, 2)}, including ${formatINR(result.gst, 2)} GST.`
      : '',
    600,
  );

  const working = result ? buildWorking(result, mode, supply) : '';

  function changeRate(next: string) {
    setForm({
      ...form,
      rateKey: next,
      customRate: next === 'custom' && customRate.trim() === '' ? '7.5' : customRate,
    });
  }

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-500">
          Add or remove GST at any Indian slab and see exactly how the tax splits.
        </p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={resetForm}>
          Reset
        </button>
      </div>

      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <Field
          label="Amount (₹)"
          htmlFor="gst-amount"
          hint={mode === 'add' ? 'Base price before GST.' : 'Total price that already includes GST.'}
        >
          <input
            id="gst-amount"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={amountInput}
            onChange={(event) => setForm({ ...form, amount: event.target.value })}
            placeholder="1000"
            aria-describedby="gst-amount-hint"
            aria-invalid={error ? true : undefined}
            className="input tabular-nums"
          />
        </Field>

        <div>
          <span className="label">GST rate</span>
          <SegmentedControl ariaLabel="GST rate" options={RATE_OPTIONS} value={rateKey} onChange={changeRate} />
          {rateKey === 'custom' ? (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <label htmlFor="gst-custom" className="text-xs font-medium text-slate-600">
                Custom rate (%)
              </label>
              <input
                id="gst-custom"
                type="number"
                inputMode="decimal"
                min={0}
                max={100}
                step="any"
                value={customRate}
                onChange={(event) => setForm({ ...form, customRate: event.target.value })}
                placeholder="7.5"
                aria-invalid={error ? true : undefined}
                className="input w-28 tabular-nums"
              />
              <span className="text-xs text-slate-500">Any rate from 0% to 100%.</span>
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div>
          <span className="label">Calculation mode</span>
          <SegmentedControl
            ariaLabel="Calculation mode"
            options={MODE_OPTIONS}
            value={mode}
            onChange={(next) => setForm({ ...form, mode: next })}
          />
        </div>
        <div>
          <span className="label">Supply type</span>
          <SegmentedControl
            ariaLabel="Supply type"
            options={SUPPLY_OPTIONS}
            value={supply}
            onChange={(next) => setForm({ ...form, supply: next })}
          />
        </div>
      </div>

      {error ? (
        <ErrorNote>{error}</ErrorNote>
      ) : !ready ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-500">
          {rateKey === 'custom' && amountInput.trim() !== ''
            ? 'Enter a custom GST rate to see the breakdown.'
            : 'Enter an amount to see the GST breakdown.'}
        </p>
      ) : null}

      {result ? (
        <>
          <p className="sr-only" role="status" aria-live="polite">
            {liveMessage}
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <StatCard
              label="Taxable value"
              value={formatINR(result.base, 2)}
              hint={mode === 'add' ? 'base amount before GST' : 'price extracted from the inclusive total'}
            />
            <StatCard
              label="Total GST"
              value={formatINR(result.gst, 2)}
              hint={`@ ${formatNumber(result.rate, 2)}%${supply === 'intra' ? ' (CGST + SGST)' : ' (IGST)'}`}
            />
            <StatCard
              label="Invoice total"
              value={formatINR(result.total, 2)}
              hint={mode === 'add' ? 'taxable value + GST' : 'inclusive amount you entered'}
              className="ring-2 ring-brand-500/25"
            />
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {supply === 'intra' ? (
              <>
                <TaxTile
                  label={`CGST @ ${formatNumber(result.rate / 2, 2)}%`}
                  value={formatINR(result.cgst, 2)}
                  note="Central GST — half of the total GST (any odd paisa goes here)."
                />
                <TaxTile
                  label={`SGST @ ${formatNumber(result.rate / 2, 2)}%`}
                  value={formatINR(result.sgst, 2)}
                  note="State GST — the other half for a sale within the same state."
                />
              </>
            ) : (
              <TaxTile
                label={`IGST @ ${formatNumber(result.rate, 2)}%`}
                value={formatINR(result.igst, 2)}
                note="Integrated GST — the entire tax on an inter-state supply."
                className="sm:col-span-2"
              />
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="min-w-0 text-sm leading-relaxed text-slate-700">
              <span className="font-semibold text-slate-900">Working: </span>
              <span className="tabular-nums">{working}</span>
            </p>
            <CopyButton text={working} label="Copy working" />
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            {mode === 'add'
              ? 'Add mode treats your amount as exclusive of tax: GST is charged on the full amount, then added to produce the invoice total.'
              : 'Remove mode treats your amount as inclusive of tax: the taxable value is the total divided by 1 plus the rate, and the GST is whatever remains.'}{' '}
            Figures are rounded to the nearest paisa; intra-state supplies split the tax equally, and a custom rate
            above 28% does not include any compensation cess.
          </p>
        </>
      ) : null}
    </div>
  );
}
