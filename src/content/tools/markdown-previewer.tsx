'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  DownloadButton,
  ErrorNote,
  StatCard,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { cn, formatNumber } from '@/lib/utils';
import {
  buildStandaloneHtml,
  countMarkdownStats,
  extractMarkdownTitle,
} from '@/tools/developer/markdown-previewer';

type RenderStatus = 'idle' | 'loading' | 'ready' | 'error';

const RENDER_DELAY_MS = 180;
const LOAD_ERROR =
  'The Markdown renderer could not be loaded. Connect to the internet once so its libraries can be cached, then try again.';

const SAMPLE = [
  '# Release Notes — Toolbox 1.1',
  '',
  '**Toolbox** is a static-first set of utilities that keep *your data* on your device.',
  '',
  '## What changed',
  '',
  '- Faster offline start-up',
  '- New [Markdown Previewer](https://example.com/tools/markdown-previewer/) with a sanitized preview',
  '- Accessible labels on every input',
  '',
  '> Tip: raw HTML such as <sub>subscript</sub> is sanitized before it reaches the preview.',
  '',
  '## Status',
  '',
  '| Feature | Status |',
  '| --- | --- |',
  '| Offline mode | Done |',
  '| Cloud sync | Not planned |',
  '',
  '## Code sample',
  '',
  '```ts',
  'export function greet(name: string): string {',
  '  return `Hello, ${name}!`;',
  '}',
  '```',
  '',
  '1. Write Markdown on the left',
  '2. Read the sanitized preview on the right',
  '3. Download the result as a standalone HTML page',
  '',
].join('\n');

/** Tailwind arbitrary variants for the rendered HTML (no typography plugin is installed). */
const PREVIEW_CLASSES = [
  'break-words text-sm leading-relaxed text-slate-800',
  '[&>*:first-child]:mt-0 [&>*:last-child]:mb-0',
  '[&_h1]:mb-3 [&_h1]:mt-5 [&_h1]:border-b [&_h1]:border-slate-200 [&_h1]:pb-1.5 [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:leading-tight [&_h1]:text-slate-900',
  '[&_h2]:mb-2 [&_h2]:mt-5 [&_h2]:border-b [&_h2]:border-slate-200 [&_h2]:pb-1 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-slate-900',
  '[&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-slate-900',
  '[&_h4]:mb-1.5 [&_h4]:mt-4 [&_h4]:text-base [&_h4]:font-semibold [&_h4]:text-slate-900',
  '[&_h5]:mb-1.5 [&_h5]:mt-3 [&_h5]:text-sm [&_h5]:font-semibold [&_h5]:text-slate-900',
  '[&_h6]:mb-1.5 [&_h6]:mt-3 [&_h6]:text-sm [&_h6]:font-semibold [&_h6]:uppercase [&_h6]:tracking-wide [&_h6]:text-slate-600',
  '[&_p]:my-3',
  '[&_a]:font-medium [&_a]:text-brand-700 [&_a]:underline [&_a]:underline-offset-2 [&_a:hover]:text-brand-800',
  '[&_strong]:font-semibold [&_strong]:text-slate-900',
  '[&_ul]:my-3 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6',
  '[&_ol]:my-3 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-6',
  '[&_li]:pl-1 [&_li>p]:my-1',
  '[&_input]:mr-1.5 [&_input]:align-middle',
  '[&_blockquote]:my-3 [&_blockquote]:border-l-4 [&_blockquote]:border-brand-200 [&_blockquote]:bg-slate-50 [&_blockquote]:py-1.5 [&_blockquote]:pl-4 [&_blockquote]:pr-3 [&_blockquote]:text-slate-600',
  '[&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.85em] [&_code]:text-slate-800',
  '[&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-slate-900 [&_pre]:p-4 [&_pre]:text-xs [&_pre]:leading-relaxed [&_pre]:text-slate-100',
  '[&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-inherit',
  '[&_table]:my-3 [&_table]:w-full [&_table]:border-collapse [&_table]:text-left [&_table]:text-sm',
  '[&_th]:border [&_th]:border-slate-200 [&_th]:bg-slate-50 [&_th]:px-3 [&_th]:py-1.5 [&_th]:font-semibold [&_th]:text-slate-700',
  '[&_td]:border [&_td]:border-slate-200 [&_td]:px-3 [&_td]:py-1.5 [&_td]:align-top',
  '[&_img]:my-3 [&_img]:max-w-full [&_img]:rounded-lg',
  '[&_hr]:my-5 [&_hr]:border-slate-200',
].join(' ');

export default function MarkdownPreviewerTool() {
  const [markdown, setMarkdown] = useState('');
  const [html, setHtml] = useState('');
  const [status, setStatus] = useState<RenderStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!markdown.trim()) {
      setHtml('');
      setStatus('idle');
      setError(null);
      return;
    }

    let cancelled = false;
    setStatus('loading');
    setError(null);

    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          // Heavy libraries load on first preview and stay cached for later (including offline).
          const [{ marked }, { default: DOMPurify }] = await Promise.all([import('marked'), import('dompurify')]);
          const rawHtml = marked.parse(markdown, { async: false, gfm: true, breaks: false });
          const cleanHtml = DOMPurify.sanitize(rawHtml, { USE_PROFILES: { html: true } });
          if (cancelled) return;
          setHtml(cleanHtml);
          setStatus('ready');
        } catch {
          if (cancelled) return;
          setHtml('');
          setError(LOAD_ERROR);
          setStatus('error');
        }
      })();
    }, RENDER_DELAY_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [markdown]);

  const stats = useMemo(() => countMarkdownStats(markdown), [markdown]);
  const liveStats = useDebouncedValue(stats, 700);
  const documentTitle = useMemo(() => extractMarkdownTitle(markdown), [markdown]);
  const standaloneHtml = useMemo(
    () => (html && status === 'ready' ? buildStandaloneHtml(documentTitle, html) : ''),
    [html, status, documentTitle],
  );

  const hasContent = markdown.trim().length > 0;
  const hasPreview = status === 'ready' && html.length > 0;
  useToolUsed('markdown-previewer', hasPreview);

  const liveMessage = hasContent
    ? `${liveStats.words} ${liveStats.words === 1 ? 'word' : 'words'}, ${liveStats.headings} ${
        liveStats.headings === 1 ? 'heading' : 'headings'
      }, ${liveStats.links} ${liveStats.links === 1 ? 'link' : 'links'}.`
    : '';

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="md-input" className="label mb-0">
              Markdown
            </label>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMarkdown(SAMPLE)}>
                Load sample
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setMarkdown('')}
                disabled={!markdown}
              >
                Clear
              </button>
            </div>
          </div>
          <textarea
            id="md-input"
            value={markdown}
            onChange={(event) => setMarkdown(event.target.value)}
            spellCheck={false}
            placeholder="# Start writing Markdown…"
            aria-describedby="md-input-hint"
            className="textarea min-h-[340px] flex-1"
          />
          <p id="md-input-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            The preview is rendered with marked and cleaned with DOMPurify before display, so raw HTML such as{' '}
            <code className="font-mono">&lt;script&gt;</code> or inline event handlers is stripped. Both libraries load
            the first time you preview and are then cached for offline use.
          </p>
        </div>

        <div className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white">
          <div className="flex min-h-[48px] flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3.5 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">Preview</span>
              {status === 'loading' ? (
                <span className="badge bg-amber-50 text-amber-700 ring-1 ring-amber-200">Rendering…</span>
              ) : null}
              {hasPreview ? (
                <span className="badge bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">Sanitized HTML</span>
              ) : null}
              {status === 'error' ? (
                <span className="badge bg-red-50 text-red-700 ring-1 ring-red-200">Renderer unavailable</span>
              ) : null}
            </div>
            <DownloadButton
              data={standaloneHtml}
              filename="markdown-preview.html"
              mime="text/html;charset=utf-8"
              label="Download .html"
              disabled={!hasPreview}
            />
          </div>

          <div
            role="region"
            aria-label="Rendered Markdown preview"
            tabIndex={0}
            className="min-h-[300px] max-h-[600px] flex-1 overflow-auto p-4 sm:p-5"
          >
            {status === 'error' && error ? <ErrorNote>{error}</ErrorNote> : null}

            {status === 'idle' ? (
              <p className="font-sans text-sm italic text-slate-500">
                Rendered Markdown will appear here as you type.
              </p>
            ) : null}

            {status === 'loading' && !html ? (
              <div className="space-y-3" aria-hidden="true">
                <div className="h-6 w-1/2 animate-pulse rounded bg-slate-200" />
                <div className="h-3.5 w-full animate-pulse rounded bg-slate-100" />
                <div className="h-3.5 w-11/12 animate-pulse rounded bg-slate-100" />
                <div className="h-3.5 w-4/5 animate-pulse rounded bg-slate-100" />
              </div>
            ) : null}

            {status === 'ready' && !html ? (
              <p className="font-sans text-sm italic text-slate-500">
                Nothing to preview — this Markdown produced an empty document.
              </p>
            ) : null}

            {html && status !== 'error' ? (
              <div
                className={cn('transition-opacity duration-150', status === 'loading' && 'opacity-50', PREVIEW_CLASSES)}
                // Safe by construction: `html` is always DOMPurify.sanitize() output from the effect above.
                dangerouslySetInnerHTML={{ __html: html }}
              />
            ) : null}
          </div>
        </div>
      </div>

      {hasContent ? (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <StatCard label="Words" value={formatNumber(stats.words)} hint={`~${stats.readingMinutes} min read`} />
          <StatCard label="Headings" value={formatNumber(stats.headings)} />
          <StatCard label="Links" value={formatNumber(stats.links)} />
          <StatCard label="Code blocks" value={formatNumber(stats.codeBlocks)} />
          <StatCard label="List items" value={formatNumber(stats.listItems)} />
        </div>
      ) : null}

      <p className="sr-only" role="status" aria-live="polite">
        {liveMessage}
      </p>
    </div>
  );
}
