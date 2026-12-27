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
  DATA_STORAGE_BASE_UNIT,
  DATA_STORAGE_UNITS,
  convertDataStorage,
  convertDataStorageAll,
  formatDataStorage,
  getDataStorageUnit,
  type DataStorageUnit,
  type DataStorageUnitDef,
} from '@/tools/converters/data-storage-converter';

interface DataStorageForm {
  value: string;
  from: DataStorageUnit;
  to: DataStorageUnit;
}

const SAMPLE: DataStorageForm = { value: '1', from: 'gb', to: 'mib' };

const GROUP_TITLES: Record<string, string> = {
  'Base units': 'Base units — bits and bytes',
  'Decimal (SI)': 'Decimal SI — steps of 1,000 bytes',
  'Binary (IEC)': 'Binary IEC — steps of 1,024 bytes',
};

const UNIT_GROUPS = (() => {
  const groups: Array<{ label: string; title: string; units: DataStorageUnitDef[] }> = [];
  for (const unit of DATA_STORAGE_UNITS) {
    const existing = groups.find((group) => group.label === unit.group);
    if (existing) existing.units.push(unit);
    else groups.push({ label: unit.group, title: GROUP_TITLES[unit.group] ?? unit.group, units: [unit] });
  }
  return groups;
})();

function UnitOptions() {
  return (
    <>
      {UNIT_GROUPS.map((group) => (
        <optgroup key={group.label} label={group.title}>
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

export default function DataStorageConverterTool() {
  const [form, setForm, resetForm] = useReset<DataStorageForm>(SAMPLE);
  const { value, from, to } = form;

  const parsed = toNumber(value);
  const hasInput = value.trim() !== '';
  const isNumeric = hasInput && Number.isFinite(parsed);
  const fromUnit = getDataStorageUnit(from);
  const toUnit = getDataStorageUnit(to);

  const result = useMemo(
    () => (isNumeric && fromUnit && toUnit ? convertDataStorage(parsed, from, to) : null),
    [isNumeric, parsed, from, to, fromUnit, toUnit],
  );
  const rows = useMemo(
    () => (isNumeric && fromUnit ? convertDataStorageAll(parsed, from) : null),
    [isNumeric, parsed, from, fromUnit],
  );

  const error = !hasInput || !isNumeric
    ? hasInput
      ? 'Enter a valid number to convert, such as 1, 500 or 2.5.'
      : null
    : result === null || rows === null
      ? 'This value is too large to convert between the selected units. Try a smaller number.'
      : null;

  const ready = result !== null && rows !== null && Boolean(fromUnit && toUnit);
  const resultText = result !== null && toUnit ? `${formatDataStorage(result)} ${toUnit.symbol}` : '';
  const baseRow = rows?.find((row) => row.unit === DATA_STORAGE_BASE_UNIT) ?? null;
  const formulaText =
    result !== null && fromUnit && toUnit
      ? `${formatDataStorage(parsed, 12)} ${fromUnit.symbol} × ${formatDataStorage(fromUnit.factor, 12)} ÷ ${formatDataStorage(toUnit.factor, 12)} = ${formatDataStorage(result)} ${toUnit.symbol}`
      : '';
  const showNegativeNote = isNumeric && parsed < 0 && ready;

  useToolUsed('data-storage-converter', ready);
  const spokenStatus = useDebouncedValue(
    result !== null && fromUnit && toUnit
      ? `${formatDataStorage(parsed, 12)} ${fromUnit.symbol} equals ${formatDataStorage(result)} ${toUnit.symbol}.`
      : '',
    600,
  );

  function updateValue(next: string) {
    setForm({ ...form, value: next });
  }

  function updateFrom(next: DataStorageUnit) {
    setForm({ ...form, from: next });
  }

  function updateTo(next: DataStorageUnit) {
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
          <p className="eyebrow">Data storage converter</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
            Convert decimal SI and binary IEC data sizes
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
            label="Size to convert"
            htmlFor="dsc-value"
            hint="Enter any size — decimals and negative values are accepted."
          >
            <input
              id="dsc-value"
              type="number"
              inputMode="decimal"
              step="any"
              value={value}
              onChange={(event) => updateValue(event.target.value)}
              placeholder="0"
              aria-describedby="dsc-value-hint"
              aria-invalid={error ? true : undefined}
              className="input tabular-nums"
            />
          </Field>

          <div className="mt-4">
            <div className="mb-1.5 flex min-h-[30px] items-center">
              <label htmlFor="dsc-from" className="label mb-0">
                From unit
              </label>
            </div>
            <select
              id="dsc-from"
              className="select"
              value={from}
              onChange={(event) => {
                const next = getDataStorageUnit(event.target.value);
                if (next) updateFrom(next.id);
              }}
            >
              <UnitOptions />
            </select>
          </div>
        </div>

        <div className="min-w-0">
          <div className="mb-1.5 flex min-h-[30px] flex-wrap items-center justify-between gap-2">
            <label htmlFor="dsc-to" className="label mb-0">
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
            id="dsc-to"
            className="select"
            value={to}
            onChange={(event) => {
              const next = getDataStorageUnit(event.target.value);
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
            <span className="text-slate-500">Enter a value above to see the calculation worked through bytes.</span>
          )}
        </p>
        {formulaText ? <CopyButton text={formulaText} label="Copy formula" /> : null}
      </div>

      {showNegativeNote ? (
        <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
          Negative sizes are converted as pure numbers, which can be useful for a change in free space. Physical
          storage capacities themselves never fall below zero.
        </p>
      ) : null}

      <section className="mt-5" aria-labelledby="dsc-table-heading">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 id="dsc-table-heading" className="text-sm font-semibold text-slate-900">
            Every data storage unit
          </h3>
          <p className="text-xs text-slate-500">
            {rows && fromUnit ? (
              <>
                <span className="font-medium tabular-nums text-slate-700">
                  {formatDataStorage(parsed, 10)} {fromUnit.symbol}
                </span>{' '}
                expressed in all {DATA_STORAGE_UNITS.length} units
              </>
            ) : (
              'Enter a valid value to fill this reference table'
            )}
          </p>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[460px] text-left text-sm">
            <caption className="sr-only">Your data size converted into every supported storage unit</caption>
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  Unit
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  System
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
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-xs text-slate-500">{row.group}</td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-900">
                      {row.formatted}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={3} className="px-3.5 py-4 text-sm text-slate-500">
                    —
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <p className="mt-4 rounded-lg bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
        <span className="font-semibold text-slate-800">Decimal vs binary: </span>
        SI units step by 1,000 (1 KB = 1,000 B, 1 GB = 1,000,000,000 B), while IEC units step by 1,024 (1 KiB = 1,024
        B, 1 GiB = 1,073,741,824 B). Drive makers usually quote decimal capacities, but many operating systems report
        binary sizes, which is why a 1 TB drive appears as roughly 931 GiB.
      </p>

      <p className="sr-only" role="status" aria-live="polite">
        {spokenStatus}
      </p>
    </div>
  );
}
