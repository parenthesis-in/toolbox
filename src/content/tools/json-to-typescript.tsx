'use client';

import { useMemo, useState } from 'react';
import {
  ErrorNote,
  Field,
  OutputBox,
  SegmentedControl,
  StatCard,
  useToolUsed,
} from '@/components/tool-ui';
import {
  jsonToTypeScript,
  sanitizeTypeName,
  type DeclarationStyle,
} from '@/tools/developer/json-to-typescript';

const SAMPLE_JSON = `{
  "id": 1,
  "name": "Ada Lovelace",
  "active": true,
  "bio": null,
  "roles": ["admin", "editor"],
  "profile": {
    "email": "ada@example.com",
    "address": {
      "city": "London",
      "zip": "E1"
    }
  },
  "orders": [
    { "id": "A-100", "total": 49.9, "coupon": "WELCOME10" },
    { "id": "A-101", "total": 12.5, "shippedAt": "2026-12-20" }
  ],
  "tags": [],
  "preferences": {
    "theme": "dark",
    "timezone": "Europe/London"
  }
}`;

export default function JsonToTypeScriptTool() {
  const [input, setInput] = useState(SAMPLE_JSON);
  const [rootName, setRootName] = useState('Root');
  const [style, setStyle] = useState<DeclarationStyle>('interface');

  const result = useMemo(
    () => (input.trim() ? jsonToTypeScript(input, { rootName, style }) : null),
    [input, rootName, style],
  );
  const ok = result?.ok === true;
  useToolUsed('json-to-typescript', ok);

  const output = result?.ok ? result.code : '';
  const failure = result && !result.ok ? result : null;
  const effectiveName = sanitizeTypeName(rootName, 'Root');
  const renamed = rootName.trim().length > 0 && rootName !== effectiveName;

  function loadSample() {
    setInput(SAMPLE_JSON);
    setRootName('Root');
    setStyle('interface');
  }

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="jt-input" className="label mb-0">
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
            id="jt-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            placeholder={'{\n  "id": 1,\n  "name": "Ada",\n  "tags": ["a", "b"]\n}'}
            aria-describedby="jt-error"
            aria-invalid={failure ? true : undefined}
            className="textarea min-h-[300px]"
          />

          {failure ? (
            <div id="jt-error">
              <ErrorNote>{failure.error}</ErrorNote>
            </div>
          ) : (
            <div id="jt-error" />
          )}

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field
              label="Root type name"
              htmlFor="jt-root-name"
              hint={
                renamed ? (
                  <>
                    Will be exported as <code className="font-mono text-slate-700">{effectiveName}</code>.
                  </>
                ) : (
                  'Converted to a valid PascalCase identifier; empty falls back to Root.'
                )
              }
            >
              <input
                id="jt-root-name"
                type="text"
                value={rootName}
                onChange={(event) => setRootName(event.target.value)}
                spellCheck={false}
                autoComplete="off"
                placeholder="Root"
                className="input font-mono"
              />
            </Field>

            <div>
              <span className="label">Declaration style</span>
              <SegmentedControl<DeclarationStyle>
                ariaLabel="Declaration style"
                value={style}
                onChange={setStyle}
                options={[
                  { value: 'interface', label: 'interface' },
                  { value: 'type', label: 'type' },
                ]}
              />
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Two-space indentation. Root arrays, scalars and empty objects always become a{' '}
                <code className="font-mono">type</code> alias.
              </p>
            </div>
          </div>
        </div>

        <OutputBox
          label="TypeScript output"
          value={output}
          placeholder={
            failure
              ? 'Fix the JSON error to see the TypeScript types.'
              : input.trim()
                ? 'Generated TypeScript will appear here as you type.'
                : 'Paste JSON on the left, or load the sample to generate types.'
          }
          filename={`${effectiveName}.ts`}
          downloadMime="text/plain;charset=utf-8"
          minHeight="min-h-[300px] lg:min-h-[420px]"
        />
      </div>

      <div className="mt-4 rounded-xl bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
        <strong className="font-semibold text-slate-800">How shapes are merged:</strong> array items share one type, so
        keys present in only some objects become optional (<code className="font-mono">key?:</code>), differing types
        become unions such as <code className="font-mono">string | number</code>, and <code className="font-mono">null</code>{' '}
        is added to the union. Empty arrays are typed as <code className="font-mono">unknown[]</code>.
      </div>

      {result?.ok ? (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard label="Root type" value={result.rootName} hint={`Exported as ${style === 'type' ? 'type aliases' : 'interfaces when the shape is an object'}`} />
          <StatCard
            label="Declarations"
            value={result.typeCount}
            hint={result.typeCount === 1 ? 'Single exported type' : 'Root plus nested object types'}
          />
          <StatCard label="Output length" value={`${result.code.length.toLocaleString('en-US')} chars`} hint="Ready to copy or download as .ts" />
        </div>
      ) : null}
    </div>
  );
}
