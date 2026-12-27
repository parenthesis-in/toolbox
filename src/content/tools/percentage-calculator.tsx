'use client';

import { useMemo } from 'react';
import {
  CopyButton,
  ErrorNote,
  Field,
  SegmentedControl,
  StatCard,
  useDebouncedValue,
  useReset,
  useToolUsed,
} from '@/components/tool-ui';
import { formatNumber, toNumber } from '@/lib/utils';
import { solvePercentage, type PercentageMode } from '@/tools/calculators/percentage-calculator';

interface PercentForm {
  mode: PercentageMode;
  x: string;
  y: string;
}

const SAMPLES: Record<PercentageMode, { x: string; y: string }> = {
  'percent-of': { x: '15', y: '200' },
  'what-percent': { x: '50', y: '200' },
  'percent-change': { x: '200', y: '250' },
};

const MODE_OPTIONS: Array<{ value: PercentageMode; label: string }> = [
  { value: 'percent-of', label: 'X% of Y' },
  { value: 'what-percent', label: 'X is what % of Y' },
  { value: 'percent-change', label: '% change from X to Y' },
];

const X_LABEL: Record<PercentageMode, string> = {
  'percent-of': 'Percentage (X)',
  'what-percent': 'Part (X)',
  'percent-change': 'Starting value (X)',
};

const Y_LABEL: Record<PercentageMode, string> = {
  'percent-of': 'Value (Y)',
  'what-percent': 'Whole (Y)',
  'percent-change': 'New value (Y)',
};

const X_HINT: Record<PercentageMode, string> = {
  'percent-of': 'The percent as a number, so 15 means 15%.',
  'what-percent': 'The part or share you are comparing.',
  'percent-change': 'The original value; it cannot be 0.',
};

const Y_HINT: Record<PercentageMode, string> = {
  'percent-of': 'The number you are taking a percentage of.',
  'what-percent': 'The whole that X is measured against; it cannot be 0.',
  'percent-change': 'The value after the increase or decrease.',
};

const MODE_NOTE: Record<PercentageMode, string> = {
  'percent-of': 'Formula: X% of Y = Y × X ÷ 100. Enter the percentage as a plain number, so 15 means 15%.',
  'what-percent': 'Formula: percentage = X ÷ Y × 100. The answer tells you how many parts out of 100 the part X represents of the whole Y.',
  'percent-change': 'Formula: % change = (Y − X) ÷ |X| × 100. A positive answer is an increase, a negative answer is a decrease, and the change is always measured against the starting value X.',
};

function fmt(value: number): string {
  return formatNumber(value, 4);
}

interface ResultCard {
  label: string;
  value: string;
  hint: string;
}

function buildCards(mode: PercentageMode, x: number, y: number, answer: number): ResultCard[] {
  if (mode === 'percent-of') {
    return [
      { label: 'Answer', value: fmt(answer), hint: `${fmt(x)}% of ${fmt(y)}` },
      { label: 'Percentage', value: `${fmt(x)}%`, hint: 'rate applied to the value' },
      { label: 'Value (Y)', value: fmt(y), hint: 'number being scaled' },
    ];
  }
  if (mode === 'what-percent') {
    return [
      { label: 'Answer', value: `${fmt(answer)}%`, hint: `${fmt(x)} out of ${fmt(y)}` },
      { label: 'Part (X)', value: fmt(x), hint: 'share of the whole' },
      { label: 'Whole (Y)', value: fmt(y), hint: 'reference amount' },
    ];
  }
  const difference = y - x;
  const direction = answer > 0 ? 'Increase' : answer < 0 ? 'Decrease' : 'No change';
  return [
    {
      label: direction,
      value: `${answer > 0 ? '+' : ''}${fmt(answer)}%`,
      hint: `from ${fmt(x)} to ${fmt(y)}`,
    },
    {
      label: 'Difference',
      value: `${difference > 0 ? '+' : ''}${fmt(difference)}`,
      hint: 'new value minus starting value',
    },
    {
      label: 'Relative to start',
      value: `${fmt((y / x) * 100)}%`,
      hint: 'new value as a share of X',
    },
  ];
}

export default function PercentageCalculatorTool() {
  const [form, setForm, resetForm] = useReset<PercentForm>({ mode: 'percent-of', ...SAMPLES['percent-of'] });
  const { mode, x, y } = form;

  const xValue = toNumber(x);
  const yValue = toNumber(y);
  const ready = x.trim() !== '' && y.trim() !== '';

  const outcome = useMemo(
    () => (ready ? solvePercentage(mode, xValue, yValue) : null),
    [ready, mode, xValue, yValue],
  );
  const solved = outcome && outcome.ok ? outcome : null;
  const error = outcome && !outcome.ok ? outcome.error : null;
  const cards = solved ? buildCards(mode, xValue, yValue, solved.value) : null;

  useToolUsed('percentage-calculator', Boolean(solved));
  const liveMessage = useDebouncedValue(solved ? solved.formula : '', 600);

  function changeMode(next: PercentageMode) {
    const stillOnSample = x === SAMPLES[mode].x && y === SAMPLES[mode].y;
    setForm(stillOnSample ? { mode: next, ...SAMPLES[next] } : { mode: next, x, y });
  }

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="label">What do you want to work out?</span>
          <SegmentedControl
            ariaLabel="Percentage calculation mode"
            options={MODE_OPTIONS}
            value={mode}
            onChange={changeMode}
          />
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={resetForm}>
          Reset
        </button>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label={X_LABEL[mode]} htmlFor="pc-x" hint={X_HINT[mode]}>
          <input
            id="pc-x"
            type="number"
            inputMode="decimal"
            step="any"
            value={x}
            onChange={(event) => setForm({ ...form, x: event.target.value })}
            placeholder="0"
            aria-describedby="pc-x-hint"
            aria-invalid={error ? true : undefined}
            className="input tabular-nums"
          />
        </Field>
        <Field label={Y_LABEL[mode]} htmlFor="pc-y" hint={Y_HINT[mode]}>
          <input
            id="pc-y"
            type="number"
            inputMode="decimal"
            step="any"
            value={y}
            onChange={(event) => setForm({ ...form, y: event.target.value })}
            placeholder="0"
            aria-describedby="pc-y-hint"
            aria-invalid={error ? true : undefined}
            className="input tabular-nums"
          />
        </Field>
      </div>

      {error ? (
        <ErrorNote>{error}</ErrorNote>
      ) : !ready ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-500">
          Enter both values to see the answer and the worked formula.
        </p>
      ) : null}

      {solved && cards ? (
        <>
          <p className="sr-only" role="status" aria-live="polite">
            {liveMessage}
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {cards.map((card, index) => (
              <StatCard
                key={card.label}
                label={card.label}
                value={card.value}
                hint={card.hint}
                className={index === 0 ? 'ring-2 ring-brand-500/25' : undefined}
              />
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="min-w-0 text-sm leading-relaxed text-slate-700">
              <span className="font-semibold text-slate-900">Working: </span>
              <span className="tabular-nums">{solved.formula}</span>
            </p>
            <CopyButton text={solved.formula} label="Copy working" />
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-500">{MODE_NOTE[mode]}</p>
        </>
      ) : null}
    </div>
  );
}
