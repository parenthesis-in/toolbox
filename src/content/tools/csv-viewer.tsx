'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CheckboxField,
  ErrorNote,
  SegmentedControl,
  StatCard,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { cn, formatBytes, formatNumber } from '@/lib/utils';
import {
  CSV_VIEWER_DELIMITERS,
  csvDelimiterLabel,
  formatCsvCell,
  formatCsvIssues,
  limitRows,
  MAX_RENDERED_ROWS,
  summarizeCsv,
  type CsvDelimiterOption,
} from '@/tools/files/csv-viewer';

const SAMPLE = [
  'sku,product,category,price,stock,notes',
  'TB-001,JSON Viewer,developer,0,120,"Tree view with key filter"',
  'TB-002,"CSV Viewer, Deluxe",files,0,64,"Handles commas, ""quotes""',
  'and line breaks in one cell"',
  'TB-003,Markdown to HTML Converter,files,0,48,Renders GFM tables and task lists',
  'TB-004,Word Counter — Pro,text,4.5,15,',
  'TB-005,Café Case Converter,text,2.75,0,"Accents and emoji ✨"',
].join('\n');

const DELIMITER_OPTIONS: Array<{ value: CsvDelimiterOption; label: string }> = CSV_VIEWER_DELIMITERS.map((option) => ({
  ...option,
}));

const LOAD_ERROR =
  'The CSV parser could not be loaded. Connect to the internet once so its library can be cached, then try again.';

const MAX_LISTED_ISSUES = 6;

type PapaModule = typeof import('papaparse');

interface CsvParseOutput {
  rows: string[][];
  delimiter: string;
  issues: string[];
}

export default function CsvViewerTool() {
  const [input, setInput] = useState(SAMPLE);
  const [delimiter, setDelimiter] = useState<CsvDelimiterOption>('auto');
  const [header, setHeader] = useState(true);
  const [lib, setLib] = useState<PapaModule | null>(null);
  const [libError, setLibError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        // PapaParse is fetched on first use, then served from the cache on later and offline visits.
        const module = await import('papaparse');
        if (!cancelled) {
          setLib(module);
          setLibError(null);
        }
      } catch {
        if (!cancelled) setLibError(LOAD_ERROR);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadAttempt]);

  const debouncedInput = useDebouncedValue(input, 200);

  const parsed = useMemo<CsvParseOutput | null>(() => {
    if (!debouncedInput.trim() || !lib) return null;
    try {
      // Bundlers expose the CommonJS export either as `default` or as the namespace itself.
      const Papa: PapaModule = (lib as unknown as { default?: PapaModule }).default ?? lib;
      const output = Papa.parse<string[]>(debouncedInput, {
        delimiter: delimiter === 'auto' ? '' : delimiter,
        skipEmptyLines: 'greedy',
      });
      const rows: string[][] = [];
      for (const row of output.data) {
        if (Array.isArray(row)) rows.push(row.map((cell) => formatCsvCell(cell)));
        else rows.push([formatCsvCell(row)]);
      }
      const fallbackDelimiter = delimiter === 'auto' ? ',' : delimiter;
      return {
        rows,
        delimiter: output.meta.delimiter || fallbackDelimiter,
        issues: formatCsvIssues(output.errors),
      };
    } catch (error) {
      return {
        rows: [],
        delimiter: '',
        issues: [error instanceof Error ? error.message : 'The CSV could not be parsed.'],
      };
    }
  }, [debouncedInput, delimiter, lib]);

  const view = useMemo(() => {
    if (!parsed) return null;
    const headerRow = header && parsed.rows.length > 0 ? parsed.rows[0] : null;
    const dataRows = headerRow ? parsed.rows.slice(1) : parsed.rows;
    const limited = limitRows(dataRows, MAX_RENDERED_ROWS);
    const summary = summarizeCsv(dataRows);
    const columns = Math.max(headerRow?.length ?? 0, summary.columns);
    return { headerRow, dataRows, limited, summary, columns };
  }, [parsed, header]);

  const hasInput = input.trim().length > 0;
  const pending = hasInput && libError === null && (parsed === null || view === null);
  const syncing = input !== debouncedInput;
  const issues = parsed?.issues ?? [];
  const hasTable = Boolean(view && view.limited.rows.length > 0 && view.columns > 0);
  useToolUsed('csv-viewer', hasTable);

  function retryLoad() {
    setLibError(null);
    setLoadAttempt((attempt) => attempt + 1);
  }

  function handleInput(value: string) {
    setInput(value);
  }

  function loadSample() {
    setInput(SAMPLE);
    setDelimiter('auto');
    setHeader(true);
  }

  function clearAll() {
    setInput('');
  }

  const sizeBytes = new TextEncoder().encode(debouncedInput).length;
  const dimmed = pending || (syncing && hasInput);

  return (
    <div className="tool-panel">
      <div className="min-w-0">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="cv-input" className="label mb-0">
            CSV input
          </label>
          <div className="flex gap-1.5">
            <button type="button" className="btn btn-ghost btn-sm" onClick={loadSample}>
              Load sample
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearAll} disabled={!input}>
              Clear
            </button>
          </div>
        </div>
        <textarea
          id="cv-input"
          value={input}
          onChange={(event) => handleInput(event.target.value)}
          spellCheck={false}
          placeholder={'sku,name,price\nTB-001,JSON Viewer,0\nTB-002,CSV Viewer,0'}
          aria-describedby="cv-input-hint cv-error"
          aria-invalid={issues.length > 0 ? true : undefined}
          className="textarea min-h-[170px] max-h-[340px]"
        />

        {issues.length > 0 ? (
          <div id="cv-error">
            <ErrorNote>
              <span>
                <span className="font-semibold">
                  {issues.length === 1 ? 'CSV parser warning: ' : `CSV parser warnings (${issues.length}): `}
                </span>
                {issues[0]}
              </span>
            </ErrorNote>
            {issues.length > 1 ? (
              <ul className="mt-1.5 list-disc space-y-0.5 rounded-lg bg-red-50/60 px-6 py-2 text-xs leading-relaxed text-red-700">
                {issues.slice(1, MAX_LISTED_ISSUES).map((issue, index) => (
                  <li key={`${index}-${issue}`} className="break-words">
                    {issue}
                  </li>
                ))}
                {issues.length - 1 > MAX_LISTED_ISSUES - 1 ? (
                  <li>…and {issues.length - MAX_LISTED_ISSUES} more.</li>
                ) : null}
              </ul>
            ) : null}
          </div>
        ) : (
          <div id="cv-error" />
        )}

        <p id="cv-input-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
          Fields wrapped in double quotes may contain delimiters, line breaks and doubled quotes. Blank lines are
          skipped, values are never converted, and PapaParse does the parsing on this device. The parser is cached after
          first use.
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-t border-slate-100 pt-4">
        <div>
          <span className="label" aria-hidden="true">
            Delimiter
          </span>
          <SegmentedControl<CsvDelimiterOption>
            ariaLabel="CSV delimiter"
            value={delimiter}
            onChange={setDelimiter}
            options={DELIMITER_OPTIONS}
          />
        </div>
        <CheckboxField
          label="First row is a header"
          checked={header}
          onChange={setHeader}
          hint={header ? 'Row 1 supplies the column names' : 'Every row is shown as data'}
          className="pb-1"
        />
      </div>

      {hasInput && view && parsed && libError === null ? (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Rows" value={formatNumber(view.summary.rows)} hint={header ? 'Excluding the header row' : 'All records'} />
          <StatCard
            label="Columns"
            value={formatNumber(view.columns)}
            hint={
              view.summary.unevenRows > 0
                ? `${formatNumber(view.summary.unevenRows)} ${view.summary.unevenRows === 1 ? 'row has' : 'rows have'} a different width`
                : 'Widest row'
            }
          />
          <StatCard
            label="Delimiter"
            value={csvDelimiterLabel(parsed.delimiter)}
            hint={parsed.delimiter === '\t' ? 'Tab character' : `“${parsed.delimiter || '?'}”`}
          />
          <StatCard
            label="Size"
            value={formatBytes(sizeBytes)}
            hint={`${formatNumber(view.summary.emptyCells)} empty ${view.summary.emptyCells === 1 ? 'cell' : 'cells'}`}
          />
        </div>
      ) : null}

      <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex min-h-[48px] flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3 py-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-slate-900">Table preview</span>
            {hasTable && view ? (
              <span className="badge bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                {formatNumber(view.limited.rows.length)} × {formatNumber(view.columns)}
              </span>
            ) : null}
            {dimmed ? (
              <span className="badge bg-amber-50 text-amber-700 ring-1 ring-amber-200">Parsing…</span>
            ) : null}
          </div>
          {view?.limited.truncated ? (
            <span className="text-xs text-slate-500">
              Showing {formatNumber(view.limited.rows.length)} of {formatNumber(view.limited.total)} data rows
            </span>
          ) : null}
        </div>

        {libError ? (
          <div className="p-4">
            <ErrorNote>{libError}</ErrorNote>
            <button type="button" className="btn btn-secondary btn-sm mt-1" onClick={retryLoad}>
              Try loading again
            </button>
          </div>
        ) : null}

        {!libError && !hasInput ? (
          <p className="p-4 font-sans text-sm italic text-slate-500">
            Paste CSV on the left, or load the sample to preview it as a table.
          </p>
        ) : null}

        {!libError && pending ? (
          <div className="space-y-3 p-4" aria-hidden="true">
            <div className="h-8 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-7 w-full animate-pulse rounded bg-slate-50" />
            <div className="h-7 w-11/12 animate-pulse rounded bg-slate-50" />
            <div className="h-7 w-10/12 animate-pulse rounded bg-slate-50" />
          </div>
        ) : null}

        {!libError && !pending && hasInput && parsed && view && !hasTable && issues.length === 0 ? (
          <p className="p-4 font-sans text-sm italic text-slate-500">
            {view.summary.rows === 0 && view.headerRow !== null
              ? 'Only the header row was found — there are no data rows to show yet.'
              : 'No rows were found in this CSV.'}
          </p>
        ) : null}

        {!libError && !pending && hasInput && parsed && !hasTable && issues.length > 0 ? (
          <p className="p-4 font-sans text-sm italic text-slate-500">
            No readable rows yet. Fix the parser warning above, then check the preview again.
          </p>
        ) : null}

        {!libError && hasInput && view && hasTable ? (
          <>
            {view.limited.truncated ? (
              <p className="border-b border-amber-100 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
                This file has {formatNumber(view.limited.total)} data rows, and the preview stops after{' '}
                {formatNumber(MAX_RENDERED_ROWS)} to keep scrolling smooth. The stats above still describe the whole
                file.
              </p>
            ) : null}
            <div
              className={cn(
                'max-h-[600px] overflow-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500',
                dimmed && 'opacity-60',
              )}
              role="region"
              aria-label="CSV table"
              tabIndex={0}
            >
              <table className="w-full border-separate border-spacing-0 text-left font-mono text-[13px]">
                {view.headerRow ? (
                  <thead>
                    <tr>
                      <th
                        scope="col"
                        className="sticky left-0 top-0 z-20 border-b border-r border-slate-200 bg-slate-100 px-2.5 py-2 text-right text-xs font-semibold text-slate-500"
                      >
                        #
                      </th>
                      {Array.from({ length: view.columns }, (_, columnIndex) => {
                        const label = view.headerRow?.[columnIndex] ?? '';
                        return (
                          <th
                            key={columnIndex}
                            scope="col"
                            className={cn(
                              'sticky top-0 z-10 border-b border-slate-200 bg-slate-100 px-2.5 py-2 align-bottom text-xs font-semibold text-slate-800',
                              columnIndex > 0 && 'border-l border-slate-200',
                            )}
                          >
                            <span className="block max-w-[22rem] whitespace-pre-wrap break-words">
                              {label || <span className="font-normal italic text-slate-400">Column {columnIndex + 1}</span>}
                            </span>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                ) : null}
                <tbody>
                  {view.limited.rows.map((row, rowIndex) => {
                    const rowBg = rowIndex % 2 === 0 ? 'bg-white' : 'bg-slate-50';
                    return (
                      <tr key={rowIndex} className={rowBg}>
                        <td
                          className={cn(
                            'sticky left-0 z-[1] border-b border-r border-slate-100 px-2.5 py-1.5 text-right align-top text-xs tabular-nums text-slate-400',
                            rowBg,
                          )}
                        >
                          {rowIndex + 1}
                        </td>
                        {Array.from({ length: view.columns }, (_, columnIndex) => {
                          const value = row[columnIndex] ?? '';
                          return (
                            <td
                              key={columnIndex}
                              className={cn(
                                'border-b border-slate-100 px-2.5 py-1.5 align-top text-slate-800',
                                columnIndex > 0 && 'border-l border-slate-100',
                              )}
                            >
                              <span className="block max-w-[22rem] whitespace-pre-wrap break-words">
                                {value || (
                                  <span className="text-slate-300" aria-label="Empty cell">
                                    —
                                  </span>
                                )}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : null}
      </div>

      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        The preview counts a row number column, pins the header while you scroll and lets long cells wrap so nothing is
        cut off. Only the first {formatNumber(MAX_RENDERED_ROWS)} data rows are drawn, which keeps large exports fast; the
        row, column and size figures always cover the entire file. Choose a delimiter manually if auto-detection guesses
        wrong, or untick the header option to see row 1 as ordinary data. Nothing in the file is uploaded, and rows are
        never typed or altered.
      </p>
    </div>
  );
}
