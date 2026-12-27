import { describe, expect, it } from 'vitest';
import {
  CORRUPT_PDF_MESSAGE,
  EMPTY_SELECTION_MESSAGE,
  ENCRYPTED_PDF_MESSAGE,
  NO_PAGES_MESSAGE,
  extractedName,
  parsePageSelection,
  pdfErrorMessage,
  summarisePages,
} from './pdf-page-extractor';

function pagesOf(input: string, pageCount: number): number[] {
  const result = parsePageSelection(input, pageCount);
  if ('error' in result) throw new Error(`Expected pages, got error: ${result.error}`);
  return result.pages;
}

function errorOf(input: string, pageCount: number): string {
  const result = parsePageSelection(input, pageCount);
  if (!('error' in result)) throw new Error(`Expected an error, got pages: ${result.pages.join(', ')}`);
  return result.error;
}

describe('parsePageSelection — valid input', () => {
  it('parses single pages and closed ranges in typed order', () => {
    expect(pagesOf('1-3, 5, 8', 10)).toEqual([1, 2, 3, 5, 8]);
    expect(pagesOf('7', 10)).toEqual([7]);
    expect(pagesOf('10', 10)).toEqual([10]);
    expect(pagesOf('1-10', 10)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('preserves the order the user typed instead of sorting', () => {
    expect(pagesOf('5, 1-3', 10)).toEqual([5, 1, 2, 3]);
    expect(pagesOf('9-10, 2, 4-5', 10)).toEqual([9, 10, 2, 4, 5]);
  });

  it('dedupes overlapping pages and ranges, keeping the first occurrence', () => {
    expect(pagesOf('3, 1-4, 2-3, 3', 10)).toEqual([3, 1, 2, 4]);
    expect(pagesOf('5, 5, 5', 5)).toEqual([5]);
    expect(pagesOf('2-4, 1-5', 5)).toEqual([2, 3, 4, 1, 5]);
  });

  it('expands an open-ended range through the last page', () => {
    expect(pagesOf('3-', 5)).toEqual([3, 4, 5]);
    expect(pagesOf('5-', 5)).toEqual([5]);
    expect(pagesOf('1-', 3)).toEqual([1, 2, 3]);
    expect(pagesOf('2, 4-', 5)).toEqual([2, 4, 5]);
  });

  it('tolerates spaces around separators, ranges and surrounding whitespace', () => {
    expect(pagesOf('  1 - 3 ,5 ,  8  ', 8)).toEqual([1, 2, 3, 5, 8]);
    expect(pagesOf('2;4', 5)).toEqual([2, 4]);
    expect(pagesOf('1-3,,5,', 5)).toEqual([1, 2, 3, 5]);
    expect(pagesOf('03', 5)).toEqual([3]);
  });
});

describe('parsePageSelection — errors', () => {
  it('rejects empty input', () => {
    expect(errorOf('', 5)).toBe(EMPTY_SELECTION_MESSAGE);
    expect(errorOf('   ', 5)).toBe(EMPTY_SELECTION_MESSAGE);
    expect(errorOf(' , , ', 5)).toBe(EMPTY_SELECTION_MESSAGE);
  });

  it('rejects a document with no pages', () => {
    expect(errorOf('1', 0)).toBe(NO_PAGES_MESSAGE);
    expect(errorOf('1', -3)).toBe(NO_PAGES_MESSAGE);
    expect(errorOf('1', 2.5)).toBe(NO_PAGES_MESSAGE);
  });

  it('rejects page 0 on its own or inside a range', () => {
    expect(errorOf('0', 5)).toMatch(/numbered from 1/);
    expect(errorOf('0-3', 5)).toMatch(/numbered from 1/);
    expect(errorOf('1-0', 5)).toMatch(/numbered from 1/);
    expect(errorOf('2, 0', 5)).toMatch(/numbered from 1/);
  });

  it('rejects pages beyond the document', () => {
    expect(errorOf('6', 5)).toMatch(/outside this PDF/);
    expect(errorOf('6', 5)).toMatch(/5 pages/);
    expect(errorOf('4-6', 5)).toMatch(/Page 6 is outside this PDF/);
    expect(errorOf('2-100', 5)).toMatch(/Page 100 is outside this PDF/);
    expect(errorOf('2, 6', 5)).toMatch(/Page 6/);
  });

  it('uses the singular "page" when the PDF has only one page', () => {
    expect(errorOf('2', 1)).toMatch(/1 page\./);
  });

  it('rejects backwards ranges', () => {
    expect(errorOf('5-3', 10)).toMatch(/backwards/);
    expect(errorOf('4-3', 10)).toMatch(/4–3/);
  });

  it('rejects malformed tokens', () => {
    for (const bad of ['abc', '1-2-3', '-3', '1.5', '1 2', '3–5', '1a', 'page 2', '--', '-']) {
      const message = errorOf(bad, 5);
      expect(message).toMatch(/not a page number or range/);
    }
  });

  it('truncates very long malformed tokens in the message', () => {
    const message = errorOf('x'.repeat(80), 5);
    expect(message.length).toBeLessThan(140);
    expect(message).toContain('…');
  });
});

describe('summarisePages', () => {
  it('collapses consecutive runs into en-dash ranges', () => {
    expect(summarisePages([1, 2, 3, 5])).toBe('Pages 1–3, 5');
    expect(summarisePages([1, 2, 3])).toBe('Pages 1–3');
    expect(summarisePages([1, 3, 4, 5, 8, 9])).toBe('Pages 1, 3–5, 8–9');
  });

  it('uses the singular label for one page and handles empty input', () => {
    expect(summarisePages([4])).toBe('Page 4');
    expect(summarisePages([])).toBe('No pages');
  });

  it('respects the given order and ignores duplicates', () => {
    expect(summarisePages([3, 1, 2])).toBe('Pages 3, 1–2');
    expect(summarisePages([5, 1, 2, 3, 5])).toBe('Pages 5, 1–3');
  });
});

describe('extractedName', () => {
  it('appends -extracted-pages before the .pdf extension', () => {
    expect(extractedName('report.pdf')).toBe('report-extracted-pages.pdf');
    expect(extractedName('Annual Report.PDF')).toBe('Annual Report-extracted-pages.pdf');
    expect(extractedName('draft.v2.pdf')).toBe('draft.v2-extracted-pages.pdf');
  });

  it('falls back to "document" for empty or extension-only names', () => {
    expect(extractedName('')).toBe('document-extracted-pages.pdf');
    expect(extractedName('   ')).toBe('document-extracted-pages.pdf');
    expect(extractedName('.pdf')).toBe('document-extracted-pages.pdf');
  });

  it('keeps non-.pdf names as a base instead of dropping their extension', () => {
    expect(extractedName('notes.txt')).toBe('notes.txt-extracted-pages.pdf');
    expect(extractedName('scan')).toBe('scan-extracted-pages.pdf');
  });
});

describe('pdfErrorMessage', () => {
  it('recognises encrypted PDF errors by name or message', () => {
    const byName = new Error('whatever');
    byName.name = 'EncryptedPDFError';
    expect(pdfErrorMessage(byName)).toBe(ENCRYPTED_PDF_MESSAGE);

    expect(pdfErrorMessage(new Error('Input document is encrypted'))).toBe(ENCRYPTED_PDF_MESSAGE);
    expect(pdfErrorMessage(new Error('Password required'))).toBe(ENCRYPTED_PDF_MESSAGE);
  });

  it('falls back to the corrupt-file message for anything else', () => {
    expect(pdfErrorMessage(new Error('Failed to parse PDF document'))).toBe(CORRUPT_PDF_MESSAGE);
    expect(pdfErrorMessage('No PDF header found')).toBe(CORRUPT_PDF_MESSAGE);
    expect(pdfErrorMessage(null)).toBe(CORRUPT_PDF_MESSAGE);
    expect(pdfErrorMessage(undefined)).toBe(CORRUPT_PDF_MESSAGE);
  });
});
