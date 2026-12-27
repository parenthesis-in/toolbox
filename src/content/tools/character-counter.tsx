'use client';

import { useMemo, useState } from 'react';
import { ErrorNote, Field, StatCard, useDebouncedValue, useToolUsed } from '@/components/tool-ui';
import { cn, formatNumber } from '@/lib/utils';
import { analyzeCharacters, checkLimit, parseCharacterLimit } from '@/tools/text/character-counter';

const SAMPLE = `Toolbox keeps every calculation inside this browser tab, so a rough draft, a client email or a birthday message never leaves your device. 🎉

Paste text above to see letters, digits, spaces and symbols counted separately — then set a limit such as 280 characters for a social post.`;

export default function CharacterCounterTool() {
  const [text, setText] = useState('');
  const [limitInput, setLimitInput] = useState('');

  const stats = useMemo(() => analyzeCharacters(text), [text]);
  const parsedLimit = useMemo(() => parseCharacterLimit(limitInput), [limitInput]);
  const limitStatus = parsedLimit.limit !== null ? checkLimit(stats.characters, parsedLimit.limit) : null;

  useToolUsed('character-counter', stats.characters > 0);

  const spokenStatus = useDebouncedValue(
    limitStatus
      ? limitStatus.isOver
        ? `${formatNumber(stats.characters)} characters, which is over the limit by ${formatNumber(limitStatus.overBy)}.`
        : `${formatNumber(stats.characters)} characters used, ${formatNumber(limitStatus.remaining)} remaining.`
      : `${formatNumber(stats.characters)} characters, ${formatNumber(stats.words)} words, ${formatNumber(stats.sentences)} sentences, ${formatNumber(stats.lines)} lines.`,
    700,
  );

  function clearAll() {
    setText('');
    setLimitInput('');
  }

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="cc-input" className="text-base font-semibold text-slate-900">
          Your text
        </label>
        <div className="flex gap-1.5">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setText(SAMPLE)}>
            Load sample
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={clearAll}
            disabled={!text && !limitInput}
          >
            Clear
          </button>
        </div>
      </div>

      <textarea
        id="cc-input"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Start typing or paste your text here…"
        spellCheck={false}
        aria-describedby="cc-hint"
        className="textarea mt-2 min-h-[220px] font-sans text-base"
      />
      <p id="cc-hint" className="mt-1.5 text-xs text-slate-500">
        Counts update as you type. Each Unicode code point counts as one character, so 🎉 is 1 and “é” written as
        two code points is 2.
      </p>

      <p className="sr-only" role="status" aria-live="polite">
        {spokenStatus}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Characters" value={formatNumber(stats.characters)} hint="With spaces and line breaks" />
        <StatCard label="Words" value={formatNumber(stats.words)} />
        <StatCard label="Sentences" value={formatNumber(stats.sentences)} />
        <StatCard label="Lines" value={formatNumber(stats.lines)} />
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm sm:grid-cols-5">
        {[
          ['Without spaces', formatNumber(stats.charactersNoSpaces)],
          ['Letters', formatNumber(stats.letters)],
          ['Digits', formatNumber(stats.digits)],
          ['Spaces', formatNumber(stats.spaces)],
          ['Punctuation & symbols', formatNumber(stats.punctuation)],
        ].map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-2 sm:block">
            <dt className="text-slate-500">{label}</dt>
            <dd className="font-semibold tabular-nums text-slate-900 sm:mt-0.5">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)] sm:items-start">
        <div>
          <Field
            label="Character limit"
            htmlFor="cc-limit"
            optional
            hint="Try 280 for a post or 160 for a meta description."
          >
            <input
              id="cc-limit"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={limitInput}
              onChange={(event) => setLimitInput(event.target.value)}
              placeholder="No limit"
              aria-describedby="cc-limit-hint"
              aria-invalid={parsedLimit.error ? true : undefined}
              className="input"
            />
          </Field>
          <ErrorNote>{parsedLimit.error}</ErrorNote>
        </div>

        <div aria-live="off">
          {limitStatus && parsedLimit.limit !== null ? (
            <div
              className={cn(
                'rounded-xl border px-4 py-3',
                limitStatus.isOver ? 'border-red-200 bg-red-50' : 'border-emerald-200 bg-emerald-50',
              )}
            >
              <p className={cn('text-sm font-semibold', limitStatus.isOver ? 'text-red-800' : 'text-emerald-900')}>
                {limitStatus.isOver
                  ? `Over limit by ${formatNumber(limitStatus.overBy)} ${limitStatus.overBy === 1 ? 'character' : 'characters'}`
                  : limitStatus.remaining === 0
                    ? 'Limit reached — exactly at the cap'
                    : `${formatNumber(limitStatus.remaining)} ${limitStatus.remaining === 1 ? 'character' : 'characters'} remaining`}
              </p>
              <p className={cn('mt-0.5 text-xs', limitStatus.isOver ? 'text-red-700' : 'text-emerald-800')}>
                {formatNumber(stats.characters)} of {formatNumber(parsedLimit.limit)} characters used
              </p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/80">
                <div
                  className={cn('h-full rounded-full', limitStatus.isOver ? 'bg-red-500' : 'bg-emerald-500')}
                  style={{ width: `${limitStatus.percent}%` }}
                />
              </div>
            </div>
          ) : (
            <p className="text-sm leading-relaxed text-slate-500 sm:pt-1">
              Leave the limit empty for unlimited counting, or enter a target to track how many characters you have
              left. Nothing you type is sent to a server.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
