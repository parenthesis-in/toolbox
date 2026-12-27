'use client';

import { useMemo, useState } from 'react';
import {
  CheckboxField,
  OutputBox,
  SegmentedControl,
  StatCard,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { formatNumber } from '@/lib/utils';
import { sortLines, type SortDirection } from '@/tools/text/text-sorter';

const SAMPLE = `Zebra
apple
Mango
10

2
banana
apple`;

const DIRECTION_OPTIONS: Array<{ value: SortDirection; label: string }> = [
  { value: 'asc', label: 'Ascending A → Z' },
  { value: 'desc', label: 'Descending Z → A' },
];

export default function TextSorterTool() {
  const [text, setText] = useState('');
  const [direction, setDirection] = useState<SortDirection>('asc');
  const [caseInsensitive, setCaseInsensitive] = useState(true);
  const [numeric, setNumeric] = useState(false);
  const [removeEmpty, setRemoveEmpty] = useState(true);
  const [removeDuplicates, setRemoveDuplicates] = useState(false);

  const result = useMemo(
    () => sortLines(text, { direction, caseInsensitive, numeric, removeEmpty, removeDuplicates }),
    [text, direction, caseInsensitive, numeric, removeEmpty, removeDuplicates],
  );

  const hasInput = text.length > 0;
  useToolUsed('text-sorter', hasInput);

  const spokenStatus = useDebouncedValue(
    hasInput
      ? `Sorted ${direction === 'asc' ? 'ascending' : 'descending'}: ${formatNumber(result.outputLines)} lines out, ${formatNumber(result.removedDuplicates)} duplicates and ${formatNumber(result.removedEmpty)} empty lines removed.`
      : 'No lines to sort yet.',
    700,
  );

  const placeholder = !hasInput
    ? 'Paste one item per line above to sort the list.'
    : result.outputLines === 0
      ? 'Every line was empty and has been removed.'
      : 'Sorted lines appear here.';

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="sort-input" className="label mb-0">
              Lines to sort
            </label>
            <div className="flex gap-1.5">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setText(SAMPLE)}>
                Load sample
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setText('')}
                disabled={!text}
              >
                Clear
              </button>
            </div>
          </div>
          <textarea
            id="sort-input"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={'One item per line, for example:\nbanana\nApple\nitem 10\nitem 2'}
            spellCheck={false}
            aria-describedby="sort-hint"
            className="textarea min-h-[260px]"
          />
          <p id="sort-hint" className="mt-1.5 text-xs text-slate-500">
            Sorting happens inside this tab; your list is never uploaded or stored anywhere.
          </p>
        </div>

        <OutputBox
          label="Sorted lines"
          value={result.output}
          placeholder={placeholder}
          filename="sorted-lines.txt"
          minHeight="min-h-[260px]"
        />
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {spokenStatus}
      </p>

      <div className="mt-4 border-t border-slate-100 pt-4">
        <span className="label">Sort order</span>
        <SegmentedControl
          ariaLabel="Sort direction"
          options={DIRECTION_OPTIONS}
          value={direction}
          onChange={setDirection}
        />

        <div className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <CheckboxField
            label="Case-insensitive"
            checked={caseInsensitive}
            onChange={setCaseInsensitive}
            hint="Alphabetize Apple and apple together instead of by letter case"
          />
          <CheckboxField
            label="Numeric sort"
            checked={numeric}
            onChange={setNumeric}
            hint="Compare numbers by value, so item 2 comes before item 10"
          />
          <CheckboxField
            label="Remove empty lines"
            checked={removeEmpty}
            onChange={setRemoveEmpty}
            hint="Drop blank or whitespace-only lines before sorting"
          />
          <CheckboxField
            label="Remove duplicates"
            checked={removeDuplicates}
            onChange={setRemoveDuplicates}
            hint="Keep only the first copy of each line, using the case setting above"
          />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Input lines" value={formatNumber(result.inputLines)} />
        <StatCard label="Output lines" value={formatNumber(result.outputLines)} />
        <StatCard label="Duplicates removed" value={formatNumber(result.removedDuplicates)} />
        <StatCard label="Empty lines removed" value={formatNumber(result.removedEmpty)} />
      </div>
    </div>
  );
}
