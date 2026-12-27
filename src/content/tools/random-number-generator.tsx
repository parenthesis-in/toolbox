'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CheckboxField,
  CopyButton,
  DownloadButton,
  ErrorNote,
  Field,
  useToolUsed,
} from '@/components/tool-ui';
import { formatNumber, toNumber } from '@/lib/utils';
import {
  ORDER_OPTIONS,
  describeRange,
  generateRandomNumbers,
  type RandomNumberOptions,
  type RandomNumberResult,
  type RandomOrder,
} from '@/tools/generators/random-number-generator';

interface Generation {
  outcome: RandomNumberResult;
  /** Inclusive range description captured at draw time. */
  range: string;
  unique: boolean;
}

export default function RandomNumberGeneratorTool() {
  const [minInput, setMinInput] = useState('1');
  const [maxInput, setMaxInput] = useState('100');
  const [countInput, setCountInput] = useState('1');
  const [unique, setUnique] = useState(false);
  const [order, setOrder] = useState<RandomOrder>('none');

  const [generation, setGeneration] = useState<Generation | null>(null);

  const parsed = useMemo<RandomNumberOptions>(
    () => ({
      min: toNumber(minInput),
      max: toNumber(maxInput),
      count: toNumber(countInput),
      unique,
      order,
    }),
    [minInput, maxInput, countInput, unique, order],
  );

  // First draw for the default 1–100 range as soon as the page is interactive.
  useEffect(() => {
    setGeneration({
      outcome: generateRandomNumbers({ min: 1, max: 100, count: 1, unique: false, order: 'none' }),
      range: describeRange(1, 100),
      unique: false,
    });
  }, []);

  function handleGenerate() {
    setGeneration({
      outcome: generateRandomNumbers(parsed),
      range: describeRange(parsed.min, parsed.max),
      unique: parsed.unique,
    });
  }

  function resetInputs() {
    setMinInput('1');
    setMaxInput('100');
    setCountInput('1');
    setUnique(false);
    setOrder('none');
  }

  const rangePreview = useMemo(() => describeRange(toNumber(minInput), toNumber(maxInput)), [minInput, maxInput]);
  const outcome = generation?.outcome ?? null;
  const numbers = outcome?.ok ? outcome.numbers : [];
  const hasResult = numbers.length > 0;
  const copyText = numbers.join(', ');
  const downloadText = hasResult ? `${numbers.join('\n')}\n` : '';

  useToolUsed('random-number-generator', hasResult);

  return (
    <div className="tool-panel">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          handleGenerate();
        }}
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Minimum" htmlFor="rn-min" hint="Included in the range">
            <input
              id="rn-min"
              type="number"
              step={1}
              inputMode="numeric"
              value={minInput}
              onChange={(event) => setMinInput(event.target.value)}
              className="input tabular-nums"
            />
          </Field>
          <Field label="Maximum" htmlFor="rn-max" hint="Included in the range">
            <input
              id="rn-max"
              type="number"
              step={1}
              inputMode="numeric"
              value={maxInput}
              onChange={(event) => setMaxInput(event.target.value)}
              className="input tabular-nums"
            />
          </Field>
          <Field label="How many numbers" htmlFor="rn-count" hint="From 1 to 100">
            <input
              id="rn-count"
              type="number"
              min={1}
              max={100}
              step={1}
              inputMode="numeric"
              value={countInput}
              onChange={(event) => setCountInput(event.target.value)}
              className="input tabular-nums"
            />
          </Field>
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <CheckboxField
            label="Unique numbers only"
            hint="No value can appear twice in the same draw."
            checked={unique}
            onChange={setUnique}
            className="pb-1"
          />
          <Field label="Order" htmlFor="rn-order" className="w-full sm:w-48">
            <select
              id="rn-order"
              value={order}
              onChange={(event) => setOrder(event.target.value as RandomOrder)}
              className="select"
            >
              {ORDER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
          <button type="submit" className="btn btn-primary px-8 py-3 text-base">
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" />
              <circle cx="15.5" cy="15.5" r="1.2" fill="currentColor" />
              <circle cx="12" cy="12" r="1.2" fill="currentColor" />
            </svg>
            Generate
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={resetInputs}>
            Reset inputs
          </button>
          <span className="text-xs tabular-nums text-slate-500">
            {rangePreview === 'Invalid range' ? 'Enter a valid range to draw numbers.' : `Range: ${rangePreview}`}
          </span>
        </div>
      </form>

      <div className="mt-6 border-t border-slate-100 pt-5">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="label mb-0">Your numbers</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {hasResult && generation
                ? `${formatNumber(numbers.length)} ${numbers.length === 1 ? 'number' : 'numbers'} drawn from ${generation.range}${generation.unique ? ' · unique only' : ''}`
                : 'Results appear here after each draw.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <CopyButton text={copyText} label="Copy numbers" disabled={!hasResult} />
            <DownloadButton
              data={downloadText}
              filename="random-numbers.txt"
              mime="text/plain;charset=utf-8"
              label="Download .txt"
              disabled={!hasResult}
            />
          </div>
        </div>

        {outcome && !outcome.ok ? <ErrorNote>{outcome.error}</ErrorNote> : null}

        {hasResult ? (
          <div className="flex flex-wrap gap-2" aria-label="Generated numbers">
            {numbers.map((value, index) => (
              <span
                key={`${index}-${value}`}
                className="inline-flex items-center rounded-xl border border-brand-100 bg-brand-50 px-3 py-1.5 font-mono text-base font-semibold tabular-nums text-brand-800"
              >
                {formatNumber(value)}
              </span>
            ))}
          </div>
        ) : !outcome ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
            Press Generate to draw random numbers.
          </p>
        ) : null}

        <p className="sr-only" role="status" aria-live="polite">
          {hasResult
            ? `Generated ${numbers.length} random ${numbers.length === 1 ? 'number' : 'numbers'}: ${copyText}`
            : ''}
        </p>
      </div>

      <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">
        Each draw comes from the browser&rsquo;s cryptographically secure random source and is computed on this
        device. Sorting only rearranges the finished list; it never changes how the numbers were selected.
      </p>
    </div>
  );
}
