import { describe, expect, it } from 'vitest';
import {
  HTML_SAMPLE,
  buildHtmlBeautifyOptions,
  countHtmlTags,
  countLines,
  describeHtmlFailure,
  describeSizeChange,
  indentFromValue,
  indentSettings,
  isHtmlWrap,
  outputFilename,
  percentChange,
  utf8ByteLength,
  wrapLineLength,
} from './html-formatter';

describe('HTML option helpers', () => {
  it('maps indentation values and produces js-beautify indentation fields', () => {
    expect(indentFromValue('2')).toBe(2);
    expect(indentFromValue('4')).toBe(4);
    expect(indentFromValue('tab')).toBe('tab');
    expect(indentFromValue('other')).toBe(2);
    expect(indentSettings(2)).toEqual({ indent_size: 2, indent_char: ' ', indent_with_tabs: false });
    expect(indentSettings(4)).toEqual({ indent_size: 4, indent_char: ' ', indent_with_tabs: false });
    expect(indentSettings('tab')).toEqual({ indent_size: 1, indent_char: '\t', indent_with_tabs: true });
  });

  it('recognises wrap options and converts them to js-beautify line lengths', () => {
    expect(isHtmlWrap('off')).toBe(true);
    expect(isHtmlWrap('80')).toBe(true);
    expect(isHtmlWrap('120')).toBe(true);
    expect(isHtmlWrap('100')).toBe(false);
    expect(wrapLineLength('off')).toBe(0);
    expect(wrapLineLength('80')).toBe(80);
    expect(wrapLineLength('120')).toBe(120);
  });

  it('builds the js-beautify HTML option object', () => {
    expect(buildHtmlBeautifyOptions({ indent: 2, wrap: 'off', indentInnerHtml: false })).toEqual({
      indent_size: 2,
      indent_char: ' ',
      indent_with_tabs: false,
      wrap_line_length: 0,
      indent_inner_html: false,
      preserve_newlines: true,
      max_preserve_newlines: 1,
      end_with_newline: false,
    });
    expect(buildHtmlBeautifyOptions({ indent: 'tab', wrap: '120', indentInnerHtml: true })).toEqual({
      indent_size: 1,
      indent_char: '\t',
      indent_with_tabs: true,
      wrap_line_length: 120,
      indent_inner_html: true,
      preserve_newlines: true,
      max_preserve_newlines: 1,
      end_with_newline: false,
    });
  });

  it('names the downloaded file', () => {
    expect(outputFilename()).toBe('formatted.html');
  });
});

describe('HTML sample and statistics', () => {
  it('ships a complete document to format', () => {
    expect(HTML_SAMPLE.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(HTML_SAMPLE).toContain('<pre><code>');
    expect(HTML_SAMPLE).toContain('&lt;div&gt;');
  });

  it('counts opening tags while skipping comments, script bodies and preformatted text', () => {
    const html =
      '<div><!-- <span> --><p class="a">Hi</p><br><script>const x = "<b>";</script><pre><code>&lt;em&gt;</code></pre></div>';
    expect(countHtmlTags(html)).toBe(5);
    expect(countHtmlTags('<!DOCTYPE html><html><body><h1>Title</h1></body></html>')).toBe(3);
    expect(countHtmlTags('plain text')).toBe(0);
  });

  it('counts lines, bytes and size difference', () => {
    expect(countLines('')).toBe(0);
    expect(countLines('<p>a</p>')).toBe(1);
    expect(countLines('<div>\n  <p>a</p>\n</div>\n')).toBe(3);
    expect(utf8ByteLength('café')).toBe(5);
    expect(percentChange(80, 100)).toBe(25);
    expect(percentChange(0, 5)).toBeNull();
    expect(describeSizeChange(100, 80)).toBe('20% smaller than input');
    expect(describeSizeChange(100, 100)).toBe('Same size as input');
    expect(describeSizeChange(100, 110)).toBe('10% larger than input');
  });

  it('summarises js-beautify failures in plain language', () => {
    expect(describeHtmlFailure(new Error('Unexpected token'))).toBe('The HTML could not be formatted: Unexpected token');
    expect(describeHtmlFailure('')).toContain('unclosed comment');
    expect(describeHtmlFailure('y'.repeat(400)).endsWith('…')).toBe(true);
  });
});
