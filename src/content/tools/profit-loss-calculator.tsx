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
  calculateProfitLoss,
  validateProfitLossInputs,
  type ProfitLossStatus,
} from '@/tools/calculators/profit-loss-calculator';

interface ProfitLossForm {
  cost: string;
  selling: string;
  quantity: string;
}

const DEFAULTS: ProfitLossForm = { cost: '500', selling: '650', quantity: '4' };

const STATUS_LABEL: Record<ProfitLossStatus, string> = {
  profit: 'Profit',
  loss: 'Loss',
  'break-even': 'Break-even',
};

const STATUS_BADGE: Record<ProfitLossStatus, string> = {
  profit: 'border border-emerald-200 bg-emerald-50 text-emerald-700',
  loss: 'border border-rose-200 bg-rose-50 text-rose-700',
  'break-even': 'border border-slate-200 bg-slate-100 text-slate-700',
};

export default function ProfitLossCalculatorTool() {
  const [form, setForm, resetForm] = useReset<ProfitLossForm>(DEFAULTS);
  const { cost: costInput, selling: sellingInput, quantity: quantityInput } = form;

  const ready = costInput.trim() !== '' && sellingInput.trim() !== '' && quantityInput.trim() !== '';
  const costPrice = toNumber(costInput);
  const sellingPrice = toNumber(sellingInput);
  const quantity = toNumber(quantityInput);

  const error = ready ? validateProfitLossInputs({ costPrice, sellingPrice, quantity }) : null;
  const result = useMemo(
    () => (ready && error === null ? calculateProfitLoss({ costPrice, sellingPrice, quantity }) : null),
    [ready, error, costPrice, sellingPrice, quantity],
  );

  useToolUsed('profit-loss-calculator', Boolean(result));

  const liveSummary = useDebouncedValue(
    result
      ? result.status === 'break-even'
        ? `Break-even. Total cost and total revenue are both ${formatINR(result.totalCost, 2)}.`
        : `${result.status === 'profit' ? 'Profit' : 'Loss'} of ${formatINR(result.amount, 2)} across ${formatNumber(quantity)} ${
            quantity === 1 ? 'unit' : 'units'
          }, ${formatINR(result.perUnit, 2)} per unit, ${
            result.percentDefined
              ? `${formatNumber(result.percent, 2)}% of the total cost`
              : 'with no percentage because the cost price is zero'
          }.`
      : '',
    600,
  );

  const status = result?.status ?? null;
  const working = result
    ? result.status === 'break-even'
      ? `Total cost = ${formatINR(costPrice, 2)} × ${formatNumber(quantity)} = ${formatINR(
          result.totalCost,
          2,
        )}. Total revenue = ${formatINR(sellingPrice, 2)} × ${formatNumber(quantity)} = ${formatINR(
          result.totalRevenue,
          2,
        )}. Revenue equals cost, so there is no profit or loss.`
      : `Total cost = ${formatINR(costPrice, 2)} × ${formatNumber(quantity)} = ${formatINR(
          result.totalCost,
          2,
        )}. Total revenue = ${formatINR(sellingPrice, 2)} × ${formatNumber(quantity)} = ${formatINR(
          result.totalRevenue,
          2,
        )}. ${result.status === 'profit' ? 'Profit' : 'Loss'} = ${
          result.status === 'profit'
            ? `${formatINR(result.totalRevenue, 2)} − ${formatINR(result.totalCost, 2)}`
            : `${formatINR(result.totalCost, 2)} − ${formatINR(result.totalRevenue, 2)}`
        } = ${formatINR(result.amount, 2)}. ${
          result.percentDefined
            ? `${result.status === 'profit' ? 'Profit' : 'Loss'} % = ${formatINR(result.amount, 2)} ÷ ${formatINR(
                result.totalCost,
                2,
              )} × 100 = ${formatNumber(result.percent, 2)}%.`
            : 'Percentage = undefined, because total cost is ₹0.'
        }`
    : '';

  const resultLabel = result
    ? result.status === 'profit'
      ? 'Total profit'
      : result.status === 'loss'
        ? 'Total loss'
        : 'Break-even'
    : 'Result';

  const perUnitLabel = result?.status === 'loss' ? 'Loss per unit' : result?.status === 'profit' ? 'Profit per unit' : 'Per unit';
  const percentLabel = result?.status === 'loss' ? 'Loss % (on cost)' : 'Profit % (on cost)';

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-500">
          Enter your buying and selling prices to see whether the deal made a profit or a loss.
        </p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={resetForm}>
          Reset
        </button>
      </div>

      <div className="mt-3 grid gap-4 sm:grid-cols-3">
        <Field label="Cost price per unit (₹)" htmlFor="pl-cost" hint="What you paid for one unit, including any freight.">
          <input
            id="pl-cost"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={costInput}
            onChange={(event) => setForm({ ...form, cost: event.target.value })}
            placeholder="500"
            aria-describedby="pl-cost-hint"
            aria-invalid={error ? true : undefined}
            className="input tabular-nums"
          />
        </Field>
        <Field label="Selling price per unit (₹)" htmlFor="pl-selling" hint="The price at which one unit was or will be sold.">
          <input
            id="pl-selling"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={sellingInput}
            onChange={(event) => setForm({ ...form, selling: event.target.value })}
            placeholder="650"
            aria-describedby="pl-selling-hint"
            aria-invalid={error ? true : undefined}
            className="input tabular-nums"
          />
        </Field>
        <Field label="Quantity (units)" htmlFor="pl-quantity" hint="A whole number of at least 1. Defaults to 1.">
          <input
            id="pl-quantity"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={quantityInput}
            onChange={(event) => setForm({ ...form, quantity: event.target.value })}
            placeholder="1"
            aria-describedby="pl-quantity-hint"
            aria-invalid={error ? true : undefined}
            className="input tabular-nums"
          />
        </Field>
      </div>

      {error ? (
        <ErrorNote>{error}</ErrorNote>
      ) : !ready ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-500">
          Enter the cost price, selling price and quantity to see the profit or loss.
        </p>
      ) : null}

      <p className="sr-only" role="status" aria-live="polite">
        {liveSummary}
      </p>

      {result && status ? (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className={`badge ${STATUS_BADGE[result.status]}`}>{STATUS_LABEL[result.status]}</span>
          <span className="text-sm text-slate-600">
            {result.status === 'profit'
              ? `You made ${formatINR(result.amount, 2)} on a total cost of ${formatINR(result.totalCost, 2)}.`
              : result.status === 'loss'
                ? `You lost ${formatINR(result.amount, 2)} on a total cost of ${formatINR(result.totalCost, 2)}.`
                : 'Selling price equals cost price, so nothing was gained or lost.'}
          </span>
        </div>
      ) : null}

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <StatCard
          label={resultLabel}
          value={result ? formatINR(result.amount, 2) : '—'}
          hint={
            result
              ? result.status === 'break-even'
                ? 'revenue equals cost'
                : `across ${formatNumber(quantity)} ${quantity === 1 ? 'unit' : 'units'}`
              : 'total profit or loss'
          }
          className="ring-2 ring-brand-500/25"
        />
        <StatCard
          label={perUnitLabel}
          value={result ? formatINR(result.perUnit, 2) : '—'}
          hint={
            result
              ? result.status === 'loss'
                ? 'cost price minus selling price'
                : 'selling price minus cost price'
              : 'gain or loss on one unit'
          }
        />
        <StatCard
          label={percentLabel}
          value={result ? (result.percentDefined ? `${formatNumber(result.percent, 2)}%` : '—') : '—'}
          hint={
            result
              ? result.percentDefined
                ? 'relative to total cost'
                : 'undefined when cost price is ₹0'
              : 'relative to total cost'
          }
        />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <StatCard
          label="Total cost"
          value={result ? formatINR(result.totalCost, 2) : '—'}
          hint={result ? `${formatINR(costPrice, 2)} × ${formatNumber(quantity)} units` : 'cost price × quantity'}
        />
        <StatCard
          label="Total revenue"
          value={result ? formatINR(result.totalRevenue, 2) : '—'}
          hint={result ? `${formatINR(sellingPrice, 2)} × ${formatNumber(quantity)} units` : 'selling price × quantity'}
        />
      </div>

      {result && !result.percentDefined ? (
        <p
          role="note"
          className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-800"
        >
          <span className="font-semibold">Cost price is ₹0, so a percentage gain or loss cannot be worked out.</span>{' '}
          The percentage formula divides by total cost, and division by zero is undefined. The rupee figures above are
          still valid; enter a cost above zero to see a percentage.
        </p>
      ) : null}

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
        Method: total cost = cost price × quantity; total revenue = selling price × quantity. Profit or loss is the
        difference between the two, and the percentage is measured against total cost, not revenue. Figures are
        rounded to the nearest paisa. GST, marketplace fees and discounts are not included — add them to the cost or
        adjust the selling price first.
      </p>
    </div>
  );
}
