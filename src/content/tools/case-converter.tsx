'use client';

import { useMemo, useState } from 'react';
import { OutputBox, SegmentedControl, StatCard, useDebouncedValue, useToolUsed } from '@/components/tool-ui';
import { formatNumber } from '@/lib/utils';
import { CASE_MODES, convertCase, type CaseMode } from '@/tools/text/case-converter';

const SAMPLE = `the quick brown fox jumps over the lazy dog
Pack my box with five dozen liquor jugs — fast!
a tale of two cities: the best of times`;

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function countCharacters(text: string): number {
  return Array.from(text).length;
}

export default function CaseConverterTool() {
  const [text, setText] = useState('');
  const [mode, setMode] = useState<CaseMode>('upper');

  const output = useMemo(() => convertCase(text, mode), [text, mode]);
  const inputWords = useMemo(() => countWords(text), [text]);
  const outputWords = useMemo(() => countWords(output), [output]);
  const inputCharacters = useMemo(() => countCharacters(text), [text]);
  const outputCharacters = useMemo(() => countCharacters(output), [output]);

  useToolUsed('case-converter', text.length > 0);

  const modeLabel = CASE_MODES.find((option) => option.value === mode)?.label ?? mode;
  const spokenStatus = useDebouncedValue(
    `${modeLabel} applied: the result has ${formatNumber(outputWords)} words and ${formatNumber(outputCharacters)} characters.`,
    700,
  );

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="case-input" className="label mb-0">
              Original text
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
            id="case-input"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Type or paste text to change its case…"
            spellCheck={false}
            aria-describedby="case-hint"
            className="textarea min-h-[260px] font-sans text-base"
          />
          <p id="case-hint" className="mt-1.5 text-xs text-slate-500">
            Pick a style below. Line breaks are kept, and the conversion happens entirely on this device.
          </p>
        </div>

        <OutputBox
          label="Converted text"
          value={output}
          placeholder={
            text && output === ''
              ? 'These lines have no letters or digits, so a joined style leaves them empty.'
              : 'Choose a case style and the converted text will appear here.'
          }
          filename="converted-text.txt"
          minHeight="min-h-[260px]"
        />
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {spokenStatus}
      </p>

      <div className="mt-4 border-t border-slate-100 pt-4">
        <span className="label">Case style</span>
        <SegmentedControl ariaLabel="Case style" options={CASE_MODES} value={mode} onChange={setMode} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Input words" value={formatNumber(inputWords)} />
        <StatCard label="Output words" value={formatNumber(outputWords)} />
        <StatCard label="Input characters" value={formatNumber(inputCharacters)} />
        <StatCard label="Output characters" value={formatNumber(outputCharacters)} />
      </div>

      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Words in the output are counted by spaces, so a joined style such as camelCase reports its words from the
        original text.
      </p>
    </div>
  );
}
