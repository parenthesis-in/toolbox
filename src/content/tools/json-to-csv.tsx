'use client';

import { useMemo, useState } from 'react';
import {
  CheckboxField,
  ErrorNote,
  OutputBox,
  SegmentedControl,
  StatCard,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { formatBytes, formatNumber } from '@/lib/utils';
import { JSON_TO_CSV_DELIMITERS, jsonToCsv, type CsvDelimiterOption } from '@/tools/developer/json-to-csv';

const DELIMITER_OPTIONS: Array<{ value: CsvDelimiterOption; label: string }> = JSON_TO_CSV_DELIMITERS.map((option) => ({
  ...option,
}));

const SAMPLE = JSON.stringify(
  [
    {
      id: 1,
      name: 'Ada Lovelace',
      role: 'Engineer',
      contact: { email: 'ada@example.com', city: 'London' },
      skills: ['math', 'analytical engine'],
    },
    {
      id: 2,
      name: 'Grace Hopper',
      role: 'Admiral',
      contact: { email: 'grace@example.com', city: 'New York' },
    },
    {
      id: 3,
      name: 'Linus Torvalds',
      role: 'Maintainer',
      contact: { email: 'linus@example.com', city: 'Portland', note: 'Said "talk is cheap"' },
      skills: ['git', 'kernel'],
    },
  ],
  null,
  2,
);

export default function JsonToCsvTool() {
  const [input, setInput] = useState('');
  const [delimiter, setDelimiter] = useState<CsvDelimiterOption>(',');
  const [flatten, setFlatten] = useState(true);
  const [includeHeader, setIncludeHeader] = useState(true);

  const result = useMemo(
    () => (input.trim() ? jsonToCsv(input, { delimiter, flatten, includeHeader }) : null),
    [input, delimiter, flatten, includeHeader],
  );

  const success = result?.ok ? result : null;
  const failure = result && !result.ok ? result : null;
  useToolUsed('json-to-csv', Boolean(success));

  const output = success?.csv ?? '';
  const columnCount = success?.columns.length ?? 0;
  const delimiterName = DELIMITER_OPTIONS.find((option) => option.value === delimiter)?.label ?? 'Comma';
  const liveMessage = useDebouncedValue(
    success
      ? `${formatNumber(success.rows)} ${success.rows === 1 ? 'row' : 'rows'} and ${formatNumber(columnCount)} ${
          columnCount === 1 ? 'column' : 'columns'
        } converted to CSV.`
      : '',
    700,
  );

  function loadSample() {
    setInput(SAMPLE);
    setDelimiter(',');
    setFlatten(true);
    setIncludeHeader(true);
  }

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="jc-input" className="label mb-0">
              JSON input
            </label>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" className="btn btn-ghost btn-sm" onClick={loadSample}>
                Load sample
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setInput('')} disabled={!input}>
                Clear
              </button>
            </div>
          </div>
          <textarea
            id="jc-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            placeholder={'[{"name": "Alice", "age": 30}]'}
            aria-describedby="jc-error"
            aria-invalid={failure ? true : undefined}
            className="textarea min-h-[280px]"
          />
          <div id="jc-error">
            {failure ? (
              <ErrorNote>
                <span>{failure.error}</span>
              </ErrorNote>
            ) : null}
          </div>
        </div>

        <OutputBox
          label="CSV output"
          value={output}
          placeholder={failure ? 'Fix the JSON error to see the CSV.' : 'CSV output will appear here as you type.'}
          filename="data.csv"
          downloadMime="text/csv;charset=utf-8"
          copyLabel="Copy CSV"
          minHeight="min-h-[280px]"
          className="min-w-0"
        />
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-t border-slate-100 pt-4">
        <div>
          <span className="label" aria-hidden="true">
            Delimiter
          </span>
          <SegmentedControl
            ariaLabel="CSV delimiter"
            value={delimiter}
            onChange={setDelimiter}
            options={DELIMITER_OPTIONS}
          />
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 pb-1">
          <CheckboxField
            label="Flatten nested objects"
            checked={flatten}
            onChange={setFlatten}
            hint="Uses dot notation, e.g. contact.city"
          />
          <CheckboxField label="Include header row" checked={includeHeader} onChange={setIncludeHeader} />
        </div>
      </div>

      {success ? (
        <>
          <p className="sr-only" role="status" aria-live="polite">
            {liveMessage}
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Rows" value={formatNumber(success.rows)} hint="Excluding the header row" />
            <StatCard label="Columns" value={formatNumber(columnCount)} hint="Union of keys across rows" />
            <StatCard label="Output size" value={formatBytes(new Blob([success.csv]).size)} />
            <StatCard label="Delimiter" value={delimiterName} />
          </div>
        </>
      ) : null}

      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        Nested objects become dot-notation columns such as contact.city, arrays are written as compact JSON, and missing
        values become empty cells. Cells are written verbatim, so open CSV built from untrusted JSON with care in
        spreadsheet apps. PapaParse runs in this tab and is cached for offline use after the first conversion.
      </p>
    </div>
  );
}
