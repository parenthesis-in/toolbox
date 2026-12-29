'use client';

import { useMemo, useState } from 'react';
import {
  CheckboxField,
  CopyButton,
  ErrorNote,
  SegmentedControl,
  StatCard,
  useToolUsed,
} from '@/components/tool-ui';
import { formatNumber } from '@/lib/utils';
import {
  MAX_BASE,
  MAX_INPUT_LENGTH,
  MIN_BASE,
  baseLabel,
  convertNumberBase,
} from '@/tools/developer/number-base-converter';

const SAMPLE_INPUT = '1,048,576';

const COMMON_BASE_OPTIONS = [
  { value: '2', label: 'Binary' },
  { value: '8', label: 'Octal' },
  { value: '10', label: 'Decimal' },
  { value: '16', label: 'Hex' },
];

const SELECT_BASES: number[] = Array.from(
  { length: MAX_BASE - MIN_BASE + 1 },
  (_, index) => MIN_BASE + index,
);

function baseOptionLabel(base: number): string {
  if (base === 2) return 'Binary (2)';
  if (base === 8) return 'Octal (8)';
  if (base === 10) return 'Decimal (10)';
  if (base === 16) return 'Hexadecimal (16)';
  return `Base ${base}`;
}

export default function NumberBaseConverterTool() {
  const [input, setInput] = useState(SAMPLE_INPUT);
  const [fromBase, setFromBase] = useState(10);
  const [toBase, setToBase] = useState(2);
  const [autoDetectPrefix, setAutoDetectPrefix] = useState(true);

  const result = useMemo(
    () => convertNumberBase(input, { fromBase, toBase, autoDetectPrefix }),
    [input, fromBase, toBase, autoDetectPrefix],
  );
  const ok = result.ok;
  useToolUsed('number-base-converter', ok);

  const isEmpty = input.trim() === '';
  const error = !result.ok && !isEmpty ? result.error : null;
  const prefixNote = result.ok && result.detectedPrefix ? result : null;
  const describedBy = prefixNote ? 'nbc-hint nbc-prefix-note nbc-error' : 'nbc-hint nbc-error';

  function loadSample() {
    setInput(SAMPLE_INPUT);
    setFromBase(10);
    setToBase(2);
    setAutoDetectPrefix(true);
  }

  function swapBases() {
    setFromBase(toBase);
    setToBase(fromBase);
  }

  return (
    <div className="tool-panel">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="nbc-input" className="label mb-0">
          Number to convert
        </label>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className="btn btn-ghost btn-sm" onClick={loadSample}>
            Load sample
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setInput('')}
            disabled={!input}
          >
            Clear
          </button>
        </div>
      </div>

      <textarea
        id="nbc-input"
        value={input}
        onChange={(event) => setInput(event.target.value)}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="off"
        placeholder="e.g. 1,048,576 or 0xFF"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="textarea min-h-[92px] text-base"
      />
      <p id="nbc-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
        Whole integers only. Spaces, underscores and commas are ignored as grouping separators, and a leading + or −
        sign is allowed. Up to {formatNumber(MAX_INPUT_LENGTH)} characters.
      </p>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor="nbc-from-base" className="label">
            From base
          </label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <SegmentedControl<string>
              options={COMMON_BASE_OPTIONS}
              value={String(fromBase)}
              onChange={(value) => setFromBase(Number(value))}
              ariaLabel="Common From bases: Binary, Octal, Decimal or Hex"
              className="w-full sm:w-auto"
            />
            <select
              id="nbc-from-base"
              value={fromBase}
              onChange={(event) => setFromBase(Number(event.target.value))}
              className="select min-w-0 sm:w-44"
            >
              {SELECT_BASES.map((base) => (
                <option key={base} value={base}>
                  {baseOptionLabel(base)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="min-w-0">
          <label htmlFor="nbc-to-base" className="label">
            To base
          </label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              id="nbc-to-base"
              value={toBase}
              onChange={(event) => setToBase(Number(event.target.value))}
              className="select min-w-0 sm:flex-1"
            >
              {SELECT_BASES.map((base) => (
                <option key={base} value={base}>
                  {baseOptionLabel(base)}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-secondary w-full shrink-0 sm:w-auto"
              onClick={swapBases}
              disabled={fromBase === toBase}
            >
              Swap bases
            </button>
          </div>
        </div>
      </div>

      <CheckboxField
        label="Auto-detect 0x / 0b / 0o prefix"
        checked={autoDetectPrefix}
        onChange={setAutoDetectPrefix}
        hint="A 0x, 0b or 0o prefix overrides the From base; the base actually used is shown below."
        className="mt-4"
      />

      {prefixNote ? (
        <p
          id="nbc-prefix-note"
          role="status"
          className="mt-3 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs leading-relaxed text-sky-900"
        >
          <span className="font-semibold">Prefix {prefixNote.detectedPrefix} detected:</span> reading the input in base{' '}
          {prefixNote.fromBase} ({baseLabel(prefixNote.fromBase).toLowerCase()})
          {prefixNote.prefixOverrodeBase
            ? `, which overrides the selected From base ${prefixNote.requestedFromBase}.`
            : '.'}
        </p>
      ) : null}

      <div id="nbc-error">
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        {isEmpty ? (
          <p className="mt-3 text-sm text-slate-500">
            Enter a whole number above, or press “Load sample”, to see it converted into bases 2 through 36.
          </p>
        ) : null}
      </div>

      {result.ok ? (
        <>
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Result in base {result.toBase} · {baseLabel(result.toBase)}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Grouped for readability on screen; Copy gives the plain ungrouped value.
                </p>
              </div>
              <CopyButton text={result.primary.raw} label="Copy result" />
            </div>
            <p
              aria-live="polite"
              className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap break-all rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-base font-semibold leading-relaxed text-slate-900"
            >
              {result.primary.display}
            </p>
            {result.primary.raw !== result.primary.display ? (
              <p className="mt-2 break-all font-mono text-xs leading-relaxed text-slate-500">
                Copies as: {result.primary.raw.length > 120 ? `${result.primary.raw.slice(0, 120)}…` : result.primary.raw}
              </p>
            ) : null}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard
              label="Base used"
              value={result.fromBase}
              hint={`${baseLabel(result.fromBase)}${
                result.fromBase !== result.requestedFromBase
                  ? ` · overrides selected base ${result.requestedFromBase}`
                  : ' · source base'
              }`}
            />
            <StatCard
              label="Input digits"
              value={formatNumber(result.stats.rawDigitCount)}
              hint={
                result.stats.digitCount !== result.stats.rawDigitCount
                  ? `${formatNumber(result.stats.digitCount)} significant after leading zeros`
                  : 'Separators and prefix excluded'
              }
            />
            <StatCard
              label="Bit length"
              value={formatNumber(result.stats.bitLength)}
              hint={
                result.negative
                  ? 'Magnitude only; minus sign kept separately'
                  : `Magnitude · ${formatNumber(result.stats.byteLength)} ${result.stats.byteLength === 1 ? 'byte' : 'bytes'}`
              }
            />
            <StatCard
              label="To base"
              value={result.toBase}
              hint={`${baseLabel(result.toBase)} · target base`}
            />
          </div>

          <section className="mt-5" aria-labelledby="nbc-table-heading">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <h2 id="nbc-table-heading" className="text-sm font-semibold text-slate-900">
                Common bases
              </h2>
              <p className="text-xs text-slate-500">Copy gives plain ungrouped digits.</p>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-left text-sm">
                <caption className="sr-only">
                  Input converted into binary, octal, decimal, hexadecimal, base 32, base 36 and the selected To base
                </caption>
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Base
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Value
                    </th>
                    <th scope="col" className="px-3 py-2 text-right font-semibold">
                      Copy
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row) => {
                    const isTarget = row.base === result.toBase;
                    return (
                      <tr
                        key={row.base}
                        className={isTarget ? 'bg-brand-50/60' : 'bg-white'}
                      >
                        <th scope="row" className="whitespace-nowrap px-3 py-2 align-top font-medium text-slate-700">
                          <span className="block">{row.label}</span>
                          <span className="text-xs font-normal text-slate-500">Base {row.base}</span>
                          {isTarget ? (
                            <span className="badge mt-1 bg-brand-100 text-brand-800">To base</span>
                          ) : null}
                        </th>
                        <td className="min-w-0 px-3 py-2 align-top">
                          <code className="block max-h-28 overflow-auto whitespace-pre-wrap break-all rounded-md bg-slate-50 px-2 py-1 font-mono text-xs leading-relaxed text-slate-800">
                            {row.display}
                          </code>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right align-top">
                          <CopyButton
                            text={row.raw}
                            label="Copy"
                            className="whitespace-nowrap"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Displayed values are grouped for reading: binary and hexadecimal in fours, octal in threes, decimal with
              commas and other bases ungrouped. Copy always returns the ungrouped uppercase value with its minus sign,
              without a 0x, 0b or 0o prefix.
            </p>
          </section>

          <details className="mt-4 rounded-xl border border-slate-200 bg-slate-50/50">
            <summary className="cursor-pointer select-none rounded-xl px-3.5 py-3 text-sm font-semibold text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2">
              All bases 2–36{' '}
              <span className="font-normal text-slate-500">({result.allBases.length} conversions)</span>
            </summary>
            <div className="border-t border-slate-200 p-2.5">
              <div className="max-h-96 space-y-1.5 overflow-auto pr-1">
                {result.allBases.map((row) => (
                  <div
                    key={row.base}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
                  >
                    <span className="whitespace-nowrap pt-0.5 text-xs font-semibold tabular-nums text-slate-500">
                      Base {row.base}
                    </span>
                    <code className="min-w-0 whitespace-pre-wrap break-all pt-0.5 font-mono text-xs leading-relaxed text-slate-800">
                      {row.display}
                    </code>
                    <CopyButton text={row.raw} label="Copy" className="shrink-0" />
                  </div>
                ))}
              </div>
              <p className="mt-2 px-1 text-xs leading-relaxed text-slate-500">
                Values use the same display grouping as the table; Copy gives the plain ungrouped digits for that base.
              </p>
            </div>
          </details>
        </>
      ) : null}
    </div>
  );
}
