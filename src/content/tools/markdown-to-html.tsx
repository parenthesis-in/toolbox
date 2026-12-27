'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CheckboxField,
  ErrorNote,
  OutputBox,
  SegmentedControl,
  useToolUsed,
} from '@/components/tool-ui';
import { cn, formatBytes, formatNumber } from '@/lib/utils';
import { extractMarkdownTitle } from '@/tools/developer/markdown-previewer';
import {
  capPreviewHtml,
  countWordsLite,
  defaultFilenameFor,
  mimeFor,
  PREVIEW_HTML_LIMIT,
  wrapHtmlDocument,
  type BulletMarker,
  type ConversionMode,
} from '@/tools/files/markdown-to-html';

const CONVERT_DELAY_MS = 160;

const MD_LOAD_ERROR =
  'The Markdown converter could not be loaded. Connect to the internet once so marked and DOMPurify can be cached, then try again.';

const HTML_TO_MD_LOAD_ERROR =
  'The HTML to Markdown converter could not be loaded. Connect to the internet once so Turndown can be cached, then try again.';

const MARKDOWN_SAMPLE = [
  '# Release Notes — Toolbox 3.0',
  '',
  '**Toolbox** is a static-first set of utilities that keep *your data* on this device.',
  '',
  '## What changed',
  '',
  '- Faster offline start-up',
  '- New [JSON Viewer](https://example.com/tools/json-viewer/) with a collapsible tree',
  '- Accessible labels on every input',
  '',
  '> Tip: raw HTML such as <sub>subscript</sub> is sanitized before it reaches the preview.',
  '',
  '<script>alert("scripts are stripped")</script>',
  '',
  '## Status',
  '',
  '| Feature | Status | Notes |',
  '| --- | --- | --- |',
  '| Offline mode | Done | Cached on first visit |',
  '| Cloud sync | Not planned | Everything stays local |',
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
  '2. Copy the sanitized HTML source',
  '3. Tick "Full HTML document" to download a standalone page',
  '',
].join('\n');

const HTML_SAMPLE = [
  '<h1>Weekly product update</h1>',
  '<p>Hi team, here is the <strong>short</strong> version of this week\'s news.',
  'Read the <a href="https://example.com/roadmap">roadmap</a> for the full plan.</p>',
  '<!-- internal note: delete before sending -->',
  '<h2>Shipped</h2>',
  '<ul>',
  '  <li><input type="checkbox" checked disabled> JSON Viewer and CSV Viewer</li>',
  '  <li><input type="checkbox" disabled> XML Viewer polish</li>',
  '</ul>',
  '<h2>Numbers</h2>',
  '<table>',
  '  <thead><tr><th>Metric</th><th>Last week</th><th>This week</th></tr></thead>',
  '  <tbody>',
  '    <tr><td>Tools live</td><td>72</td><td>80</td></tr>',
  '    <tr><td>Offline ready</td><td>72</td><td>80</td></tr>',
  '  </tbody>',
  '</table>',
  '<blockquote><p>Ship small, ship often.</p></blockquote>',
  '<p><del>Manual deploys</del> are replaced by <code>npm run build</code>.</p>',
].join('\n');

/** Tailwind arbitrary variants for the sanitized preview (same approach as the Markdown Previewer). */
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

type ConvertStatus = 'idle' | 'loading' | 'ready' | 'error';
type TurndownServiceClass = typeof import('turndown');
type TurndownInstance = InstanceType<TurndownServiceClass>;
type TurndownPlugin = Parameters<TurndownInstance['use']>[0];

const COMMENT_MARKER_ATTR = 'data-toolbox-comment-marker';

/**
 * Prepare pasted HTML for Turndown when HTML comments should be kept.
 * Turndown ignores comment nodes, so they are swapped for an empty marker
 * element that a custom Turndown rule turns back into `<!-- … -->`. Scripts and
 * similar elements are dropped here as well so their contents never become text.
 */
function prepareHtmlWithComments(source: string): string {
  if (typeof DOMParser === 'undefined') return source;
  const doc = new DOMParser().parseFromString(source, 'text/html');
  doc.querySelectorAll('script, style, noscript, template, iframe, object, embed').forEach((element) => element.remove());

  const comments: Comment[] = [];
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_COMMENT);
  while (walker.nextNode()) {
    const current = walker.currentNode;
    if (current.nodeType === Node.COMMENT_NODE) comments.push(current as Comment);
  }
  for (const comment of comments) {
    const marker = doc.createElement('span');
    marker.setAttribute(COMMENT_MARKER_ATTR, '');
    marker.textContent = comment.data;
    comment.parentNode?.replaceChild(marker, comment);
  }
  return doc.body.innerHTML;
}

export default function MarkdownToHtmlTool() {
  const [mode, setMode] = useState<ConversionMode>('md-to-html');

  // Markdown → HTML state
  const [markdown, setMarkdown] = useState(MARKDOWN_SAMPLE);
  const [fullDocument, setFullDocument] = useState(false);
  const [sanitizedHtml, setSanitizedHtml] = useState('');
  const [htmlStatus, setHtmlStatus] = useState<ConvertStatus>('idle');
  const [htmlError, setHtmlError] = useState<string | null>(null);

  // HTML → Markdown state
  const [html, setHtml] = useState(HTML_SAMPLE);
  const [bullet, setBullet] = useState<BulletMarker>('-');
  const [stripComments, setStripComments] = useState(true);
  const [markdownOutput, setMarkdownOutput] = useState('');
  const [mdStatus, setMdStatus] = useState<ConvertStatus>('idle');
  const [mdError, setMdError] = useState<string | null>(null);

  // Markdown → sanitized HTML (marked + DOMPurify, loaded on demand).
  useEffect(() => {
    if (mode !== 'md-to-html') return;
    if (!markdown.trim()) {
      setSanitizedHtml('');
      setHtmlStatus('idle');
      setHtmlError(null);
      return;
    }

    let cancelled = false;
    setHtmlStatus('loading');
    setHtmlError(null);

    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          // Heavy libraries load on first conversion and stay cached for later, including offline.
          const [{ marked }, { default: DOMPurify }] = await Promise.all([import('marked'), import('dompurify')]);
          const rawHtml = marked.parse(markdown, { async: false, gfm: true, breaks: false });
          const cleanHtml = DOMPurify.sanitize(rawHtml, { USE_PROFILES: { html: true } });
          if (cancelled) return;
          setSanitizedHtml(cleanHtml);
          setHtmlStatus('ready');
        } catch {
          if (cancelled) return;
          setSanitizedHtml('');
          setHtmlError(MD_LOAD_ERROR);
          setHtmlStatus('error');
        }
      })();
    }, CONVERT_DELAY_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [markdown, mode]);

  // HTML → Markdown (Turndown + GFM plugin, loaded on demand).
  useEffect(() => {
    if (mode !== 'html-to-md') return;
    if (!html.trim()) {
      setMarkdownOutput('');
      setMdStatus('idle');
      setMdError(null);
      return;
    }

    let cancelled = false;
    setMdStatus('loading');
    setMdError(null);

    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const turndownModule = await import('turndown');
          // @ts-ignore -- turndown-plugin-gfm ships no type declarations.
          const gfmModule = (await import('turndown-plugin-gfm')) as {
            gfm?: TurndownPlugin;
            default?: { gfm?: TurndownPlugin };
          };
          const gfmPlugin = gfmModule.gfm ?? gfmModule.default?.gfm;
          if (!gfmPlugin) throw new Error('The GitHub-flavored Markdown plugin could not be loaded.');
          if (cancelled) return;

          // Bundlers expose the CommonJS export either as `default` or as the namespace itself.
          const wrapped = turndownModule as unknown as { default?: TurndownServiceClass };
          const TurndownService = wrapped.default ?? (turndownModule as unknown as TurndownServiceClass);
          const service = new TurndownService({
            headingStyle: 'atx',
            bulletListMarker: bullet,
            codeBlockStyle: 'fenced',
            hr: '---',
          });
          service.use(gfmPlugin);
          service.remove(['script', 'style', 'noscript', 'template', 'iframe', 'object', 'embed', 'head', 'title']);
          if (!stripComments) {
            service.addRule('keptHtmlComment', {
              filter: (node) => node.nodeType === 1 && node.hasAttribute(COMMENT_MARKER_ATTR),
              replacement: (_content, node) => `\n\n<!--${node.textContent ?? ''}-->\n\n`,
            });
          }

          const source = stripComments ? html : prepareHtmlWithComments(html);
          const output = service.turndown(source);
          if (cancelled) return;
          setMarkdownOutput(output);
          setMdStatus('ready');
        } catch {
          if (cancelled) return;
          setMarkdownOutput('');
          setMdError(HTML_TO_MD_LOAD_ERROR);
          setMdStatus('error');
        }
      })();
    }, CONVERT_DELAY_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [html, mode, bullet, stripComments]);

  const documentTitle = useMemo(() => extractMarkdownTitle(markdown, 'Converted document'), [markdown]);
  const htmlOutput = useMemo(() => {
    if (!sanitizedHtml) return '';
    return fullDocument ? wrapHtmlDocument(documentTitle, sanitizedHtml) : sanitizedHtml;
  }, [sanitizedHtml, fullDocument, documentTitle]);

  const preview = useMemo(() => capPreviewHtml(sanitizedHtml, PREVIEW_HTML_LIMIT), [sanitizedHtml]);

  const mdToHtmlReady = mode === 'md-to-html' && htmlStatus === 'ready' && sanitizedHtml.length > 0;
  const htmlToMdReady = mode === 'html-to-md' && mdStatus === 'ready' && markdownOutput.length > 0;
  useToolUsed('markdown-to-html', mdToHtmlReady || htmlToMdReady);

  function loadSample() {
    if (mode === 'md-to-html') {
      setMarkdown(MARKDOWN_SAMPLE);
      setFullDocument(false);
    } else {
      setHtml(HTML_SAMPLE);
      setBullet('-');
      setStripComments(true);
    }
  }

  function clearInput() {
    if (mode === 'md-to-html') setMarkdown('');
    else setHtml('');
  }

  const activeInput = mode === 'md-to-html' ? markdown : html;

  const liveMessage =
    mode === 'md-to-html'
      ? mdToHtmlReady
        ? `Sanitized HTML ready with ${formatNumber(countWordsLite(sanitizedHtml))} words.`
        : ''
      : htmlToMdReady
        ? `Markdown ready with ${formatNumber(countWordsLite(markdownOutput))} words.`
        : '';

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <span className="label" aria-hidden="true">
            Conversion direction
          </span>
          <SegmentedControl<ConversionMode>
            ariaLabel="Conversion direction"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'md-to-html', label: 'Markdown → HTML' },
              { value: 'html-to-md', label: 'HTML → Markdown' },
            ]}
          />
        </div>
        <p className="max-w-md text-xs leading-relaxed text-slate-500">
          {mode === 'md-to-html'
            ? 'Markdown is rendered with marked, then cleaned by DOMPurify before anything is shown, copied or downloaded.'
            : 'Pasted HTML is converted by Turndown with GitHub-flavored extensions: tables, strikethrough, task lists and fenced code.'}
        </p>
      </div>

      {mode === 'md-to-html' ? (
        <>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="flex min-w-0 flex-col">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="mh-markdown" className="label mb-0">
                  Markdown input
                </label>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={loadSample}>
                    Load sample
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={clearInput}
                    disabled={!activeInput}
                  >
                    Clear
                  </button>
                </div>
              </div>
              <textarea
                id="mh-markdown"
                value={markdown}
                onChange={(event) => setMarkdown(event.target.value)}
                spellCheck={false}
                placeholder="# Start writing Markdown…"
                aria-describedby="mh-markdown-hint"
                className="textarea min-h-[330px] flex-1"
              />
              <p id="mh-markdown-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Raw HTML inside the Markdown is filtered: scripts, event handlers and embedded frames are removed, while
                harmless tags such as <code className="font-mono">&lt;sub&gt;</code> or{' '}
                <code className="font-mono">&lt;abbr&gt;</code> survive. marked and DOMPurify load the first time you
                convert and are cached for offline use.
              </p>
            </div>

            <div className="flex min-w-0 flex-col">
              <OutputBox
                label="Sanitized HTML"
                value={htmlOutput}
                placeholder={
                  htmlStatus === 'loading' && !sanitizedHtml
                    ? 'Converting Markdown to sanitized HTML…'
                    : htmlStatus === 'error'
                      ? 'The converter could not be loaded. Check your connection and try again.'
                      : markdown.trim()
                        ? 'Sanitized HTML will appear here as you type.'
                        : 'Type or paste Markdown on the left to see its sanitized HTML here.'
                }
                filename={defaultFilenameFor('md-to-html')}
                downloadMime={mimeFor('md-to-html')}
                copyLabel="Copy HTML"
                minHeight="min-h-[330px]"
              />
              {sanitizedHtml && htmlStatus !== 'error' ? (
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                  {fullDocument ? 'Complete HTML5 document' : 'HTML fragment'} · {formatNumber(countWordsLite(sanitizedHtml))}{' '}
                  {countWordsLite(sanitizedHtml) === 1 ? 'word' : 'words'} ·{' '}
                  {formatBytes(new TextEncoder().encode(htmlOutput).length)}
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <CheckboxField
                label="Full HTML document"
                checked={fullDocument}
                onChange={setFullDocument}
                hint="Wraps the output in a complete HTML5 page with head, viewport and title"
              />
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              {fullDocument ? (
                <>
                  Document title: <span className="font-medium text-slate-700">“{documentTitle}”</span> — taken from the
                  first Markdown heading.
                </>
              ) : (
                'Leave unticked to copy or download just the sanitized fragment.'
              )}
            </p>
          </div>

          <div className="mt-4 flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white">
            <div className="flex min-h-[48px] flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3.5 py-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-slate-900">Live preview</span>
                {htmlStatus === 'loading' ? (
                  <span className="badge bg-amber-50 text-amber-700 ring-1 ring-amber-200">Converting…</span>
                ) : null}
                {htmlStatus === 'ready' && sanitizedHtml ? (
                  <span className="badge bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">Sanitized HTML</span>
                ) : null}
                {htmlStatus === 'ready' && preview.truncated ? (
                  <span className="badge bg-slate-100 text-slate-600 ring-1 ring-slate-200">Preview shortened</span>
                ) : null}
                {htmlStatus === 'error' ? (
                  <span className="badge bg-red-50 text-red-700 ring-1 ring-red-200">Converter unavailable</span>
                ) : null}
              </div>
              <span className="text-xs text-slate-500">Rendered from the DOMPurify-cleaned output</span>
            </div>

            <div
              role="region"
              aria-label="Rendered Markdown preview"
              tabIndex={0}
              className="max-h-[600px] min-h-[220px] overflow-auto p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500 sm:p-5"
            >
              {htmlStatus === 'error' && htmlError ? <ErrorNote>{htmlError}</ErrorNote> : null}

              {htmlStatus === 'idle' ? (
                <p className="font-sans text-sm italic text-slate-500">
                  The sanitized preview appears here as you write Markdown.
                </p>
              ) : null}

              {htmlStatus === 'loading' && !sanitizedHtml ? (
                <div className="space-y-3" aria-hidden="true">
                  <div className="h-6 w-1/2 animate-pulse rounded bg-slate-200" />
                  <div className="h-3.5 w-full animate-pulse rounded bg-slate-100" />
                  <div className="h-3.5 w-11/12 animate-pulse rounded bg-slate-100" />
                  <div className="h-3.5 w-4/5 animate-pulse rounded bg-slate-100" />
                </div>
              ) : null}

              {htmlStatus === 'ready' && !sanitizedHtml ? (
                <p className="font-sans text-sm italic text-slate-500">
                  Nothing to preview — this Markdown produced an empty document.
                </p>
              ) : null}

              {sanitizedHtml && htmlStatus !== 'error' ? (
                <>
                  <div
                    className={cn('transition-opacity duration-150', htmlStatus === 'loading' && 'opacity-50', PREVIEW_CLASSES)}
                    // Safe by construction: sanitizedHtml is always DOMPurify.sanitize() output, and preview.html is a
                    // prefix of it cut at a tag boundary.
                    dangerouslySetInnerHTML={{ __html: preview.html }}
                  />
                  {preview.truncated ? (
                    <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 font-sans text-xs leading-relaxed text-amber-900">
                      The preview is shortened after about {formatNumber(PREVIEW_HTML_LIMIT)} characters of HTML so very
                      large documents stay responsive. The copied and downloaded HTML above is complete.
                    </p>
                  ) : null}
                </>
              ) : null}
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="flex min-w-0 flex-col">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="mh-html" className="label mb-0">
                  HTML input
                </label>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={loadSample}>
                    Load sample
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={clearInput}
                    disabled={!activeInput}
                  >
                    Clear
                  </button>
                </div>
              </div>
              <textarea
                id="mh-html"
                value={html}
                onChange={(event) => setHtml(event.target.value)}
                spellCheck={false}
                placeholder={'<h1>Hello</h1>\n<p>Paste <strong>HTML</strong> here.</p>'}
                aria-describedby="mh-html-hint mh-html-error"
                aria-invalid={mdStatus === 'error' ? true : undefined}
                className="textarea min-h-[330px] flex-1"
              />
              {mdStatus === 'error' && mdError ? (
                <div id="mh-html-error">
                  <ErrorNote>{mdError}</ErrorNote>
                </div>
              ) : (
                <div id="mh-html-error" />
              )}
              <p id="mh-html-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Headings become ATX headings, tables stay GitHub-flavored tables, checkboxes become task list items and
                code blocks are fenced. Script, style, iframe and template elements are removed before conversion.
                Turndown loads the first time you convert and is cached for offline use.
              </p>
            </div>

            <div className="flex min-w-0 flex-col">
              <OutputBox
                label="Markdown output"
                value={markdownOutput}
                placeholder={
                  mdStatus === 'loading' && !markdownOutput
                    ? 'Converting HTML to Markdown…'
                    : mdStatus === 'error'
                      ? 'The converter could not be loaded. Check your connection and try again.'
                      : mdStatus === 'ready' && !markdownOutput
                        ? 'This HTML produced no Markdown — it may only contain removed elements such as scripts, styles or comments.'
                        : html.trim()
                          ? 'Converted Markdown will appear here as you type.'
                          : 'Paste HTML on the left to see clean Markdown here.'
                }
                filename={defaultFilenameFor('html-to-md')}
                downloadMime={mimeFor('html-to-md')}
                copyLabel="Copy Markdown"
                minHeight="min-h-[330px]"
              />
              {markdownOutput && mdStatus !== 'error' ? (
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                  {formatNumber(countWordsLite(markdownOutput))} {countWordsLite(markdownOutput) === 1 ? 'word' : 'words'} ·{' '}
                  {formatBytes(new TextEncoder().encode(markdownOutput).length)}
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
              <div>
                <span className="label" aria-hidden="true">
                  Bullet list marker
                </span>
                <SegmentedControl<BulletMarker>
                  ariaLabel="Bullet list marker"
                  value={bullet}
                  onChange={setBullet}
                  options={[
                    { value: '-', label: '- Dash' },
                    { value: '*', label: '* Asterisk' },
                  ]}
                />
              </div>
              <CheckboxField
                label="Remove HTML comments"
                checked={stripComments}
                onChange={setStripComments}
                hint={stripComments ? 'Comments are dropped from the Markdown' : 'Comments are kept as <!-- … --> blocks'}
                className="pb-1"
              />
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              {mdStatus === 'loading'
                ? 'Converting…'
                : mdStatus === 'ready' && markdownOutput
                  ? 'Output refreshed — copy it or download a .md file.'
                  : 'Options apply immediately; the Markdown output refreshes as you type.'}
            </p>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-slate-500">
            Converting existing pages back to Markdown is handy when migrating docs or moving a blog post into a README.
            Only the content matters here: classes, inline styles, data attributes and scripts are discarded, links keep
            their href, images keep their alt text, and headings are always written in ATX style. Everything runs inside
            your browser tab, so unpublished pages and internal notes stay private.
          </p>
        </>
      )}

      <p className="sr-only" role="status" aria-live="polite">
        {liveMessage}
      </p>
    </div>
  );
}
