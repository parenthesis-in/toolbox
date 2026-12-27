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
  SPEED_BASE_UNIT,
  SPEED_UNITS,
  convertSpeed,
  convertSpeedAll,
  formatSpeed,
  getSpeedUnit,
  type SpeedUnit,
  type SpeedUnitDef,
} from '@/tools/converters/speed-converter';

interface SpeedForm {
  value: string;
  from: SpeedUnit;
  to: SpeedUnit;
}

const SAMPLE: SpeedForm = { value: '100', from: 'kmh', to: 'mph' };

const UNIT_GROUPS = (() => {
  const groups: Array<{ label: string; units: SpeedUnitDef[] }> = [];
  for (const unit of SPEED_UNITS) {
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

export default function SpeedConverterTool() {
  const [form, setForm, resetForm] = useReset<SpeedForm>(SAMPLE);
  const { value, from, to } = form;

  const parsed = toNumber(value);
  const hasInput = value.trim() !== '';
  const isNumeric = hasInput && Number.isFinite(parsed);
  const fromUnit = getSpeedUnit(from);
  const toUnit = getSpeedUnit(to);

  const result = useMemo(
    () => (isNumeric && fromUnit && toUnit ? convertSpeed(parsed, from, to) : null),
    [isNumeric, parsed, from, to, fromUnit, toUnit],
  );
  const rows = useMemo(
    () => (isNumeric && fromUnit ? convertSpeedAll(parsed, from) : null),
    [isNumeric, parsed, from, fromUnit],
  );

  const error = !hasInput || !isNumeric
    ? hasInput
      ? 'Enter a valid number to convert, such as 100, 55.5 or 9.81.'
      : null
    : result === null || rows === null
      ? 'This value is too large to convert between the selected units. Try a smaller number.'
      : null;

  const ready = result !== null && rows !== null && Boolean(fromUnit && toUnit);
  const resultText = result !== null && toUnit ? `${formatSpeed(result)} ${toUnit.symbol}` : '';
  const baseRow = rows?.find((row) => row.unit === SPEED_BASE_UNIT) ?? null;
  const formulaText =
    result !== null && fromUnit && toUnit
      ? `${formatSpeed(parsed, 12)} ${fromUnit.symbol} × ${formatSpeed(fromUnit.factor, 12)} ÷ ${formatSpeed(toUnit.factor, 12)} = ${formatSpeed(result)} ${toUnit.symbol}`
      : '';
  const showNegativeNote = isNumeric && parsed < 0 && ready;
  const resultLabel = toUnit
    ? toUnit.note
      ? `Result (${toUnit.symbol}, approximate)`
      : `Result (${toUnit.symbol})`
    : 'Result';

  useToolUsed('speed-converter', ready);
  const spokenStatus = useDebouncedValue(
    result !== null && fromUnit && toUnit
      ? `${formatSpeed(parsed, 12)} ${fromUnit.symbol} equals ${formatSpeed(result)} ${toUnit.symbol}${fromUnit.note || toUnit.note ? ', approximate for Mach' : ''}.`
      : '',
    600,
  );

  function updateValue(next: string) {
    setForm({ ...form, value: next });
  }

  function updateFrom(next: SpeedUnit) {
    setForm({ ...form, from: next });
  }

  function updateTo(next: SpeedUnit) {
    setForm({ ...form, to: next });
  }

  function swapUnits() {
    setForm({ ...form, from: form.to, to: form.from });
  }

  function clearValue() {
    setForm({ ...form, value: '' });
  }

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow">Speed converter</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
            Convert metric, US, nautical and Mach speeds
          </h2>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className="btn btn-ghost btn-sm" onClick={clearValue} disabled={value === ''}>
            Clear value
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={resetForm}>
            Reset sample
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 sm:gap-6">
        <div className="min-w-0">
          <Field
            label="Speed to convert"
            htmlFor="spc-value"
            hint="Enter any speed — decimals and negative values are accepted."
          >
            <input
              id="spc-value"
              type="number"
              inputMode="decimal"
              step="any"
              value={value}
              onChange={(event) => updateValue(event.target.value)}
              placeholder="0"
              aria-describedby="spc-value-hint"
              aria-invalid={error ? true : undefined}
              className="input tabular-nums"
            />
          </Field>

          <div className="mt-4">
            <div className="mb-1.5 flex min-h-[30px] items-center">
              <label htmlFor="spc-from" className="label mb-0">
                From unit
              </label>
            </div>
            <select
              id="spc-from"
              className="select"
              value={from}
              aria-describedby={fromUnit?.note ? 'spc-from-note' : undefined}
              onChange={(event) => {
                const next = getSpeedUnit(event.target.value);
                if (next) updateFrom(next.id);
              }}
            >
              <UnitOptions />
            </select>
            {fromUnit?.note ? (
              <p id="spc-from-note" className="mt-1.5 text-xs leading-relaxed text-amber-700">
                {fromUnit.note}
              </p>
            ) : null}
          </div>
        </div>

        <div className="min-w-0">
          <div className="mb-1.5 flex min-h-[30px] flex-wrap items-center justify-between gap-2">
            <label htmlFor="spc-to" className="label mb-0">
              To unit
            </label>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={swapUnits}
              aria-label="Swap the From and To units"
            >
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
                <path d="m17 3 4 4-4 4" />
                <path d="M21 7H7" />
                <path d="m7 21-4-4 4-4" />
                <path d="M3 17h14" />
              </svg>
              Swap
            </button>
          </div>
          <select
            id="spc-to"
            className="select"
            value={to}
            aria-describedby={toUnit?.note ? 'spc-to-note' : undefined}
            onChange={(event) => {
              const next = getSpeedUnit(event.target.value);
              if (next) updateTo(next.id);
            }}
          >
            <UnitOptions />
          </select>
          {toUnit?.note ? (
            <p id="spc-to-note" className="mt-1.5 text-xs leading-relaxed text-amber-700">
              {toUnit.note}
            </p>
          ) : null}

          <div className="mt-4">
            <OutputBox label={resultLabel} value={resultText} placeholder="—" minHeight="min-h-[104px]" />
            {baseRow ? (
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Base unit:{' '}
                <span className="font-medium tabular-nums text-slate-700">
                  {baseRow.formatted} {baseRow.symbol}
                </span>{' '}
                · shown values are rounded to 8 significant digits.
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <ErrorNote>{error}</ErrorNote>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <p className="min-w-0 flex-1 break-words text-sm leading-relaxed text-slate-700">
          <span className="font-semibold text-slate-900">Formula: </span>
          {formulaText ? (
            <span className="tabular-nums">{formulaText}</span>
          ) : (
            <span className="text-slate-500">
              Enter a value above to see the calculation worked through metres per second.
            </span>
          )}
        </p>
        {formulaText ? <CopyButton text={formulaText} label="Copy formula" /> : null}
      </div>

      {showNegativeNote ? (
        <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
          Negative speeds are converted as pure numbers, which is handy for a headwind or a closing speed. Read a
          negative result as a direction or difference rather than a speed along a route.
        </p>
      ) : null}

      <section className="mt-5" aria-labelledby="spc-table-heading">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 id="spc-table-heading" className="text-sm font-semibold text-slate-900">
            Every speed unit
          </h3>
          <p className="text-xs text-slate-500">
            {rows && fromUnit ? (
              <>
                <span className="font-medium tabular-nums text-slate-700">
                  {formatSpeed(parsed, 10)} {fromUnit.symbol}
                </span>{' '}
                expressed in all {SPEED_UNITS.length} units
              </>
            ) : (
              'Enter a valid value to fill this reference table'
            )}
          </p>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[280px] text-left text-sm">
            <caption className="sr-only">Your speed converted into every supported speed unit</caption>
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  Unit
                </th>
                <th scope="col" className="px-3.5 py-2.5 text-right font-semibold">
                  Value
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows ? (
                rows.map((row) => (
                  <tr key={row.unit} className={row.unit === to ? 'bg-brand-50/70' : undefined}>
                    <th scope="row" className="px-3.5 py-2.5 font-medium text-slate-700">
                      <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                        <span>
                          {row.label} <span className="font-normal text-slate-400">({row.symbol})</span>
                        </span>
                        {row.unit === from ? (
                          <span className="badge bg-slate-100 text-[10px] text-slate-600">From</span>
                        ) : null}
                        {row.unit === to ? (
                          <span className="badge bg-brand-100 text-[10px] text-brand-800">To</span>
                        ) : null}
                        {row.note ? (
                          <span className="badge bg-amber-50 text-[10px] text-amber-700 ring-1 ring-amber-200">
                            Approx.
                          </span>
                        ) : null}
                      </span>
                    </th>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-900">
                      {row.formatted}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={2} className="px-3.5 py-4 text-sm text-slate-500">
                    —
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <p className="mt-4 rounded-lg bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
        <span className="font-semibold text-slate-800">About Mach: </span>
        Mach is an approximation based on the speed of sound at sea level (15 °C), about 340.29 m/s or 1,225.04 km/h.
        Sound travels more slowly in cold air and faster in warm air, so aircraft Mach numbers are normally quoted for a
        stated altitude.
      </p>

      <p className="sr-only" role="status" aria-live="polite">
        {spokenStatus}
      </p>
    </div>
  );
}
