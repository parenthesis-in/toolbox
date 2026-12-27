'use client';

import { useEffect, useRef, useState } from 'react';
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
  JS_BRACE_OPTIONS,
  JS_INDENT_OPTIONS,
  JS_SAMPLE,
  buildJsBeautifyOptions,
  countFunctions,
  countLines,
  describeJsBeautifyFailure,
  describeSizeChange,
  endsWithNewline,
  indentFromValue,
  isJsBraceStyle,
  outputFilename,
  utf8ByteLength,
  type JsBraceStyle,
  type JsIndent,
} from '@/tools/developer/js-formatter';

export default function JsFormatterTool() {
  const [input, setInput] = useState('');
  const [indent, setIndent] = useState<JsIndent>(2);
  const [braceStyle, setBraceStyle] = useState<JsBraceStyle>('collapse');
  const [newlineAtEnd, setNewlineAtEnd] = useState(true);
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
        const mod = await import('js-beautify');
        if (runId.current !== id) return;
        const result = mod.default.js(
          source,
          buildJsBeautifyOptions({ indent, braceStyle, endWithNewline: newlineAtEnd }),
        );
        if (runId.current !== id) return;
        setOutput(result);
        setError(null);
      } catch (failure) {
        if (runId.current !== id) return;
        setOutput('');
        setError(describeJsBeautifyFailure(failure));
      } finally {
        if (runId.current === id) setProcessing(false);
      }
    })();

    return () => {
      if (runId.current === id) runId.current = id + 1;
    };
  }, [debouncedInput, indent, braceStyle, newlineAtEnd]);

  const hasOutput = output.length > 0 && !error;
  useToolUsed('js-formatter', hasOutput);

  const busy = processing || input !== debouncedInput;
  const inputBytes = utf8ByteLength(input);
  const outputBytes = utf8ByteLength(output);
  const functionCount = hasOutput ? countFunctions(output) : 0;
  const inputLines = countLines(input);
  const outputLines = hasOutput ? countLines(output) : 0;

  function loadSample() {
    setInput(JS_SAMPLE);
    setIndent(2);
    setBraceStyle('collapse');
    setNewlineAtEnd(true);
  }

  function clearAll() {
    runId.current += 1;
    setInput('');
    setOutput('');
    setError(null);
    setProcessing(false);
  }

  const placeholder = busy
    ? 'Formatting your JavaScript…'
    : error
      ? 'Fix the JavaScript error to see formatted output.'
      : input.trim()
        ? 'Beautified JavaScript will appear here as you type.'
        : 'Paste JavaScript on the left, or load the sample to see it beautified.';

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="jsf-input" className="label mb-0">
              JavaScript input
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
            id="jsf-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            placeholder={"function greet(name){if(!name){return 'hi';}return 'Hello, '+name;}"}
            aria-describedby="jsf-hint jsf-error"
            aria-invalid={error ? true : undefined}
            className="textarea min-h-[300px]"
          />
          <p id="jsf-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Braces, indentation, spacing and line breaks are rewritten by js-beautify. Strings, template literals, regular
            expressions and comments are kept intact; syntax is not executed or type-checked.
          </p>

          {error ? (
            <div id="jsf-error">
              <ErrorNote>{error}</ErrorNote>
            </div>
          ) : (
            <div id="jsf-error" />
          )}
        </div>

        <div className="min-w-0">
          <OutputBox
            label="Formatted JavaScript"
            value={output}
            placeholder={placeholder}
            filename={outputFilename()}
            downloadMime="text/javascript"
            minHeight="min-h-[300px]"
          />
          <p role="status" aria-live="polite" className="mt-2 min-h-[1rem] text-xs text-slate-500">
            {busy
              ? 'Formatting JavaScript…'
              : hasOutput
                ? `Output ready · ${formatNumber(outputLines)} ${outputLines === 1 ? 'line' : 'lines'}${endsWithNewline(output) ? ' · ends with a newline' : ''}`
                : ''}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-t border-slate-100 pt-4">
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
          <div>
            <span className="label">Indentation</span>
            <SegmentedControl
              ariaLabel="JavaScript indentation"
              value={indent === 'tab' ? 'tab' : String(indent)}
              onChange={(value) => setIndent(indentFromValue(value))}
              options={JS_INDENT_OPTIONS}
            />
          </div>
          <div>
            <span className="label">Brace style</span>
            <SegmentedControl<JsBraceStyle>
              ariaLabel="Brace style"
              value={braceStyle}
              onChange={(next) => {
                if (isJsBraceStyle(next)) setBraceStyle(next);
              }}
              options={JS_BRACE_OPTIONS}
            />
          </div>
        </div>

        <CheckboxField
          label="Newline at end"
          hint="Ends the file with a line break, as most linters expect."
          checked={newlineAtEnd}
          onChange={setNewlineAtEnd}
          className="max-w-xs pb-1"
        />
      </div>

      {hasOutput ? (
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard
            label="Functions"
            value={formatNumber(functionCount)}
            hint="function keywords and arrow functions in the output"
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
