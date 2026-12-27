'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ErrorNote, StatCard, useDebouncedValue, useToolUsed } from '@/components/tool-ui';
import { cn, formatBytes, formatNumber } from '@/lib/utils';
import {
  buildXmlTree,
  summarizeXmlTree,
  XML_PARSER_OPTIONS,
  xmlErrorText,
  type XmlSummary,
  type XmlViewNode,
} from '@/tools/files/xml-viewer';

const SAMPLE = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<!-- Toolbox sample catalogue -->',
  '<catalog updated="2026-12-27" count="2">',
  '  <book id="bk-101" lang="en">',
  '    <title>XML &amp; You</title>',
  '    <author>Ada Lovelace</author>',
  '    <price currency="USD">24.50</price>',
  '    <tags>',
  '      <tag>reference</tag>',
  '      <tag>markup</tag>',
  '    </tags>',
  '    <available>true</available>',
  '  </book>',
  '  <book id="bk-102" lang="fr">',
  '    <title>Le balisage facile</title>',
  '    <author>Grace Hopper</author>',
  '    <price currency="EUR">19.90</price>',
  '    <summary><![CDATA[Includes a <free> sample chapter]]></summary>',
  '    <available>false</available>',
  '  </book>',
  '</catalog>',
].join('\n');

const LOAD_ERROR =
  'The XML parser could not be loaded. Connect to the internet once so its library can be cached, then try again.';

const EXPAND_ALL_LIMIT = 3000;
const DEFAULT_OPEN_DEPTH = 2;

type ExpandMode = 'default' | 'all-open' | 'all-closed';
type XmlParserModule = typeof import('fast-xml-parser');

interface XmlViewResult {
  ok: boolean;
  tree: XmlViewNode[];
  summary: XmlSummary | null;
  error: string | null;
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={cn('h-3.5 w-3.5 transition-transform duration-150', open && 'rotate-90')}
      fill="currentColor"
    >
      <path d="M7 4.5 12.5 10 7 15.5V4.5Z" />
    </svg>
  );
}

function AttributeChip({ name, value }: { name: string; value: string }) {
  return (
    <span className="inline-block max-w-full break-all rounded bg-amber-50 px-1 text-amber-900 ring-1 ring-inset ring-amber-200/80">
      <span className="font-semibold">{name}</span>
      <span className="text-amber-600">=</span>
      <span>&quot;{value}&quot;</span>
    </span>
  );
}

interface XmlNodeProps {
  node: XmlViewNode;
  path: string;
  depth: number;
  overrides: Record<string, boolean>;
  expandMode: ExpandMode;
  onToggle: (path: string, next: boolean) => void;
}

function XmlNodeView({ node, path, depth, overrides, expandMode, onToggle }: XmlNodeProps) {
  if (node.kind === 'instruction') {
    return (
      <div className="flex min-w-0 flex-wrap items-start gap-x-1 py-0.5 font-mono text-[13px] leading-[1.55] text-slate-500">
        <span className="inline-block h-5 w-5 shrink-0" aria-hidden="true" />
        <span className="break-all">
          <span className="text-slate-400">&lt;</span>
          <span className="font-semibold text-slate-600">{node.name}</span>
          {node.attributes.map((attribute) => (
            <span key={attribute.name}>
              {' '}
              <span className="text-slate-600">
                {attribute.name}=&quot;{attribute.value}&quot;
              </span>
            </span>
          ))}
          <span className="text-slate-400">?&gt;</span>
        </span>
      </div>
    );
  }

  if (node.kind === 'text') {
    return (
      <div className="flex min-w-0 flex-wrap items-start gap-x-1 py-0.5 font-mono text-[13px] leading-[1.55]">
        <span className="inline-block h-5 w-5 shrink-0" aria-hidden="true" />
        <span className="shrink-0 text-slate-400">#text</span>
        <span className="min-w-0 break-all text-emerald-700">&quot;{node.value}&quot;</span>
      </div>
    );
  }

  const hasChildren = node.children.length > 0;
  const inlineText = hasChildren && node.children.length === 1 && node.children[0].kind === 'text' ? node.children[0].value : null;

  let open = false;
  if (hasChildren && inlineText === null) {
    const override = overrides[path];
    if (override !== undefined) open = override;
    else if (expandMode === 'all-open') open = true;
    else if (expandMode === 'all-closed') open = false;
    else open = depth < DEFAULT_OPEN_DEPTH;
  }

  return (
    <div className="min-w-0">
      <div className="flex min-w-0 flex-wrap items-start gap-x-1 py-0.5 font-mono text-[13px] leading-[1.55]">
        {hasChildren && inlineText === null ? (
          <button
            type="button"
            onClick={() => onToggle(path, !open)}
            aria-expanded={open}
            aria-label={`${open ? 'Collapse' : 'Expand'} <${node.name}>`}
            className="-ml-1 mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            <Chevron open={open} />
          </button>
        ) : (
          <span className="inline-block h-5 w-5 shrink-0" aria-hidden="true" />
        )}

        <span className="min-w-0 break-all">
          <span className="text-slate-400">&lt;</span>
          <span className="font-semibold text-sky-800">{node.name}</span>
          {node.attributes.map((attribute) => (
            <span key={attribute.name}>
              {' '}
              <AttributeChip name={attribute.name} value={attribute.value} />
            </span>
          ))}
          {!hasChildren ? (
            <span className="text-slate-400"> /&gt;</span>
          ) : inlineText !== null ? (
            <>
              <span className="text-slate-400">&gt;</span>
              <span className="text-emerald-700">{inlineText}</span>
              <span className="text-slate-400">
                &lt;/{node.name}&gt;
              </span>
            </>
          ) : (
            <>
              <span className="text-slate-400">&gt;</span>
              {!open ? (
                <>
                  <span className="px-0.5 text-slate-400">…</span>
                  <span className="text-slate-400">
                    &lt;/{node.name}&gt;
                  </span>
                </>
              ) : null}
            </>
          )}
        </span>
      </div>

      {hasChildren && inlineText === null && open ? (
        <div className="ml-2 border-l border-slate-200 pl-2 sm:ml-2.5 sm:pl-3">
          {node.children.map((child, index) => (
            <XmlNodeView
              key={`${path}/${index}`}
              node={child}
              path={`${path}/${index}`}
              depth={depth + 1}
              overrides={overrides}
              expandMode={expandMode}
              onToggle={onToggle}
            />
          ))}
        </div>
      ) : null}

      {hasChildren && inlineText === null && open ? (
        <div className="flex min-w-0 items-start gap-x-1 py-0.5 font-mono text-[13px] leading-[1.55]">
          <span className="inline-block h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="break-all text-slate-400">
            &lt;/{node.name}&gt;
          </span>
        </div>
      ) : null}
    </div>
  );
}

export default function XmlViewerTool() {
  const [input, setInput] = useState(SAMPLE);
  const [lib, setLib] = useState<XmlParserModule | null>(null);
  const [libError, setLibError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const [expandMode, setExpandMode] = useState<ExpandMode>('default');

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        // fast-xml-parser loads on first use and is then cached for offline visits.
        const module = await import('fast-xml-parser');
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

  const debouncedInput = useDebouncedValue(input, 180);

  const result = useMemo<XmlViewResult | null>(() => {
    if (!debouncedInput.trim() || !lib) return null;
    try {
      const validation = lib.XMLValidator.validate(debouncedInput);
      if (validation !== true) {
        return { ok: false, tree: [], summary: null, error: xmlErrorText(validation) };
      }
      const parser = new lib.XMLParser(XML_PARSER_OPTIONS);
      const parsed: unknown = parser.parse(debouncedInput);
      return {
        ok: true,
        tree: buildXmlTree(parsed),
        summary: summarizeXmlTree(parsed),
        error: null,
      };
    } catch (error) {
      return { ok: false, tree: [], summary: null, error: xmlErrorText(error) };
    }
  }, [debouncedInput, lib]);

  const success = result?.ok ? result : null;
  const failure = result && !result.ok ? result : null;
  const hasInput = input.trim().length > 0;
  const pending = hasInput && !libError && result === null;
  const syncing = input !== debouncedInput;
  useToolUsed('xml-viewer', Boolean(success));

  function retryLoad() {
    setLibError(null);
    setLoadAttempt((attempt) => attempt + 1);
  }

  const handleToggle = useCallback((path: string, next: boolean) => {
    setOverrides((previous) => ({ ...previous, [path]: next }));
  }, []);

  function resetTree() {
    setOverrides({});
    setExpandMode('default');
  }

  function handleInput(value: string) {
    setInput(value);
    resetTree();
  }

  function loadSample() {
    setInput(SAMPLE);
    resetTree();
  }

  function clearAll() {
    setInput('');
    resetTree();
  }

  function expandAll() {
    setOverrides({});
    setExpandMode('all-open');
  }

  function collapseAll() {
    setOverrides({});
    setExpandMode('all-closed');
  }

  const summary = success?.summary ?? null;
  const sizeBytes = new TextEncoder().encode(debouncedInput).length;
  const canExpandAll = summary !== null && summary.elements <= EXPAND_ALL_LIMIT;

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="xv-input" className="label mb-0">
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
            id="xv-input"
            value={input}
            onChange={(event) => handleInput(event.target.value)}
            spellCheck={false}
            placeholder={'<catalog>\n  <book id="1">XML Guide</book>\n</catalog>'}
            aria-describedby="xv-input-hint xv-error"
            aria-invalid={failure ? true : undefined}
            className="textarea min-h-[320px]"
          />

          {failure ? (
            <div id="xv-error">
              <ErrorNote>
                <span className="font-semibold">XML error: </span>
                {failure.error}
              </ErrorNote>
            </div>
          ) : (
            <div id="xv-error" />
          )}

          <p id="xv-input-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Well-formed XML is checked first, then parsed with fast-xml-parser. Attributes stay as text, values are not
            converted to numbers or dates, and CDATA is shown as ordinary text. Your markup is processed locally and
            never leaves this tab.
          </p>
        </div>

        <div className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white">
          <div className="flex min-h-[48px] flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">Tree view</span>
              {hasInput && success && summary ? (
                <span className="badge bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                  {formatNumber(summary.elements)} {summary.elements === 1 ? 'element' : 'elements'}
                </span>
              ) : null}
              {hasInput && !libError && (pending || syncing) ? (
                <span className="badge bg-amber-50 text-amber-700 ring-1 ring-amber-200">Parsing…</span>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={expandAll}
                disabled={!canExpandAll}
                title={
                  summary && !canExpandAll
                    ? `Documents above ${formatNumber(EXPAND_ALL_LIMIT)} elements open branch by branch.`
                    : undefined
                }
              >
                Expand all
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={collapseAll} disabled={!success}>
                Collapse all
              </button>
            </div>
          </div>

          <div
            role="region"
            aria-label="XML tree"
            tabIndex={0}
            className="min-h-[320px] max-h-[580px] flex-1 overflow-auto p-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500"
          >
            {libError ? (
              <div>
                <ErrorNote>{libError}</ErrorNote>
                <button type="button" className="btn btn-secondary btn-sm mt-2" onClick={retryLoad}>
                  Try loading again
                </button>
              </div>
            ) : null}

            {!hasInput && !libError ? (
              <p className="font-sans text-sm italic text-slate-500">
                Paste XML on the left, or load the sample to explore its structure here.
              </p>
            ) : null}

            {pending ? (
              <div className="space-y-3" aria-hidden="true">
                <div className="h-4 w-1/2 animate-pulse rounded bg-slate-200" />
                <div className="h-3.5 w-4/5 animate-pulse rounded bg-slate-100" />
                <div className="ml-4 h-3.5 w-3/5 animate-pulse rounded bg-slate-100" />
                <div className="ml-4 h-3.5 w-2/3 animate-pulse rounded bg-slate-100" />
              </div>
            ) : null}

            {hasInput && !pending && failure ? (
              <p className="font-sans text-sm italic text-slate-500">
                The tree appears here once the XML error on the left is fixed.
              </p>
            ) : null}

            {hasInput && !pending && success && success.tree.length === 0 ? (
              <p className="font-sans text-sm italic text-slate-500">
                No elements were found — this document only contains declarations or comments.
              </p>
            ) : null}

            {hasInput && success && success.tree.length > 0 ? (
              <div className={cn('transition-opacity duration-150', syncing && 'opacity-60')}>
                {success.tree.map((node, index) => (
                  <XmlNodeView
                    key={`${index}-${node.kind === 'instruction' ? node.name : node.kind === 'element' ? node.name : 'text'}`}
                    node={node}
                    path={String(index)}
                    depth={0}
                    overrides={overrides}
                    expandMode={expandMode}
                    onToggle={handleToggle}
                  />
                ))}
              </div>
            ) : null}
          </div>

          {hasInput && summary && !canExpandAll ? (
            <p className="border-t border-slate-100 px-3 py-2 text-xs leading-relaxed text-slate-500">
              Expand all is switched off for very large documents so the page stays responsive. Open branches one at a
              time or start from a smaller excerpt.
            </p>
          ) : null}
        </div>
      </div>

      {hasInput && success && summary ? (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <StatCard label="Elements" value={formatNumber(summary.elements)} />
          <StatCard label="Attributes" value={formatNumber(summary.attributes)} />
          <StatCard label="Text nodes" value={formatNumber(summary.textNodes)} hint="Non-empty after trimming" />
          <StatCard label="Max depth" value={formatNumber(summary.maxDepth)} hint="Nested elements" />
          <StatCard
            label="Input size"
            value={formatBytes(sizeBytes)}
            hint={`${formatNumber(debouncedInput.split(/\r\n|\r|\n/).length)} lines`}
            className="col-span-2 sm:col-span-1"
          />
        </div>
      ) : null}

      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        A live tree beats scrolling through angle brackets: elements nest with collapsible branches, attributes appear
        as amber chips and text content is shown in green. Whitespace used only for indentation is hidden, comments are
        omitted, and malformed markup is reported with the line and column where the validator stopped. The parser is
        loaded on first use, cached by your browser and then works without a connection.
      </p>
    </div>
  );
}
