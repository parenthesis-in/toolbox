'use client';

import { useMemo, useState } from 'react';
import {
  CheckboxField,
  CopyButton,
  DownloadButton,
  ErrorNote,
  OutputBox,
  StatCard,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { cn, formatNumber } from '@/lib/utils';
import {
  SAMPLE_ORIGINAL,
  SAMPLE_UPDATED,
  diffJson,
  type JsonChange,
  type JsonChangeKind,
  type JsonDiffFailure,
} from '@/tools/developer/json-diff';

const MAX_VISIBLE_CHANGES = 300;

const KIND_STYLES: Record<JsonChangeKind, { label: string; symbol: string; className: string }> = {
  added: { label: 'Added', symbol: '+', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  removed: { label: 'Removed', symbol: '−', className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' },
  changed: { label: 'Changed', symbol: '~', className: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200' },
};

const ROW_GRID =
  'grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-2 px-3 py-3 sm:grid-cols-[5.5rem_minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)]';

function toCompactJson(value: unknown): string {
  if (value === undefined) return '—';
  const text = JSON.stringify(value);
  return text === undefined ? String(value) : text;
}

function KindBadge({ kind }: { kind: JsonChangeKind }) {
  const style = KIND_STYLES[kind];
  return (
    <span className={cn('badge whitespace-nowrap', style.className)}>
      <span aria-hidden="true" className="font-mono font-bold">
        {style.symbol}
      </span>
      {style.label}
    </span>
  );
}

function ValueCell({ label, value, tone }: { label: string; value: unknown; tone: 'before' | 'after' }) {
  const present = value !== undefined;
  const text = toCompactJson(value);
  return (
    <div className="min-w-0">
      <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:sr-only">
        {label}
      </span>
      <code
        title={present ? text : undefined}
        className={cn(
          'block max-h-[4.25rem] overflow-hidden break-all rounded-md px-2 py-1 font-mono text-xs leading-5',
          !present && 'bg-slate-50 text-slate-400',
          present && tone === 'before' && 'bg-rose-50/70 text-rose-900',
          present && tone === 'after' && 'bg-emerald-50/70 text-emerald-900',
        )}
      >
        {text}
      </code>
    </div>
  );
}

function ChangeRow({ change }: { change: JsonChange }) {
  return (
    <li className={ROW_GRID}>
      <div>
        <KindBadge kind={change.kind} />
      </div>
      <code className="min-w-0 break-all rounded-md bg-slate-50 px-2 py-1 font-mono text-xs leading-5 text-slate-800">
        {change.path}
      </code>
      <div className="col-span-2 min-w-0 sm:col-span-1">
        <ValueCell label="Before" value={change.before} tone="before" />
      </div>
      <div className="col-span-2 min-w-0 sm:col-span-1">
        <ValueCell label="After" value={change.after} tone="after" />
      </div>
    </li>
  );
}

function SideError({ failure }: { failure: JsonDiffFailure | null }) {
  if (!failure) return null;
  return (
    <ErrorNote>
      <span className="font-semibold">
        {failure.line !== undefined
          ? `Line ${failure.line}${failure.column !== undefined ? `, column ${failure.column}` : ''}: `
          : 'Invalid JSON: '}
      </span>
      {failure.error}
      {failure.snippet ? (
        <code className="mt-1 block whitespace-pre-wrap break-all font-mono text-xs text-red-800">{failure.snippet}</code>
      ) : null}
    </ErrorNote>
  );
}

export default function JsonDiffTool() {
  const [original, setOriginal] = useState(SAMPLE_ORIGINAL);
  const [updated, setUpdated] = useState(SAMPLE_UPDATED);
  const [ignoreArrayOrder, setIgnoreArrayOrder] = useState(false);

  const result = useMemo(
    () => diffJson(original, updated, { ignoreArrayOrder }),
    [original, updated, ignoreArrayOrder],
  );
  const ok = result.ok;
  useToolUsed('json-diff', ok);

  const reportJson = useMemo(() => {
    if (!result.ok) return '';
    return JSON.stringify(
      { identical: result.identical, summary: result.summary, changes: result.changes },
      null,
      2,
    );
  }, [result]);

  const status = !result.ok
    ? `Invalid ${result.side} JSON: ${result.error}`
    : result.identical
      ? 'No differences found. The two JSON documents are semantically identical.'
      : `${formatNumber(result.summary.added)} added, ${formatNumber(result.summary.removed)} removed, ${formatNumber(result.summary.changed)} changed.`;
  const liveStatus = useDebouncedValue(status, 700);

  const originalFailure: JsonDiffFailure | null = !result.ok && result.side === 'original' ? result : null;
  const updatedFailure: JsonDiffFailure | null = !result.ok && result.side === 'updated' ? result : null;

  const visibleChanges = result.ok ? result.changes.slice(0, MAX_VISIBLE_CHANGES) : [];
  const truncated = result.ok && result.changes.length > MAX_VISIBLE_CHANGES;
  const hasInput = original.length > 0 || updated.length > 0;

  function loadSample() {
    setOriginal(SAMPLE_ORIGINAL);
    setUpdated(SAMPLE_UPDATED);
  }

  function swapInputs() {
    setOriginal(updated);
    setUpdated(original);
  }

  function clearAll() {
    setOriginal('');
    setUpdated('');
  }

  return (
    <div className="tool-panel">
      <p className="sr-only" role="status" aria-live="polite">
        {liveStatus}
      </p>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs leading-relaxed text-slate-500">
          Object key order is ignored; arrays compare by index unless you choose to ignore array order. Nothing leaves your
          browser.
        </p>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className="btn btn-ghost btn-sm" onClick={loadSample}>
            Load sample
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={swapInputs}
            disabled={!hasInput}
            title="Swap the original and updated JSON documents"
          >
            Swap A/B
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={clearAll} disabled={!hasInput}>
            Clear
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor="jd-original" className="label">
            Original JSON
          </label>
          <textarea
            id="jd-original"
            value={original}
            onChange={(event) => setOriginal(event.target.value)}
            spellCheck={false}
            placeholder='{ "hello": "world" }'
            aria-describedby="jd-original-error"
            aria-invalid={originalFailure ? true : undefined}
            className="textarea min-h-[240px]"
          />
          <div id="jd-original-error">
            <SideError failure={originalFailure} />
          </div>
        </div>

        <div className="min-w-0">
          <label htmlFor="jd-updated" className="label">
            Updated JSON
          </label>
          <textarea
            id="jd-updated"
            value={updated}
            onChange={(event) => setUpdated(event.target.value)}
            spellCheck={false}
            placeholder='{ "hello": "toolbox" }'
            aria-describedby="jd-updated-error"
            aria-invalid={updatedFailure ? true : undefined}
            className="textarea min-h-[240px]"
          />
          <div id="jd-updated-error">
            <SideError failure={updatedFailure} />
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-x-6 gap-y-3 border-t border-slate-100 pt-4">
        <CheckboxField
          label="Ignore array order"
          checked={ignoreArrayOrder}
          onChange={setIgnoreArrayOrder}
          hint="Match equal array items regardless of position and list unmatched items as removed or added."
        />
        <p className="text-xs leading-relaxed text-slate-500">
          {ignoreArrayOrder
            ? 'Arrays are compared as multisets (order ignored).'
            : 'Arrays are compared by index (order matters).'}
        </p>
      </div>

      {result.ok ? (
        <section className="mt-5 border-t border-slate-100 pt-5" aria-label="JSON comparison results">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Added" value={formatNumber(result.summary.added)} hint="Only in updated JSON" />
            <StatCard label="Removed" value={formatNumber(result.summary.removed)} hint="Only in original JSON" />
            <StatCard label="Changed" value={formatNumber(result.summary.changed)} hint="Value or type differs" />
            <StatCard
              label="Total changes"
              value={formatNumber(result.summary.total)}
              hint={result.identical ? 'Documents are identical' : 'Across all paths'}
            />
          </div>

          {result.identical ? (
            <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800">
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
              <p>
                <strong className="font-semibold">No differences found.</strong> Both documents are semantically identical
                {ignoreArrayOrder ? ', even with array order ignored' : ''}. Every key, value and position matches.
              </p>
            </div>
          ) : (
            <div className="mt-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900">
                  Changes <span className="font-normal text-slate-500">({formatNumber(result.changes.length)})</span>
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <CopyButton text={reportJson} label="Copy JSON report" />
                  <DownloadButton
                    data={reportJson}
                    filename="json-diff-report.json"
                    mime="application/json;charset=utf-8"
                    label="Download .json"
                  />
                </div>
              </div>

              <div className="overflow-hidden rounded-lg border border-slate-200">
                <div
                  className="hidden gap-x-3 border-b border-slate-200 bg-slate-100 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:grid sm:grid-cols-[5.5rem_minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)]"
                  aria-hidden="true"
                >
                  <span>Kind</span>
                  <span>Path</span>
                  <span>Before</span>
                  <span>After</span>
                </div>
                <ol
                  className="divide-y divide-slate-100"
                  aria-label="Differences between the original and updated JSON"
                >
                  {visibleChanges.map((change, index) => (
                    <ChangeRow key={`${change.kind}-${change.path}-${index}`} change={change} />
                  ))}
                </ol>
              </div>

              {truncated ? (
                <p className="mt-2 text-xs leading-relaxed text-slate-500">
                  Showing the first {formatNumber(MAX_VISIBLE_CHANGES)} of {formatNumber(result.changes.length)} changes.
                  Copy or download the JSON report for the complete list.
                </p>
              ) : null}

              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Long paths wrap and long values are clipped in the table. Hover a value for its full text, or copy the JSON
                report to get every full value.
              </p>

              <details className="mt-4 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2">
                <summary className="cursor-pointer select-none text-sm font-medium text-slate-700">
                  JSON report preview
                </summary>
                <div className="mt-3">
                  <OutputBox
                    label="JSON report"
                    value={reportJson}
                    minHeight="min-h-[140px]"
                    filename="json-diff-report.json"
                    downloadMime="application/json;charset=utf-8"
                    copyLabel="Copy report"
                    live={false}
                  />
                </div>
              </details>
            </div>
          )}
        </section>
      ) : (
        <div
          className="mt-5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-800"
          aria-live="polite"
        >
          Fix the highlighted JSON error to see differences.
        </div>
      )}
    </div>
  );
}
