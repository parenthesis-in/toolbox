/**
 * Pure helpers for the HTML Formatter tool.
 *
 * js-beautify is imported dynamically inside the UI component; this module only builds option
 * objects, samples and statistics so everything can be tested without loading the library.
 */

export type HtmlIndent = 2 | 4 | 'tab';
export type HtmlWrap = 'off' | '80' | '120';

export const HTML_INDENT_OPTIONS: Array<{ value: '2' | '4' | 'tab'; label: string }> = [
  { value: '2', label: '2 spaces' },
  { value: '4', label: '4 spaces' },
  { value: 'tab', label: 'Tab' },
];

export const HTML_WRAP_OPTIONS: Array<{ value: HtmlWrap; label: string }> = [
  { value: 'off', label: 'Off' },
  { value: '80', label: '80' },
  { value: '120', label: '120' },
];

export interface HtmlFormatSettings {
  indent: HtmlIndent;
  wrap: HtmlWrap;
  /** Indent the contents of `<head>` and `<body>` one level deeper than `<html>`. */
  indentInnerHtml: boolean;
}

/** The subset of js-beautify's HTMLBeautifyOptions that this tool passes along. */
export interface HtmlBeautifyOptions {
  indent_size: number;
  indent_char: string;
  indent_with_tabs: boolean;
  wrap_line_length: number;
  indent_inner_html: boolean;
  preserve_newlines: boolean;
  max_preserve_newlines: number;
  end_with_newline: boolean;
}

/** A single-page demo with inline elements, attributes to wrap, a form and a preformatted block. */
export const HTML_SAMPLE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Toolbox — Formatting Demo</title>
<link rel="stylesheet" href="/assets/site.css">
</head>
<body>
<!-- Site header -->
<header class="site-header"><a class="brand" href="/">Toolbox</a><nav aria-label="Primary"><ul><li><a href="/tools/">Tools</a></li><li><a href="/about/">About</a></li></ul></nav></header>
<main id="content">
<h1>Format HTML in your browser</h1>
<p>Paste markup you want to tidy, then choose an indentation of two spaces, four spaces or a tab. The <strong>formatter</strong> keeps inline elements such as <a href="/tools/developer/">links</a>, <em>emphasis</em> and <code>code</code> on one line.</p>
<section class="card"><h2>What gets cleaned up?</h2><ul><li>Indentation and line breaks</li><li>Attribute spacing</li><li>Blank lines between blocks</li></ul></section>
<form action="/subscribe" method="post"><label for="email">Email address</label><input id="email" name="email" type="email" placeholder="you@example.com" required><button type="submit">Subscribe</button></form>
<pre><code>  &lt;div&gt;  keep   preformatted  spaces  &lt;/div&gt;</code></pre>
</main>
<footer><p>&copy; 2026 Toolbox. Built for the open web.</p></footer>
</body>
</html>`;

export function indentFromValue(value: string): HtmlIndent {
  if (value === 'tab') return 'tab';
  if (value === '4') return 4;
  return 2;
}

export function isHtmlWrap(value: string): value is HtmlWrap {
  return value === 'off' || value === '80' || value === '120';
}

/** 0 turns wrapping off in js-beautify; 80 and 120 are column limits for long lines and attributes. */
export function wrapLineLength(wrap: HtmlWrap): number {
  return wrap === 'off' ? 0 : Number(wrap);
}

/** Indentation fields shared by the js-beautify formatters (tabs use indent_size 1 and a tab char). */
export function indentSettings(indent: HtmlIndent): { indent_size: number; indent_char: string; indent_with_tabs: boolean } {
  if (indent === 'tab') return { indent_size: 1, indent_char: '\t', indent_with_tabs: true };
  return { indent_size: indent, indent_char: ' ', indent_with_tabs: false };
}

export function buildHtmlBeautifyOptions(settings: HtmlFormatSettings): HtmlBeautifyOptions {
  return {
    ...indentSettings(settings.indent),
    wrap_line_length: wrapLineLength(settings.wrap),
    indent_inner_html: settings.indentInnerHtml,
    preserve_newlines: true,
    max_preserve_newlines: 1,
    end_with_newline: false,
  };
}

export function outputFilename(): string {
  return 'formatted.html';
}

export function describeHtmlFailure(error: unknown): string {
  const raw = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (!clean) return 'The HTML could not be formatted. Check for an unclosed comment or malformed tag.';
  const clipped = clean.length > 200 ? `${clean.slice(0, 197)}…` : clean;
  return `The HTML could not be formatted: ${clipped}`;
}

export function utf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

export function countLines(text: string): number {
  if (text === '') return 0;
  const normalized = text.replace(/\r\n?/g, '\n').replace(/\n$/, '');
  if (normalized === '') return text.length > 0 ? 1 : 0;
  return normalized.split('\n').length;
}

/** Count opening HTML tags, skipping comments, doctype, processing instructions and script/style bodies. */
export function countHtmlTags(html: string): number {
  const withoutNoise = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '')
    .replace(/<!DOCTYPE\b[^>]*>/gi, '')
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<\?[\s\S]*?\?>/g, '');
  const matches = withoutNoise.match(/<[A-Za-z][\w:-]*(?=[\s/>])/g);
  return matches ? matches.length : 0;
}

export function percentChange(before: number, after: number): number | null {
  if (before <= 0) return null;
  return Math.round(((after - before) / before) * 100);
}

export function describeSizeChange(before: number, after: number): string {
  const change = percentChange(before, after);
  if (change === null) return 'Input was empty';
  if (change === 0) return 'Same size as input';
  if (change < 0) return `${Math.abs(change)}% smaller than input`;
  return `${change}% larger than input`;
}
