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
import { formatINR, formatNumber, toNumber } from '@/lib/utils';
import { simplifyRatio, solveProportion, splitByRatio } from '@/tools/calculators/ratio-calculator';

type RatioMode = 'simplify' | 'solve' | 'split';

interface RatioForm {
  mode: RatioMode;
  simplifyA: string;
  simplifyB: string;
  solveA: string;
  solveB: string;
  solveC: string;
  total: string;
  splitA: string;
  splitB: string;
}

const DEFAULTS: RatioForm = {
  mode: 'simplify',
  simplifyA: '16',
  simplifyB: '24',
  solveA: '3',
  solveB: '4',
  solveC: '9',
  total: '1200',
  splitA: '2',
  splitB: '3',
};

const MODE_OPTIONS: Array<{ value: RatioMode; label: string }> = [
  { value: 'simplify', label: 'Simplify A : B' },
  { value: 'solve', label: 'Solve A : B = C : ?' },
  { value: 'split', label: 'Split total by A : B' },
];

const MODE_NOTE: Record<RatioMode, string> = {
  simplify:
    'Method: both terms are multiplied by the smallest power of ten that clears their decimals (up to 6 places), then divided by their greatest common divisor. Ratio terms cannot be negative, and B cannot be 0.',
  solve:
    'Method: cross-multiplication. From A : B = C : D, rearrange to get D = B × C ÷ A. Answers with more than four decimal places are rounded, and A and B must both be greater than zero for the ratio to be valid.',
  split:
    'Method: A and B count the shares. Part A = total × A ÷ (A + B), rounded to the nearest paisa; part B = total − part A, so both parts always add back to the total. The total cannot be negative and A must be above zero.',
};

export default function RatioCalculatorTool() {
  const [form, setForm, resetForm] = useReset<RatioForm>(DEFAULTS);
  const { mode } = form;

  const simplifyReady = form.simplifyA.trim() !== '' && form.simplifyB.trim() !== '';
  const solveReady = form.solveA.trim() !== '' && form.solveB.trim() !== '' && form.solveC.trim() !== '';
  const splitReady = form.total.trim() !== '' && form.splitA.trim() !== '' && form.splitB.trim() !== '';

  const simplifyResult = useMemo(
    () => (simplifyReady ? simplifyRatio(toNumber(form.simplifyA), toNumber(form.simplifyB)) : null),
    [simplifyReady, form.simplifyA, form.simplifyB],
  );
  const solveResult = useMemo(
    () =>
      solveReady ? solveProportion(toNumber(form.solveA), toNumber(form.solveB), toNumber(form.solveC)) : null,
    [solveReady, form.solveA, form.solveB, form.solveC],
  );
  const splitResult = useMemo(
    () => (splitReady ? splitByRatio(toNumber(form.total), toNumber(form.splitA), toNumber(form.splitB)) : null),
    [splitReady, form.total, form.splitA, form.splitB],
  );

  const simplifyOk = simplifyResult?.ok ? simplifyResult : null;
  const solveOk = solveResult?.ok ? solveResult : null;
  const splitOk = splitResult?.ok ? splitResult : null;

  const hasResult =
    mode === 'simplify' ? simplifyOk !== null : mode === 'solve' ? solveOk !== null : splitOk !== null;

  const activeError =
    mode === 'simplify'
      ? simplifyResult && !simplifyResult.ok
        ? simplifyResult.error
        : null
      : mode === 'solve'
        ? solveResult && !solveResult.ok
          ? solveResult.error
          : null
        : splitResult && !splitResult.ok
          ? splitResult.error
          : null;

  useToolUsed('ratio-calculator', hasResult);

  const liveSummary = useDebouncedValue(
    mode === 'simplify' && simplifyOk
      ? `Simplified ratio ${simplifyOk.text}, dividing both terms by ${formatNumber(simplifyOk.gcd)}.`
      : mode === 'solve' && solveOk
        ? `The missing term D is ${formatNumber(solveOk.d, 4)}. The proportion is ${solveOk.text}.`
        : mode === 'split' && splitOk
          ? `Part A is ${formatINR(splitOk.partA, 2)} and part B is ${formatINR(splitOk.partB, 2)}.`
          : '',
    600,
  );

  const simplifyAValue = toNumber(form.simplifyA);
  const simplifyBValue = toNumber(form.simplifyB);
  const solveAValue = toNumber(form.solveA);
  const solveBValue = toNumber(form.solveB);
  const solveCValue = toNumber(form.solveC);
  const totalValue = toNumber(form.total);
  const splitAValue = toNumber(form.splitA);
  const splitBValue = toNumber(form.splitB);

  let working = '';
  if (mode === 'simplify' && simplifyOk) {
    const scaledA = Math.round(simplifyAValue * simplifyOk.factor);
    const scaledB = Math.round(simplifyBValue * simplifyOk.factor);
    const prefix =
      simplifyOk.factor > 1
        ? `Clear the decimals by multiplying both terms by ${formatNumber(simplifyOk.factor)}: ${formatNumber(
            simplifyAValue,
            6,
          )} : ${formatNumber(simplifyBValue, 6)} = ${formatNumber(scaledA)} : ${formatNumber(scaledB)}. `
        : '';
    working = `${prefix}GCD of ${formatNumber(scaledA)} and ${formatNumber(scaledB)} is ${formatNumber(
      simplifyOk.gcd,
    )}. ${formatNumber(scaledA)} ÷ ${formatNumber(simplifyOk.gcd)} : ${formatNumber(scaledB)} ÷ ${formatNumber(
      simplifyOk.gcd,
    )} = ${simplifyOk.text}.`;
  } else if (mode === 'solve' && solveOk) {
    working = `D = B × C ÷ A = ${formatNumber(solveBValue, 6)} × ${formatNumber(solveCValue, 6)} ÷ ${formatNumber(
      solveAValue,
      6,
    )} = ${formatNumber(solveOk.d, 4)}. Proportion: ${solveOk.text}.`;
  } else if (mode === 'split' && splitOk) {
    working = `Shares = A + B = ${formatNumber(splitAValue, 6)} + ${formatNumber(splitBValue, 6)} = ${formatNumber(
      splitOk.ratioTotal,
      6,
    )}. 1 share = ${formatINR(totalValue, 2)} ÷ ${formatNumber(splitOk.ratioTotal, 6)} = ${formatINR(
      splitOk.share,
      4,
    )}. Part A = ${formatINR(totalValue, 2)} × ${formatNumber(splitAValue, 6)} ÷ ${formatNumber(
      splitOk.ratioTotal,
      6,
    )} = ${formatINR(splitOk.partA, 2)}. Part B = ${formatINR(totalValue, 2)} − ${formatINR(
      splitOk.partA,
      2,
    )} = ${formatINR(splitOk.partB, 2)}.`;
  }

  const prompt =
    mode === 'simplify'
      ? 'Enter both terms of the ratio to simplify it.'
      : mode === 'solve'
        ? 'Enter A, B and C to find the missing fourth term D.'
        : 'Enter the total and both ratio terms to split it.';

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="label">What do you want to do?</span>
          <SegmentedControl
            ariaLabel="Ratio calculation mode"
            options={MODE_OPTIONS}
            value={mode}
            onChange={(next) => setForm({ ...form, mode: next })}
          />
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={resetForm}>
          Reset
        </button>
      </div>

      {mode === 'simplify' ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="First term (A)" htmlFor="rc-simplify-a" hint="Any non-negative number; decimals are allowed.">
            <input
              id="rc-simplify-a"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={form.simplifyA}
              onChange={(event) => setForm({ ...form, simplifyA: event.target.value })}
              placeholder="16"
              aria-describedby="rc-simplify-a-hint"
              aria-invalid={activeError ? true : undefined}
              className="input tabular-nums"
            />
          </Field>
          <Field label="Second term (B)" htmlFor="rc-simplify-b" hint="Must be greater than 0; decimals are allowed.">
            <input
              id="rc-simplify-b"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={form.simplifyB}
              onChange={(event) => setForm({ ...form, simplifyB: event.target.value })}
              placeholder="24"
              aria-describedby="rc-simplify-b-hint"
              aria-invalid={activeError ? true : undefined}
              className="input tabular-nums"
            />
          </Field>
        </div>
      ) : null}

      {mode === 'solve' ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label="A (first term)" htmlFor="rc-solve-a" hint="Known ratio term; cannot be 0.">
            <input
              id="rc-solve-a"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={form.solveA}
              onChange={(event) => setForm({ ...form, solveA: event.target.value })}
              placeholder="3"
              aria-describedby="rc-solve-a-hint"
              aria-invalid={activeError ? true : undefined}
              className="input tabular-nums"
            />
          </Field>
          <Field label="B (second term)" htmlFor="rc-solve-b" hint="Known ratio term; cannot be 0.">
            <input
              id="rc-solve-b"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={form.solveB}
              onChange={(event) => setForm({ ...form, solveB: event.target.value })}
              placeholder="4"
              aria-describedby="rc-solve-b-hint"
              aria-invalid={activeError ? true : undefined}
              className="input tabular-nums"
            />
          </Field>
          <Field label="C (matching term)" htmlFor="rc-solve-c" hint="Same side as the missing D; may be 0.">
            <input
              id="rc-solve-c"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={form.solveC}
              onChange={(event) => setForm({ ...form, solveC: event.target.value })}
              placeholder="9"
              aria-describedby="rc-solve-c-hint"
              aria-invalid={activeError ? true : undefined}
              className="input tabular-nums"
            />
          </Field>
        </div>
      ) : null}

      {mode === 'split' ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label="Total to split (₹)" htmlFor="rc-split-total" hint="The amount to divide; 0 or more.">
            <input
              id="rc-split-total"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={form.total}
              onChange={(event) => setForm({ ...form, total: event.target.value })}
              placeholder="1200"
              aria-describedby="rc-split-total-hint"
              aria-invalid={activeError ? true : undefined}
              className="input tabular-nums"
            />
          </Field>
          <Field label="Share of A" htmlFor="rc-split-a" hint="First term of the ratio; cannot be 0.">
            <input
              id="rc-split-a"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={form.splitA}
              onChange={(event) => setForm({ ...form, splitA: event.target.value })}
              placeholder="2"
              aria-describedby="rc-split-a-hint"
              aria-invalid={activeError ? true : undefined}
              className="input tabular-nums"
            />
          </Field>
          <Field label="Share of B" htmlFor="rc-split-b" hint="Second term of the ratio; 0 or more.">
            <input
              id="rc-split-b"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={form.splitB}
              onChange={(event) => setForm({ ...form, splitB: event.target.value })}
              placeholder="3"
              aria-describedby="rc-split-b-hint"
              aria-invalid={activeError ? true : undefined}
              className="input tabular-nums"
            />
          </Field>
        </div>
      ) : null}

      {activeError ? (
        <ErrorNote>{activeError}</ErrorNote>
      ) : !hasResult ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-500">
          {prompt}
        </p>
      ) : null}

      <p className="sr-only" role="status" aria-live="polite">
        {liveSummary}
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {mode === 'simplify' ? (
          <>
            <StatCard
              label="Simplified ratio"
              value={simplifyOk ? simplifyOk.text : '—'}
              hint="lowest whole-number terms"
              className="ring-2 ring-brand-500/25"
            />
            <StatCard
              label="GCD divided out"
              value={simplifyOk ? formatNumber(simplifyOk.gcd) : '—'}
              hint="greatest common divisor of both terms"
            />
            <StatCard
              label="Decimal multiplier"
              value={simplifyOk ? `× ${formatNumber(simplifyOk.factor)}` : '—'}
              hint={
                simplifyOk
                  ? simplifyOk.factor > 1
                    ? 'clears the decimals before reducing'
                    : 'both terms were already whole numbers'
                  : 'power of ten used to clear decimals'
              }
            />
          </>
        ) : null}

        {mode === 'solve' ? (
          <>
            <StatCard
              label="Missing term D"
              value={solveOk ? formatNumber(solveOk.d, 4) : '—'}
              hint="D = B × C ÷ A"
              className="ring-2 ring-brand-500/25"
            />
            <StatCard
              label="Complete proportion"
              value={solveOk ? solveOk.text : '—'}
              hint="A : B = C : D"
            />
            <StatCard
              label="Calculation"
              value={
                solveOk
                  ? `${formatNumber(solveBValue, 4)} × ${formatNumber(solveCValue, 4)} ÷ ${formatNumber(solveAValue, 4)} = ${formatNumber(solveOk.d, 4)}`
                  : '—'
              }
              hint="B × C divided by A"
            />
          </>
        ) : null}

        {mode === 'split' ? (
          <>
            <StatCard
              label="Part A"
              value={splitOk ? formatINR(splitOk.partA, 2) : '—'}
              hint={
                splitOk
                  ? `${formatNumber(splitAValue, 6)} of ${formatNumber(splitOk.ratioTotal, 6)} shares`
                  : 'share for the first term'
              }
              className="ring-2 ring-brand-500/25"
            />
            <StatCard
              label="Part B"
              value={splitOk ? formatINR(splitOk.partB, 2) : '—'}
              hint={
                splitOk
                  ? `${formatNumber(splitBValue, 6)} of ${formatNumber(splitOk.ratioTotal, 6)} shares`
                  : 'share for the second term'
              }
            />
            <StatCard
              label="Total split"
              value={splitOk ? formatINR(splitOk.partA + splitOk.partB, 2) : '—'}
              hint="both parts add up to this amount"
            />
          </>
        ) : null}
      </div>

      {hasResult && working ? (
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

      <p className="mt-3 text-xs leading-relaxed text-slate-500">{MODE_NOTE[mode]}</p>
    </div>
  );
}
