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
  VOLUME_BASE_UNIT,
  VOLUME_UNITS,
  convertVolume,
  convertVolumeAll,
  formatVolume,
  getVolumeUnit,
  type VolumeUnit,
  type VolumeUnitDef,
} from '@/tools/converters/volume-converter';

interface VolumeForm {
  value: string;
  from: VolumeUnit;
  to: VolumeUnit;
}

const SAMPLE: VolumeForm = { value: '2', from: 'l', to: 'us-gal' };

const UNIT_GROUPS = (() => {
  const groups: Array<{ label: string; units: VolumeUnitDef[] }> = [];
  for (const unit of VOLUME_UNITS) {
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

export default function VolumeConverterTool() {
  const [form, setForm, resetForm] = useReset<VolumeForm>(SAMPLE);
  const { value, from, to } = form;

  const parsed = toNumber(value);
  const hasInput = value.trim() !== '';
  const isNumeric = hasInput && Number.isFinite(parsed);
  const fromUnit = getVolumeUnit(from);
  const toUnit = getVolumeUnit(to);

  const result = useMemo(
    () => (isNumeric && fromUnit && toUnit ? convertVolume(parsed, from, to) : null),
    [isNumeric, parsed, from, to, fromUnit, toUnit],
  );
  const rows = useMemo(
    () => (isNumeric && fromUnit ? convertVolumeAll(parsed, from) : null),
    [isNumeric, parsed, from, fromUnit],
  );

  const error = !hasInput || !isNumeric
    ? hasInput
      ? 'Enter a valid number to convert, such as 2, 0.75 or 250.'
      : null
    : result === null || rows === null
      ? 'This value is too large to convert between the selected units. Try a smaller number.'
      : null;

  const ready = result !== null && rows !== null && Boolean(fromUnit && toUnit);
  const resultText = result !== null && toUnit ? `${formatVolume(result)} ${toUnit.symbol}` : '';
  const baseRow = rows?.find((row) => row.unit === VOLUME_BASE_UNIT) ?? null;
  const formulaText =
    result !== null && fromUnit && toUnit
      ? `${formatVolume(parsed, 12)} ${fromUnit.symbol} × ${formatVolume(fromUnit.factor, 12)} ÷ ${formatVolume(toUnit.factor, 12)} = ${formatVolume(result)} ${toUnit.symbol}`
      : '';
  const showNegativeNote = isNumeric && parsed < 0 && ready;

  useToolUsed('volume-converter', ready);
  const spokenStatus = useDebouncedValue(
    result !== null && fromUnit && toUnit
      ? `${formatVolume(parsed, 12)} ${fromUnit.symbol} equals ${formatVolume(result)} ${toUnit.symbol}.`
      : '',
    600,
  );

  function updateValue(next: string) {
    setForm({ ...form, value: next });
  }

  function updateFrom(next: VolumeUnit) {
    setForm({ ...form, from: next });
  }

  function updateTo(next: VolumeUnit) {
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
          <p className="eyebrow">Volume converter</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
            Convert litres, US customary units and imperial gallons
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
            label="Value to convert"
            htmlFor="vc-value"
            hint="Enter any amount — decimals and negative numbers are accepted."
          >
            <input
              id="vc-value"
              type="number"
              inputMode="decimal"
              step="any"
              value={value}
              onChange={(event) => updateValue(event.target.value)}
              placeholder="0"
              aria-describedby="vc-value-hint"
              aria-invalid={error ? true : undefined}
              className="input tabular-nums"
            />
          </Field>

          <div className="mt-4">
            <div className="mb-1.5 flex min-h-[30px] items-center">
              <label htmlFor="vc-from" className="label mb-0">
                From unit
              </label>
            </div>
            <select
              id="vc-from"
              className="select"
              value={from}
              onChange={(event) => {
                const next = getVolumeUnit(event.target.value);
                if (next) updateFrom(next.id);
              }}
            >
              <UnitOptions />
            </select>
          </div>
        </div>

        <div className="min-w-0">
          <div className="mb-1.5 flex min-h-[30px] flex-wrap items-center justify-between gap-2">
            <label htmlFor="vc-to" className="label mb-0">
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
            id="vc-to"
            className="select"
            value={to}
            onChange={(event) => {
              const next = getVolumeUnit(event.target.value);
              if (next) updateTo(next.id);
            }}
          >
            <UnitOptions />
          </select>

          <div className="mt-4">
            <OutputBox
              label={toUnit ? `Result (${toUnit.symbol})` : 'Result'}
              value={resultText}
              placeholder="—"
              minHeight="min-h-[104px]"
            />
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
            <span className="text-slate-500">Enter a value above to see the calculation worked through litres.</span>
          )}
        </p>
        {formulaText ? <CopyButton text={formulaText} label="Copy formula" /> : null}
      </div>

      {showNegativeNote ? (
        <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
          Negative values are converted mathematically as pure numbers. A physical volume cannot be below zero, so treat
          a negative result as a difference rather than an amount.
        </p>
      ) : null}

      <section className="mt-5" aria-labelledby="vc-table-heading">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 id="vc-table-heading" className="text-sm font-semibold text-slate-900">
            Every volume unit
          </h3>
          <p className="text-xs text-slate-500">
            {rows && fromUnit ? (
              <>
                <span className="font-medium tabular-nums text-slate-700">
                  {formatVolume(parsed, 10)} {fromUnit.symbol}
                </span>{' '}
                expressed in all {VOLUME_UNITS.length} units
              </>
            ) : (
              'Enter a valid value to fill this reference table'
            )}
          </p>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[280px] text-left text-sm">
            <caption className="sr-only">Your value converted into every supported volume unit</caption>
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
        <span className="font-semibold text-slate-800">US vs Imperial: </span>
        US customary units come from the US liquid gallon (231 in³ = 3.785411784 L), while the imperial gallon is the UK
        definition of 4.54609 L. One US gallon is about 0.833 imperial gallons, so check which gallon a recipe, fuel
        figure or product label uses before converting.
      </p>

      <p className="sr-only" role="status" aria-live="polite">
        {spokenStatus}
      </p>
    </div>
  );
}
