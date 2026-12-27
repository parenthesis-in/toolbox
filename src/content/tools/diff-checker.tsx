'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CopyButton,
  DownloadButton,
  ErrorNote,
  OutputBox,
  StatCard,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { cn, formatNumber } from '@/lib/utils';
import { diffStats, toUnifiedDiff, tryDiffLines } from '@/tools/text/diff-checker';

const SAMPLE_ORIGINAL = `Welcome to our bakery!
Fresh sourdough is baked every morning at 6 am.
We offer whole wheat, rye and olive bread.
Orders over $25 are delivered free of charge.
Thank you for supporting a local business.`;

const SAMPLE_CHANGED = `Welcome to our neighbourhood bakery!
Fresh sourdough and focaccia are baked every morning at 6 am.
We offer whole wheat, rye and olive bread.
Orders over $30 are delivered free of charge.
Gift cards are now available in store.
Thank you for supporting a local business.`;

const MAX_ROWS = 500;
const LARGE_INPUT_CHARS = 40_000;

const ROW_GRID = 'grid grid-cols-[2.25rem_2.25rem_1.25rem_minmax(0,1fr)] items-start';

export default function DiffCheckerTool() {
  const [original, setOriginal] = useState('');
  const [modified, setModified] = useState('');
  const [compared, setCompared] = useState({ original: '', modified: '' });

  const totalChars = original.length + modified.length;
  const isLarge = totalChars > LARGE_INPUT_CHARS;
  const delay = isLarge ? 450 : 80;

  // Auto-compare after a short pause. Larger documents wait a little longer so
  // typing stays smooth; the Compare now button skips the wait entirely.
  useEffect(() => {
    const timer = window.setTimeout(() => setCompared({ original, modified }), delay);
    return () => window.clearTimeout(timer);
  }, [original, modified, delay]);

  const pending = original !== compared.original || modified !== compared.modified;
  const hasInput = original.length > 0 || modified.length > 0;

  const outcome = useMemo(() => {
    if (compared.original === '' && compared.modified === '') return null;
    return tryDiffLines(compared.original, compared.modified);
  }, [compared]);

  const ok = outcome !== null && outcome.ok;
  const lines = outcome !== null && outcome.ok ? outcome.lines : [];
  const stats = useMemo(() => diffStats(lines), [lines]);
  const hasResult = ok && (compared.original !== '' || compared.modified !== '');
  const hasChanges = stats.added + stats.removed > 0;
  const unified = hasResult && hasChanges ? toUnifiedDiff(lines) : '';
  const shown = lines.slice(0, MAX_ROWS);

  useToolUsed('diff-checker', hasResult);

  const status = !outcome
    ? ''
    : outcome.ok
      ? `${formatNumber(stats.added)} lines added, ${formatNumber(stats.removed)} lines removed, ${formatNumber(stats.unchanged)} lines unchanged. Similarity ${formatNumber(stats.similarity, 1)} percent.`
      : outcome.error;
  const liveStatus = useDebouncedValue(status, 800);

  function loadSample() {
    setOriginal(SAMPLE_ORIGINAL);
    setModified(SAMPLE_CHANGED);
  }

  function clearAll() {
    setOriginal('');
    setModified('');
    setCompared({ original: '', modified: '' });
  }

  function compareNow() {
    setCompared({ original, modified });
  }

  return (
    <div className="tool-panel">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs leading-relaxed text-slate-500">
          Lines are compared one at a time, and a single trailing newline at the very end is ignored.
        </p>
        <div className="flex gap-1.5">
          <button type="button" className="btn btn-ghost btn-sm" onClick={loadSample}>
            Load sample
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={clearAll} disabled={!hasInput}>
            Clear
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <label htmlFor="diff-original" className="label">
            Original text
          </label>
          <textarea
            id="diff-original"
            value={original}
            onChange={(event) => setOriginal(event.target.value)}
            placeholder="Paste the original version here…"
            spellCheck={false}
            className="textarea min-h-[200px] font-sans text-base"
          />
        </div>
        <div>
          <label htmlFor="diff-changed" className="label">
            Changed text
          </label>
          <textarea
            id="diff-changed"
            value={modified}
            onChange={(event) => setModified(event.target.value)}
            placeholder="Paste the revised version here to see what was added, removed or left alone…"
            spellCheck={false}
            className="textarea min-h-[200px] font-sans text-base"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <button type="button" className="btn btn-primary btn-sm" onClick={compareNow} disabled={!hasInput || !pending}>
          Compare now
        </button>
        {pending && isLarge ? (
          <span className="badge bg-amber-50 text-amber-700 ring-1 ring-amber-200">Comparing large texts…</span>
        ) : null}
        {!hasInput ? (
          <span className="text-xs text-slate-500">
            Paste text into either box, or load the sample, and the comparison appears on its own.
          </span>
        ) : null}
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {liveStatus}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Added" value={ok ? formatNumber(stats.added) : '—'} hint="Lines only in the changed text" />
        <StatCard label="Removed" value={ok ? formatNumber(stats.removed) : '—'} hint="Lines only in the original" />
        <StatCard label="Unchanged" value={ok ? formatNumber(stats.unchanged) : '—'} hint="Lines present in both texts" />
        <StatCard
          label="Similarity"
          value={ok ? `${formatNumber(stats.similarity, 1)}%` : '—'}
          hint="Share of diff rows that are unchanged"
        />
      </div>

      {outcome && !outcome.ok ? <ErrorNote className="mt-4">{outcome.error}</ErrorNote> : null}

      {!outcome && !hasInput ? (
        <div className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-4 py-6 text-center text-sm text-slate-500">
          Nothing to compare yet. The line-by-line diff will appear here as soon as you add text.
        </div>
      ) : null}

      {hasResult && hasChanges ? (
        <div className="mt-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-800">
              Differences{' '}
              <span className="font-normal text-slate-500">
                ({formatNumber(lines.length)} diff {lines.length === 1 ? 'row' : 'rows'})
              </span>
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <CopyButton text={unified} label="Copy unified diff" />
              <DownloadButton
                data={unified}
                filename="changes.diff"
                mime="text/x-diff;charset=utf-8"
                label="Download .diff"
              />
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-200">
            <div
              className={cn(ROW_GRID, 'border-b border-slate-200 bg-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500')}
              aria-hidden="true"
            >
              <span className="px-1 py-1.5 text-right">Old</span>
              <span className="px-1 py-1.5 text-right">New</span>
              <span />
              <span className="px-2 py-1.5">Line</span>
            </div>
            <ol
              className="divide-y divide-slate-100 font-mono text-[13px] leading-5"
              aria-label="Line-by-line differences between the original and changed text"
            >
              {shown.map((line, index) => (
                <li
                  key={index}
                  className={cn(
                    ROW_GRID,
                    line.type === 'added' && 'bg-emerald-50',
                    line.type === 'removed' && 'bg-red-50',
                  )}
                >
                  <span className="select-none border-r border-slate-200/70 px-1 py-1 text-right text-[11px] tabular-nums text-slate-400">
                    {line.oldLine ?? ''}
                  </span>
                  <span className="select-none border-r border-slate-200/70 px-1 py-1 text-right text-[11px] tabular-nums text-slate-400">
                    {line.newLine ?? ''}
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'select-none py-1 text-center font-bold',
                      line.type === 'added'
                        ? 'text-emerald-700'
                        : line.type === 'removed'
                          ? 'text-red-700'
                          : 'text-slate-400',
                    )}
                  >
                    {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '}
                  </span>
                  <span
                    className={cn(
                      'min-w-0 whitespace-pre-wrap break-words px-2 py-1',
                      line.type === 'added'
                        ? 'text-emerald-900'
                        : line.type === 'removed'
                          ? 'text-red-900'
                          : 'text-slate-700',
                    )}
                  >
                    <span className="sr-only">
                      {line.type === 'added' ? 'Added line: ' : line.type === 'removed' ? 'Removed line: ' : 'Unchanged line: '}
                    </span>
                    {line.text === '' ? ' ' : line.text}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          {lines.length > MAX_ROWS ? (
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Showing the first {formatNumber(MAX_ROWS)} of {formatNumber(lines.length)} rows. Copy or download the
              unified diff to get the complete comparison.
            </p>
          ) : null}
        </div>
      ) : null}

      {hasResult && !hasChanges ? (
        <div
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800"
          role="status"
        >
          <svg
            viewBox="0 0 24 24"
            className="mt-0.5 h-4 w-4 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
          <p>No differences found — the two texts match line for line.</p>
        </div>
      ) : null}

      {hasResult ? (
        <details className="mt-4 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2">
          <summary className="cursor-pointer select-none text-sm font-medium text-slate-700">
            Unified diff preview (.diff)
          </summary>
          <div className="mt-3">
            <OutputBox
              label="Unified diff"
              value={unified}
              placeholder="No differences to export — the two texts match."
              minHeight="min-h-[140px]"
              live={false}
            />
          </div>
        </details>
      ) : null}
    </div>
  );
}
