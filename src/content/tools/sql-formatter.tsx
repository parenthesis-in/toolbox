'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ErrorNote,
  Field,
  OutputBox,
  SegmentedControl,
  StatCard,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { formatBytes, formatNumber } from '@/lib/utils';
import {
  SQL_DIALECTS,
  SQL_INDENT_OPTIONS,
  SQL_KEYWORD_CASE_OPTIONS,
  SQL_SAMPLE,
  buildSqlFormatterOptions,
  countLines,
  countSqlStatements,
  describeSizeChange,
  dialectLabel,
  indentFromValue,
  isSqlDialect,
  isSqlKeywordCase,
  outputFilename,
  summarizeSqlError,
  utf8ByteLength,
  type SqlDialect,
  type SqlIndent,
  type SqlKeywordCase,
} from '@/tools/developer/sql-formatter';

export default function SqlFormatterTool() {
  const [input, setInput] = useState('');
  const [dialect, setDialect] = useState<SqlDialect>('sql');
  const [keywordCase, setKeywordCase] = useState<SqlKeywordCase>('upper');
  const [indent, setIndent] = useState<SqlIndent>(2);
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const debouncedInput = useDebouncedValue(input, 180);
  const runId = useRef(0);

  useEffect(() => {
    const id = runId.current + 1;
    runId.current = id;
    const source = debouncedInput;

    if (!source.trim()) {
      setOutput('');
      setError(null);
      setProcessing(false);
      return;
    }

    setProcessing(true);

    void (async () => {
      try {
        const { format } = await import('sql-formatter');
        if (runId.current !== id) return;
        const result = format(source, buildSqlFormatterOptions({ dialect, keywordCase, indent }));
        if (runId.current !== id) return;
        setOutput(result);
        setError(null);
      } catch (failure) {
        if (runId.current !== id) return;
        setOutput('');
        setError(summarizeSqlError(failure));
      } finally {
        if (runId.current === id) setProcessing(false);
      }
    })();

    return () => {
      if (runId.current === id) runId.current = id + 1;
    };
  }, [debouncedInput, dialect, keywordCase, indent]);

  const hasOutput = output.length > 0 && !error;
  useToolUsed('sql-formatter', hasOutput);

  const busy = processing || input !== debouncedInput;
  const inputBytes = utf8ByteLength(input);
  const outputBytes = utf8ByteLength(output);
  const statementCount = hasOutput ? countSqlStatements(input) : 0;
  const inputLines = countLines(input);
  const outputLines = hasOutput ? countLines(output) : 0;

  function loadSample() {
    setInput(SQL_SAMPLE);
    setDialect('sql');
    setKeywordCase('upper');
    setIndent(2);
  }

  function clearAll() {
    runId.current += 1;
    setInput('');
    setOutput('');
    setError(null);
    setProcessing(false);
  }

  const placeholder = busy
    ? 'Formatting your SQL query…'
    : error
      ? 'Fix the SQL parse error to see formatted output.'
      : input.trim()
        ? 'Formatted SQL will appear here as you type.'
        : 'Paste a SQL query on the left, or load the sample to see its clauses laid out.';

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="sf-input" className="label mb-0">
              SQL input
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
            id="sf-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            placeholder="select id, name from users where active = 1 order by name;"
            aria-describedby="sf-hint sf-error"
            aria-invalid={error ? true : undefined}
            className="textarea min-h-[300px]"
          />
          <p id="sf-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Each clause starts on its own line with a chosen indentation, and keywords follow the case you pick. The
            dialect decides how quoted identifiers, parameters and dialect-specific keywords are understood.
          </p>

          {error ? (
            <div id="sf-error">
              <ErrorNote>{error}</ErrorNote>
            </div>
          ) : (
            <div id="sf-error" />
          )}
        </div>

        <div className="min-w-0">
          <OutputBox
            label="Formatted SQL"
            value={output}
            placeholder={placeholder}
            filename={outputFilename()}
            downloadMime="application/sql"
            minHeight="min-h-[300px]"
          />
          <p role="status" aria-live="polite" className="mt-2 min-h-[1rem] text-xs text-slate-500">
            {busy
              ? 'Formatting SQL…'
              : hasOutput
                ? `Output ready · ${formatNumber(outputLines)} ${outputLines === 1 ? 'line' : 'lines'} · ${dialectLabel(dialect)}`
                : ''}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-4 border-t border-slate-100 pt-4">
        <Field label="SQL dialect" htmlFor="sf-dialect" className="w-full sm:w-60">
          <select
            id="sf-dialect"
            value={dialect}
            onChange={(event) => {
              const next = event.target.value;
              if (isSqlDialect(next)) setDialect(next);
            }}
            className="select font-medium"
          >
            {SQL_DIALECTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>

        <div>
          <span className="label">Keyword case</span>
          <SegmentedControl<SqlKeywordCase>
            ariaLabel="Keyword case"
            value={keywordCase}
            onChange={(next) => {
              if (isSqlKeywordCase(next)) setKeywordCase(next);
            }}
            options={SQL_KEYWORD_CASE_OPTIONS}
          />
        </div>

        <div>
          <span className="label">Indent</span>
          <SegmentedControl
            ariaLabel="SQL indentation"
            value={String(indent)}
            onChange={(value) => setIndent(indentFromValue(value))}
            options={SQL_INDENT_OPTIONS}
          />
        </div>
      </div>

      {hasOutput ? (
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard
            label="Statements"
            value={formatNumber(statementCount)}
            hint="Separated by semicolons outside quotes and comments"
          />
          <StatCard
            label="Lines"
            value={formatNumber(outputLines)}
            hint={`Input had ${formatNumber(inputLines)} ${inputLines === 1 ? 'line' : 'lines'}`}
          />
          <StatCard
            label="Output size"
            value={formatBytes(outputBytes)}
            hint={`${formatBytes(inputBytes)} in · ${describeSizeChange(inputBytes, outputBytes)}`}
          />
        </div>
      ) : null}
    </div>
  );
}
