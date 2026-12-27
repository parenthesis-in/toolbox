'use client';

import { useMemo, useState } from 'react';
import { ErrorNote, StatCard, useDebouncedValue, useToolUsed } from '@/components/tool-ui';
import { formatBytes, formatNumber } from '@/lib/utils';
import { validateDocument } from '@/tools/developer/json-validator';

const SAMPLE = `{
  "name": "Toolbox",
  "version": "1.1.0",
  "offline": true,
  "tools": [
    { "slug": "json-validator", "phase": 1 },
    { "slug": "jwt-decoder", "phase": 1 }
  ],
  "limits": { "maxDepth": 8, "uploads": null }
}`;

export default function JsonValidatorTool() {
  const [input, setInput] = useState('');
  const hasInput = input.trim().length > 0;
  const result = useMemo(() => (hasInput ? validateDocument(input) : null), [hasInput, input]);
  const valid = result?.ok === true;
  useToolUsed('json-validator', valid);

  const liveResult = useDebouncedValue(result, 650);
  const liveMessage = liveResult?.ok
    ? `Valid JSON. Top-level ${liveResult.topLevelType} with ${liveResult.stats.keys} keys, ${liveResult.stats.objects} objects and ${liveResult.stats.arrays} arrays.`
    : '';

  const failure = result && !result.ok ? result : null;

  return (
    <div className="tool-panel">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="jv-input" className="label mb-0">
          JSON to validate
        </label>
        <div className="flex gap-1.5">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setInput(SAMPLE)}>
            Load sample
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setInput('')} disabled={!input}>
            Clear
          </button>
        </div>
      </div>

      <textarea
        id="jv-input"
        value={input}
        onChange={(event) => setInput(event.target.value)}
        spellCheck={false}
        placeholder='{"hello": "world"}'
        aria-describedby="jv-feedback"
        aria-invalid={failure ? true : undefined}
        className="textarea min-h-[240px]"
      />

      <p className="sr-only" role="status" aria-live="polite">
        {liveMessage}
      </p>

      <div id="jv-feedback" className="mt-3">
        {result?.ok ? (
          <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
            <svg
              viewBox="0 0 24 24"
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="m8.5 12.5 2.5 2.5 4.5-5.5" />
            </svg>
            <span>
              <span className="font-semibold">Valid JSON.</span> The document parses cleanly; its structure is summarised
              below.
            </span>
          </div>
        ) : null}

        {failure ? (
          <ErrorNote className="mt-0">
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
        ) : null}

        {!result ? (
          <p className="text-sm text-slate-500">
            Start typing or paste JSON above — validation runs as you type, with the exact line and column of any
            syntax error.
          </p>
        ) : null}
      </div>

      {result?.ok ? (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <StatCard label="Top-level type" value={<span className="font-mono">{result.topLevelType}</span>} />
          <StatCard
            label="Keys"
            value={formatNumber(result.stats.keys)}
            hint={`${formatNumber(result.stats.values)} values`}
          />
          <StatCard label="Objects" value={formatNumber(result.stats.objects)} />
          <StatCard label="Arrays" value={formatNumber(result.stats.arrays)} />
          <StatCard label="Max depth" value={formatNumber(result.stats.depth)} hint="container nesting" />
          <StatCard label="Minified size" value={formatBytes(result.stats.minifiedBytes)} hint="UTF-8 bytes" />
        </div>
      ) : null}
    </div>
  );
}
