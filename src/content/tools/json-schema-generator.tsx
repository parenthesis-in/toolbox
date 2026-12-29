'use client';

import { useMemo, useState } from 'react';
import {
  CheckboxField,
  ErrorNote,
  Field,
  OutputBox,
  StatCard,
  useToolUsed,
} from '@/components/tool-ui';
import { formatNumber } from '@/lib/utils';
import {
  generateJsonSchema,
  SAMPLE_JSON,
  type JsonSchemaOptions,
  type SchemaDraft,
} from '@/tools/developer/json-schema-generator';

export default function JsonSchemaGeneratorTool() {
  const [input, setInput] = useState(SAMPLE_JSON);
  const [draft, setDraft] = useState<SchemaDraft>('2020-12');
  const [allPropertiesRequired, setAllPropertiesRequired] = useState(true);
  const [disallowAdditional, setDisallowAdditional] = useState(false);
  const [detectFormats, setDetectFormats] = useState(true);

  const options = useMemo<JsonSchemaOptions>(
    () => ({
      draft,
      allPropertiesRequired,
      additionalProperties: !disallowAdditional,
      detectFormats,
    }),
    [draft, allPropertiesRequired, disallowAdditional, detectFormats],
  );

  const result = useMemo(
    () => (input.trim() ? generateJsonSchema(input, options) : null),
    [input, options],
  );
  const ok = result?.ok === true;
  useToolUsed('json-schema-generator', ok);

  const output = result?.ok ? result.output : '';
  const failure = result && !result.ok ? result : null;

  function loadSample() {
    setInput(SAMPLE_JSON);
    setDraft('2020-12');
    setAllPropertiesRequired(true);
    setDisallowAdditional(false);
    setDetectFormats(true);
  }

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="jsg-input" className="label mb-0">
              Sample JSON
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
            id="jsg-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            placeholder={'{\n  "name": "Ada",\n  "email": "ada@example.com",\n  "tags": ["vip"]\n}'}
            aria-describedby="jsg-error"
            aria-invalid={failure ? true : undefined}
            className="textarea min-h-[280px] lg:min-h-[340px]"
          />

          {failure ? (
            <div id="jsg-error">
              <ErrorNote>
                <span className="font-semibold">
                  {failure.line !== undefined
                    ? `Line ${failure.line}, column ${failure.column ?? 1}: `
                    : 'Invalid JSON: '}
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
            <div id="jsg-error" />
          )}

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field
              label="Schema draft"
              htmlFor="jsg-draft"
              hint="Controls the $schema URL placed at the top of the generated document."
            >
              <select
                id="jsg-draft"
                value={draft}
                onChange={(event) => setDraft(event.target.value as SchemaDraft)}
                aria-describedby="jsg-draft-hint"
                className="select"
              >
                <option value="2020-12">JSON Schema 2020-12</option>
                <option value="draft-07">Draft 7 (draft-07)</option>
              </select>
            </Field>

            <fieldset className="min-w-0">
              <legend className="label">Inference options</legend>
              <div className="space-y-2.5">
                <CheckboxField
                  label="All properties required"
                  checked={allPropertiesRequired}
                  onChange={setAllPropertiesRequired}
                  hint="Turn off to omit required arrays from every object."
                />
                <CheckboxField
                  label={'"additionalProperties": false'}
                  checked={disallowAdditional}
                  onChange={setDisallowAdditional}
                  hint="Mark every object as closed so extra keys are rejected."
                />
                <CheckboxField
                  label="Detect string formats"
                  checked={detectFormats}
                  onChange={setDetectFormats}
                  hint="Tags email, date-time, date, time, uri, uuid and ipv4 values."
                />
              </div>
            </fieldset>
          </div>
        </div>

        <div className="min-w-0">
          <OutputBox
            label="JSON Schema output"
            value={output}
            placeholder={
              failure
                ? 'Fix the JSON error to see the generated schema.'
                : input.trim()
                  ? 'Generated JSON Schema will appear here as you type.'
                  : 'Paste JSON on the left, or load the sample to generate a schema.'
            }
            filename="schema.json"
            downloadMime="application/schema+json"
            minHeight="min-h-[300px] lg:min-h-[470px]"
          />
        </div>
      </div>

      <div className="mt-4 rounded-xl bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
        <strong className="font-semibold text-slate-800">How inference works:</strong> array elements are merged, so
        mixed primitives become a sorted, deduplicated type list such as{' '}
        <code className="font-mono">[&quot;integer&quot;,&quot;string&quot;]</code>, objects keep only keys present in every
        element as <code className="font-mono">required</code>, and arrays mixing objects with primitives or nested
        arrays become <code className="font-mono">anyOf</code> branches. Format detection is deliberately conservative.
      </div>

      {result?.ok ? (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard
            label="Properties"
            value={formatNumber(result.stats.properties)}
            hint="Declared across all objects"
          />
          <StatCard
            label="Max depth"
            value={formatNumber(result.stats.maxDepth)}
            hint="Root schema counts as level 1"
          />
          <StatCard
            label="Required keys"
            value={formatNumber(result.stats.required)}
            hint={allPropertiesRequired ? 'Listed in required arrays' : 'Required arrays are switched off'}
          />
          <StatCard
            label="Formats detected"
            value={formatNumber(result.stats.formats.length)}
            hint={
              result.stats.formats.length > 0
                ? result.stats.formats.join(', ')
                : 'No string formats matched'
            }
          />
        </div>
      ) : null}
    </div>
  );
}
