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
  XML_INDENT_OPTIONS,
  XML_SAMPLE,
  attachDoctype,
  countLines,
  countXmlElements,
  describeSizeChange,
  describeXmlFailure,
  describeXmlValidationError,
  extractDoctype,
  formatXmlTree,
  indentFromValue,
  isXmlMode,
  minifyXmlTree,
  outputFilename,
  utf8ByteLength,
  type XmlIndent,
  type XmlMode,
  type XmlNode,
} from '@/tools/developer/xml-formatter';

export default function XmlFormatterTool() {
  const [input, setInput] = useState('');
  const [indent, setIndent] = useState<XmlIndent>(2);
  const [mode, setMode] = useState<XmlMode>('format');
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
        const { XMLParser, XMLValidator } = await import('fast-xml-parser');
        if (runId.current !== id) return;

        const validation = XMLValidator.validate(source);
        if (validation !== true) {
          if (runId.current !== id) return;
          setOutput('');
          setError(describeXmlValidationError(validation.err));
          return;
        }

        const parser = new XMLParser({
          preserveOrder: true,
          ignoreAttributes: false,
          attributeNamePrefix: '@_',
          textNodeName: '#text',
          commentPropName: '#comment',
          cdataPropName: '#cdata',
          parseTagValue: false,
          parseAttributeValue: false,
          trimValues: false,
          processEntities: false,
        });
        const tree = parser.parse(source) as XmlNode[];
        const rebuilt = mode === 'minify' ? minifyXmlTree(tree) : formatXmlTree(tree, indent);
        if (!rebuilt) {
          if (runId.current !== id) return;
          setOutput('');
          setError('No XML element was found to format.');
          return;
        }
        const result = attachDoctype(extractDoctype(source), rebuilt, mode);

        if (runId.current !== id) return;
        setOutput(result);
        setError(null);
      } catch (failure) {
        if (runId.current !== id) return;
        setOutput('');
        setError(describeXmlFailure(failure));
      } finally {
        if (runId.current === id) setProcessing(false);
      }
    })();

    return () => {
      if (runId.current === id) runId.current = id + 1;
    };
  }, [debouncedInput, indent, mode]);

  const hasOutput = output.length > 0 && !error;
  useToolUsed('xml-formatter', hasOutput);

  const busy = processing || input !== debouncedInput;
  const inputBytes = utf8ByteLength(input);
  const outputBytes = utf8ByteLength(output);
  const elementCount = hasOutput ? countXmlElements(input) : 0;
  const inputLines = countLines(input);
  const outputLines = hasOutput ? countLines(output) : 0;

  function loadSample() {
    setInput(XML_SAMPLE);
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
    ? 'Formatting your XML…'
    : error
      ? 'Fix the XML error to see the formatted output.'
      : input.trim()
        ? 'Formatted XML will appear here as you type.'
        : 'Paste XML on the left, or load the sample to try the formatter.';

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="xf-input" className="label mb-0">
              XML input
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
            id="xf-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            placeholder={'<?xml version="1.0"?>\n<catalog><book id="1"><title>Example</title></book></catalog>'}
            aria-describedby="xf-hint xf-error"
            aria-invalid={error ? true : undefined}
            className="textarea min-h-[300px]"
          />
          <p id="xf-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Well-formed XML is checked first, then rebuilt with your chosen indentation. Attributes, comments, CDATA
            sections, namespaces and a leading DOCTYPE are kept as written, and text inside mixed content is never reflowed.
          </p>

          {error ? (
            <div id="xf-error">
              <ErrorNote>{error}</ErrorNote>
            </div>
          ) : (
            <div id="xf-error" />
          )}
        </div>

        <div className="min-w-0">
          <OutputBox
            label={mode === 'minify' ? 'Minified XML' : 'Formatted XML'}
            value={output}
            placeholder={placeholder}
            filename={outputFilename(mode)}
            downloadMime="application/xml"
            minHeight="min-h-[300px]"
          />
          <p role="status" aria-live="polite" className="mt-2 min-h-[1rem] text-xs text-slate-500">
            {busy ? 'Formatting XML…' : hasOutput ? `Output ready · ${formatNumber(outputLines)} ${outputLines === 1 ? 'line' : 'lines'}` : ''}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-t border-slate-100 pt-4">
        <div>
          <span className="label">Mode</span>
          <SegmentedControl<XmlMode>
            ariaLabel="Format or minify XML"
            value={mode}
            onChange={(next) => {
              if (isXmlMode(next)) setMode(next);
            }}
            options={[
              { value: 'format', label: 'Format' },
              { value: 'minify', label: 'Minify' },
            ]}
          />
        </div>

        {mode === 'format' ? (
          <div>
            <span className="label">Indentation</span>
            <SegmentedControl
              ariaLabel="XML indentation"
              value={indent === 'tab' ? 'tab' : String(indent)}
              onChange={(value) => setIndent(indentFromValue(value))}
              options={XML_INDENT_OPTIONS}
            />
          </div>
        ) : (
          <p className="max-w-sm pb-1 text-xs leading-relaxed text-slate-500">
            Minify strips layout whitespace between elements while comments, CDATA and text keep their content. A leading
            DOCTYPE stays in front of the document.
          </p>
        )}
      </div>

      {hasOutput ? (
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard label="Elements" value={formatNumber(elementCount)} hint="Opening tags in the input" />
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
