'use client';

import { useMemo, useState } from 'react';
import { CheckboxField, OutputBox, StatCard, useDebouncedValue, useToolUsed } from '@/components/tool-ui';
import { formatNumber } from '@/lib/utils';
import { removeDuplicateLines } from '@/tools/text/remove-duplicate-lines';

const SAMPLE = `Apple
Banana
  Banana

apple
Cherry
Apple
Date
Date`;

const MAX_LISTED = 40;

export default function RemoveDuplicateLinesTool() {
  const [text, setText] = useState('');
  const [caseInsensitive, setCaseInsensitive] = useState(false);
  const [trimWhitespace, setTrimWhitespace] = useState(false);
  const [removeEmpty, setRemoveEmpty] = useState(false);

  const result = useMemo(
    () => removeDuplicateLines(text, { caseInsensitive, trimWhitespace, removeEmpty }),
    [text, caseInsensitive, trimWhitespace, removeEmpty],
  );

  const hasInput = text.length > 0;
  useToolUsed('remove-duplicate-lines', hasInput);

  const spokenStatus = useDebouncedValue(
    hasInput
      ? `${formatNumber(result.outputLines)} unique lines kept from ${formatNumber(result.inputLines)}; ${formatNumber(result.duplicatesRemoved)} duplicate lines removed.`
      : 'No lines to de-duplicate yet.',
    700,
  );

  const placeholder = !hasInput
    ? 'Paste a list above and the deduplicated lines will appear here.'
    : result.outputLines === 0
      ? 'Every line was blank, so nothing is left after removing empty lines.'
      : result.output === ''
        ? 'The result is a single empty line.'
        : 'Deduplicated lines appear here.';

  const listed = result.duplicates.slice(0, MAX_LISTED);

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="ddl-input" className="label mb-0">
              Lines to clean up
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
            id="ddl-input"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={'One item per line, for example:\nApple\nBanana\nApple'}
            spellCheck={false}
            aria-describedby="ddl-hint"
            className="textarea min-h-[260px]"
          />
          <p id="ddl-hint" className="mt-1.5 text-xs text-slate-500">
            The first copy of each line is kept in its original position. Matching runs on this device only.
          </p>
        </div>

        <OutputBox
          label="Unique lines"
          value={result.output}
          placeholder={placeholder}
          filename="unique-lines.txt"
          minHeight="min-h-[260px]"
        />
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {spokenStatus}
      </p>

      <div className="mt-4 flex flex-wrap items-start gap-x-8 gap-y-3 border-t border-slate-100 pt-4">
        <CheckboxField
          label="Case-insensitive"
          checked={caseInsensitive}
          onChange={setCaseInsensitive}
          hint="Treat Apple and apple as the same line"
        />
        <CheckboxField
          label="Trim whitespace"
          checked={trimWhitespace}
          onChange={setTrimWhitespace}
          hint="Ignore leading and trailing spaces when comparing"
        />
        <CheckboxField
          label="Remove empty lines"
          checked={removeEmpty}
          onChange={setRemoveEmpty}
          hint="Drop blank lines instead of de-duplicating them"
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Input lines" value={formatNumber(result.inputLines)} />
        <StatCard label="Output lines" value={formatNumber(result.outputLines)} />
        <StatCard
          label="Duplicates removed"
          value={formatNumber(result.duplicatesRemoved)}
          hint={
            result.emptyRemoved > 0
              ? `Plus ${formatNumber(result.emptyRemoved)} blank ${result.emptyRemoved === 1 ? 'line' : 'lines'} dropped`
              : 'First copy of each line kept'
          }
        />
        <StatCard
          label="Repeated values"
          value={formatNumber(result.duplicates.length)}
          hint="Lines that appeared more than once"
        />
      </div>

      {result.duplicates.length > 0 ? (
        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Repeated lines</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {listed.map((item, index) => (
              <li
                key={`${index}-${item.line}`}
                className="badge max-w-full bg-slate-100 text-slate-700 ring-1 ring-slate-200"
              >
                <span className="max-w-[15rem] truncate font-mono" title={item.line || 'Empty line'}>
                  {item.line === '' ? <span className="font-sans italic">(empty line)</span> : item.line}
                </span>
                <span className="shrink-0 tabular-nums opacity-70">×{formatNumber(item.count)}</span>
              </li>
            ))}
          </ul>
          {result.duplicates.length > MAX_LISTED ? (
            <p className="mt-2 text-xs text-slate-500">
              Showing the first {MAX_LISTED} of {formatNumber(result.duplicates.length)} repeated lines.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
