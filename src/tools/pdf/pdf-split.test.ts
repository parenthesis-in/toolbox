import { describe, expect, it } from 'vitest';
import {
  MAX_SPLIT_OUTPUTS,
  chunkRanges,
  parsePageRanges,
  rangeLabel,
  singlePageRanges,
  splitOutputName,
} from './pdf-split';

describe('parsePageRanges', () => {
  it('parses comma-separated ranges and single pages', () => {
    expect(parsePageRanges('1-3, 4-6, 8', 10)).toEqual({
      ranges: [
        { start: 1, end: 3 },
        { start: 4, end: 6 },
        { start: 8, end: 8 },
      ],
    });
  });

  it('accepts a single page, a single range and an open-ended range', () => {
    expect(parsePageRanges('7', 10)).toEqual({ ranges: [{ start: 7, end: 7 }] });
    expect(parsePageRanges('2-4', 10)).toEqual({ ranges: [{ start: 2, end: 4 }] });
    expect(parsePageRanges('5-', 10)).toEqual({ ranges: [{ start: 5, end: 10 }] });
    expect(parsePageRanges('1-', 1)).toEqual({ ranges: [{ start: 1, end: 1 }] });
    expect(parsePageRanges('10-', 10)).toEqual({ ranges: [{ start: 10, end: 10 }] });
  });

  it('tolerates spaces, trailing commas, semicolons and typographic dashes', () => {
    expect(parsePageRanges('  1 - 3 , 5 - , 8 , ', 9)).toEqual({
      ranges: [
        { start: 1, end: 3 },
        { start: 5, end: 9 },
        { start: 8, end: 8 },
      ],
    });
    expect(parsePageRanges('1–3; 4—6', 8)).toEqual({
      ranges: [
        { start: 1, end: 3 },
        { start: 4, end: 6 },
      ],
    });
    expect(parsePageRanges('1-2 4 6-7', 8)).toEqual({
      ranges: [
        { start: 1, end: 2 },
        { start: 4, end: 4 },
        { start: 6, end: 7 },
      ],
    });
  });

  it('keeps the written order and allows overlapping or repeated ranges', () => {
    expect(parsePageRanges('8, 1-3, 3-4, 1-3', 8)).toEqual({
      ranges: [
        { start: 8, end: 8 },
        { start: 1, end: 3 },
        { start: 3, end: 4 },
        { start: 1, end: 3 },
      ],
    });
  });

  it('rejects empty input and separators without pages', () => {
    for (const raw of ['', '   ', ',', ' , ; ', ' - ']) {
      const result = parsePageRanges(raw, 5);
      expect('error' in result).toBe(true);
    }
  });

  it('rejects malformed tokens', () => {
    for (const raw of ['abc', '1-3-5', '1..3', '1.5', '2-3.5', 'page 2', '1-2a', '--2', '1--2', '+3', '1e2', '-']) {
      const result = parsePageRanges(raw, 10);
      expect('error' in result && result.error.length > 0).toBe(true);
    }
  });

  it('rejects zero, negative and reversed ranges', () => {
    for (const raw of ['0', '0-3', '0-']) {
      const result = parsePageRanges(raw, 10);
      expect('error' in result && /start at 1/.test(result.error)).toBe(true);
    }
    const negative = parsePageRanges('-2', 10);
    expect('error' in negative && /negative/.test(negative.error)).toBe(true);
    const reversed = parsePageRanges('5-2', 10);
    expect('error' in reversed && /ends before it starts/.test(reversed.error)).toBe(true);
  });

  it('rejects pages past the end of the document and mentions the page count', () => {
    for (const raw of ['6', '1-6', '6-', '6-8', '1-3, 12', '2-3, 7-9']) {
      const result = parsePageRanges(raw, 5);
      expect('error' in result).toBe(true);
      if ('error' in result) expect(result.error).toContain('5 pages');
    }
    const single = parsePageRanges('2', 1);
    expect('error' in single && /1 page total/.test(single.error)).toBe(true);
  });

  it('rejects unsafe integers', () => {
    const result = parsePageRanges('99999999999999999999', 10);
    expect('error' in result).toBe(true);
  });

  it('fails cleanly when the document has no pages', () => {
    for (const count of [0, -1, 2.5, Number.NaN]) {
      const result = parsePageRanges('1', count);
      expect('error' in result && /no pages/.test(result.error)).toBe(true);
    }
  });

  it('reports the first problem in the list', () => {
    const result = parsePageRanges('1-3, 9, 0', 5);
    expect('error' in result && result.error).toContain('Page 9');
  });
});

describe('chunkRanges', () => {
  it('splits pages into consecutive chunks of N pages', () => {
    expect(chunkRanges(10, 3)).toEqual([
      { start: 1, end: 3 },
      { start: 4, end: 6 },
      { start: 7, end: 9 },
      { start: 10, end: 10 },
    ]);
    expect(chunkRanges(9, 3)).toEqual([
      { start: 1, end: 3 },
      { start: 4, end: 6 },
      { start: 7, end: 9 },
    ]);
    expect(chunkRanges(7, 2)).toEqual([
      { start: 1, end: 2 },
      { start: 3, end: 4 },
      { start: 5, end: 6 },
      { start: 7, end: 7 },
    ]);
  });

  it('returns one chunk when N is at least the page count', () => {
    expect(chunkRanges(4, 4)).toEqual([{ start: 1, end: 4 }]);
    expect(chunkRanges(4, 50)).toEqual([{ start: 1, end: 4 }]);
    expect(chunkRanges(1, 5)).toEqual([{ start: 1, end: 1 }]);
  });

  it('handles N = 1 and floors fractional N', () => {
    expect(chunkRanges(3, 1)).toEqual([
      { start: 1, end: 1 },
      { start: 2, end: 2 },
      { start: 3, end: 3 },
    ]);
    expect(chunkRanges(5, 2.9)).toEqual([
      { start: 1, end: 2 },
      { start: 3, end: 4 },
      { start: 5, end: 5 },
    ]);
  });

  it('returns an empty array for invalid page counts or chunk sizes', () => {
    expect(chunkRanges(0, 2)).toEqual([]);
    expect(chunkRanges(-3, 2)).toEqual([]);
    expect(chunkRanges(5, 0)).toEqual([]);
    expect(chunkRanges(5, -1)).toEqual([]);
    expect(chunkRanges(5, Number.NaN)).toEqual([]);
    expect(chunkRanges(5, 0.5)).toEqual([]);
    expect(chunkRanges(Number.NaN, 2)).toEqual([]);
    expect(chunkRanges(5, Number.POSITIVE_INFINITY)).toEqual([]);
  });

  it('never exceeds the output cap for documents within the limit', () => {
    const ranges = chunkRanges(MAX_SPLIT_OUTPUTS, 1);
    expect(ranges).toHaveLength(MAX_SPLIT_OUTPUTS);
    expect(ranges.length * 1).toBeLessThanOrEqual(MAX_SPLIT_OUTPUTS);
  });
});

describe('singlePageRanges', () => {
  it('returns one range per page', () => {
    expect(singlePageRanges(3)).toEqual([
      { start: 1, end: 1 },
      { start: 2, end: 2 },
      { start: 3, end: 3 },
    ]);
    expect(singlePageRanges(1)).toEqual([{ start: 1, end: 1 }]);
  });

  it('returns an empty array when there are no pages', () => {
    expect(singlePageRanges(0)).toEqual([]);
    expect(singlePageRanges(-2)).toEqual([]);
    expect(singlePageRanges(2.5)).toEqual([
      { start: 1, end: 1 },
      { start: 2, end: 2 },
    ]);
  });
});

describe('rangeLabel', () => {
  it('uses a hyphen for spans and a bare number for single pages', () => {
    expect(rangeLabel(1, 3)).toBe('1-3');
    expect(rangeLabel(4, 6)).toBe('4-6');
    expect(rangeLabel(7, 7)).toBe('7');
    expect(rangeLabel(12, 12)).toBe('12');
  });
});

describe('splitOutputName', () => {
  it('builds names from the base name, ordinal and range', () => {
    expect(splitOutputName('report.pdf', 1, { start: 1, end: 3 })).toBe('report-1-pages-1-3.pdf');
    expect(splitOutputName('report.pdf', 2, { start: 4, end: 6 })).toBe('report-2-pages-4-6.pdf');
    expect(splitOutputName('report.pdf', 3, { start: 8, end: 8 })).toBe('report-3-page-8.pdf');
  });

  it('strips the extension case-insensitively and keeps dots inside the name', () => {
    expect(splitOutputName('Annual.Report.2026.PDF', 1, { start: 1, end: 2 })).toBe('Annual.Report.2026-1-pages-1-2.pdf');
    expect(splitOutputName('notes', 4, { start: 7, end: 7 })).toBe('notes-4-page-7.pdf');
    expect(splitOutputName('  spaced name.pdf ', 1, { start: 1, end: 1 })).toBe('spaced name-1-page-1.pdf');
  });

  it('replaces unsafe filename characters and trims leading/trailing dots', () => {
    expect(splitOutputName('q1/q2: final?.pdf', 1, { start: 1, end: 1 })).toBe('q1-q2- final-1-page-1.pdf');
    expect(splitOutputName('...pdf', 1, { start: 1, end: 1 })).toBe('document-1-page-1.pdf');
    expect(splitOutputName('..hidden.pdf', 1, { start: 2, end: 2 })).toBe('hidden-1-page-2.pdf');
  });

  it('falls back to "document" for empty or extension-only names', () => {
    expect(splitOutputName('', 1, { start: 1, end: 1 })).toBe('document-1-page-1.pdf');
    expect(splitOutputName('   ', 1, { start: 1, end: 1 })).toBe('document-1-page-1.pdf');
    expect(splitOutputName('.pdf', 1, { start: 1, end: 1 })).toBe('document-1-page-1.pdf');
  });

  it('normalises odd ordinals to at least 1', () => {
    expect(splitOutputName('doc.pdf', 0, { start: 1, end: 1 })).toBe('doc-1-page-1.pdf');
    expect(splitOutputName('doc.pdf', -5, { start: 1, end: 1 })).toBe('doc-1-page-1.pdf');
    expect(splitOutputName('doc.pdf', Number.NaN, { start: 1, end: 1 })).toBe('doc-1-page-1.pdf');
    expect(splitOutputName('doc.pdf', 2.8, { start: 1, end: 1 })).toBe('doc-2-page-1.pdf');
  });

  it('caps very long base names at 80 characters', () => {
    const name = `${'a'.repeat(120)}.pdf`;
    const output = splitOutputName(name, 1, { start: 1, end: 2 });
    expect(output).toBe(`${'a'.repeat(80)}-1-pages-1-2.pdf`);
  });
});
