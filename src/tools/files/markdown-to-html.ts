/**
 * Pure helpers for the Markdown to HTML Converter tool.
 *
 * The actual conversion runs lazily in the UI (marked + DOMPurify for
 * Markdown → HTML, Turndown + turndown-plugin-gfm for HTML → Markdown). This
 * module wraps sanitized body HTML in a full document, picks file extensions,
 * MIME types and download names, and counts words in either direction.
 */

export type ConversionMode = 'md-to-html' | 'html-to-md';

export type BulletMarker = '-' | '*';

export const DEFAULT_DOCUMENT_TITLE = 'Converted document';

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** Escape text for safe interpolation into HTML text or double-quoted attribute values. */
export function escapeHtmlText(value: string): string {
  return value.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character] ?? character);
}

/**
 * Wrap sanitized body HTML in a complete, standalone HTML5 document.
 * Only the title is escaped here; `bodyHtml` is inserted verbatim and must
 * already come from DOMPurify (or another sanitizer).
 */
export function wrapHtmlDocument(title: string, body: string): string {
  const cleanedTitle = title.replace(/\s+/g, ' ').trim() || DEFAULT_DOCUMENT_TITLE;
  const safeTitle = escapeHtmlText(cleanedTitle);
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${safeTitle}</title>`,
    '</head>',
    '<body>',
    '<main>',
    body.trim(),
    '</main>',
    '</body>',
    '</html>',
    '',
  ].join('\n');
}

/** File extension for the converted output in the given direction. */
export function extensionFor(mode: ConversionMode): 'html' | 'md' {
  return mode === 'md-to-html' ? 'html' : 'md';
}

/** Suggested download file name for the converted output. */
export function defaultFilenameFor(mode: ConversionMode): string {
  return mode === 'md-to-html' ? 'converted.html' : 'converted.md';
}

/** MIME type used for downloads and Blob sizes. */
export function mimeFor(mode: ConversionMode): string {
  return mode === 'md-to-html' ? 'text/html;charset=utf-8' : 'text/markdown;charset=utf-8';
}

/** Sanitized HTML longer than this (in characters) is shortened for the live preview only. */
export const PREVIEW_HTML_LIMIT = 80000;

/**
 * Cap sanitized HTML for the live preview so very large documents stay smooth.
 * The cut is made after the last complete tag before `limit`, so the preview
 * never contains a half-written tag. The copied or downloaded HTML is unaffected.
 */
export function capPreviewHtml(html: string, limit = PREVIEW_HTML_LIMIT): { html: string; truncated: boolean } {
  if (html.length <= limit) return { html, truncated: false };
  const slice = html.slice(0, Math.max(0, limit));
  const lastClose = slice.lastIndexOf('>');
  return { html: lastClose >= 0 ? slice.slice(0, lastClose + 1) : '', truncated: true };
}

const WORD_RE = /[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu;
const HTML_TAG_RE = /<\/?[a-z][^>\n]*>/gi;
const URL_RE = /\bhttps?:\/\/[^\s)\]>]+/g;

/**
 * Lightweight word count that works on both Markdown and HTML source text:
 * HTML tags and bare URLs are ignored, and every run of letters or digits
 * (apostrophes and hyphens allowed inside) counts as one word.
 */
export function countWordsLite(text: string): number {
  const plain = text.replace(HTML_TAG_RE, ' ').replace(URL_RE, ' ');
  return plain.match(WORD_RE)?.length ?? 0;
}
