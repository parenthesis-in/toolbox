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
import { REVERSE_MODES, reverseText, type ReverseMode } from '@/tools/text/text-reverser';

const SAMPLE = `Toolbox handles text right in your browser
No server round trip, no waiting
Try all three modes on this sample`;

const LINE_BREAK_RE = /\r\n|\r|\n/;

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function countLines(text: string): number {
  return text === '' ? 0 : text.split(LINE_BREAK_RE).length;
}

export default function TextReverserTool() {
  const [text, setText] = useState('');
  const [mode, setMode] = useState<ReverseMode>('characters');
  const [reverseLineOrder, setReverseLineOrder] = useState(false);

  const output = useMemo(
    () => reverseText(text, mode, { reverseLineOrder }),
    [text, mode, reverseLineOrder],
  );
  const inputCharacters = useMemo(() => Array.from(text).length, [text]);
  const outputCharacters = useMemo(() => Array.from(output).length, [output]);
  const inputWords = useMemo(() => countWords(text), [text]);
  const outputWords = useMemo(() => countWords(output), [output]);
  const inputLineCount = useMemo(() => countLines(text), [text]);
  const outputLineCount = useMemo(() => countLines(output), [output]);

  useToolUsed('text-reverser', text.length > 0);

  const modeLabel = REVERSE_MODES.find((option) => option.value === mode)?.label.toLowerCase() ?? mode;
  const spokenStatus = useDebouncedValue(
    text
      ? `Reversed by ${modeLabel}: ${formatNumber(outputLineCount)} lines, ${formatNumber(outputWords)} words, ${formatNumber(outputCharacters)} characters.`
      : 'No text to reverse yet.',
    700,
  );

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="rev-input" className="label mb-0">
              Text to reverse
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
            id="rev-input"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Type or paste text to reverse…"
            spellCheck={false}
            aria-describedby="rev-hint"
            className="textarea min-h-[260px] font-sans text-base"
          />
          <p id="rev-hint" className="mt-1.5 text-xs text-slate-500">
            Everything is flipped locally in this tab — your text never travels over the network.
          </p>
        </div>

        <OutputBox
          label="Reversed text"
          value={output}
          placeholder="Reversed text will appear here as soon as you type."
          filename="reversed-text.txt"
          minHeight="min-h-[260px]"
        />
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {spokenStatus}
      </p>

      <div className="mt-4 border-t border-slate-100 pt-4">
        <span className="label">Reverse by</span>
        <div className="flex flex-col gap-3">
          <SegmentedControl ariaLabel="What to reverse" options={REVERSE_MODES} value={mode} onChange={setMode} />
          {mode === 'lines' ? (
            <p className="text-sm leading-relaxed text-slate-500">
              Lines mode always flips the order of lines, so the last line becomes the first.
            </p>
          ) : (
            <CheckboxField
              label="Reverse line order as well"
              checked={reverseLineOrder}
              onChange={setReverseLineOrder}
              hint="Off: each line is reversed in place. On: the lines are also flipped top to bottom."
            />
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3">
        <StatCard
          label="Lines"
          value={formatNumber(outputLineCount)}
          hint={`Input: ${formatNumber(inputLineCount)}`}
        />
        <StatCard
          label="Words"
          value={formatNumber(outputWords)}
          hint={`Input: ${formatNumber(inputWords)}`}
        />
        <StatCard
          label="Characters"
          value={formatNumber(outputCharacters)}
          hint={`Input: ${formatNumber(inputCharacters)}`}
        />
      </div>
    </div>
  );
}
