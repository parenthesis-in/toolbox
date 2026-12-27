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
  FREQUENCY_BASE_SYMBOL,
  FREQUENCY_BASE_UNIT,
  FREQUENCY_UNITS,
  convertFrequency,
  convertFrequencyAll,
  formatFrequency,
  frequencyRelation,
  frequencyStatement,
  getFrequencyUnit,
  type FrequencyUnit,
  type FrequencyUnitId,
} from '@/tools/converters/frequency-converter';

interface FrequencyForm {
  value: string;
  from: FrequencyUnitId;
  to: FrequencyUnitId;
}

const DEFAULT_FORM: FrequencyForm = { value: '60', from: 'hz', to: 'rpm' };

const UNIT_GROUPS = (() => {
  const groups: Array<{ label: string; units: FrequencyUnit[] }> = [];
  for (const unit of FREQUENCY_UNITS) {
    const existing = groups.find((group) => group.label === unit.group);
    if (existing) existing.units.push(unit);
    else groups.push({ label: unit.group, units: [unit] });
  }
  return groups;
})();

/** Unit labels already carry their symbols, e.g. "Hertz (Hz)" or "Beats per minute (BPM, 1/min)". */
function UnitOptions() {
  return (
    <>
      {UNIT_GROUPS.map((group) => (
        <optgroup key={group.label} label={group.label}>
          {group.units.map((unit) => (
            <option key={unit.id} value={unit.id}>
              {unit.label}
            </option>
          ))}
        </optgroup>
      ))}
    </>
  );
}

/** "1 rpm = 0.016666667 Hz", or a plain note when the unit is the hertz itself. */
function factorLabel(unit: FrequencyUnit): string {
  if (unit.id === FREQUENCY_BASE_UNIT) return `1 ${unit.symbol} is the base unit`;
  return `1 ${unit.symbol} = ${formatFrequency(unit.factor)} ${FREQUENCY_BASE_SYMBOL}`;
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

export default function FrequencyConverterTool() {
  const [form, setForm, resetForm] = useReset<FrequencyForm>(DEFAULT_FORM);
  const { value: rawValue, from, to } = form;

  const fromUnit = getFrequencyUnit(from) ?? FREQUENCY_UNITS[0];
  const toUnit = getFrequencyUnit(to) ?? FREQUENCY_UNITS[0];
  const empty = rawValue.trim() === '';
  const numeric = toNumber(rawValue);
  const numericValid = !empty && Number.isFinite(numeric);

  const result = useMemo(
    () => (numericValid ? convertFrequency(numeric, fromUnit.id, toUnit.id) : NaN),
    [numericValid, numeric, fromUnit.id, toUnit.id],
  );
  const rows = useMemo(
    () => convertFrequencyAll(numericValid ? numeric : NaN, fromUnit.id),
    [numericValid, numeric, fromUnit.id],
  );
  const relation = useMemo(() => frequencyRelation(fromUnit.id, toUnit.id), [fromUnit.id, toUnit.id]);

  const hasResult = numericValid && Number.isFinite(result);
  const equation = hasResult ? frequencyStatement(numeric, fromUnit.id, toUnit.id) : '';
  const factorNote =
    fromUnit.id === toUnit.id
      ? `${factorLabel(fromUnit)}.`
      : `${factorLabel(fromUnit)}, and ${factorLabel(toUnit)}.`;
  const inputError =
    !empty && !numericValid
      ? 'Enter a valid number — digits, an optional decimal point and a minus sign if needed.'
      : numericValid && !hasResult
        ? 'That number is too large to convert between these frequency units. Try a smaller value.'
        : null;

  useToolUsed('frequency-converter', hasResult);
  const liveMessage = useDebouncedValue(hasResult ? equation : '', 600);

  function handleSwap() {
    setForm({ ...form, from: toUnit.id, to: fromUnit.id });
  }

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600">
          Choose a frequency and a pair of units — the result, equation and full comparison table refresh as you
          type.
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
          <Field label="Value" htmlFor="fq-value" className="mt-3">
            <input
              id="fq-value"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              spellCheck={false}
              value={rawValue}
              onChange={(event) => setForm({ ...form, value: event.target.value })}
              placeholder="Enter a frequency"
              aria-describedby="fq-value-hint"
              aria-invalid={inputError ? true : undefined}
              className="input tabular-nums"
            />
          </Field>
          <p id="fq-value-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Enter decimals, thousands separators or negative values if you need them.
          </p>
          <Field label="From unit" htmlFor="fq-from" className="mt-3">
            <select
              id="fq-from"
              value={fromUnit.id}
              aria-describedby={fromUnit.note ? 'fq-from-note' : undefined}
              onChange={(event) => setForm({ ...form, from: event.target.value as FrequencyUnitId })}
              className="select"
            >
              <UnitOptions />
            </select>
          </Field>
          {fromUnit.note ? (
            <p id="fq-from-note" className="mt-1.5 text-xs leading-relaxed text-slate-500">
              {fromUnit.note}
            </p>
          ) : null}
        </section>

        <section aria-label="Convert to" className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="eyebrow">To</span>
          <Field label="To unit" htmlFor="fq-to" className="mt-3">
            <select
              id="fq-to"
              value={toUnit.id}
              aria-describedby={toUnit.note ? 'fq-to-note' : undefined}
              onChange={(event) => setForm({ ...form, to: event.target.value as FrequencyUnitId })}
              className="select"
            >
              <UnitOptions />
            </select>
          </Field>
          {toUnit.note ? (
            <p id="fq-to-note" className="mt-1.5 text-xs leading-relaxed text-slate-500">
              {toUnit.note}
            </p>
          ) : null}
          <OutputBox
            label={`Result (${toUnit.symbol})`}
            value={hasResult ? `${formatFrequency(result)} ${toUnit.symbol}` : ''}
            placeholder="—"
            minHeight="min-h-[92px]"
            copyLabel="Copy result"
            className="mt-3 [&_pre]:flex [&_pre]:items-center [&_pre]:text-2xl [&_pre]:font-semibold [&_pre]:leading-tight [&_pre]:tracking-tight sm:[&_pre]:text-3xl"
          />
        </section>
      </div>

      <ErrorNote>{inputError}</ErrorNote>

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
        {hasResult ? (
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Fixed factors:{' '}
            <span className="font-medium tabular-nums text-slate-700">{factorNote}</span> Every frequency is scaled
            to hertz first, and rounding happens only when the answer is displayed.
          </p>
        ) : (
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Each frequency unit is defined by a fixed number of hertz — {factorNote} Enter a value above to see the
            conversion applied.
          </p>
        )}
      </div>

      <section className="mt-5" aria-labelledby="fq-table-heading">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 id="fq-table-heading" className="text-sm font-semibold text-slate-900">
            All frequency units
          </h3>
          <p className="text-xs text-slate-500">
            {numericValid
              ? `${formatFrequency(numeric)} ${fromUnit.symbol} converted into every supported frequency unit`
              : 'Rows fill with values once a number is entered'}
          </p>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[440px] text-left text-sm">
            <caption className="sr-only">Your frequency converted into every supported frequency unit</caption>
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
                        <span>{row.unit.label}</span>
                        {isFrom ? <span className="badge bg-slate-200/80 text-slate-700">from</span> : null}
                        {isTo ? <span className="badge bg-brand-100 text-brand-800">to</span> : null}
                      </span>
                    </th>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-500">{row.unit.symbol}</td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                      {row.formatted}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          Values are rounded to at most eight significant digits, and the highlighted rows mark the units chosen
          above. rpm and BPM share the same factor, so their rows always match; they stay separate because one
          counts rotations and the other counts beats.
        </p>
      </section>
    </div>
  );
}
