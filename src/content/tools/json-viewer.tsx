'use client';

import { useCallback, useMemo, useState } from 'react';
import { CopyButton, ErrorNote, StatCard, useDebouncedValue, useToolUsed } from '@/components/tool-ui';
import { cn, formatBytes, formatNumber } from '@/lib/utils';
import {
  childJsonPath,
  collectJsonFilter,
  DEFAULT_OPEN_DEPTH,
  EXPAND_ALL_NODE_LIMIT,
  JSON_ROOT_PATH,
  parseJsonForViewer,
  splitByMatch,
  summarizeJsonNode,
  type JsonFilterState,
  type JsonValueKind,
  type JsonViewerSuccess,
} from '@/tools/files/json-viewer';

const SAMPLE = JSON.stringify(
  {
    project: 'Toolbox',
    version: 3,
    release: {
      date: '2026-12-27',
      stable: true,
      channel: 'static-web',
      notes: null,
    },
    tools: [
      { slug: 'json-viewer', title: 'JSON Viewer', offline: true, tags: ['json', 'tree', 'viewer'] },
      { slug: 'csv-viewer', title: 'CSV Viewer', offline: true, tags: ['csv', 'table'] },
    ],
    limits: { maxDepth: 64, retries: 3, timeoutSeconds: 1.5 },
  },
  null,
  2,
);

type ExpandMode = 'default' | 'all-open' | 'all-closed';

const EMPTY_FILTER: JsonFilterState = {
  active: false,
  matches: 0,
  visible: new Set<string>(),
  expand: new Set<string>(),
};

const VALUE_CLASSES: Record<JsonValueKind, string> = {
  string: 'text-emerald-700',
  number: 'text-blue-700',
  boolean: 'text-violet-700',
  null: 'italic text-slate-500',
  object: 'text-slate-500',
  array: 'text-slate-500',
};

function HighlightedKey({ text, query }: { text: string; query: string }) {
  const parts = splitByMatch(text, query);
  return (
    <>
      {parts.map((part, index) =>
        part.match ? (
          <mark key={index} className="rounded-sm bg-amber-200 px-0.5 text-amber-950">
            {part.text}
          </mark>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={cn('h-3.5 w-3.5 transition-transform duration-150', open && 'rotate-90')}
      fill="currentColor"
    >
      <path d="M7 4.5 12.5 10 7 15.5V4.5Z" />
    </svg>
  );
}

interface JsonNodeProps {
  /** Key shown before the value: object key, array index, or null for the document root. */
  label: string | null;
  /** Object keys take part in filter highlighting; array indexes do not. */
  matchable: boolean;
  value: unknown;
  path: string;
  depth: number;
  filterActive: boolean;
  query: string;
  filter: JsonFilterState;
  overrides: Record<string, boolean>;
  expandMode: ExpandMode;
  onToggle: (path: string, next: boolean) => void;
}

function JsonNode({
  label,
  matchable,
  value,
  path,
  depth,
  filterActive,
  query,
  filter,
  overrides,
  expandMode,
  onToggle,
}: JsonNodeProps) {
  const summary = summarizeJsonNode(value);
  const isArray = Array.isArray(value);
  const isContainer = summary.kind === 'object' || summary.kind === 'array';

  let open = false;
  if (isContainer) {
    const override = overrides[path];
    if (override !== undefined) open = override;
    else if (expandMode === 'all-open') open = true;
    else if (expandMode === 'all-closed') open = false;
    else if (filterActive && filter.expand.has(path)) open = true;
    else open = depth < DEFAULT_OPEN_DEPTH;
  }

  let entries: Array<[string, unknown]> = [];
  if (isContainer) {
    entries = isArray
      ? (value as unknown[]).map((item, index) => [String(index), item] as [string, unknown])
      : Object.entries(value as Record<string, unknown>);
  }
  const visibleEntries = filterActive ? entries.filter(([key]) => filter.visible.has(childJsonPath(path, key))) : entries;
  const highlight = filterActive && matchable && label !== null;
  const name = label ?? 'root';

  return (
    <div className="min-w-0">
      <div className="flex min-w-0 flex-wrap items-start gap-x-1.5 py-0.5 font-mono text-[13px] leading-[1.55]">
        {isContainer ? (
          <button
            type="button"
            onClick={() => onToggle(path, !open)}
            aria-expanded={open}
            aria-label={`${open ? 'Collapse' : 'Expand'} ${name}`}
            className="-ml-1 mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            <Chevron open={open} />
          </button>
        ) : (
          <span className="inline-block h-5 w-5 shrink-0" aria-hidden="true" />
        )}

        {label !== null ? (
          <span className={cn('break-all', matchable ? 'text-sky-800' : 'text-slate-500')}>
            {matchable ? <span className="text-slate-400">&quot;</span> : null}
            {highlight ? <HighlightedKey text={label} query={query} /> : label}
            {matchable ? <span className="text-slate-400">&quot;</span> : null}
            <span className="text-slate-400">:</span>
          </span>
        ) : null}

        {isContainer ? (
          <span className="text-slate-500">{summary.summary}</span>
        ) : (
          <span className={cn('min-w-0 break-all whitespace-pre-wrap', VALUE_CLASSES[summary.kind])}>{summary.summary}</span>
        )}
      </div>

      {isContainer && open && visibleEntries.length > 0 ? (
        <div className="ml-2 border-l border-slate-200 pl-2 sm:ml-2.5 sm:pl-3">
          {visibleEntries.map(([key, child]) => {
            const childPath = childJsonPath(path, key);
            return (
              <JsonNode
                key={childPath}
                label={key}
                matchable={!isArray}
                value={child}
                path={childPath}
                depth={depth + 1}
                filterActive={filterActive}
                query={query}
                filter={filter}
                overrides={overrides}
                expandMode={expandMode}
                onToggle={onToggle}
              />
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export default function JsonViewerTool() {
  const [input, setInput] = useState(SAMPLE);
  const [query, setQuery] = useState('');
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const [expandMode, setExpandMode] = useState<ExpandMode>('default');

  const result = useMemo(() => (input.trim() ? parseJsonForViewer(input) : null), [input]);
  const success: JsonViewerSuccess | null = result?.ok ? result : null;
  const failure = result && !result.ok ? result : null;
  useToolUsed('json-viewer', Boolean(success));

  const debouncedQuery = useDebouncedValue(query, 150);
  const filter = useMemo(
    () => (success ? collectJsonFilter(success.value, debouncedQuery) : EMPTY_FILTER),
    [success, debouncedQuery],
  );

  const handleToggle = useCallback((path: string, next: boolean) => {
    setOverrides((previous) => ({ ...previous, [path]: next }));
  }, []);

  function resetTree() {
    setOverrides({});
    setExpandMode('default');
  }

  function handleInput(value: string) {
    setInput(value);
    resetTree();
  }

  function handleQuery(value: string) {
    setQuery(value);
    resetTree();
  }

  function loadSample() {
    setInput(SAMPLE);
    setQuery('');
    resetTree();
  }

  function clearAll() {
    setInput('');
    setQuery('');
    resetTree();
  }

  function expandAll() {
    setOverrides({});
    setExpandMode('all-open');
  }

  function collapseAll() {
    setOverrides({});
    setExpandMode('all-closed');
  }

  const stats = success?.stats ?? null;
  const sizeBytes = new TextEncoder().encode(input).length;
  const canExpandAll = Boolean(success) && (stats?.nodes ?? 0) <= EXPAND_ALL_NODE_LIMIT;
  const filterActive = filter.active;
  const noMatches = filterActive && filter.matches === 0;

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="jv-input" className="label mb-0">
              JSON input
            </label>
            <div className="flex gap-1.5">
              <button type="button" className="btn btn-ghost btn-sm" onClick={loadSample}>
                Load sample
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={clearAll} disabled={!input}>
                Clear
              </button>
            </div>
          </div>
          <textarea
            id="jv-input"
            value={input}
            onChange={(event) => handleInput(event.target.value)}
            spellCheck={false}
            placeholder='{"hello": "world"}'
            aria-describedby="jv-input-hint jv-error"
            aria-invalid={failure ? true : undefined}
            className="textarea min-h-[300px]"
          />
          {failure ? (
            <div id="jv-error">
              <ErrorNote>
                <span className="font-semibold">
                  {failure.line !== undefined ? `Line ${failure.line}, column ${failure.column}: ` : 'Invalid JSON: '}
                </span>
                {failure.error}
                {failure.snippet ? (
                  <code className="mt-1 block whitespace-pre-wrap break-all font-mono text-xs text-red-800">
                    {failure.snippet}
                  </code>
                ) : null}
              </ErrorNote>
            </div>
          ) : (
            <div id="jv-error" />
          )}
          <p id="jv-input-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Paste or type JSON and the tree refreshes as you edit. Everything is parsed inside this browser tab by the
            native JSON engine, so private payloads and API responses stay on your device.
          </p>
        </div>

        <div className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white">
          <div className="flex min-h-[48px] flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">Tree view</span>
              {success ? (
                <span className="badge bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                  {formatNumber(stats?.nodes ?? 0)} {stats?.nodes === 1 ? 'node' : 'nodes'}
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={expandAll}
                disabled={!canExpandAll}
                title={
                  success && !canExpandAll
                    ? `Documents above ${formatNumber(EXPAND_ALL_NODE_LIMIT)} nodes open branch by branch.`
                    : undefined
                }
              >
                Expand all
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={collapseAll} disabled={!success}>
                Collapse all
              </button>
              <CopyButton text={success?.formatted ?? ''} label="Copy formatted JSON" disabled={!success} />
            </div>
          </div>

          <div className="border-b border-slate-100 px-3 py-2.5">
            <label htmlFor="jv-filter" className="sr-only">
              Filter keys
            </label>
            <div className="flex items-center gap-2">
              <input
                id="jv-filter"
                type="search"
                value={query}
                onChange={(event) => handleQuery(event.target.value)}
                placeholder="Filter keys, e.g. slug or date"
                autoComplete="off"
                spellCheck={false}
                disabled={!success}
                className="input py-2 font-mono text-[13px]"
              />
              {query ? (
                <button type="button" className="btn btn-ghost btn-sm shrink-0" onClick={() => handleQuery('')}>
                  Reset
                </button>
              ) : null}
            </div>
            {filterActive ? (
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500" role="status" aria-live="polite">
                {filter.matches === 0
                  ? 'No keys match this filter.'
                  : `${formatNumber(filter.matches)} matching ${filter.matches === 1 ? 'key' : 'keys'} — matching branches are expanded and highlighted.`}
              </p>
            ) : null}
          </div>

          <div
            role="region"
            aria-label="JSON tree"
            tabIndex={0}
            className="min-h-[300px] max-h-[560px] flex-1 overflow-auto p-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500"
          >
            {!input.trim() ? (
              <p className="font-sans text-sm italic text-slate-500">Paste JSON on the left, or load the sample to explore a tree.</p>
            ) : null}

            {failure ? (
              <p className="font-sans text-sm italic text-slate-500">
                The tree appears here once the JSON syntax error on the left is fixed.
              </p>
            ) : null}

            {success && noMatches ? (
              <p className="font-sans text-sm italic text-slate-500">
                No keys match “{debouncedQuery.trim()}”. Try a shorter or different term, or reset the filter.
              </p>
            ) : null}

            {success && !noMatches ? (
              <JsonNode
                label={null}
                matchable={false}
                value={success.value}
                path={JSON_ROOT_PATH}
                depth={0}
                filterActive={filterActive}
                query={debouncedQuery}
                filter={filter}
                overrides={overrides}
                expandMode={expandMode}
                onToggle={handleToggle}
              />
            ) : null}
          </div>

          {success && !canExpandAll ? (
            <p className="border-t border-slate-100 px-3 py-2 text-xs leading-relaxed text-slate-500">
              This document is large, so Expand all is switched off to keep the page responsive. Open the branches you
              need, or use the filter to jump straight to a key.
            </p>
          ) : null}
        </div>
      </div>

      {success && stats ? (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <StatCard label="Keys" value={formatNumber(stats.keys)} />
          <StatCard label="Objects" value={formatNumber(stats.objects)} />
          <StatCard label="Arrays" value={formatNumber(stats.arrays)} />
          <StatCard label="Max depth" value={formatNumber(stats.maxDepth)} hint="Container nesting levels" />
          <StatCard
            label="Input size"
            value={formatBytes(sizeBytes)}
            hint={`Formatted copy: ${formatBytes(new TextEncoder().encode(success.formatted).length)}`}
            className="col-span-2 sm:col-span-1"
          />
        </div>
      ) : null}

      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        Strings, numbers, booleans and null each get their own colour, while objects and arrays show a child count and
        expand on demand. Numbers are displayed as JavaScript doubles, so integers above 2^53 keep the rounded value
        that JSON.parse produces. Parsing happens entirely in your browser and nothing you paste is sent anywhere.
      </p>
    </div>
  );
}
