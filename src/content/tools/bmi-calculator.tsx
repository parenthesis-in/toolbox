'use client';

import { useMemo, useState } from 'react';
import {
  ErrorNote,
  Field,
  SegmentedControl,
  StatCard,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { cn, toNumber } from '@/lib/utils';
import {
  HEALTHY_BMI_MAX,
  HEALTHY_BMI_MIN,
  bmiCategory,
  bmiPrime,
  calculateBmi,
  cmFromFeetInches,
  healthyWeightRange,
  kgFromPounds,
  poundsFromKg,
  type BmiCategory,
} from '@/tools/calculators/bmi-calculator';

type UnitSystem = 'metric' | 'imperial';

interface BmiView {
  bmi: number;
  category: BmiCategory;
  prime: number;
  range: string;
}

type Evaluation =
  | { status: 'empty' }
  | { status: 'error'; error: string }
  | { status: 'ok'; view: BmiView };

const CATEGORY_STYLES: Record<BmiCategory, string> = {
  Underweight: 'bg-sky-50 text-sky-700 ring-sky-200',
  'Normal weight': 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Overweight: 'bg-amber-50 text-amber-800 ring-amber-200',
  Obese: 'bg-rose-50 text-rose-700 ring-rose-200',
};

const BANDS: ReadonlyArray<{ label: BmiCategory; range: string }> = [
  { label: 'Underweight', range: 'Below 18.5' },
  { label: 'Normal weight', range: '18.5 – 24.9' },
  { label: 'Overweight', range: '25.0 – 29.9' },
  { label: 'Obese', range: '30.0 and above' },
];

const DEFAULTS = {
  heightCm: '165',
  weightKg: '60',
  feet: '5',
  inches: '5',
  pounds: '132',
};

const HEIGHT_TOO_TALL = 'Height looks too large for a person. Metric uses centimetres (165, not 1.65); imperial uses feet plus inches.';

export default function BmiCalculatorTool() {
  const [unit, setUnit] = useState<UnitSystem>('metric');
  const [heightCmInput, setHeightCmInput] = useState(DEFAULTS.heightCm);
  const [weightKgInput, setWeightKgInput] = useState(DEFAULTS.weightKg);
  const [feetInput, setFeetInput] = useState(DEFAULTS.feet);
  const [inchesInput, setInchesInput] = useState(DEFAULTS.inches);
  const [poundsInput, setPoundsInput] = useState(DEFAULTS.pounds);

  const evaluation = useMemo<Evaluation>(() => {
    if (unit === 'metric') {
      if (heightCmInput.trim() === '' || weightKgInput.trim() === '') return { status: 'empty' };
      const heightCm = toNumber(heightCmInput);
      const weightKg = toNumber(weightKgInput);
      if (!Number.isFinite(heightCm) || !Number.isFinite(weightKg)) {
        return { status: 'error', error: 'Enter valid numbers for height and weight.' };
      }
      if (heightCm <= 0) return { status: 'error', error: 'Height must be greater than zero.' };
      if (weightKg <= 0) return { status: 'error', error: 'Weight must be greater than zero.' };
      if (heightCm > 300) return { status: 'error', error: HEIGHT_TOO_TALL };

      const bmi = calculateBmi({ weightKg, heightCm });
      const range = healthyWeightRange(heightCm);
      return {
        status: 'ok',
        view: {
          bmi,
          category: bmiCategory(bmi),
          prime: bmiPrime(bmi),
          range: `${range.minKg.toFixed(1)}–${range.maxKg.toFixed(1)} kg`,
        },
      };
    }

    if (feetInput.trim() === '' || poundsInput.trim() === '') return { status: 'empty' };
    const feet = toNumber(feetInput);
    const inches = inchesInput.trim() === '' ? 0 : toNumber(inchesInput);
    const pounds = toNumber(poundsInput);
    if (![feet, inches, pounds].every(Number.isFinite)) {
      return { status: 'error', error: 'Enter valid numbers for height and weight.' };
    }
    if (feet < 0 || inches < 0) return { status: 'error', error: 'Feet and inches cannot be negative.' };
    if (pounds <= 0) return { status: 'error', error: 'Weight must be greater than zero.' };

    const heightCm = cmFromFeetInches(feet, inches);
    if (heightCm <= 0) return { status: 'error', error: 'Height must be greater than zero — add feet or inches.' };
    if (heightCm > 300) return { status: 'error', error: HEIGHT_TOO_TALL };

    const weightKg = kgFromPounds(pounds);
    const range = healthyWeightRange(heightCm);
    const bmi = calculateBmi({ weightKg, heightCm });
    return {
      status: 'ok',
      view: {
        bmi,
        category: bmiCategory(bmi),
        prime: bmiPrime(bmi),
        range: `${poundsFromKg(range.minKg).toFixed(1)}–${poundsFromKg(range.maxKg).toFixed(1)} lb`,
      },
    };
  }, [unit, heightCmInput, weightKgInput, feetInput, inchesInput, poundsInput]);

  const view = evaluation.status === 'ok' ? evaluation.view : null;
  useToolUsed('bmi-calculator', Boolean(view));

  const liveSummary = useDebouncedValue(
    view
      ? `BMI ${view.bmi.toFixed(1)}, ${view.category}. Healthy weight range ${view.range.replace('–', ' to ')}. BMI Prime ${view.prime.toFixed(2)}.`
      : '',
    600,
  );

  function resetAll() {
    setUnit('metric');
    setHeightCmInput(DEFAULTS.heightCm);
    setWeightKgInput(DEFAULTS.weightKg);
    setFeetInput(DEFAULTS.feet);
    setInchesInput(DEFAULTS.inches);
    setPoundsInput(DEFAULTS.pounds);
  }

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="label">Unit system</span>
          <SegmentedControl
            ariaLabel="Unit system"
            value={unit}
            onChange={setUnit}
            options={[
              { value: 'metric', label: 'Metric (cm, kg)' },
              { value: 'imperial', label: 'Imperial (ft, lb)' },
            ]}
          />
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={resetAll}>
          Reset
        </button>
      </div>

      {unit === 'metric' ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Height (cm)" htmlFor="bmi-height" hint="Centimetres, for example 165.">
            <input
              id="bmi-height"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              className="input tabular-nums"
              value={heightCmInput}
              onChange={(event) => setHeightCmInput(event.target.value)}
              aria-invalid={evaluation.status === 'error' ? true : undefined}
            />
          </Field>
          <Field label="Weight (kg)" htmlFor="bmi-weight" hint="Kilograms, for example 60.">
            <input
              id="bmi-weight"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              className="input tabular-nums"
              value={weightKgInput}
              onChange={(event) => setWeightKgInput(event.target.value)}
              aria-invalid={evaluation.status === 'error' ? true : undefined}
            />
          </Field>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label="Height (feet)" htmlFor="bmi-feet" hint="Whole feet, for example 5.">
            <input
              id="bmi-feet"
              type="number"
              inputMode="decimal"
              min={0}
              step={1}
              className="input tabular-nums"
              value={feetInput}
              onChange={(event) => setFeetInput(event.target.value)}
              aria-invalid={evaluation.status === 'error' ? true : undefined}
            />
          </Field>
          <Field label="Height (inches)" htmlFor="bmi-inches" optional hint="0 to 11; leave blank for 0.">
            <input
              id="bmi-inches"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              className="input tabular-nums"
              value={inchesInput}
              onChange={(event) => setInchesInput(event.target.value)}
            />
          </Field>
          <Field label="Weight (pounds)" htmlFor="bmi-pounds" hint="Pounds, for example 132.">
            <input
              id="bmi-pounds"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              className="input tabular-nums"
              value={poundsInput}
              onChange={(event) => setPoundsInput(event.target.value)}
              aria-invalid={evaluation.status === 'error' ? true : undefined}
            />
          </Field>
        </div>
      )}

      {evaluation.status === 'error' ? <ErrorNote>{evaluation.error}</ErrorNote> : null}
      {evaluation.status === 'empty' ? (
        <p className="mt-4 text-sm text-slate-500">
          Enter your height and weight to see your BMI, category and healthy weight range.
        </p>
      ) : null}

      <p className="sr-only" role="status" aria-live="polite">
        {liveSummary}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Your BMI" value={view ? view.bmi.toFixed(1) : '—'} hint={view ? 'kg/m², rounded to 1 decimal' : undefined} />
        <StatCard
          label="Category"
          value={
            view ? (
              <span className={cn('badge ring-1', CATEGORY_STYLES[view.category])}>{view.category}</span>
            ) : (
              '—'
            )
          }
          hint={view ? 'WHO adult cut-offs' : undefined}
        />
        <StatCard
          label="Healthy weight range"
          value={view ? view.range : '—'}
          hint={view ? `BMI ${HEALTHY_BMI_MIN} to ${HEALTHY_BMI_MAX} for this height` : undefined}
        />
        <StatCard
          label="BMI Prime"
          value={view ? view.prime.toFixed(2) : '—'}
          hint={view ? 'BMI ÷ 25; 1.00 sits on the overweight line' : undefined}
        />
      </div>

      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="BMI categories">
        {BANDS.map((band) => {
          const active = view?.category === band.label;
          return (
            <li
              key={band.label}
              className={cn(
                'rounded-lg border px-2.5 py-1.5 text-xs leading-snug',
                active ? cn('border-transparent ring-1', CATEGORY_STYLES[band.label]) : 'border-slate-200 text-slate-500',
              )}
            >
              <span className="block font-semibold">{band.label}</span>
              <span className="tabular-nums opacity-80">{band.range}</span>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Formula: BMI = weight (kg) ÷ height (m)². Imperial inputs are converted with 1 inch = 2.54 cm and 1 pound =
        0.45359237 kg. The healthy range is the weight that puts you between BMI {HEALTHY_BMI_MIN} and {HEALTHY_BMI_MAX}:{' '}
        <span className="whitespace-nowrap">{HEALTHY_BMI_MIN} × height²</span> to{' '}
        <span className="whitespace-nowrap">{HEALTHY_BMI_MAX} × height²</span>. BMI is a screening tool for adults aged 20
        and over, not a diagnosis or medical advice — it cannot tell muscle from fat, and athletes, pregnant women,
        children and older adults should interpret it with a clinician. Some Indian guidelines use lower Asian-Indian
        cut-offs (overweight from 23), so discuss your result with a doctor.
      </p>
    </div>
  );
}
