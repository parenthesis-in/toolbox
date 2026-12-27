'use client';

import { useMemo, useState } from 'react';
import {
  CheckboxField,
  ErrorNote,
  OutputBox,
  SegmentedControl,
  StatCard,
  useToolUsed,
} from '@/components/tool-ui';
import { formatBytes, formatNumber } from '@/lib/utils';
import { transformJson, type IndentOption } from '@/tools/developer/json-formatter';

const SAMPLE =
  '{"name":"Toolbox","private":true,"tools":[{"slug":"json-formatter","offline":true},{"slug":"word-counter","offline":true}],"meta":{"version":"1.1","uploadedBytes":0}}';

type Mode = 'format' | 'minify';

export default function JsonFormatterTool() {
  const [input, setInput] = useState('');
  const [indent, setIndent] = useState<IndentOption>(2);
  const [sortKeys, setSortKeys] = useState(false);
  const [mode, setMode] = useState<Mode>('format');

  const result = useMemo(
    () => (input.trim() ? transformJson(input, { indent, sortKeys, minify: mode === 'minify' }) : null),
    [input, indent, sortKeys, mode],
  );
  const ok = Boolean(result?.ok);
  useToolUsed('json-formatter', ok);

  const output = result?.ok ? result.output : '';
  const failure = result && !result.ok ? result : null;

  function loadSample() {
    setInput(SAMPLE);
    setMode('format');
  }

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="jf-input" className="label mb-0">
              JSON input
            </label>
            <div className="flex gap-1.5">
              <button type="button" className="btn btn-ghost btn-sm" onClick={loadSample}>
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
            id="jf-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            placeholder='{"hello": "world"}'
            aria-describedby="jf-error"
            aria-invalid={failure ? true : undefined}
            className="textarea min-h-[260px]"
          />
          {failure ? (
            <div id="jf-error">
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
            <div id="jf-error" />
          )}
        </div>

        <OutputBox
          label="Formatted output"
          value={output}
          placeholder={input.trim() ? 'Fix the JSON error to see formatted output.' : 'Formatted JSON will appear here as you type.'}
          filename={mode === 'minify' ? 'minified.json' : 'formatted.json'}
          downloadMime="application/json"
          minHeight="min-h-[260px]"
        />
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-t border-slate-100 pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={mode === 'format' ? 'btn btn-primary' : 'btn btn-secondary'}
            aria-pressed={mode === 'format'}
            onClick={() => setMode('format')}
          >
            Format JSON
          </button>
          <button
            type="button"
            className={mode === 'minify' ? 'btn btn-primary' : 'btn btn-secondary'}
            aria-pressed={mode === 'minify'}
            onClick={() => setMode('minify')}
          >
            Minify
          </button>
        </div>

        <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
          <div>
            <span className="label" id="jf-indent-label">
              Indentation
            </span>
            <SegmentedControl
              ariaLabel="Indentation"
              value={indent === 'tab' ? 'tab' : String(indent)}
              onChange={(value) => setIndent(value === 'tab' ? 'tab' : (Number(value) as 2 | 4))}
              options={[
                { value: '2', label: '2 spaces' },
                { value: '4', label: '4 spaces' },
                { value: 'tab', label: 'Tab' },
              ]}
            />
          </div>
          <CheckboxField label="Sort keys" checked={sortKeys} onChange={setSortKeys} className="pb-2.5" />
        </div>
      </div>

      {result?.ok ? (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <StatCard label="Keys" value={formatNumber(result.stats.keys)} />
          <StatCard label="Depth" value={formatNumber(result.stats.depth)} />
          <StatCard label="Objects" value={formatNumber(result.stats.objects)} />
          <StatCard label="Arrays" value={formatNumber(result.stats.arrays)} />
          <StatCard
            label="Output size"
            value={formatBytes(new Blob([result.output]).size)}
            hint={`Minified: ${formatBytes(result.stats.minifiedBytes)}`}
          />
        </div>
      ) : null}
    </div>
  );
}
