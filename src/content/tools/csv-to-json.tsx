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
import {
  CSV_TO_JSON_DELIMITERS,
  csvToJson,
  delimiterLabel,
  type CsvDelimiterOption,
} from '@/tools/developer/csv-to-json';

const DELIMITER_OPTIONS: Array<{ value: CsvDelimiterOption; label: string }> = CSV_TO_JSON_DELIMITERS.map((option) => ({
  ...option,
}));

const SAMPLE = [
  'name,role,city,active,score,notes',
  '"Doe, John",Engineer,London,true,92.5,"Line one',
  'Line two"',
  'Ada Lovelace,Analyst,"New York",false,88,',
  'Grace Hopper,Admiral,Arlington,true,99,"Said ""hello"""',
].join('\n');

const MAX_LISTED_ERRORS = 5;

export default function CsvToJsonTool() {
  const [input, setInput] = useState('');
  const [header, setHeader] = useState(true);
  const [delimiter, setDelimiter] = useState<CsvDelimiterOption>('auto');
  const [dynamicTyping, setDynamicTyping] = useState(false);

  const result = useMemo(
    () => (input.trim() ? csvToJson(input, { header, delimiter, dynamicTyping }) : null),
    [input, header, delimiter, dynamicTyping],
  );

  const success = result?.ok ? result : null;
  const failure = result && !result.ok ? result : null;
  useToolUsed('csv-to-json', Boolean(success));

  const output = success?.json ?? '';
  const renamedEntries = success ? Object.entries(success.renamedHeaders) : [];
  const errorList = failure?.errors ?? [];
  const liveMessage = useDebouncedValue(
    success
      ? `${formatNumber(success.rows)} ${success.rows === 1 ? 'row' : 'rows'} and ${formatNumber(success.columns)} ${
          success.columns === 1 ? 'column' : 'columns'
        } converted to JSON.`
      : '',
    700,
  );

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="cj-input" className="label mb-0">
              CSV input
            </label>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setInput(SAMPLE)}>
                Load sample
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setInput('')} disabled={!input}>
                Clear
              </button>
            </div>
          </div>
          <textarea
            id="cj-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            placeholder={'name,age\nAlice,30\nBob,25'}
            aria-describedby="cj-error"
            aria-invalid={failure ? true : undefined}
            className="textarea min-h-[280px]"
          />
          <div id="cj-error">
            {failure ? (
              <ErrorNote>
                <span>
                  <span className="font-semibold">CSV parse error: </span>
                  {failure.error}
                </span>
              </ErrorNote>
            ) : null}
            {errorList.length > 1 ? (
              <ul className="mt-1.5 list-disc space-y-0.5 rounded-lg bg-red-50/60 px-6 py-2 text-xs leading-relaxed text-red-700">
                {errorList.slice(0, MAX_LISTED_ERRORS).map((message, index) => (
                  <li key={`${index}-${message}`}>{message}</li>
                ))}
                {errorList.length > MAX_LISTED_ERRORS ? (
                  <li>…and {errorList.length - MAX_LISTED_ERRORS} more.</li>
                ) : null}
              </ul>
            ) : null}
          </div>
        </div>

        <OutputBox
          label="JSON output"
          value={output}
          placeholder={failure ? 'Fix the CSV error to see the JSON.' : 'Pretty-printed JSON will appear here as you type.'}
          filename="data.json"
          downloadMime="application/json"
          copyLabel="Copy JSON"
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
            label="First row is a header"
            checked={header}
            onChange={setHeader}
            hint={header ? 'Rows become objects keyed by column names' : 'Rows become arrays of cells'}
          />
          <CheckboxField
            label="Convert numbers & booleans"
            checked={dynamicTyping}
            onChange={setDynamicTyping}
            hint="Dates and IDs like 007 stay as text"
          />
        </div>
      </div>

      {success ? (
        <>
          <p className="sr-only" role="status" aria-live="polite">
            {liveMessage}
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Rows" value={formatNumber(success.rows)} />
            <StatCard label="Columns" value={formatNumber(success.columns)} />
            <StatCard
              label="Delimiter used"
              value={delimiterLabel(success.delimiter)}
              hint={success.delimiter === '\t' ? 'Tab character' : `“${success.delimiter}”`}
            />
            <StatCard label="Output size" value={formatBytes(new Blob([success.json]).size)} />
          </div>
          {renamedEntries.length > 0 ? (
            <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
              Duplicate column names were renamed so no data is overwritten:{' '}
              {renamedEntries.map(([newName, original]) => `${original} → ${newName}`).join(', ')}.
            </p>
          ) : null}
        </>
      ) : null}

      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        With a header row, every record becomes a JSON object; without one, each row becomes an array. Parser problems
        such as rows with too many or too few fields stop the conversion and are reported by row number. Typing
        conversion only touches plain decimal numbers and true/false text — dates, leading-zero IDs, hex literals and
        very large integers stay as written. PapaParse runs on this device and is cached for offline use after first
        use.
      </p>
    </div>
  );
}
