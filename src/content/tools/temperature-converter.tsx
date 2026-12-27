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
  TEMPERATURE_UNITS,
  convertTemperature,
  convertTemperatureAll,
  formatTemperature,
  getTemperatureUnit,
  temperatureFormula,
  temperatureStatement,
  type TemperatureUnit,
  type TemperatureUnitId,
} from '@/tools/converters/temperature-converter';

interface TemperatureForm {
  value: string;
  from: TemperatureUnitId;
  to: TemperatureUnitId;
}

const DEFAULT_FORM: TemperatureForm = { value: '25', from: 'c', to: 'f' };

function optionLabel(unit: TemperatureUnit): string {
  return `${unit.name} (${unit.symbol})`;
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

export default function TemperatureConverterTool() {
  const [form, setForm, resetForm] = useReset<TemperatureForm>(DEFAULT_FORM);
  const { value: rawValue, from, to } = form;

  const fromUnit = getTemperatureUnit(from) ?? TEMPERATURE_UNITS[0];
  const toUnit = getTemperatureUnit(to) ?? TEMPERATURE_UNITS[0];
  const empty = rawValue.trim() === '';
  const numeric = toNumber(rawValue);
  const numericValid = !empty && Number.isFinite(numeric);

  const conversion = useMemo(
    () => convertTemperature(numericValid ? numeric : NaN, fromUnit.id, toUnit.id),
    [numericValid, numeric, fromUnit.id, toUnit.id],
  );
  const rows = useMemo(
    () => convertTemperatureAll(numericValid ? numeric : NaN, fromUnit.id),
    [numericValid, numeric, fromUnit.id],
  );
  const formula = useMemo(() => temperatureFormula(fromUnit.id, toUnit.id), [fromUnit.id, toUnit.id]);

  const hasResult = numericValid && Number.isFinite(conversion.value);
  const belowZero = hasResult && conversion.belowAbsoluteZero;
  const statement = hasResult ? temperatureStatement(numeric, fromUnit.id, toUnit.id) : '';
  const inputError =
    !empty && !numericValid
      ? 'Enter a valid temperature as a number — for example 25, −40 or 98.6.'
      : numericValid && !hasResult
        ? 'That reading is too large to convert. Try a smaller temperature.'
        : null;

  useToolUsed('temperature-converter', hasResult);
  const liveMessage = useDebouncedValue(
    hasResult
      ? `${statement}${belowZero ? '. Warning: this temperature is below absolute zero and is not physically possible.' : ''}`
      : '',
    600,
  );

  function handleSwap() {
    setForm({ ...form, from: toUnit.id, to: fromUnit.id });
  }

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600">
          Convert a temperature across Celsius, Fahrenheit, Kelvin and Rankine — with a warning below absolute zero.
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
          <Field label="Temperature" htmlFor="tc-value" className="mt-3">
            <input
              id="tc-value"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              spellCheck={false}
              value={rawValue}
              onChange={(event) => setForm({ ...form, value: event.target.value })}
              placeholder="Enter a temperature"
              aria-describedby="tc-value-hint"
              aria-invalid={inputError ? true : undefined}
              className="input tabular-nums"
            />
          </Field>
          <p id="tc-value-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Negative readings such as −40 are fine; absolute zero sits at −273.15 °C or 0 K.
          </p>
          <Field label="From scale" htmlFor="tc-from" className="mt-3">
            <select
              id="tc-from"
              value={fromUnit.id}
              onChange={(event) => setForm({ ...form, from: event.target.value as TemperatureUnitId })}
              className="select"
            >
              {TEMPERATURE_UNITS.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {optionLabel(unit)}
                </option>
              ))}
            </select>
          </Field>
        </section>

        <section aria-label="Convert to" className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="eyebrow">To</span>
          <Field label="To scale" htmlFor="tc-to" className="mt-3">
            <select
              id="tc-to"
              value={toUnit.id}
              onChange={(event) => setForm({ ...form, to: event.target.value as TemperatureUnitId })}
              className="select"
            >
              {TEMPERATURE_UNITS.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {optionLabel(unit)}
                </option>
              ))}
            </select>
          </Field>
          <OutputBox
            label="Result"
            value={hasResult ? `${formatTemperature(conversion.value)} ${toUnit.symbol}` : ''}
            placeholder="—"
            minHeight="min-h-[92px]"
            copyLabel="Copy result"
            className="mt-3 [&_pre]:flex [&_pre]:items-center [&_pre]:text-2xl [&_pre]:font-semibold [&_pre]:leading-tight [&_pre]:tracking-tight sm:[&_pre]:text-3xl"
          />
        </section>
      </div>

      {inputError ? <ErrorNote>{inputError}</ErrorNote> : null}

      {belowZero ? (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
          <svg
            viewBox="0 0 24 24"
            className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
            <path d="M12 9v4M12 17h.01" />
          </svg>
          <p className="min-w-0">
            <span className="font-semibold">Below absolute zero.</span> {formatTemperature(numeric)}{' '}
            {fromUnit.symbol} is colder than −273.15 °C (0 K), which is not physically possible. The answer above is
            a mathematical extrapolation and is shown for reference only.
          </p>
        </div>
      ) : null}

      <p className="sr-only" role="status" aria-live="polite">
        {liveMessage}
      </p>

      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="min-w-0 text-sm leading-relaxed text-slate-800">
            <span className="font-semibold text-slate-900">{hasResult ? 'Conversion: ' : 'Formula: '}</span>
            <span className="tabular-nums">{hasResult ? statement : formula}</span>
          </p>
          {hasResult ? <CopyButton text={statement} label="Copy equation" /> : null}
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
          {hasResult ? (
            <>
              Rule applied: <span className="font-medium tabular-nums text-slate-700">{formula}</span>. Temperature
              scales need an offset as well as a factor, so every reading is routed through Celsius before it
              reaches the target scale.
            </>
          ) : (
            <>
              Temperature scales need an offset as well as a factor, so every reading is routed through Celsius
              before it reaches the target scale. Enter a temperature to see this rule applied.
            </>
          )}
        </p>
      </div>

      <section className="mt-5" aria-labelledby="tc-table-heading">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 id="tc-table-heading" className="text-sm font-semibold text-slate-900">
            All scales
          </h3>
          <p className="text-xs text-slate-500">
            {hasResult
              ? `${formatTemperature(numeric)} ${fromUnit.symbol} on every supported scale`
              : 'All four scales appear here once a value is entered'}
          </p>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  Scale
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
                        <span>{row.unit.name}</span>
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
          Each scale has its own zero point, so answers are rounded to at most eight significant digits. When a
          reading falls below absolute zero, every row is flagged by the amber warning above.
        </p>
      </section>
    </div>
  );
}
