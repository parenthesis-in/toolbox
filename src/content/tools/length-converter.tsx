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
  LENGTH_UNITS,
  convertLength,
  convertLengthAll,
  formatLength,
  getLengthUnit,
  lengthRelation,
  lengthStatement,
  lengthUnitName,
  type LengthUnit,
  type LengthUnitId,
} from '@/tools/converters/length-converter';

interface LengthForm {
  value: string;
  from: LengthUnitId;
  to: LengthUnitId;
}

const DEFAULT_FORM: LengthForm = { value: '1', from: 'km', to: 'mi' };

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function optionLabel(unit: LengthUnit): string {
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

export default function LengthConverterTool() {
  const [form, setForm, resetForm] = useReset<LengthForm>(DEFAULT_FORM);
  const { value: rawValue, from, to } = form;

  const fromUnit = getLengthUnit(from) ?? LENGTH_UNITS[0];
  const toUnit = getLengthUnit(to) ?? LENGTH_UNITS[0];
  const empty = rawValue.trim() === '';
  const numeric = toNumber(rawValue);
  const numericValid = !empty && Number.isFinite(numeric);

  const result = useMemo(
    () => (numericValid ? convertLength(numeric, fromUnit.id, toUnit.id) : NaN),
    [numericValid, numeric, fromUnit.id, toUnit.id],
  );
  const rows = useMemo(
    () => convertLengthAll(numericValid ? numeric : NaN, fromUnit.id),
    [numericValid, numeric, fromUnit.id],
  );
  const relation = useMemo(() => lengthRelation(fromUnit.id, toUnit.id), [fromUnit.id, toUnit.id]);

  const hasResult = numericValid && Number.isFinite(result);
  const equation = hasResult ? lengthStatement(numeric, fromUnit.id, toUnit.id) : '';
  const inputError =
    !empty && !numericValid
      ? 'Enter a valid number — digits, an optional decimal point and a minus sign if needed.'
      : numericValid && !hasResult
        ? 'That number is too large to convert. Try a smaller value.'
        : null;

  useToolUsed('length-converter', hasResult);
  const liveMessage = useDebouncedValue(hasResult ? equation : '', 600);

  function handleSwap() {
    setForm({ ...form, from: toUnit.id, to: fromUnit.id });
  }

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600">
          Choose a value and two units — the answer, equation and table refresh as you type.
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
          <Field label="Value" htmlFor="lc-value" className="mt-3">
            <input
              id="lc-value"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              spellCheck={false}
              value={rawValue}
              onChange={(event) => setForm({ ...form, value: event.target.value })}
              placeholder="Enter a length"
              aria-describedby="lc-value-hint"
              aria-invalid={inputError ? true : undefined}
              className="input tabular-nums"
            />
          </Field>
          <p id="lc-value-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Decimals, thousands separators and negative lengths are accepted.
          </p>
          <Field label="From unit" htmlFor="lc-from" className="mt-3">
            <select
              id="lc-from"
              value={fromUnit.id}
              onChange={(event) => setForm({ ...form, from: event.target.value as LengthUnitId })}
              className="select"
            >
              {LENGTH_UNITS.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {optionLabel(unit)}
                </option>
              ))}
            </select>
          </Field>
        </section>

        <section aria-label="Convert to" className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="eyebrow">To</span>
          <Field label="To unit" htmlFor="lc-to" className="mt-3">
            <select
              id="lc-to"
              value={toUnit.id}
              onChange={(event) => setForm({ ...form, to: event.target.value as LengthUnitId })}
              className="select"
            >
              {LENGTH_UNITS.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {optionLabel(unit)}
                </option>
              ))}
            </select>
          </Field>
          <OutputBox
            label="Result"
            value={hasResult ? `${formatLength(result)} ${toUnit.symbol}` : ''}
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
            Fixed relationship:{' '}
            <span className="font-medium tabular-nums text-slate-700">{relation}</span>. Both units are defined by
            exact factors in metres, so rounding only happens when the answer is displayed.
          </p>
        ) : (
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Every supported unit is tied to the metre by a fixed factor, which is why the relationship above never
            changes. Enter a number to see it applied to your own value.
          </p>
        )}
      </div>

      <section className="mt-5" aria-labelledby="lc-table-heading">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 id="lc-table-heading" className="text-sm font-semibold text-slate-900">
            All units
          </h3>
          <p className="text-xs text-slate-500">
            {hasResult
              ? `${formatLength(numeric)} ${lengthUnitName(fromUnit, numeric)} in every supported unit`
              : 'Rows fill with values once a number is entered'}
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
          Values are rounded to at most eight significant digits, and the highlighted rows mark the units chosen
          above.
        </p>
      </section>
    </div>
  );
}
