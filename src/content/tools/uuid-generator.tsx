'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CheckboxField,
  ErrorNote,
  Field,
  OutputBox,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import {
  UUID_DEFAULT_COUNT,
  UUID_MAX_COUNT,
  UUID_MIN_COUNT,
  formatUuid,
  generateUuids,
} from '@/tools/developer/uuid-generator';

function parseCount(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return value >= UUID_MIN_COUNT && value <= UUID_MAX_COUNT ? value : null;
}

export default function UuidGeneratorTool() {
  const [countInput, setCountInput] = useState(String(UUID_DEFAULT_COUNT));
  const [uppercase, setUppercase] = useState(false);
  const [removeHyphens, setRemoveHyphens] = useState(false);
  const [uuids, setUuids] = useState<string[]>([]);

  const count = parseCount(countInput);
  const countValid = count !== null;

  // Generate the first batch after mount so server-rendered markup and the
  // client's first render agree (random values cannot be prerendered).
  useEffect(() => {
    setUuids(generateUuids(UUID_DEFAULT_COUNT));
  }, []);

  const output = useMemo(
    () => uuids.map((uuid) => formatUuid(uuid, { uppercase, removeHyphens })).join('\n'),
    [uuids, uppercase, removeHyphens],
  );

  useToolUsed('uuid-generator', uuids.length > 0);
  const liveCount = useDebouncedValue(uuids.length, 650);

  function handleRegenerate() {
    if (count === null) return;
    setUuids(generateUuids(count));
  }

  return (
    <div className="tool-panel">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <div>
          <Field
            label="Number of UUIDs"
            htmlFor="uuid-count"
            hint={`Choose between ${UUID_MIN_COUNT} and ${UUID_MAX_COUNT}; a new count applies when you regenerate.`}
          >
            <input
              id="uuid-count"
              type="number"
              inputMode="numeric"
              min={UUID_MIN_COUNT}
              max={UUID_MAX_COUNT}
              step={1}
              value={countInput}
              onChange={(event) => setCountInput(event.target.value)}
              aria-invalid={!countValid || undefined}
              aria-describedby="uuid-count-hint uuid-count-error"
              className="input max-w-[160px]"
            />
          </Field>
          {!countValid ? (
            <div id="uuid-count-error">
              <ErrorNote>
                Enter a whole number from {UUID_MIN_COUNT} to {UUID_MAX_COUNT}.
              </ErrorNote>
            </div>
          ) : (
            <div id="uuid-count-error" />
          )}

          <div className="mt-4 space-y-2.5">
            <CheckboxField
              label="Uppercase"
              checked={uppercase}
              onChange={setUppercase}
              hint="Show hexadecimal letters as A–F."
            />
            <CheckboxField
              label="Remove hyphens"
              checked={removeHyphens}
              onChange={setRemoveHyphens}
              hint="Output 32 characters with no separators."
            />
          </div>

          <button
            type="button"
            className="btn btn-primary mt-4 w-full sm:w-auto"
            onClick={handleRegenerate}
            disabled={!countValid}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
              <path d="M21 3v6h-6" />
            </svg>
            {uuids.length === 0 ? 'Generate' : 'Regenerate'}
          </button>

          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Each value is a randomly generated version 4 UUID (122 random bits from your browser&rsquo;s cryptographic
            generator). Display options reformat the list instantly without creating new values.
          </p>
        </div>

        <div>
          <OutputBox
            label="Generated UUIDs"
            value={output}
            placeholder="Your UUIDs will appear here."
            filename="uuids.txt"
            downloadMime="text/plain;charset=utf-8"
            minHeight="min-h-[300px]"
            live={false}
          />
          <p className="sr-only" role="status" aria-live="polite">
            {liveCount > 0 ? `${liveCount} version 4 UUID${liveCount === 1 ? '' : 's'} ready.` : ''}
          </p>
        </div>
      </div>
    </div>
  );
}
