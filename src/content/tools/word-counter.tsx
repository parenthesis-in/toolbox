'use client';

import { useMemo, useState } from 'react';
import { StatCard, useDebouncedValue, useToolUsed } from '@/components/tool-ui';
import { formatNumber } from '@/lib/utils';
import { analyzeText, formatDuration } from '@/tools/text/word-counter';

const SAMPLE = `A word counter is one of those small tools you reach for every week. It tells you how many words, characters and sentences a piece of writing contains, whether you are trimming an essay to a strict limit or shaping a social post to fit its character cap.

Everything on this page runs inside your browser, so your draft stays private. Paste text, watch the numbers change live, and edit until the piece feels right.`;

export default function WordCounterTool() {
  const [text, setText] = useState('');
  const stats = useMemo(() => analyzeText(text), [text]);
  const hasText = stats.words > 0;
  const liveStats = useDebouncedValue(stats, 700);
  useToolUsed('word-counter', hasText);

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="wc-input" className="text-base font-semibold text-slate-900">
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
        id="wc-input"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Start typing or paste your text here…"
        spellCheck={false}
        aria-describedby="wc-hint"
        className="textarea mt-2 min-h-[220px] font-sans text-base"
      />
      <p id="wc-hint" className="mt-1.5 text-xs text-slate-500">
        Nothing you type leaves this tab. Counts update as you type.
      </p>

      <p className="sr-only" role="status" aria-live="polite">
        {liveStats.words} words, {liveStats.characters} characters, {liveStats.sentences} sentences.
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Words" value={formatNumber(stats.words)} />
        <StatCard
          label="Characters"
          value={formatNumber(stats.characters)}
          hint={`${formatNumber(stats.charactersNoSpaces)} without spaces`}
        />
        <StatCard label="Sentences" value={formatNumber(stats.sentences)} />
        <StatCard
          label="Reading time"
          value={hasText ? formatDuration(stats.readingMinutes) : '0 sec'}
          hint={hasText ? `Speaking: ${formatDuration(stats.speakingMinutes)}` : 'at 200 words / minute'}
        />
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm sm:grid-cols-4">
        {[
          ['Paragraphs', formatNumber(stats.paragraphs)],
          ['Lines', formatNumber(stats.lines)],
          ['Unique words', formatNumber(stats.uniqueWords)],
          ['Avg. words / sentence', stats.sentences > 0 ? (stats.words / stats.sentences).toFixed(1) : '0'],
        ].map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-2 sm:block">
            <dt className="text-slate-500">{label}</dt>
            <dd className="font-semibold tabular-nums text-slate-900 sm:mt-0.5">{value}</dd>
          </div>
        ))}
      </dl>

      {hasText && stats.topKeywords.length > 0 ? (
        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Most frequent words</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {stats.topKeywords.map((keyword) => (
              <span key={keyword.word} className="badge bg-brand-50 text-brand-700 ring-1 ring-brand-100">
                {keyword.word}
                <span className="tabular-nums opacity-70">×{keyword.count}</span>
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
