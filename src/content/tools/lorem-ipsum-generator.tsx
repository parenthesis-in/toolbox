'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CheckboxField,
  OutputBox,
  RangeField,
  SegmentedControl,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { LOREM_LIMITS, clampLoremCount, generateLorem, type LoremUnit } from '@/tools/text/lorem-ipsum-generator';

const UNIT_OPTIONS: Array<{ value: LoremUnit; label: string }> = [
  { value: 'paragraphs', label: 'Paragraphs' },
  { value: 'sentences', label: 'Sentences' },
  { value: 'words', label: 'Words' },
];

function randomSeed(): number {
  return Math.floor(Math.random() * 0xffffffff) >>> 0;
}

/** Small deterministic PRNG (mulberry32) so the first render matches between server and client. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export default function LoremIpsumGeneratorTool() {
  const [unit, setUnit] = useState<LoremUnit>('paragraphs');
  const [count, setCount] = useState(3);
  const [startWithLorem, setStartWithLorem] = useState(true);
  // Seed 1 is deterministic, so the prerendered HTML and the hydrated client match.
  // A random seed is applied right after mount and whenever "Regenerate" is clicked.
  const [seed, setSeed] = useState(1);
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    setSeed(randomSeed());
  }, []);

  const rng = useMemo(() => mulberry32(seed), [seed]);
  const generated = useMemo(
    () => generateLorem({ unit, count, startWithLorem, rng }),
    [unit, count, startWithLorem, rng],
  );

  const output = cleared ? '' : generated;
  useToolUsed('lorem-ipsum-generator', output.length > 0);

  const limit = LOREM_LIMITS[unit];
  const unitLabel = count === 1 ? limit.singular : unit;
  const liveStatus = useDebouncedValue(
    cleared
      ? 'Output cleared.'
      : `Generated ${count} ${unitLabel} of placeholder text, ${startWithLorem ? 'starting with' : 'without'} the classic opening.`,
    700,
  );

  function changeUnit(next: LoremUnit) {
    setUnit(next);
    setCount((current) => clampLoremCount(next, current));
    setCleared(false);
  }

  function changeCount(next: number) {
    setCount(clampLoremCount(unit, next));
    setCleared(false);
  }

  function changeStart(next: boolean) {
    setStartWithLorem(next);
    setCleared(false);
  }

  function regenerate() {
    setSeed(randomSeed());
    setCleared(false);
  }

  return (
    <div className="tool-panel">
      <div className="grid gap-5 md:grid-cols-2 md:gap-x-8">
        <div>
          <span className="label" id="lg-unit-label">
            Generate
          </span>
          <SegmentedControl<LoremUnit>
            ariaLabel="Unit of text to generate"
            value={unit}
            onChange={changeUnit}
            options={UNIT_OPTIONS}
          />
        </div>
        <RangeField
          id="lg-count"
          label="Count"
          value={count}
          min={limit.min}
          max={limit.max}
          onChange={changeCount}
          display={`${count} ${unitLabel}`}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-t border-slate-100 pt-4">
        <CheckboxField
          label="Start with “Lorem ipsum dolor sit amet…”"
          checked={startWithLorem}
          onChange={changeStart}
          hint="The first sentence, paragraph or words come from the classic opening line."
          className="max-w-md"
        />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary btn-sm" onClick={regenerate}>
            Regenerate
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCleared(true)} disabled={cleared}>
            Clear
          </button>
        </div>
      </div>

      <OutputBox
        className="mt-5"
        label="Generated text"
        value={output}
        placeholder="Output cleared. Press Regenerate or change a setting to create fresh placeholder text."
        filename="lorem-ipsum.txt"
        minHeight="min-h-[220px]"
        live={false}
      />

      <p className="sr-only" role="status" aria-live="polite">
        {liveStatus}
      </p>
    </div>
  );
}
