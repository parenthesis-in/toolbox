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
  calculateTip,
  validateTipInputs,
  MAX_PEOPLE,
  MAX_TIP_PERCENT,
} from '@/tools/calculators/tip-calculator';

interface TipForm {
  bill: string;
  tip: string;
  people: string;
}

const DEFAULTS: TipForm = { bill: '1200', tip: '10', people: '4' };
const PRESETS = [5, 10, 15, 18, 20];

export default function TipCalculatorTool() {
  const [form, setForm, resetForm] = useReset<TipForm>(DEFAULTS);
  const { bill: billInput, tip: tipInput, people: peopleInput } = form;

  const ready = billInput.trim() !== '' && tipInput.trim() !== '' && peopleInput.trim() !== '';
  const bill = toNumber(billInput);
  const tipPercent = toNumber(tipInput);
  const people = toNumber(peopleInput);

  const error = ready ? validateTipInputs({ bill, tipPercent, people }) : null;
  const result = useMemo(
    () => (ready && error === null ? calculateTip({ bill, tipPercent, people }) : null),
    [ready, error, bill, tipPercent, people],
  );

  useToolUsed('tip-calculator', Boolean(result));

  const liveSummary = useDebouncedValue(
    result
      ? `Tip ${formatINR(result.tipAmount, 2)}, total ${formatINR(result.total, 2)}. Split between ${formatNumber(
          people,
        )} ${people === 1 ? 'person' : 'people'}: ${formatINR(result.perPerson, 2)} each, including ${formatINR(
          result.tipPerPerson,
          2,
        )} of tip per person.`
      : '',
    600,
  );

  const working = result
    ? `Tip = ${formatINR(bill, 2)} × ${formatNumber(tipPercent, 4)} ÷ 100 = ${formatINR(
        result.tipAmount,
        2,
      )}. Total = ${formatINR(bill, 2)} + ${formatINR(result.tipAmount, 2)} = ${formatINR(
        result.total,
        2,
      )}. Per person = ${formatINR(result.total, 2)} ÷ ${formatNumber(people)} = ${formatINR(
        result.perPerson,
        2,
      )}. Tip per person = ${formatINR(result.tipAmount, 2)} ÷ ${formatNumber(people)} = ${formatINR(
        result.tipPerPerson,
        2,
      )}.`
    : '';

  const activePreset = tipInput.trim() !== '' && PRESETS.includes(tipPercent) ? tipPercent : null;

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-500">
          Enter the bill, choose a tip and decide how many people are sharing.
        </p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={resetForm}>
          Reset
        </button>
      </div>

      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Field label="Bill amount (₹)" htmlFor="tip-bill" hint="The bill before any tip or service charge.">
          <input
            id="tip-bill"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={billInput}
            onChange={(event) => setForm({ ...form, bill: event.target.value })}
            placeholder="1200"
            aria-describedby="tip-bill-hint"
            aria-invalid={error ? true : undefined}
            className="input tabular-nums"
          />
        </Field>
        <Field label="Number of people" htmlFor="tip-people" hint={`A whole number from 1 to ${MAX_PEOPLE}.`}>
          <input
            id="tip-people"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_PEOPLE}
            step={1}
            value={peopleInput}
            onChange={(event) => setForm({ ...form, people: event.target.value })}
            placeholder="4"
            aria-describedby="tip-people-hint"
            aria-invalid={error ? true : undefined}
            className="input tabular-nums"
          />
        </Field>
      </div>

      <div className="mt-4">
        <span id="tip-presets-label" className="label">
          Tip percentage
        </span>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-labelledby="tip-presets-label">
            {PRESETS.map((preset) => {
              const active = activePreset === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setForm({ ...form, tip: String(preset) })}
                  className={active ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
                >
                  {preset}%
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="tip-custom" className="text-sm font-medium text-slate-700">
              Custom
            </label>
            <div className="relative">
              <input
                id="tip-custom"
                type="number"
                inputMode="decimal"
                min={0}
                max={MAX_TIP_PERCENT}
                step="any"
                value={tipInput}
                onChange={(event) => setForm({ ...form, tip: event.target.value })}
                placeholder="10"
                aria-describedby="tip-custom-hint"
                aria-invalid={error ? true : undefined}
                className="input w-24 pr-8 tabular-nums"
              />
              <span
                className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-slate-500"
                aria-hidden="true"
              >
                %
              </span>
            </div>
          </div>
        </div>
        <p id="tip-custom-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
          Pick a preset or type any rate from 0% to {MAX_TIP_PERCENT}%, including decimals such as 12.5.
        </p>
      </div>

      {error ? (
        <ErrorNote>{error}</ErrorNote>
      ) : !ready ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-500">
          Enter the bill amount, tip percentage and number of people to see the split.
        </p>
      ) : null}

      <p className="sr-only" role="status" aria-live="polite">
        {liveSummary}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Tip amount"
          value={result ? formatINR(result.tipAmount, 2) : '—'}
          hint={result ? `${formatNumber(tipPercent, 4)}% of the bill` : 'gratuity on the bill'}
          className="ring-2 ring-brand-500/25"
        />
        <StatCard label="Total amount" value={result ? formatINR(result.total, 2) : '—'} hint="bill plus tip" />
        <StatCard
          label="Per person"
          value={result ? formatINR(result.perPerson, 2) : '—'}
          hint={
            result
              ? `bill and tip split ${formatNumber(people)} ${people === 1 ? 'way' : 'ways'}`
              : 'bill and tip divided evenly'
          }
        />
        <StatCard
          label="Tip per person"
          value={result ? formatINR(result.tipPerPerson, 2) : '—'}
          hint="tip divided evenly"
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
        Method: the tip is a percentage of the bill, and the total is the bill plus that tip. Each person&rsquo;s share
        is the total divided by the number of people, while the per-person tip divides only the gratuity. Every rupee
        figure is rounded separately to the nearest paisa, so rounded shares can differ from an exact split by a
        paisa. Check whether a restaurant has already added a service charge to the bill before tipping on top of it.
      </p>
    </div>
  );
}
