'use client';

import { useMemo, useState } from 'react';
import { CheckboxField, OutputBox, StatCard, useDebouncedValue, useToolUsed } from '@/components/tool-ui';
import { formatNumber } from '@/lib/utils';
import { analyzeLines, numberLines, splitLines } from '@/tools/text/line-counter';

const SAMPLE = `Toolbox runs entirely in your browser.

Line counters help you audit lists, logs and exported data.
They reveal blank rows, duplicated entries and overly long lines.

Paste your own text to see every total update as you type.
Toolbox runs entirely in your browser.`;

function truncate(value: string, max = 56): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

export default function LineCounterTool() {
  const [text, setText] = useState('');
  const [numbered, setNumbered] = useState(true);
  const [skipEmpty, setSkipEmpty] = useState(false);

  const stats = useMemo(() => analyzeLines(text), [text]);
  const output = useMemo(() => {
    if (text === '') return '';
    return numbered ? numberLines(text, { skipEmpty }) : splitLines(text).join('\n');
  }, [text, numbered, skipEmpty]);

  const hasText = stats.totalLines > 0;
  useToolUsed('line-counter', hasText);

  const liveStats = useDebouncedValue(stats, 700);
  const liveMessage = !hasText
    ? ''
    : `${liveStats.totalLines} lines: ${liveStats.nonEmptyLines} non-empty, ${liveStats.emptyLines} empty, ${liveStats.uniqueLines} unique. Average line length ${liveStats.averageLineLength.toFixed(1)} characters.`;

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="lc-text" className="text-base font-semibold text-slate-900">
          Your text
        </label>
        <div className="flex gap-1.5">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setText(SAMPLE)}>
            Load sample
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setText('')} disabled={!text}>
            Clear
          </button>
        </div>
      </div>

      <textarea
        id="lc-text"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Paste a list, log file or any block of text…"
        spellCheck={false}
        aria-describedby="lc-hint"
        className="textarea mt-2 min-h-[200px] font-sans text-base"
      />
      <p id="lc-hint" className="mt-1.5 text-xs text-slate-500">
        LF, CRLF and CR line endings are handled alike. A trailing newline counts as one empty line.
      </p>

      <p className="sr-only" role="status" aria-live="polite">
        {liveMessage}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Total lines" value={formatNumber(stats.totalLines)} />
        <StatCard label="Non-empty lines" value={formatNumber(stats.nonEmptyLines)} />
        <StatCard label="Empty lines" value={formatNumber(stats.emptyLines)} />
        <StatCard
          label="Unique lines"
          value={formatNumber(stats.uniqueLines)}
          hint={
            stats.duplicateLines > 0
              ? `${formatNumber(stats.duplicateLines)} duplicate${stats.duplicateLines === 1 ? '' : 's'}`
              : 'No duplicates'
          }
        />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard
          className="col-span-2 sm:col-span-1"
          label="Longest line"
          value={
            stats.longestLineLength > 0
              ? `${formatNumber(stats.longestLineLength)} ${stats.longestLineLength === 1 ? 'char' : 'chars'}`
              : '—'
          }
          hint={
            stats.longestLineLength > 0
              ? `Line ${formatNumber(stats.longestLineNumber)}: “${truncate(stats.longestLine)}”`
              : 'No non-empty lines yet'
          }
        />
        <StatCard
          label="Average line length"
          value={stats.nonEmptyLines > 0 ? stats.averageLineLength.toFixed(1) : '0'}
          hint="Mean of non-empty trimmed lines"
        />
        <StatCard
          label="Total characters"
          value={formatNumber(stats.totalCharacters)}
          hint={`${formatNumber(stats.totalWords)} words · includes line breaks`}
        />
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="mb-3 flex flex-wrap items-center gap-x-6 gap-y-2.5">
          <CheckboxField label="Number lines" checked={numbered} onChange={setNumbered} />
          {numbered ? <CheckboxField label="Skip empty lines" checked={skipEmpty} onChange={setSkipEmpty} /> : null}
        </div>
        <OutputBox
          label={numbered ? 'Numbered lines' : 'Original lines'}
          value={output}
          placeholder={
            text !== '' && output === ''
              ? 'Every line is empty, so there is nothing to show while Skip empty lines is on.'
              : 'Paste or type text above to count and number its lines.'
          }
          filename={numbered ? 'numbered-lines.txt' : 'lines.txt'}
          minHeight="min-h-[150px]"
          live={false}
        />
      </div>
    </div>
  );
}
