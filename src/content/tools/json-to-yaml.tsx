'use client';

import { useMemo, useState } from 'react';
import { CheckboxField, ErrorNote, OutputBox, SegmentedControl, StatCard, useToolUsed } from '@/components/tool-ui';
import { formatBytes, formatNumber } from '@/lib/utils';
import { JSON_TO_YAML_SAMPLE, jsonToYaml, type JsonToYamlIndent } from '@/tools/developer/json-to-yaml';

type IndentValue = '2' | '4';

function indentFromValue(value: IndentValue): JsonToYamlIndent {
  return value === '4' ? 4 : 2;
}

function capitaliseFirst(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export default function JsonToYamlTool() {
  const [input, setInput] = useState(JSON_TO_YAML_SAMPLE);
  const [indent, setIndent] = useState<IndentValue>('2');
  const [sortKeys, setSortKeys] = useState(false);
  const [quoteAllStrings, setQuoteAllStrings] = useState(false);

  const result = useMemo(
    () =>
      input.trim()
        ? jsonToYaml(input, { indent: indentFromValue(indent), sortKeys, quoteAllStrings })
        : null,
    [input, indent, sortKeys, quoteAllStrings],
  );
  const ok = result?.ok === true;
  useToolUsed('json-to-yaml', ok);

  const output = result?.ok ? result.output : '';
  const failure = result && !result.ok ? result : null;

  function loadSample() {
    setInput(JSON_TO_YAML_SAMPLE);
    setIndent('2');
    setSortKeys(false);
    setQuoteAllStrings(false);
  }

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="jy-input" className="label mb-0">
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
            id="jy-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            placeholder={'{\n  "service": "toolbox",\n  "ports": [8080, 8443]\n}'}
            aria-describedby="jy-hint jy-error"
            aria-invalid={failure ? true : undefined}
            className="textarea min-h-[320px]"
          />
          <p id="jy-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Parsed with standard JSON rules, then serialised with js-yaml. Keys that need quotes are escaped
            automatically; multi-line strings use YAML literal blocks unless “Quote all strings” is enabled.
          </p>

          {failure ? (
            <div id="jy-error">
              <ErrorNote>
                <span className="font-semibold">
                  {failure.line !== undefined ? `Line ${failure.line}, column ${failure.column}: ` : 'JSON error: '}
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
            <div id="jy-error" />
          )}
        </div>

        <OutputBox
          label="YAML output"
          value={output}
          placeholder={
            failure
              ? 'Fix the JSON error to see the YAML output.'
              : input.trim()
                ? 'Converted YAML will appear here as you type.'
                : 'Paste JSON on the left, or load the sample to see YAML here.'
          }
          filename="data.yaml"
          downloadMime="text/yaml;charset=utf-8"
          minHeight="min-h-[320px]"
        />
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-t border-slate-100 pt-4">
        <div>
          <span className="label">YAML indentation</span>
          <SegmentedControl<IndentValue>
            ariaLabel="YAML indentation"
            value={indent}
            onChange={setIndent}
            options={[
              { value: '2', label: '2 spaces' },
              { value: '4', label: '4 spaces' },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
          <CheckboxField
            label="Sort keys A–Z"
            checked={sortKeys}
            onChange={setSortKeys}
            hint="Order mapping keys at every level; lists keep their order."
          />
          <CheckboxField
            label="Quote all strings"
            checked={quoteAllStrings}
            onChange={setQuoteAllStrings}
            hint="Wrap every string value in double quotes."
          />
        </div>
      </div>

      <p className="mt-3 max-w-3xl text-xs leading-relaxed text-slate-500">
        Output updates as you type. Invalid JSON is reported with its line and column instead of producing partial YAML.
        Sorting compares keys as text, so numeric-looking names such as “10” sort before “2”. “Quote all strings”
        affects values only; keys are quoted when YAML requires it.
      </p>

      {result?.ok ? (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <StatCard label="JSON input" value={formatBytes(result.stats.inputBytes)} />
          <StatCard label="YAML output" value={formatBytes(result.stats.outputBytes)} />
          <StatCard label="Lines" value={formatNumber(result.stats.lines)} />
          <StatCard label="Top-level type" value={capitaliseFirst(result.stats.topLevelType)} />
          <StatCard
            label="Keys"
            value={formatNumber(result.stats.keys)}
            hint={`Depth: ${formatNumber(result.stats.depth)}`}
            className="col-span-2 sm:col-span-1"
          />
        </div>
      ) : null}
    </div>
  );
}
