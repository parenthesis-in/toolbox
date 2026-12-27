'use client';

import { useMemo, useState } from 'react';
import { ErrorNote, OutputBox, SegmentedControl, StatCard, useToolUsed } from '@/components/tool-ui';
import { formatBytes, formatNumber } from '@/lib/utils';
import { YAML_SAMPLE, yamlToJson, type YamlIndent } from '@/tools/developer/yaml-to-json';

type IndentValue = '2' | '4' | 'minify';

function indentFromValue(value: IndentValue): YamlIndent {
  if (value === '4') return 4;
  if (value === 'minify') return 0;
  return 2;
}

function sourceLine(input: string, line: number): string {
  const text = input.split(/\r?\n/)[line - 1] ?? '';
  const trimmed = text.trim();
  return trimmed.length > 160 ? `${trimmed.slice(0, 160)}…` : trimmed;
}

export default function YamlToJsonTool() {
  const [input, setInput] = useState(YAML_SAMPLE);
  const [indent, setIndent] = useState<IndentValue>('2');

  const result = useMemo(
    () => (input.trim() ? yamlToJson(input, { indent: indentFromValue(indent) }) : null),
    [input, indent],
  );
  const ok = result?.ok === true;
  useToolUsed('yaml-to-json', ok);

  const output = result?.ok ? result.output : '';
  const failure = result && !result.ok ? result : null;
  const snippet = failure && failure.line !== undefined ? sourceLine(input, failure.line) : '';

  function loadSample() {
    setInput(YAML_SAMPLE);
    setIndent('2');
  }

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="yj-input" className="label mb-0">
              YAML input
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
            id="yj-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            placeholder={'service:\n  name: toolbox\n  ports: [8080, 8443]'}
            aria-describedby="yj-hint yj-error"
            aria-invalid={failure ? true : undefined}
            className="textarea min-h-[320px]"
          />
          <p id="yj-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Parsed with YAML 1.2 core rules: anchors, aliases and <code className="font-mono">&lt;&lt;</code> merge keys
            work, while <code className="font-mono">yes</code>/<code className="font-mono">no</code> and dates stay strings.
          </p>

          {failure ? (
            <div id="yj-error">
              <ErrorNote>
                <span className="font-semibold">
                  {failure.line !== undefined ? `Line ${failure.line}, column ${failure.column}: ` : 'YAML error: '}
                </span>
                {failure.error}
                {snippet ? (
                  <code className="mt-1 block whitespace-pre-wrap break-all font-mono text-xs text-red-800">
                    {snippet}
                  </code>
                ) : null}
              </ErrorNote>
            </div>
          ) : (
            <div id="yj-error" />
          )}
        </div>

        <OutputBox
          label="JSON output"
          value={output}
          placeholder={
            failure
              ? 'Fix the YAML error to see the JSON output.'
              : input.trim()
                ? 'Converted JSON will appear here as you type.'
                : 'Paste YAML on the left, or load the sample to see JSON here.'
          }
          filename={indent === 'minify' ? 'converted.min.json' : 'converted.json'}
          downloadMime="application/json"
          minHeight="min-h-[320px]"
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-slate-100 pt-4">
        <div>
          <span className="label">JSON indentation</span>
          <SegmentedControl<IndentValue>
            ariaLabel="JSON indentation"
            value={indent}
            onChange={setIndent}
            options={[
              { value: '2', label: '2 spaces' },
              { value: '4', label: '4 spaces' },
              { value: 'minify', label: 'Minify' },
            ]}
          />
        </div>
        <p className="max-w-sm text-xs leading-relaxed text-slate-500">
          Output updates as you type. Duplicate mapping keys and tab indentation are reported as errors rather than
          silently accepted.
        </p>
      </div>

      {result?.ok ? (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <StatCard label="Keys" value={formatNumber(result.stats.keys)} />
          <StatCard label="Objects" value={formatNumber(result.stats.objects)} />
          <StatCard label="Arrays" value={formatNumber(result.stats.arrays)} />
          <StatCard label="Depth" value={formatNumber(result.stats.depth)} />
          <StatCard
            label="Output size"
            value={formatBytes(result.stats.outputBytes)}
            hint={`YAML input: ${formatBytes(result.stats.inputBytes)}`}
            className="col-span-2 sm:col-span-1"
          />
        </div>
      ) : null}
    </div>
  );
}
