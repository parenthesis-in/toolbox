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
import {
  BREAK_MODE_OPTIONS,
  removeLineBreaks,
  type BreakMode,
} from '@/tools/text/remove-line-breaks';

const SAMPLE = `Shopping list for the weekend

  Fresh basil
  Ripe tomatoes
  Fresh mozzarella

Olive oil, and a loaf of sourdough bread from the market
  Two lemons
  A jar of olives`;

const MODE_HINTS: Record<BreakMode, string> = {
  space: 'Every line break becomes a single space, so the whole passage reads as one continuous line.',
  nothing: 'Line breaks are deleted outright — handy for rebuilding text that arrived hard-wrapped mid-sentence.',
  comma: 'Each line is separated by a comma and a space, which turns a column of items into an inline list.',
  paragraph: 'Single line breaks become spaces, while runs of blank lines are kept as paragraph breaks.',
};

export default function RemoveLineBreaksTool() {
  const [text, setText] = useState('');
  const [mode, setMode] = useState<BreakMode>('space');
  const [collapseSpaces, setCollapseSpaces] = useState(true);
  const [trimLines, setTrimLines] = useState(true);

  const result = useMemo(
    () => removeLineBreaks(text, { mode, collapseSpaces, trimLines }),
    [text, mode, collapseSpaces, trimLines],
  );

  const hasInput = text.length > 0;
  const hasOutput = result.output.length > 0;
  useToolUsed('remove-line-breaks', hasOutput);

  const modeLabel = BREAK_MODE_OPTIONS.find((option) => option.value === mode)?.label ?? mode;
  const spokenStatus = useDebouncedValue(
    hasInput
      ? `${modeLabel}: ${formatNumber(result.linesBefore)} ${result.linesBefore === 1 ? 'line' : 'lines'} before and ${formatNumber(result.linesAfter)} after, ${formatNumber(result.charsBefore)} characters before and ${formatNumber(result.charsAfter)} after.`
      : '',
    700,
  );

  const placeholder = !hasInput
    ? 'Paste text with line breaks above and the cleaned version will appear here.'
    : hasOutput
      ? 'The cleaned text appears here.'
      : 'Every line was blank, so there is nothing left after removing line breaks.';

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="rlb-input" className="label mb-0">
              Text with line breaks
            </label>
            <div className="flex gap-1.5">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setText(SAMPLE)}>
                Load sample
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setText('')}
                disabled={!hasInput}
              >
                Clear
              </button>
            </div>
          </div>
          <textarea
            id="rlb-input"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={'Paste a paragraph copied from a PDF, an email or a spreadsheet…'}
            spellCheck={false}
            aria-describedby="rlb-hint"
            className="textarea min-h-[260px] font-sans text-base"
          />
          <p id="rlb-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Windows (CRLF), old Mac (CR) and Unix (LF) line endings are all recognised, and the result updates as
            you type.
          </p>
        </div>

        <OutputBox
          label="Text without line breaks"
          value={result.output}
          placeholder={placeholder}
          filename="no-line-breaks.txt"
          minHeight="min-h-[260px]"
          live={false}
        />
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {spokenStatus}
      </p>

      <div className="mt-4 border-t border-slate-100 pt-4">
        <span className="label">Replace line breaks with</span>
        <SegmentedControl
          ariaLabel="Replace line breaks with"
          options={BREAK_MODE_OPTIONS}
          value={mode}
          onChange={setMode}
        />
        <p className="mt-2 text-xs leading-relaxed text-slate-500">{MODE_HINTS[mode]}</p>
      </div>

      <div className="mt-4 flex flex-wrap items-start gap-x-8 gap-y-3">
        <CheckboxField
          label="Collapse repeated spaces"
          checked={collapseSpaces}
          onChange={setCollapseSpaces}
          hint="Turn runs of spaces and tabs into a single space"
        />
        <CheckboxField
          label="Trim lines"
          checked={trimLines}
          onChange={setTrimLines}
          hint="Remove leading and trailing whitespace from each line"
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Lines before" value={hasInput ? formatNumber(result.linesBefore) : '—'} />
        <StatCard
          label="Lines after"
          value={hasInput ? formatNumber(result.linesAfter) : '—'}
          hint={
            hasInput
              ? `${formatNumber(result.breaksRemoved)} line ${result.breaksRemoved === 1 ? 'break' : 'breaks'} removed`
              : undefined
          }
        />
        <StatCard label="Characters before" value={hasInput ? formatNumber(result.charsBefore) : '—'} />
        <StatCard label="Characters after" value={hasInput ? formatNumber(result.charsAfter) : '—'} />
      </div>
    </div>
  );
}
