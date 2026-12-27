import { describe, expect, it } from 'vitest';
import {
  buildStandaloneHtml,
  countMarkdownStats,
  escapeHtml,
  extractMarkdownTitle,
} from './markdown-previewer';

const SAMPLE = [
  '# Title',
  '',
  'Hello **world** and [link](https://example.com).',
  '',
  '- one',
  '- two',
  '',
  '```js',
  'const x = 1;',
  '```',
  '',
].join('\n');

describe('countMarkdownStats', () => {
  it('counts a mixed document', () => {
    const stats = countMarkdownStats(SAMPLE);
    expect(stats).toEqual({
      words: 10,
      characters: SAMPLE.length,
      headings: 1,
      links: 1,
      codeBlocks: 1,
      listItems: 2,
      readingMinutes: 1,
    });
  });

  it('ignores Markdown syntax inside fenced code blocks', () => {
    const markdown = [
      '# Real heading',
      '',
      '```md',
      '# fake heading',
      '- not a list',
      '[not a link](https://example.com)',
      '```',
      '',
      '## Second heading',
      '',
      '1. first',
      '2. second',
      '- third',
      '',
      '~~~',
      '## another fake',
      '~~~',
    ].join('\n');
    const stats = countMarkdownStats(markdown);
    expect(stats.headings).toBe(2);
    expect(stats.codeBlocks).toBe(2);
    expect(stats.listItems).toBe(3);
    expect(stats.links).toBe(0);
  });

  it('counts inline links, images, autolinks and reference definitions', () => {
    const markdown = [
      'See [one](https://one.example) and ![alt text](https://example.com/pic.png).',
      'Bare autolink: <https://example.org>.',
      '',
      '[ref]: https://example.org "title"',
    ].join('\n');
    const stats = countMarkdownStats(markdown);
    expect(stats.links).toBe(4);
    // Link text and alt text count as words; URLs, autolinks and reference definitions do not.
    expect(stats.words).toBe(7);
  });

  it('drops bare URLs from the word count', () => {
    const stats = countMarkdownStats('Visit https://example.com/docs for details.');
    expect(stats.words).toBe(3);
  });

  it('handles headings, quotes, tables and task lists', () => {
    const markdown = [
      '### Third level ###',
      '#NotAHeading',
      '> quoted text',
      '',
      '| Name | Value |',
      '| --- | --- |',
      '| a | 1 |',
      '',
      '- [x] done',
      '- [ ] todo',
    ].join('\n');
    const stats = countMarkdownStats(markdown);
    expect(stats.headings).toBe(1);
    expect(stats.listItems).toBe(2);
    expect(stats.words).toBe(12);
  });

  it('handles an unclosed code fence', () => {
    const stats = countMarkdownStats('Before\n\n```\n# still code\n- still code\n');
    expect(stats.codeBlocks).toBe(1);
    expect(stats.headings).toBe(0);
    expect(stats.listItems).toBe(0);
    expect(stats.words).toBe(5);
  });

  it('does not treat inline triple-backtick code as a fence opener', () => {
    const stats = countMarkdownStats('Use ```code``` inline\n\n# Real heading');
    expect(stats.codeBlocks).toBe(0);
    expect(stats.headings).toBe(1);
  });

  it('counts closing fences only when they match the opener', () => {
    const markdown = ['````', '```', '# still inside', '````', '# outside'].join('\n');
    const stats = countMarkdownStats(markdown);
    expect(stats.codeBlocks).toBe(1);
    expect(stats.headings).toBe(1);
  });

  it('handles empty input and whitespace-only input', () => {
    expect(countMarkdownStats('')).toEqual({
      words: 0,
      characters: 0,
      headings: 0,
      links: 0,
      codeBlocks: 0,
      listItems: 0,
      readingMinutes: 0,
    });
    const blank = countMarkdownStats('   \n\n  ');
    expect(blank.words).toBe(0);
    expect(blank.characters).toBe(7);
    expect(blank.readingMinutes).toBe(0);
  });

  it('counts unicode words including combining marks', () => {
    expect(countMarkdownStats('नमस्ते दुनिया').words).toBe(2);
    expect(countMarkdownStats('Café déjà vu').words).toBe(3);
    expect(countMarkdownStats("It's a well-known fact").words).toBe(4);
  });

  it('treats CRLF line endings like LF', () => {
    const lf = countMarkdownStats('# Title\n\n- one\n- two');
    const crlf = countMarkdownStats('# Title\r\n\r\n- one\r\n- two');
    expect(crlf).toEqual(lf);
  });

  it('rounds reading time up to whole minutes at 200 words per minute', () => {
    expect(countMarkdownStats('word '.repeat(201)).readingMinutes).toBe(2);
    expect(countMarkdownStats('word '.repeat(200)).readingMinutes).toBe(1);
    expect(countMarkdownStats('word '.repeat(1)).readingMinutes).toBe(1);
  });
});

describe('extractMarkdownTitle', () => {
  it('uses the first heading and strips inline Markdown', () => {
    expect(extractMarkdownTitle('# My **Bold** `Title`\n\nBody')).toBe('My Bold Title');
    expect(extractMarkdownTitle('Intro paragraph\n\n## Second [Link](https://example.com) ##')).toBe('Second Link');
  });

  it('skips headings inside fenced code blocks', () => {
    const markdown = ['```', '# Not the title', '```', '', '### Real [Title](https://x.test)'].join('\n');
    expect(extractMarkdownTitle(markdown)).toBe('Real Title');
  });

  it('falls back when there is no usable heading', () => {
    expect(extractMarkdownTitle('Just a paragraph.')).toBe('Markdown Preview');
    expect(extractMarkdownTitle('')).toBe('Markdown Preview');
    expect(extractMarkdownTitle('#NotAHeading', 'Untitled')).toBe('Untitled');
    expect(extractMarkdownTitle('#   ')).toBe('Markdown Preview');
  });

  it('truncates very long headings', () => {
    const title = extractMarkdownTitle(`# ${'Long '.repeat(40)}`);
    expect(title.length).toBeLessThanOrEqual(110);
    expect(title.endsWith('…')).toBe(true);
  });
});

describe('escapeHtml', () => {
  it('escapes HTML-significant characters', () => {
    expect(escapeHtml('<script>alert("x" & \'y\')</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&quot; &amp; &#39;y&#39;)&lt;/script&gt;',
    );
  });

  it('leaves plain text untouched', () => {
    expect(escapeHtml('Hello world 123')).toBe('Hello world 123');
  });
});

describe('buildStandaloneHtml', () => {
  it('wraps sanitized HTML in a complete document', () => {
    const html = buildStandaloneHtml('My Notes', '<h1>My Notes</h1><p>Hello</p>');
    expect(html.startsWith('<!doctype html>')).toBe(true);
    expect(html).toContain('<meta charset="utf-8">');
    expect(html).toContain('<title>My Notes</title>');
    expect(html).toContain('<h1>My Notes</h1><p>Hello</p>');
    expect(html).toContain('</html>');
  });

  it('escapes the title so it cannot break out of <title> or inject markup', () => {
    const html = buildStandaloneHtml('</title><script>alert(1)</script>', '<p>Body</p>');
    expect(html).not.toContain('<script>');
    expect(html).toContain('<title>&lt;/title&gt;&lt;script&gt;alert(1)&lt;/script&gt;</title>');
    expect(html).toContain('<p>Body</p>');
  });

  it('uses a fallback title for blank input and trims the body', () => {
    const html = buildStandaloneHtml('   ', '  <p>Body</p>\n');
    expect(html).toContain('<title>Markdown Preview</title>');
    expect(html).toContain('<main>\n<p>Body</p>\n</main>');
  });
});
