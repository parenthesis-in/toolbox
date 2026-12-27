'use client';

import { useMemo } from 'react';
import {
  CopyButton,
  ErrorNote,
  Field,
  StatCard,
  useDebouncedValue,
  useReset,
  useToolUsed,
} from '@/components/tool-ui';
import { formatINR, formatNumber, toNumber } from '@/lib/utils';
import {
  calculateDiscount,
  roundToPaise,
  validateDiscountInputs,
  type DiscountBreakdown,
} from '@/tools/calculators/discount-calculator';

interface DiscountForm {
  price: string;
  discount: string;
  extra: string;
}

const DEFAULTS: DiscountForm = { price: '1999', discount: '20', extra: '' };
const PRESETS = [10, 20, 30, 50, 70];

function buildWorking(result: DiscountBreakdown, price: number, discountPercent: number, extraPercent: number): string {
  const original = roundToPaise(price);
  const firstOff = roundToPaise((original * discountPercent) / 100);
  const afterFirst = roundToPaise(original - firstOff);
  const rate = (value: number) => `${formatNumber(value, 2)}%`;

  if (extraPercent > 0) {
    const extraOff = roundToPaise((afterFirst * extraPercent) / 100);
    return [
      `First discount = ${formatINR(original, 2)} × ${formatNumber(discountPercent, 2)} ÷ 100 = ${formatINR(firstOff, 2)}, leaving ${formatINR(afterFirst, 2)}.`,
      `Extra ${rate(extraPercent)} at checkout = ${formatINR(afterFirst, 2)} × ${formatNumber(extraPercent, 2)} ÷ 100 = ${formatINR(extraOff, 2)}, leaving ${formatINR(result.finalPrice, 2)}.`,
      `Effective discount = ${formatINR(result.discountAmount, 2)} ÷ ${formatINR(original, 2)} × 100 = ${rate(result.effectiveDiscount)}.`,
    ].join(' ');
  }

  return `Saving = ${formatINR(original, 2)} × ${formatNumber(discountPercent, 2)} ÷ 100 = ${formatINR(firstOff, 2)}. Final price = ${formatINR(original, 2)} − ${formatINR(firstOff, 2)} = ${formatINR(result.finalPrice, 2)}.`;
}

export default function DiscountCalculatorTool() {
  const [form, setForm, resetForm] = useReset<DiscountForm>(DEFAULTS);
  const { price: priceInput, discount: discountInput, extra: extraInput } = form;

  const ready = priceInput.trim() !== '' && discountInput.trim() !== '';
  const price = toNumber(priceInput);
  const discount = toNumber(discountInput);
  const extra = extraInput.trim() === '' ? 0 : toNumber(extraInput);

  const error = ready ? validateDiscountInputs(price, discount, extra) : null;
  const result = useMemo(
    () => (ready && error === null ? calculateDiscount(price, discount, extra) : null),
    [ready, error, price, discount, extra],
  );

  useToolUsed('discount-calculator', Boolean(result));
  const liveMessage = useDebouncedValue(
    result
      ? `You save ${formatINR(result.discountAmount, 2)}. Final price ${formatINR(result.finalPrice, 2)}. Effective discount ${formatNumber(result.effectiveDiscount, 2)}%.`
      : '',
    600,
  );

  const extraApplied = extra > 0;
  const working = result && ready && error === null ? buildWorking(result, price, discount, extra) : '';

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-500">
          Enter a price and a percentage off — the saving and final price appear straight away.
        </p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={resetForm}>
          Reset
        </button>
      </div>

      <div className="mt-3 grid gap-4 sm:grid-cols-3">
        <Field label="Original price (₹)" htmlFor="dc-price" hint="Listed price or MRP before any offer.">
          <input
            id="dc-price"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={priceInput}
            onChange={(event) => setForm({ ...form, price: event.target.value })}
            placeholder="1999"
            aria-describedby="dc-price-hint"
            aria-invalid={error ? true : undefined}
            className="input tabular-nums"
          />
        </Field>
        <Field label="Discount (%)" htmlFor="dc-discount" hint="Any value from 0 to 100.">
          <input
            id="dc-discount"
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            step="any"
            value={discountInput}
            onChange={(event) => setForm({ ...form, discount: event.target.value })}
            placeholder="20"
            aria-describedby="dc-discount-hint"
            aria-invalid={error ? true : undefined}
            className="input tabular-nums"
          />
        </Field>
        <Field
          label="Extra checkout discount (%)"
          htmlFor="dc-extra"
          optional
          hint="Stacked on the reduced price, the way bank or coupon offers work."
        >
          <input
            id="dc-extra"
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            step="any"
            value={extraInput}
            onChange={(event) => setForm({ ...form, extra: event.target.value })}
            placeholder="e.g. 10"
            aria-describedby="dc-extra-hint"
            aria-invalid={error ? true : undefined}
            className="input tabular-nums"
          />
        </Field>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span id="dc-presets-label" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Quick presets
        </span>
        <div className="flex flex-wrap gap-1.5" role="group" aria-labelledby="dc-presets-label">
          {PRESETS.map((preset) => {
            const active = Number.isFinite(discount) && discount === preset;
            return (
              <button
                key={preset}
                type="button"
                aria-pressed={active}
                onClick={() => setForm({ ...form, discount: String(preset) })}
                className={active ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
              >
                {preset}% off
              </button>
            );
          })}
        </div>
      </div>

      {error ? (
        <ErrorNote>{error}</ErrorNote>
      ) : !ready ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-500">
          Enter the original price and discount percentage to see how much you save.
        </p>
      ) : null}

      {result ? (
        <>
          <p className="sr-only" role="status" aria-live="polite">
            {liveMessage}
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <StatCard
              label="Final price"
              value={formatINR(result.finalPrice, 2)}
              hint={extraApplied ? 'after both discounts' : 'price you pay after the discount'}
              className="ring-2 ring-brand-500/25"
            />
            <StatCard
              label="Amount saved"
              value={formatINR(result.discountAmount, 2)}
              hint={
                extraApplied
                  ? `includes the extra ${formatNumber(extra, 2)}% at checkout`
                  : `${formatNumber(discount, 2)}% off the original price`
              }
            />
            <StatCard
              label="Effective discount"
              value={`${formatNumber(result.effectiveDiscount, 2)}%`}
              hint={extraApplied ? 'overall saving against the original price' : 'of the original price'}
            />
          </div>

          <div className="mt-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <p className="min-w-0 text-sm leading-relaxed text-slate-700">
                <span className="font-semibold text-slate-900">Working: </span>
                <span className="tabular-nums">{working}</span>
              </p>
              <CopyButton text={working} label="Copy working" />
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Every amount is rounded to the nearest paisa, so the saving plus the final price equals the original
            price. An extra checkout discount is applied to the already-reduced price, not added to the first
            percentage — two successive discounts always save less than their sum.
          </p>
        </>
      ) : null}
    </div>
  );
}
