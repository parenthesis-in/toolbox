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
  POWER_BASE_SYMBOL,
  POWER_BASE_UNIT,
  POWER_UNITS,
  convertPower,
  convertPowerAll,
  formatPower,
  getPowerUnit,
  powerRelation,
  powerStatement,
  type PowerUnit,
  type PowerUnitId,
} from '@/tools/converters/power-converter';

interface PowerForm {
  value: string;
  from: PowerUnitId;
  to: PowerUnitId;
}

const DEFAULT_FORM: PowerForm = { value: '1', from: 'kw', to: 'hp' };

const UNIT_GROUPS = (() => {
  const groups: Array<{ label: string; units: PowerUnit[] }> = [];
  for (const unit of POWER_UNITS) {
    const existing = groups.find((group) => group.label === unit.group);
    if (existing) existing.units.push(unit);
    else groups.push({ label: unit.group, units: [unit] });
  }
  return groups;
})();

function UnitOptions() {
  return (
    <>
      {UNIT_GROUPS.map((group) => (
        <optgroup key={group.label} label={group.label}>
          {group.units.map((unit) => (
            <option key={unit.id} value={unit.id}>
              {unit.label} · {unit.symbol}
            </option>
          ))}
        </optgroup>
      ))}
    </>
  );
}

/** "1 hp = 745.69987 W", or a plain note when the unit is the watt itself. */
function factorLabel(unit: PowerUnit): string {
  if (unit.id === POWER_BASE_UNIT) return `1 ${unit.symbol} is the base unit`;
  return `1 ${unit.symbol} = ${formatPower(unit.factor)} ${POWER_BASE_SYMBOL}`;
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

export default function PowerConverterTool() {
  const [form, setForm, resetForm] = useReset<PowerForm>(DEFAULT_FORM);
  const { value: rawValue, from, to } = form;

  const fromUnit = getPowerUnit(from) ?? POWER_UNITS[0];
  const toUnit = getPowerUnit(to) ?? POWER_UNITS[0];
  const empty = rawValue.trim() === '';
  const numeric = toNumber(rawValue);
  const numericValid = !empty && Number.isFinite(numeric);

  const result = useMemo(
    () => (numericValid ? convertPower(numeric, fromUnit.id, toUnit.id) : NaN),
    [numericValid, numeric, fromUnit.id, toUnit.id],
  );
  const rows = useMemo(
    () => convertPowerAll(numericValid ? numeric : NaN, fromUnit.id),
    [numericValid, numeric, fromUnit.id],
  );
  const relation = useMemo(() => powerRelation(fromUnit.id, toUnit.id), [fromUnit.id, toUnit.id]);

  const hasResult = numericValid && Number.isFinite(result);
  const equation = hasResult ? powerStatement(numeric, fromUnit.id, toUnit.id) : '';
  const factorNote =
    fromUnit.id === toUnit.id
      ? `${factorLabel(fromUnit)}.`
      : `${factorLabel(fromUnit)}, and ${factorLabel(toUnit)}.`;
  const inputError =
    !empty && !numericValid
      ? 'Enter a valid number — digits, an optional decimal point and a minus sign if needed.'
      : numericValid && !hasResult
        ? 'That number is too large to convert between these power units. Try a smaller value.'
        : null;

  useToolUsed('power-converter', hasResult);
  const liveMessage = useDebouncedValue(hasResult ? equation : '', 600);

  function handleSwap() {
    setForm({ ...form, from: toUnit.id, to: fromUnit.id });
  }

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600">
          Type a power value and pick two units — the answer, equation and all-units table update as you type.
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
          <Field label="Value" htmlFor="pw-value" className="mt-3">
            <input
              id="pw-value"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              spellCheck={false}
              value={rawValue}
              onChange={(event) => setForm({ ...form, value: event.target.value })}
              placeholder="Enter a power value"
              aria-describedby="pw-value-hint"
              aria-invalid={inputError ? true : undefined}
              className="input tabular-nums"
            />
          </Field>
          <p id="pw-value-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Decimals and negative values are accepted; commas can separate thousands.
          </p>
          <Field label="From unit" htmlFor="pw-from" className="mt-3">
            <select
              id="pw-from"
              value={fromUnit.id}
              aria-describedby={fromUnit.note ? 'pw-from-note' : undefined}
              onChange={(event) => setForm({ ...form, from: event.target.value as PowerUnitId })}
              className="select"
            >
              <UnitOptions />
            </select>
          </Field>
          {fromUnit.note ? (
            <p id="pw-from-note" className="mt-1.5 text-xs leading-relaxed text-slate-500">
              {fromUnit.note}
            </p>
          ) : null}
        </section>

        <section aria-label="Convert to" className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="eyebrow">To</span>
          <Field label="To unit" htmlFor="pw-to" className="mt-3">
            <select
              id="pw-to"
              value={toUnit.id}
              aria-describedby={toUnit.note ? 'pw-to-note' : undefined}
              onChange={(event) => setForm({ ...form, to: event.target.value as PowerUnitId })}
              className="select"
            >
              <UnitOptions />
            </select>
          </Field>
          {toUnit.note ? (
            <p id="pw-to-note" className="mt-1.5 text-xs leading-relaxed text-slate-500">
              {toUnit.note}
            </p>
          ) : null}
          <OutputBox
            label={`Result (${toUnit.symbol})`}
            value={hasResult ? `${formatPower(result)} ${toUnit.symbol}` : ''}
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
            <span className="font-medium tabular-nums text-slate-700">{factorNote}</span> Both units are first
            scaled to watts, and rounding happens only when the answer is displayed.
          </p>
        ) : (
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Each power unit is defined by a fixed number of watts — {factorNote} Enter a value above to see the
            conversion worked through.
          </p>
        )}
      </div>

      <section className="mt-5" aria-labelledby="pw-table-heading">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 id="pw-table-heading" className="text-sm font-semibold text-slate-900">
            All power units
          </h3>
          <p className="text-xs text-slate-500">
            {numericValid
              ? `${formatPower(numeric)} ${fromUnit.symbol} expressed in every supported power unit`
              : 'Rows fill with values once a number is entered'}
          </p>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[440px] text-left text-sm">
            <caption className="sr-only">Your power value converted into every supported power unit</caption>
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
          above. Mechanical horsepower (hp) and metric horsepower (PS) are separate rows because they differ by about
          1.4%.
        </p>
      </section>
    </div>
  );
}
