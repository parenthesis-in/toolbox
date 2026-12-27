'use client';

import { useMemo } from 'react';
import {
  CopyButton,
  ErrorNote,
  Field,
  OutputBox,
  useDebouncedValue,
  useReset,
  useToolUsed,
} from '@/components/tool-ui';
import { toNumber } from '@/lib/utils';
import {
  WEIGHT_UNITS,
  convertWeight,
  convertWeightAll,
  formatWeight,
  getWeightUnit,
  weightRelation,
  weightStatement,
  weightUnitName,
  type WeightUnit,
  type WeightUnitId,
} from '@/tools/converters/weight-converter';

interface WeightForm {
  value: string;
  from: WeightUnitId;
  to: WeightUnitId;
}

const DEFAULT_FORM: WeightForm = { value: '70', from: 'kg', to: 'lb' };

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function optionLabel(unit: WeightUnit): string {
  return `${capitalise(unit.plural)} (${unit.symbol})`;
}

function SwapIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-3.5 w-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8 3 4 7l4 4" />
      <path d="M4 7h16" />
      <path d="m16 21 4-4-4-4" />
      <path d="M20 17H4" />
    </svg>
  );
}

export default function WeightConverterTool() {
  const [form, setForm, resetForm] = useReset<WeightForm>(DEFAULT_FORM);
  const { value: rawValue, from, to } = form;

  const fromUnit = getWeightUnit(from) ?? WEIGHT_UNITS[0];
  const toUnit = getWeightUnit(to) ?? WEIGHT_UNITS[0];
  const empty = rawValue.trim() === '';
  const numeric = toNumber(rawValue);
  const numericValid = !empty && Number.isFinite(numeric);

  const result = useMemo(
    () => (numericValid ? convertWeight(numeric, fromUnit.id, toUnit.id) : NaN),
    [numericValid, numeric, fromUnit.id, toUnit.id],
  );
  const rows = useMemo(
    () => convertWeightAll(numericValid ? numeric : NaN, fromUnit.id),
    [numericValid, numeric, fromUnit.id],
  );
  const relation = useMemo(() => weightRelation(fromUnit.id, toUnit.id), [fromUnit.id, toUnit.id]);

  const hasResult = numericValid && Number.isFinite(result);
  const equation = hasResult ? weightStatement(numeric, fromUnit.id, toUnit.id) : '';
  const inputError =
    !empty && !numericValid
      ? 'Enter a valid mass as a number — for example 70, 2.5 or 0.75.'
      : numericValid && !hasResult
        ? 'That figure is too large to convert. Try a smaller mass.'
        : null;

  useToolUsed('weight-converter', hasResult);
  const liveMessage = useDebouncedValue(hasResult ? equation : '', 600);

  function handleSwap() {
    setForm({ ...form, from: toUnit.id, to: fromUnit.id });
  }

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600">
          Convert a mass between metric, imperial and US customary units — results appear instantly.
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleSwap}>
            <SwapIcon />
            Swap units
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setForm({ ...form, value: '' })}
            disabled={rawValue === ''}
          >
            Clear
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={resetForm}>
            Reset
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <section aria-label="Convert from" className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
          <span className="eyebrow">From</span>
          <Field label="Value" htmlFor="wc-value" className="mt-3">
            <input
              id="wc-value"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              spellCheck={false}
              value={rawValue}
              onChange={(event) => setForm({ ...form, value: event.target.value })}
              placeholder="Enter a weight"
              aria-describedby="wc-value-hint"
              aria-invalid={inputError ? true : undefined}
              className="input tabular-nums"
            />
          </Field>
          <p id="wc-value-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Type a mass in either system; commas and minus signs are allowed.
          </p>
          <Field label="From unit" htmlFor="wc-from" className="mt-3">
            <select
              id="wc-from"
              value={fromUnit.id}
              onChange={(event) => setForm({ ...form, from: event.target.value as WeightUnitId })}
              className="select"
            >
              {WEIGHT_UNITS.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {optionLabel(unit)}
                </option>
              ))}
            </select>
          </Field>
        </section>

        <section aria-label="Convert to" className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="eyebrow">To</span>
          <Field label="To unit" htmlFor="wc-to" className="mt-3">
            <select
              id="wc-to"
              value={toUnit.id}
              onChange={(event) => setForm({ ...form, to: event.target.value as WeightUnitId })}
              className="select"
            >
              {WEIGHT_UNITS.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {optionLabel(unit)}
                </option>
              ))}
            </select>
          </Field>
          <OutputBox
            label="Result"
            value={hasResult ? `${formatWeight(result)} ${toUnit.symbol}` : ''}
            placeholder="—"
            minHeight="min-h-[92px]"
            copyLabel="Copy result"
            className="mt-3 [&_pre]:flex [&_pre]:items-center [&_pre]:text-2xl [&_pre]:font-semibold [&_pre]:leading-tight [&_pre]:tracking-tight sm:[&_pre]:text-3xl"
          />
        </section>
      </div>

      {inputError ? <ErrorNote>{inputError}</ErrorNote> : null}

      <p className="sr-only" role="status" aria-live="polite">
        {liveMessage}
      </p>

      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="min-w-0 text-sm leading-relaxed text-slate-800">
            <span className="font-semibold text-slate-900">
              {hasResult ? 'Conversion: ' : 'Unit relationship: '}
            </span>
            <span className="tabular-nums">{hasResult ? equation : relation}</span>
          </p>
          {hasResult ? <CopyButton text={equation} label="Copy equation" /> : null}
        </div>
        {hasResult && relation !== equation ? (
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Unit factor: <span className="font-medium tabular-nums text-slate-700">{relation}</span>. The entered
            mass is multiplied by the source unit’s gram factor and divided by the target factor, so the result is
            exact before display rounding.
          </p>
        ) : (
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Metric units scale by powers of ten, while ounces, pounds, stone and US short tons all derive from the
            same standard pound. Enter a mass above to convert it.
          </p>
        )}
      </div>

      <section className="mt-5" aria-labelledby="wc-table-heading">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 id="wc-table-heading" className="text-sm font-semibold text-slate-900">
            All units
          </h3>
          <p className="text-xs text-slate-500">
            {hasResult
              ? `${formatWeight(numeric)} ${weightUnitName(fromUnit, numeric)} in every supported unit`
              : 'Rows fill in as soon as a valid mass is typed'}
          </p>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  Unit
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  Symbol
                </th>
                <th scope="col" className="px-3.5 py-2.5 text-right font-semibold">
                  Value
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => {
                const isFrom = row.unit.id === fromUnit.id;
                const isTo = row.unit.id === toUnit.id;
                return (
                  <tr
                    key={row.unit.id}
                    className={isTo ? 'bg-brand-50/60' : isFrom ? 'bg-slate-50/80' : undefined}
                  >
                    <th scope="row" className="px-3.5 py-2.5 font-medium text-slate-800">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span>{capitalise(row.unit.plural)}</span>
                        {isFrom ? <span className="badge bg-slate-200/80 text-slate-700">from</span> : null}
                        {isTo ? <span className="badge bg-brand-100 text-brand-800">to</span> : null}
                      </span>
                    </th>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-500">{row.unit.symbol}</td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                      {hasResult ? row.formatted : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          Answers keep at most eight significant digits, clearing floating-point echoes such as 14.000000000000002.
        </p>
      </section>
    </div>
  );
}
