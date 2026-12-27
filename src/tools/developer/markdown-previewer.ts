/**
 * Pure text helpers for the Markdown Previewer tool.
 *
 * Rendering itself happens lazily in the UI (marked + DOMPurify, loaded on first
 * use), so this module stays dependency-free and safe to run anywhere: it counts
 * document statistics, extracts a title and wraps sanitized HTML in a standalone
 * document for download.
 */

export interface MarkdownStats {
  /** Approximate word count of the visible text (code block contents included, syntax excluded). */
  words: number;
  /** Raw Markdown character count, including syntax. */
  characters: number;
  /** ATX headings (# through ######) outside fenced code blocks. */
  headings: number;
  /** Inline links, images, autolinks and reference-style definitions outside fenced code blocks. */
  links: number;
  /** Fenced code blocks (``` or ~~~); an unclosed fence counts as one block. */
  codeBlocks: number;
  /** Bullet, numbered and task list items outside fenced code blocks. */
  listItems: number;
  /** Estimated silent reading time at 200 words per minute (0 for empty input). */
  readingMinutes: number;
}

const FENCE_RE = /^\s{0,3}(`{3,}|~{3,})(.*)$/;
const HEADING_RE = /^\s{0,3}#{1,6}\s+\S/;
const LIST_ITEM_RE = /^\s{0,3}(?:[-*+]|\d{1,9}[.)])\s+\S/;
const REF_DEF_RE = /^\s{0,3}\[[^\]]+\]:\s+\S+/;
const INLINE_LINK_RE = /!?\[([^\]]*)\]\([^)]+\)/g;
const AUTOLINK_RE = /<(?:https?:\/\/|mailto:)[^>\s]+>/g;
const TITLE_HEADING_RE = /^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/;
const WORD_RE = /[\p{L}\p{N}\p{M}][\p{L}\p{N}\p{M}'’\-]*/gu;
const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const WORDS_PER_MINUTE = 200;

function normalizeNewlines(markdown: string): string {
  return markdown.replace(/\r\n?/g, '\n');
}

function isFenceClose(line: string, char: string, length: number): boolean {
  const match = FENCE_RE.exec(line);
  if (!match) return false;
  const marker = match[1];
  return marker[0] === char && marker.length >= length && match[2].trim() === '';
}

function countWords(source: string): number {
  const textOnly = source
    // Fence lines carry no words; keep the code inside them.
    .replace(/^ {0,3}(?:`{3,}|~{3,}).*$/gm, ' ')
    // Keep link and image alt text, drop destinations.
    .replace(INLINE_LINK_RE, '$1')
    .replace(/^\s{0,3}\[[^\]]+\]:\s+\S+.*$/gm, ' ')
    .replace(/^\s{0,3}#{1,6}\s+/gm, ' ')
    .replace(/^\s{0,3}>\s?/gm, ' ')
    .replace(/^\s{0,3}(?:[-*+]|\d{1,9}[.)])\s+/gm, ' ')
    // Bare URLs, autolinks and inline HTML tags are not prose words.
    .replace(/<[^>\n]+>/g, ' ')
    .replace(/\bhttps?:\/\/[^\s)]+/g, ' ')
    .replace(/[`*_~|]/g, ' ');
  return textOnly.match(WORD_RE)?.length ?? 0;
}

/** Count words, headings, links, code blocks and list items in a Markdown document. */
export function countMarkdownStats(markdown: string): MarkdownStats {
  const source = normalizeNewlines(markdown);
  const lines = source.split('\n');
  let headings = 0;
  let links = 0;
  let codeBlocks = 0;
  let listItems = 0;
  let inFence = false;
  let fenceChar = '';
  let fenceLength = 0;

  for (const line of lines) {
    if (inFence) {
      if (isFenceClose(line, fenceChar, fenceLength)) inFence = false;
      continue;
    }
    const fence = FENCE_RE.exec(line);
    if (fence) {
      const marker = fence[1];
      // A backtick fence's info string may not contain backticks (CommonMark).
      if (!(marker[0] === '`' && fence[2].includes('`'))) {
        inFence = true;
        fenceChar = marker[0];
        fenceLength = marker.length;
        codeBlocks += 1;
        continue;
      }
    }
    if (HEADING_RE.test(line)) headings += 1;
    if (LIST_ITEM_RE.test(line)) listItems += 1;
    if (REF_DEF_RE.test(line)) {
      links += 1;
      continue;
    }
    links += line.match(INLINE_LINK_RE)?.length ?? 0;
    links += line.replace(INLINE_LINK_RE, ' ').match(AUTOLINK_RE)?.length ?? 0;
  }

  const words = countWords(source);
  return {
    words,
    characters: source.length,
    headings,
    links,
    codeBlocks,
    listItems,
    readingMinutes: words === 0 ? 0 : Math.max(1, Math.ceil(words / WORDS_PER_MINUTE)),
  };
}

/** Escape text for safe interpolation into HTML text or attribute contexts. */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character] ?? character);
}

function stripInlineMarkdown(value: string): string {
  return value
    .replace(INLINE_LINK_RE, '$1')
    .replace(/<[^>\n]+>/g, ' ')
    .replace(/[`*_~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Title for the exported HTML document: the first ATX heading outside code
 * fences, stripped of inline Markdown, or the fallback when there is none.
 */
export function extractMarkdownTitle(markdown: string, fallback = 'Markdown Preview'): string {
  const lines = normalizeNewlines(markdown).split('\n');
  let inFence = false;
  let fenceChar = '';
  let fenceLength = 0;

  for (const line of lines) {
    if (inFence) {
      if (isFenceClose(line, fenceChar, fenceLength)) inFence = false;
      continue;
    }
    const fence = FENCE_RE.exec(line);
    if (fence) {
      const marker = fence[1];
      if (!(marker[0] === '`' && fence[2].includes('`'))) {
        inFence = true;
        fenceChar = marker[0];
        fenceLength = marker.length;
        continue;
      }
    }
    const heading = TITLE_HEADING_RE.exec(line);
    if (heading) {
      const text = stripInlineMarkdown(heading[1]);
      if (text) return text.length > 110 ? `${text.slice(0, 109)}…` : text;
    }
  }
  return fallback;
}

/**
 * Wrap already-sanitized preview HTML in a minimal, self-contained HTML document.
 * `bodyHtml` must come from DOMPurify (or another sanitizer) — this function only
 * escapes the title and adds document chrome.
 */
export function buildStandaloneHtml(title: string, bodyHtml: string): string {
  const safeTitle = escapeHtml(title.trim() || 'Markdown Preview');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="Toolbox Markdown Previewer">
<title>${safeTitle}</title>
<style>
:root { color-scheme: light dark; }
body { margin: 0; padding: 2rem 1rem; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; line-height: 1.65; color: #1e293b; background: #ffffff; }
main { max-width: 760px; margin: 0 auto; }
h1, h2, h3, h4, h5, h6 { line-height: 1.25; margin: 1.6em 0 0.6em; }
h1 { font-size: 2rem; }
h2 { font-size: 1.5rem; }
h3 { font-size: 1.25rem; }
p, ul, ol, blockquote, pre, table { margin: 0 0 1em; }
a { color: #4f46e5; }
code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 0.9em; background: #f1f5f9; padding: 0.15em 0.35em; border-radius: 4px; }
pre { background: #0f172a; color: #e2e8f0; padding: 1em; border-radius: 8px; overflow-x: auto; }
pre code { background: transparent; padding: 0; color: inherit; }
blockquote { border-left: 4px solid #cbd5e1; margin-left: 0; padding-left: 1em; color: #475569; }
table { border-collapse: collapse; width: 100%; }
th, td { border: 1px solid #cbd5e1; padding: 0.45em 0.7em; text-align: left; }
img { max-width: 100%; height: auto; }
hr { border: 0; border-top: 1px solid #cbd5e1; margin: 2em 0; }
@media (prefers-color-scheme: dark) {
  body { color: #e2e8f0; background: #0b1220; }
  code { background: #1e293b; }
  blockquote { border-color: #334155; color: #94a3b8; }
  th, td { border-color: #334155; }
  a { color: #a5b4fc; }
}
</style>
</head>
<body>
<main>
${bodyHtml.trim()}
</main>
</body>
</html>
`;
}
