import { describe, expect, it } from 'vitest';
import {
  capPreviewHtml,
  countWordsLite,
  DEFAULT_DOCUMENT_TITLE,
  defaultFilenameFor,
  escapeHtmlText,
  extensionFor,
  mimeFor,
  PREVIEW_HTML_LIMIT,
  wrapHtmlDocument,
} from './markdown-to-html';

describe('escapeHtmlText', () => {
  it('escapes the five HTML-sensitive characters', () => {
    expect(escapeHtmlText(`<a href="x">Tom & Jerry's</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;',
    );
  });

  it('leaves ordinary text and non-ASCII characters untouched', () => {
    expect(escapeHtmlText('Café — 日本語 ✓')).toBe('Café — 日本語 ✓');
    expect(escapeHtmlText('')).toBe('');
  });
});

describe('wrapHtmlDocument', () => {
  it('wraps sanitized body HTML in a complete HTML5 document', () => {
    const html = wrapHtmlDocument('Release notes', '<h1>Release notes</h1>\n<p>Hello <strong>world</strong></p>');
    expect(html).toBe(
      [
        '<!doctype html>',
        '<html lang="en">',
        '<head>',
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        '<title>Release notes</title>',
        '</head>',
        '<body>',
        '<main>',
        '<h1>Release notes</h1>',
        '<p>Hello <strong>world</strong></p>',
        '</main>',
        '</body>',
        '</html>',
        '',
      ].join('\n'),
    );
  });

  it('escapes HTML in the title and collapses whitespace', () => {
    const html = wrapHtmlDocument('  Tom & Jerry <script>  ', '<p>Body</p>');
    expect(html).toContain('<title>Tom &amp; Jerry &lt;script&gt;</title>');
    expect(html).not.toContain('<script>');
  });

  it('falls back to a default title when the heading is blank', () => {
    expect(wrapHtmlDocument('', '<p>x</p>')).toContain(`<title>${DEFAULT_DOCUMENT_TITLE}</title>`);
    expect(wrapHtmlDocument('   \n\t ', '<p>x</p>')).toContain(`<title>${DEFAULT_DOCUMENT_TITLE}</title>`);
  });

  it('trims surrounding whitespace from the body and handles an empty body', () => {
    expect(wrapHtmlDocument('T', '\n  <p>Body</p>\n')).toContain('<main>\n<p>Body</p>\n</main>');
    expect(wrapHtmlDocument('T', '   ')).toContain('<main>\n\n</main>');
  });
});

describe('extensionFor, defaultFilenameFor and mimeFor', () => {
  it('maps each conversion direction to its output format', () => {
    expect(extensionFor('md-to-html')).toBe('html');
    expect(extensionFor('html-to-md')).toBe('md');
    expect(defaultFilenameFor('md-to-html')).toBe('converted.html');
    expect(defaultFilenameFor('html-to-md')).toBe('converted.md');
    expect(mimeFor('md-to-html')).toBe('text/html;charset=utf-8');
    expect(mimeFor('html-to-md')).toBe('text/markdown;charset=utf-8');
  });
});

describe('capPreviewHtml', () => {
  it('returns HTML unchanged when it already fits', () => {
    const html = '<h1>Title</h1><p>Short.</p>';
    expect(capPreviewHtml(html, 100)).toEqual({ html, truncated: false });
    expect(capPreviewHtml(html, html.length)).toEqual({ html, truncated: false });
    expect(capPreviewHtml('', 10)).toEqual({ html: '', truncated: false });
  });

  it('cuts after the last complete tag before the limit', () => {
    const html = '<p>first</p><p>second block here</p>';
    const result = capPreviewHtml(html, 20);
    expect(result.truncated).toBe(true);
    expect(result.html).toBe('<p>first</p><p>');
    expect(result.html.endsWith('>')).toBe(true);
    expect(result.html.length).toBeLessThanOrEqual(20);
    // A cut that lands between tags never includes a partial tag.
    const clean = capPreviewHtml('<p>first</p><p>second</p>', 14);
    expect(clean).toEqual({ html: '<p>first</p>', truncated: true });
  });

  it('returns an empty preview when no tag closes before the limit', () => {
    const result = capPreviewHtml('plain text with no tags at all <p>later</p>', 12);
    expect(result).toEqual({ html: '', truncated: true });
  });

  it('exposes the default preview limit', () => {
    expect(PREVIEW_HTML_LIMIT).toBe(80000);
  });
});

describe('countWordsLite', () => {
  it('counts words in Markdown while ignoring syntax and link URLs', () => {
    expect(countWordsLite('# Hello **world**')).toBe(2);
    expect(countWordsLite('Read [the guide](https://example.com/docs/start) now.')).toBe(4);
    expect(countWordsLite('- one\n- two\n- three')).toBe(3);
  });

  it('ignores HTML tags and URLs in HTML source', () => {
    expect(countWordsLite('<h1>Release notes</h1><p>Hello <strong>world</strong> — see <a href="https://example.com">docs</a></p>')).toBe(6);
    expect(countWordsLite('<p>Visit https://example.com/a/b for details</p>')).toBe(3);
  });

  it('handles empty input, contractions and hyphenated words', () => {
    expect(countWordsLite('')).toBe(0);
    expect(countWordsLite('   <br>  ')).toBe(0);
    expect(countWordsLite("It's a well-known café")).toBe(4);
  });
});
