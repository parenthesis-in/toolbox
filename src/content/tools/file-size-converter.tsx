'use client';

import { useMemo } from 'react';
import {
  CopyButton,
  ErrorNote,
  Field,
  OutputBox,
  StatCard,
  useDebouncedValue,
  useReset,
  useToolUsed,
} from '@/components/tool-ui';
import { toNumber } from '@/lib/utils';
import {
  FILE_SIZE_UNITS,
  TRANSFER_SPEEDS,
  convertFileSize,
  convertFileSizeAll,
  formatFileSizeNumber,
  formatTransferTime,
  getFileSizeUnit,
  transferSeconds,
  type FileSizeUnit,
  type FileSizeUnitDef,
} from '@/tools/files/file-size-converter';

interface FileSizeForm {
  value: string;
  from: FileSizeUnit;
  to: FileSizeUnit;
}

const SAMPLE: FileSizeForm = { value: '1', from: 'tb', to: 'gib' };

const SYSTEM_HEADINGS: Record<FileSizeUnitDef['system'], string> = {
  'Decimal SI': 'Decimal SI — powers of 1,000 (1 KB = 1,000 bytes)',
  'Binary IEC': 'Binary IEC — powers of 1,024 (1 KiB = 1,024 bytes)',
};

const UNIT_GROUPS = (() => {
  const groups: Array<{ system: FileSizeUnitDef['system']; heading: string; units: FileSizeUnitDef[] }> = [];
  for (const unit of FILE_SIZE_UNITS) {
    const existing = groups.find((group) => group.system === unit.system);
    if (existing) existing.units.push(unit);
    else groups.push({ system: unit.system, heading: SYSTEM_HEADINGS[unit.system], units: [unit] });
  }
  return groups;
})();

function UnitOptions() {
  return (
    <>
      {UNIT_GROUPS.map((group) => (
        <optgroup key={group.system} label={group.heading}>
          {group.units.map((unit) => (
            <option key={unit.id} value={unit.id}>
              {unit.label} ({unit.symbol})
            </option>
          ))}
        </optgroup>
      ))}
    </>
  );
}

function transferTimeText(bytes: number | null, mbps: number): string {
  if (bytes === null) return '—';
  const seconds = transferSeconds(bytes, mbps);
  return seconds === null ? '—' : formatTransferTime(seconds);
}

export default function FileSizeConverterTool() {
  const [form, setForm, resetForm] = useReset<FileSizeForm>(SAMPLE);
  const { value, from, to } = form;

  const parsed = toNumber(value);
  const hasInput = value.trim() !== '';
  const isNumeric = hasInput && Number.isFinite(parsed);
  const fromUnit = getFileSizeUnit(from);
  const toUnit = getFileSizeUnit(to);

  const result = useMemo(
    () => (isNumeric && fromUnit && toUnit ? convertFileSize(parsed, from, to) : null),
    [isNumeric, parsed, from, to, fromUnit, toUnit],
  );
  const rows = useMemo(
    () => (isNumeric && fromUnit ? convertFileSizeAll(parsed, from) : null),
    [isNumeric, parsed, from, fromUnit],
  );

  const ready = result !== null && rows !== null && Boolean(fromUnit && toUnit);

  // Total size in bytes drives the transfer-time estimates. It can be negative
  // when the user enters a negative change, in which case transferSeconds
  // declines and every estimate reads "—".
  const totalBytes = useMemo(() => {
    if (!isNumeric || !fromUnit) return null;
    const bytes = parsed * fromUnit.bytes;
    return Number.isFinite(bytes) ? bytes : null;
  }, [isNumeric, parsed, fromUnit]);

  const error =
    !hasInput || !isNumeric
      ? hasInput
        ? 'Enter a number such as 1, 0.5 or 250.'
        : null
      : !ready
        ? 'That value is too large to convert between these units. Try a smaller number.'
        : null;

  const resultText = result !== null && toUnit ? `${formatFileSizeNumber(result)} ${toUnit.symbol}` : '';
  const baseRow = rows?.find((row) => row.unit === 'b') ?? null;
  const formulaText =
    result !== null && fromUnit && toUnit
      ? `${formatFileSizeNumber(parsed)} ${fromUnit.symbol} × ${formatFileSizeNumber(fromUnit.bytes)} ÷ ${formatFileSizeNumber(toUnit.bytes)} = ${formatFileSizeNumber(result)} ${toUnit.symbol}`
      : '';
  const fastestText = transferTimeText(totalBytes, 1000);
  const hundredText = transferTimeText(totalBytes, 100);
  const negativeNote = isNumeric && parsed < 0 && ready;

  useToolUsed('file-size-converter', ready);
  const spokenStatus = useDebouncedValue(
    ready && fromUnit && toUnit && result !== null
      ? `${formatFileSizeNumber(parsed)} ${fromUnit.symbol} equals ${formatFileSizeNumber(result)} ${toUnit.symbol}. Estimated transfer time at 1 Gbps is ${fastestText}.`
      : '',
    600,
  );

  function updateValue(next: string) {
    setForm({ ...form, value: next });
  }

  function updateFrom(next: FileSizeUnit) {
    setForm({ ...form, from: next });
  }

  function updateTo(next: FileSizeUnit) {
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
          <p className="eyebrow">File size converter</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
            Convert file sizes and estimate transfer times
          </h2>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className="btn btn-ghost btn-sm" onClick={clearValue} disabled={value === ''}>
            Clear
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={resetForm}>
            Reset sample
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 sm:gap-6">
        <div className="min-w-0">
          <Field
            label="File size"
            htmlFor="fsc-value"
            hint="Decimals, large values and negative changes are all accepted."
          >
            <input
              id="fsc-value"
              type="number"
              inputMode="decimal"
              step="any"
              value={value}
              onChange={(event) => updateValue(event.target.value)}
              placeholder="0"
              aria-describedby="fsc-value-hint"
              aria-invalid={error ? true : undefined}
              className="input tabular-nums"
            />
          </Field>

          <div className="mt-4">
            <label htmlFor="fsc-from" className="label">
              From unit
            </label>
            <select
              id="fsc-from"
              className="select"
              value={from}
              onChange={(event) => {
                const next = getFileSizeUnit(event.target.value);
                if (next) updateFrom(next.id);
              }}
            >
              <UnitOptions />
            </select>
          </div>
        </div>

        <div className="min-w-0">
          <div className="mb-1.5 flex min-h-[30px] flex-wrap items-center justify-between gap-2">
            <label htmlFor="fsc-to" className="label mb-0">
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
            id="fsc-to"
            className="select"
            value={to}
            onChange={(event) => {
              const next = getFileSizeUnit(event.target.value);
              if (next) updateTo(next.id);
            }}
          >
            <UnitOptions />
          </select>

          <div className="mt-4">
            <OutputBox
              label={toUnit ? `Result in ${toUnit.label.toLowerCase()}s (${toUnit.symbol})` : 'Result'}
              value={resultText}
              placeholder="—"
              minHeight="min-h-[104px]"
            />
            {baseRow ? (
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Exactly{' '}
                <span className="font-medium tabular-nums text-slate-700">
                  {baseRow.formatted} bytes
                </span>{' '}
                · values are rounded to 8 significant digits for display.
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <ErrorNote>{error}</ErrorNote>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <p className="min-w-0 flex-1 break-words text-sm leading-relaxed text-slate-700">
          <span className="font-semibold text-slate-900">Equation: </span>
          {formulaText ? (
            <span className="tabular-nums">{formulaText}</span>
          ) : (
            <span className="text-slate-500">Enter a size above to see the multiplication and division shown step by step.</span>
          )}
        </p>
        {formulaText ? <CopyButton text={formulaText} label="Copy equation" /> : null}
      </div>

      {negativeNote ? (
        <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
          A negative size converts as a pure number, which suits a drop or difference in storage. Transfer-time estimates
          are left blank (—) because a transfer cannot move a negative amount of data.
        </p>
      ) : null}

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Size in bytes"
          value={baseRow ? `${baseRow.formatted} B` : '—'}
          hint="Before any unit division"
        />
        <StatCard
          label="At 100 Mbps"
          value={rows && result !== null ? hundredText : '—'}
          hint="Bytes × 8 ÷ 100,000,000 bits/s"
        />
        <StatCard
          label="At 1 Gbps"
          value={rows && result !== null ? fastestText : '—'}
          hint="Ideal gigabit line rate"
        />
      </div>

      <section className="mt-5" aria-labelledby="fsc-transfer-heading">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 id="fsc-transfer-heading" className="text-sm font-semibold text-slate-900">
            Transfer time by connection speed
          </h3>
          <p className="text-xs text-slate-500">
            {baseRow && fromUnit ? (
              <>
                Moving{' '}
                <span className="font-medium tabular-nums text-slate-700">
                  {formatFileSizeNumber(parsed)} {fromUnit.symbol}
                </span>{' '}
                at a steady line rate
              </>
            ) : (
              'Enter a valid size to estimate each download'
            )}
          </p>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[440px] text-left text-sm">
            <caption className="sr-only">Estimated time to transfer this file size at six common connection speeds</caption>
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  Connection
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  Line rate
                </th>
                <th scope="col" className="px-3.5 py-2.5 text-right font-semibold">
                  Estimated time
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {TRANSFER_SPEEDS.map((speed) => (
                <tr key={speed.id}>
                  <td className="px-3.5 py-2.5 text-slate-700">{speed.connection}</td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-xs text-slate-600">{speed.label}</td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-900">
                    {transferTimeText(totalBytes, speed.mbps)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          Estimate only: it divides bytes × 8 by the full line rate and ignores TCP/IP and TLS overhead, protocol
          acknowledgements, Wi-Fi losses, server throttling and disk speed. Real transfers typically reach about 90–95% of
          the quoted rate, and many providers advertise speeds in megabits while browsers report megabytes.
        </p>
      </section>

      <section className="mt-5" aria-labelledby="fsc-units-heading">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 id="fsc-units-heading" className="text-sm font-semibold text-slate-900">
            This size in every unit
          </h3>
          <p className="text-xs text-slate-500">
            {rows && fromUnit ? (
              <>
                <span className="font-medium tabular-nums text-slate-700">
                  {formatFileSizeNumber(parsed)} {fromUnit.symbol}
                </span>{' '}
                across all {FILE_SIZE_UNITS.length} file-size units
              </>
            ) : (
              'Enter a valid size to fill this table'
            )}
          </p>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[460px] text-left text-sm">
            <caption className="sr-only">This file size expressed in every decimal and binary unit</caption>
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
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-xs text-slate-500">{row.system}</td>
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
        <span className="font-semibold text-slate-800">Decimal or binary? </span>
        The first six units follow the decimal SI scale (1 KB = 1,000 B, 1 TB = 1,000,000,000,000 B), which is how
        manufacturers and network engineers count. The last five use binary IEC prefixes (1 KiB = 1,024 B, 1 TiB =
        1,099,511,627,776 B), which is how most operating systems divide disk space. A file called &ldquo;1 KB&rdquo; in
        decimal is only 0.9765625 KiB, and the gap widens with every step up.
      </p>

      <p className="sr-only" role="status" aria-live="polite">
        {spokenStatus}
      </p>
    </div>
  );
}
