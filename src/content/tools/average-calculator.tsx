'use client';

import { useMemo } from 'react';
import {
  CopyButton,
  ErrorNote,
  Field,
  StatCard,
  useDebouncedValue,
  useReset,
  useToolUsed,
} from '@/components/tool-ui';
import { formatNumber } from '@/lib/utils';
import { calculateAverages, parseNumberList, type AverageResult } from '@/tools/calculators/average-calculator';

const SAMPLE = '12, 15, 18, 22';
const MAX_SORTED_SHOWN = 8;

function fmt(value: number): string {
  return formatNumber(value, 4);
}

function buildWorking(numbers: number[], averages: AverageResult): string {
  const { count, sum, mean, median, mode } = averages;
  const parts: string[] = [];

  if (count <= MAX_SORTED_SHOWN) {
    const expression = numbers
      .map((value, index) => {
        if (index === 0) return fmt(value);
        return value < 0 ? ` − ${fmt(Math.abs(value))}` : ` + ${fmt(value)}`;
      })
      .join('');
    parts.push(`Sum = ${expression} = ${fmt(sum)}`);
    const sorted = [...numbers].sort((a, b) => a - b).map(fmt).join(', ');
    parts.push(`Sorted list = ${sorted}`);
  } else {
    parts.push(`Sum of ${formatNumber(count)} values = ${fmt(sum)}`);
  }

  parts.push(`Mean = ${fmt(sum)} ÷ ${formatNumber(count)} = ${fmt(mean)}`);

  if (count % 2 === 1) {
    parts.push(`Median = middle value = ${fmt(median)}`);
  } else {
    const sorted = [...numbers].sort((a, b) => a - b);
    const middle = Math.floor(count / 2);
    const low = sorted[middle - 1];
    const high = sorted[middle];
    parts.push(`Median = (${fmt(low)} + ${fmt(high)}) ÷ 2 = ${fmt(median)}`);
  }

  parts.push(
    mode.length === 0 ? 'Mode = none (no value repeats)' : `Mode = ${mode.map(fmt).join(', ')} (most frequent)`,
  );

  return `${parts.join('. ')}.`;
}

export default function AverageCalculatorTool() {
  const [text, setText, resetText] = useReset<string>(SAMPLE);

  const parsed = useMemo(() => parseNumberList(text), [text]);
  const averages = useMemo(() => calculateAverages(parsed.numbers), [parsed.numbers]);

  useToolUsed('average-calculator', averages !== null);

  const liveSummary = useDebouncedValue(
    averages
      ? `Mean ${fmt(averages.mean)}, median ${fmt(averages.median)}, mode ${
          averages.mode.length ? averages.mode.map(fmt).join(' and ') : 'none'
        }. ${formatNumber(averages.count)} ${averages.count === 1 ? 'number' : 'numbers'}, sum ${fmt(averages.sum)}, range ${fmt(averages.range)}.`
      : '',
    600,
  );

  const ignored = parsed.invalid;
  const shownInvalid = ignored.slice(0, 6).join(', ');
  const moreInvalid = ignored.length - 6;
  const hasText = text.trim() !== '';

  const invalidMessage =
    ignored.length > 0
      ? `${ignored.length === 1 ? 'One entry is not a number' : `${ignored.length} entries are not numbers`}: ${shownInvalid}${
          moreInvalid > 0 ? `, plus ${moreInvalid} more` : ''
        }. ${averages ? 'The averages below use the valid numbers only.' : 'Add at least one valid number to see results.'}`
      : null;

  const emptyMessage =
    hasText && !averages && ignored.length === 0
      ? 'No valid numbers were found. Separate values with commas, spaces or line breaks — for example 12, 15, 18, 22.'
      : null;

  const working = averages ? buildWorking(parsed.numbers, averages) : '';
  const showPrompt = !hasText;

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-500">
          Type or paste your numbers — commas, spaces and line breaks all work as separators.
        </p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={resetText}>
          Reset
        </button>
      </div>

      <div className="mt-3">
        <Field
          label="Numbers to average"
          htmlFor="avg-numbers"
          hint="Commas separate values, so write 1200 rather than 1,200. Negative numbers, decimals and scientific notation such as 1e3 are accepted."
        >
          <textarea
            id="avg-numbers"
            className="textarea"
            rows={4}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="12, 15, 18, 22"
            spellCheck={false}
            aria-describedby="avg-numbers-hint"
            aria-invalid={invalidMessage || emptyMessage ? true : undefined}
          />
        </Field>
      </div>

      {invalidMessage ? <ErrorNote>{invalidMessage}</ErrorNote> : null}
      {emptyMessage ? <ErrorNote>{emptyMessage}</ErrorNote> : null}
      {showPrompt ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-500">
          Enter numbers to see the mean, median, mode, sum, count, minimum, maximum and range.
        </p>
      ) : null}

      <p className="sr-only" role="status" aria-live="polite">
        {liveSummary}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Mean (average)"
          value={averages ? fmt(averages.mean) : '—'}
          hint="sum ÷ count"
          className="ring-2 ring-brand-500/25"
        />
        <StatCard label="Median" value={averages ? fmt(averages.median) : '—'} hint="middle of the sorted list" />
        <StatCard
          label="Mode"
          value={averages ? (averages.mode.length ? averages.mode.map(fmt).join(', ') : 'None') : '—'}
          hint={
            averages
              ? averages.mode.length === 0
                ? 'no value repeats'
                : averages.mode.length > 1
                  ? `${averages.mode.length} values tie for most frequent`
                  : 'most frequent value'
              : 'most frequent value'
          }
        />
        <StatCard label="Count" value={averages ? formatNumber(averages.count) : '—'} hint="numbers used" />
        <StatCard label="Sum" value={averages ? fmt(averages.sum) : '—'} hint="all values added together" />
        <StatCard label="Minimum" value={averages ? fmt(averages.min) : '—'} hint="smallest value" />
        <StatCard label="Maximum" value={averages ? fmt(averages.max) : '—'} hint="largest value" />
        <StatCard label="Range" value={averages ? fmt(averages.range) : '—'} hint="maximum − minimum" />
      </div>

      {averages ? (
        <div className="mt-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="min-w-0 text-sm leading-relaxed text-slate-700">
              <span className="font-semibold text-slate-900">Working: </span>
              <span className="tabular-nums">{working}</span>
            </p>
            <CopyButton text={working} label="Copy working" />
          </div>
        </div>
      ) : null}

      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Method: the mean adds every value and divides by the count. The median is the middle value once the list is
        sorted, or the average of the two middle values when the count is even. The mode is every value tied for the
        highest frequency; a list in which nothing repeats has no mode. Sums are cleaned of floating-point noise to
        ten decimal places, and nothing you type or paste leaves this page.
      </p>
    </div>
  );
}
