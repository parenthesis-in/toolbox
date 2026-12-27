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
  HTML_INDENT_OPTIONS,
  HTML_SAMPLE,
  HTML_WRAP_OPTIONS,
  buildHtmlBeautifyOptions,
  countHtmlTags,
  countLines,
  describeHtmlFailure,
  describeSizeChange,
  indentFromValue,
  isHtmlWrap,
  outputFilename,
  utf8ByteLength,
  type HtmlIndent,
  type HtmlWrap,
} from '@/tools/developer/html-formatter';

export default function HtmlFormatterTool() {
  const [input, setInput] = useState('');
  const [indent, setIndent] = useState<HtmlIndent>(2);
  const [wrap, setWrap] = useState<HtmlWrap>('off');
  const [indentInnerHtml, setIndentInnerHtml] = useState(false);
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
        const result = mod.default.html(
          source,
          buildHtmlBeautifyOptions({ indent, wrap, indentInnerHtml }),
        );
        if (runId.current !== id) return;
        setOutput(result);
        setError(null);
      } catch (failure) {
        if (runId.current !== id) return;
        setOutput('');
        setError(describeHtmlFailure(failure));
      } finally {
        if (runId.current === id) setProcessing(false);
      }
    })();

    return () => {
      if (runId.current === id) runId.current = id + 1;
    };
  }, [debouncedInput, indent, wrap, indentInnerHtml]);

  const hasOutput = output.length > 0 && !error;
  useToolUsed('html-formatter', hasOutput);

  const busy = processing || input !== debouncedInput;
  const inputBytes = utf8ByteLength(input);
  const outputBytes = utf8ByteLength(output);
  const tagCount = hasOutput ? countHtmlTags(input) : 0;
  const inputLines = countLines(input);
  const outputLines = hasOutput ? countLines(output) : 0;

  function loadSample() {
    setInput(HTML_SAMPLE);
    setIndent(2);
    setWrap('off');
    setIndentInnerHtml(false);
  }

  function clearAll() {
    runId.current += 1;
    setInput('');
    setOutput('');
    setError(null);
    setProcessing(false);
  }

  const placeholder = busy
    ? 'Formatting your HTML…'
    : error
      ? 'Fix the input to see formatted HTML.'
      : input.trim()
        ? 'Indented HTML will appear here as you type.'
        : 'Paste HTML on the left, or load the sample to see it tidied up.';

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="hf-input" className="label mb-0">
              HTML input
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
            id="hf-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            placeholder={'<main><h1>Hello</h1><p>Paste <strong>HTML</strong> here.</p></main>'}
            aria-describedby="hf-hint hf-error"
            aria-invalid={error ? true : undefined}
            className="textarea min-h-[300px]"
          />
          <p id="hf-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Markup is re-indented with js-beautify. Text inside <code className="font-mono">&lt;pre&gt;</code> and{' '}
            <code className="font-mono">&lt;textarea&gt;</code> is never reflowed, and inline elements stay inside their
            paragraph.
          </p>

          {error ? (
            <div id="hf-error">
              <ErrorNote>{error}</ErrorNote>
            </div>
          ) : (
            <div id="hf-error" />
          )}
        </div>

        <div className="min-w-0">
          <OutputBox
            label="Formatted HTML"
            value={output}
            placeholder={placeholder}
            filename={outputFilename()}
            downloadMime="text/html"
            minHeight="min-h-[300px]"
          />
          <p role="status" aria-live="polite" className="mt-2 min-h-[1rem] text-xs text-slate-500">
            {busy ? 'Formatting HTML…' : hasOutput ? `Output ready · ${formatNumber(outputLines)} ${outputLines === 1 ? 'line' : 'lines'}` : ''}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-t border-slate-100 pt-4">
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
          <div>
            <span className="label">Indentation</span>
            <SegmentedControl
              ariaLabel="HTML indentation"
              value={indent === 'tab' ? 'tab' : String(indent)}
              onChange={(value) => setIndent(indentFromValue(value))}
              options={HTML_INDENT_OPTIONS}
            />
          </div>
          <div>
            <span className="label">Wrap line length</span>
            <SegmentedControl<HtmlWrap>
              ariaLabel="Wrap line length"
              value={wrap}
              onChange={(next) => {
                if (isHtmlWrap(next)) setWrap(next);
              }}
              options={HTML_WRAP_OPTIONS}
            />
          </div>
        </div>

        <CheckboxField
          label="Indent inside <head> and <body>"
          hint="Places head and body content one level deeper under <html>."
          checked={indentInnerHtml}
          onChange={setIndentInnerHtml}
          className="max-w-xs pb-1"
        />
      </div>

      {hasOutput ? (
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard label="Tags" value={formatNumber(tagCount)} hint="Opening tags in the input" />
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
