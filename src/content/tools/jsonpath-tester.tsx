'use client';

import { useMemo, useState } from 'react';
import { CopyButton, ErrorNote, StatCard, useToolUsed } from '@/components/tool-ui';
import { formatNumber } from '@/lib/utils';
import {
  JSONPATH_DEFAULT_QUERY,
  JSONPATH_EXAMPLES,
  JSONPATH_SAMPLE_TEXT,
  formatValue,
  parseJsonDocument,
  runJsonPath,
  type JsonPathMatch,
} from '@/tools/developer/jsonpath-tester';

const EMPTY_MATCHES: JsonPathMatch[] = [];

function describeRoot(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

export default function JsonPathTesterTool() {
  const [input, setInput] = useState(JSONPATH_SAMPLE_TEXT);
  const [query, setQuery] = useState(JSONPATH_DEFAULT_QUERY);

  const parsedDocument = useMemo(() => parseJsonDocument(input), [input]);
  const queryResult = useMemo(
    () => (parsedDocument.ok ? runJsonPath(parsedDocument.data, query) : null),
    [parsedDocument, query],
  );

  const ok = parsedDocument.ok && queryResult?.ok === true;
  useToolUsed('jsonpath-tester', ok);

  const matches = queryResult?.ok ? queryResult.matches : EMPTY_MATCHES;
  const valuesJson = useMemo(
    () => (queryResult?.ok ? JSON.stringify(queryResult.matches.map((match) => match.value), null, 2) : ''),
    [queryResult],
  );
  const pathsText = useMemo(
    () => (queryResult?.ok ? queryResult.matches.map((match) => match.path).join('\n') : ''),
    [queryResult],
  );

  const documentFailure = parsedDocument.ok ? null : parsedDocument;
  const queryFailure = queryResult && !queryResult.ok ? queryResult : null;

  const matchHint =
    matches.length === 0
      ? 'No nodes matched'
      : matches.length === 1
        ? '1 node, in document order'
        : `${formatNumber(matches.length)} nodes, in document order`;

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        {/* JSON document */}
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="jp-json" className="label mb-0">
              JSON document
            </label>
            <div className="flex gap-1.5">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setInput(JSONPATH_SAMPLE_TEXT)}>
                Load sample
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setInput('')}
                disabled={!input}
              >
                Clear
              </button>
            </div>
          </div>
          <textarea
            id="jp-json"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            placeholder='{"store": {"book": [{"title": "Example", "price": 9.99}]}}'
            aria-describedby="jp-json-error"
            aria-invalid={documentFailure ? true : undefined}
            className="textarea min-h-[260px]"
          />
          {documentFailure ? (
            <div id="jp-json-error">
              <ErrorNote>
                <span className="font-semibold">
                  {documentFailure.line !== undefined
                    ? `Line ${documentFailure.line}, column ${documentFailure.column}: `
                    : documentFailure.error === 'Paste some JSON to get started.'
                      ? ''
                      : 'Invalid JSON: '}
                </span>
                {documentFailure.error}
                {documentFailure.snippet ? (
                  <code className="mt-1 block whitespace-pre-wrap break-all font-mono text-xs text-red-800">
                    {documentFailure.snippet}
                  </code>
                ) : null}
              </ErrorNote>
            </div>
          ) : (
            <div id="jp-json-error" />
          )}
        </div>

        {/* Query */}
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="jp-query" className="label mb-0">
              JSONPath expression
            </label>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setQuery(JSONPATH_DEFAULT_QUERY)}
              disabled={query === JSONPATH_DEFAULT_QUERY}
            >
              Reset example
            </button>
          </div>
          <input
            id="jp-query"
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
            placeholder="$.store.book[*].author"
            aria-describedby="jp-query-hint jp-query-error"
            aria-invalid={queryFailure ? true : undefined}
            className="input font-mono text-sm"
          />
          <p id="jp-query-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Supports dot and bracket paths, wildcards, slices, unions, recursive descent (..) and filters with
            comparisons, !, &amp;&amp; and ||. Everything runs as a safe, hand-written evaluator — no eval or script
            expressions.
          </p>
          <div id="jp-query-error">
            {queryFailure ? (
              <ErrorNote>
                <span className="font-semibold">Invalid JSONPath at index {queryFailure.position}: </span>
                {queryFailure.error}
              </ErrorNote>
            ) : null}
          </div>

          <div className="mt-3">
            <span className="label mb-1.5" id="jp-examples-label">
              Example queries
            </span>
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-labelledby="jp-examples-label"
            >
              {JSONPATH_EXAMPLES.map((example) => {
                const active = query === example;
                return (
                  <button
                    key={example}
                    type="button"
                    className={`${active ? 'btn btn-primary' : 'btn btn-secondary'} btn-sm max-w-full justify-start whitespace-normal break-all text-left font-mono`}
                    aria-pressed={active}
                    onClick={() => setQuery(example)}
                  >
                    {example}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="mt-5 border-t border-slate-100 pt-5">
        {!parsedDocument.ok ? (
          <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-4 text-sm text-slate-600" role="status">
            Fix the JSON document above to run the query.
          </p>
        ) : queryFailure ? (
          <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-4 text-sm text-slate-600" role="status">
            Fix the JSONPath expression above to see matches.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:max-w-lg">
              <StatCard label="Matches" value={formatNumber(matches.length)} hint={matchHint} />
              <StatCard
                label="Document root"
                value={<span className="font-mono break-all">{describeRoot(parsedDocument.data)}</span>}
                hint="Parsed JSON value"
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">Matches</h2>
              <div className="flex flex-wrap items-center gap-2">
                <CopyButton text={valuesJson} label="Copy values as JSON array" />
                <CopyButton text={pathsText} label="Copy paths" disabled={matches.length === 0} />
              </div>
            </div>

            {matches.length === 0 ? (
              <p
                className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-4 text-sm text-slate-600"
                role="status"
              >
                No matches found. Check the path or try one of the example queries above.
              </p>
            ) : (
              <ol className="mt-3 space-y-3" aria-label="JSONPath matches">
                {matches.map((match, index) => (
                  <li
                    key={`${index}-${match.path}`}
                    className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/60"
                  >
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 border-b border-slate-200 bg-white px-3.5 py-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        #{index + 1}
                      </span>
                      <code className="min-w-0 break-all font-mono text-xs font-medium text-brand-800">
                        {match.path}
                      </code>
                    </div>
                    <pre
                      tabIndex={0}
                      aria-label={`Value at ${match.path}`}
                      className="max-h-64 overflow-auto whitespace-pre-wrap break-words px-3.5 py-3 font-mono text-xs leading-relaxed text-slate-800 sm:text-sm"
                    >
                      {formatValue(match.value)}
                    </pre>
                  </li>
                ))}
              </ol>
            )}
          </>
        )}
      </div>
    </div>
  );
}
