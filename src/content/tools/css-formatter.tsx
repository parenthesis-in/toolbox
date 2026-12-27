'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ErrorNote,
  OutputBox,
  SegmentedControl,
  StatCard,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { formatBytes, formatNumber } from '@/lib/utils';
import {
  CSS_INDENT_OPTIONS,
  CSS_MODE_OPTIONS,
  CSS_SAMPLE,
  buildCssBeautifyOptions,
  countCssRules,
  countLines,
  describeCssFailure,
  describeSizeChange,
  indentFromValue,
  isCssMode,
  minifyCss,
  outputFilename,
  utf8ByteLength,
  type CssIndent,
  type CssMode,
} from '@/tools/developer/css-formatter';

export default function CssFormatterTool() {
  const [input, setInput] = useState('');
  const [indent, setIndent] = useState<CssIndent>(2);
  const [mode, setMode] = useState<CssMode>('format');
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

    if (mode === 'minify') {
      try {
        const result = minifyCss(source);
        setOutput(result);
        setError(null);
      } catch (failure) {
        setOutput('');
        setError(describeCssFailure(failure));
      }
      setProcessing(false);
      return;
    }

    setProcessing(true);

    void (async () => {
      try {
        const mod = await import('js-beautify');
        if (runId.current !== id) return;
        const result = mod.default.css(source, buildCssBeautifyOptions(indent));
        if (runId.current !== id) return;
        setOutput(result);
        setError(null);
      } catch (failure) {
        if (runId.current !== id) return;
        setOutput('');
        setError(describeCssFailure(failure));
      } finally {
        if (runId.current === id) setProcessing(false);
      }
    })();

    return () => {
      if (runId.current === id) runId.current = id + 1;
    };
  }, [debouncedInput, indent, mode]);

  const hasOutput = output.length > 0 && !error;
  useToolUsed('css-formatter', hasOutput);

  const busy = processing || input !== debouncedInput;
  const inputBytes = utf8ByteLength(input);
  const outputBytes = utf8ByteLength(output);
  const ruleCount = hasOutput ? countCssRules(input) : 0;
  const inputLines = countLines(input);
  const outputLines = hasOutput ? countLines(output) : 0;

  function loadSample() {
    setInput(CSS_SAMPLE);
    setIndent(2);
    setMode('format');
  }

  function clearAll() {
    runId.current += 1;
    setInput('');
    setOutput('');
    setError(null);
    setProcessing(false);
  }

  const placeholder = busy
    ? mode === 'minify'
      ? 'Minifying your CSS…'
      : 'Formatting your CSS…'
    : error
      ? 'Fix the input to see processed CSS.'
      : input.trim()
        ? mode === 'minify'
          ? 'Minified CSS will appear here as you type.'
          : 'Indented CSS will appear here as you type.'
        : 'Paste a stylesheet on the left, or load the sample to see it formatted.';

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="cf-input" className="label mb-0">
              CSS input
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
            id="cf-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            placeholder={'/* styles */\n.card{display:flex;gap:12px;padding:16px}'}
            aria-describedby="cf-hint cf-error"
            aria-invalid={error ? true : undefined}
            className="textarea min-h-[300px]"
          />
          <p id="cf-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Format mode lays out each rule on its own lines. Minify mode removes comments, tightens selectors and drops the
            last semicolon in each block, while strings, <code className="font-mono">url()</code> values and{' '}
            <code className="font-mono">calc()</code> spacing stay intact.
          </p>

          {error ? (
            <div id="cf-error">
              <ErrorNote>{error}</ErrorNote>
            </div>
          ) : (
            <div id="cf-error" />
          )}
        </div>

        <div className="min-w-0">
          <OutputBox
            label={mode === 'minify' ? 'Minified CSS' : 'Formatted CSS'}
            value={output}
            placeholder={placeholder}
            filename={outputFilename(mode)}
            downloadMime="text/css"
            minHeight="min-h-[300px]"
          />
          <p role="status" aria-live="polite" className="mt-2 min-h-[1rem] text-xs text-slate-500">
            {busy
              ? mode === 'minify'
                ? 'Minifying CSS…'
                : 'Formatting CSS…'
              : hasOutput
                ? `Output ready · ${formatNumber(outputLines)} ${outputLines === 1 ? 'line' : 'lines'}`
                : ''}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-t border-slate-100 pt-4">
        <div>
          <span className="label">Mode</span>
          <SegmentedControl<CssMode>
            ariaLabel="Format or minify CSS"
            value={mode}
            onChange={(next) => {
              if (isCssMode(next)) setMode(next);
            }}
            options={CSS_MODE_OPTIONS}
          />
        </div>

        {mode === 'format' ? (
          <div>
            <span className="label">Indentation</span>
            <SegmentedControl
              ariaLabel="CSS indentation"
              value={indent === 'tab' ? 'tab' : String(indent)}
              onChange={(value) => setIndent(indentFromValue(value))}
              options={CSS_INDENT_OPTIONS}
            />
          </div>
        ) : (
          <p className="max-w-sm pb-1 text-xs leading-relaxed text-slate-500">
            Minified output is written to <code className="font-mono">styles.min.css</code>. Switch to Format to choose two
            spaces, four spaces or a tab for indentation.
          </p>
        )}
      </div>

      {hasOutput ? (
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard label="Rule blocks" value={formatNumber(ruleCount)} hint="Opening braces in the input" />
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
