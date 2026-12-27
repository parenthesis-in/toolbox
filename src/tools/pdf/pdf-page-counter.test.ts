import { describe, expect, it } from 'vitest';
import {
  ENCRYPTED_COUNT_MESSAGE,
  MAX_COUNT_FILES,
  UNREADABLE_COUNT_MESSAGE,
  fileKey,
  formatPagesLabel,
  looksLikePdf,
  pageCountErrorMessage,
  sumCounts,
} from './pdf-page-counter';

describe('fileKey', () => {
  it('combines name and size so identical picks share a key', () => {
    expect(fileKey({ name: 'report.pdf', size: 1024 })).toBe('report.pdf:1024');
    expect(fileKey({ name: 'report.pdf', size: 1024 })).toBe(fileKey({ name: 'report.pdf', size: 1024 }));
  });

  it('distinguishes files that differ by name or by size', () => {
    expect(fileKey({ name: 'report.pdf', size: 1024 })).not.toBe(fileKey({ name: 'report.pdf', size: 1025 }));
    expect(fileKey({ name: 'report.pdf', size: 1024 })).not.toBe(fileKey({ name: 'Report.pdf', size: 1024 }));
    expect(fileKey({ name: 'a.pdf', size: 0 })).not.toBe(fileKey({ name: 'b.pdf', size: 0 }));
  });
});

describe('sumCounts', () => {
  it('returns zeros for an empty list', () => {
    expect(sumCounts([])).toEqual({
      totalPages: 0,
      counted: 0,
      failed: 0,
      pending: 0,
      totalSize: 0,
      fileCount: 0,
    });
  });

  it('adds pages, separates counted, failed and pending rows, and totals every size', () => {
    const summary = sumCounts([
      { pages: 3, size: 1000, error: null },
      { pages: null, size: 2000, error: 'Could not read: damaged.' },
      { pages: 5, size: 500 },
      { pages: null, size: 700, error: null },
      { pages: 12, size: 4000, error: '' },
    ]);
    expect(summary).toEqual({
      totalPages: 20,
      counted: 3,
      failed: 1,
      pending: 1,
      totalSize: 8200,
      fileCount: 5,
    });
  });

  it('counts a zero-page document as counted without adding pages', () => {
    const summary = sumCounts([{ pages: 0, size: 100 }]);
    expect(summary.counted).toBe(1);
    expect(summary.totalPages).toBe(0);
    expect(summary.failed).toBe(0);
  });

  it('reports every unreadable file as failed', () => {
    const summary = sumCounts([
      { pages: null, size: 10, error: UNREADABLE_COUNT_MESSAGE },
      { pages: null, size: 20, error: ENCRYPTED_COUNT_MESSAGE },
    ]);
    expect(summary.counted).toBe(0);
    expect(summary.failed).toBe(2);
    expect(summary.pending).toBe(0);
    expect(summary.totalPages).toBe(0);
    expect(summary.totalSize).toBe(30);
  });

  it('treats non-finite pages as pending and ignores invalid sizes', () => {
    const summary = sumCounts([
      { pages: Number.NaN, size: 100, error: null },
      { pages: null, size: -50, error: null },
      { pages: null, size: Number.NaN, error: null },
    ]);
    expect(summary.counted).toBe(0);
    expect(summary.pending).toBe(3);
    expect(summary.totalSize).toBe(100);
  });

  it('truncates fractional page counts and sums positive pages only', () => {
    const summary = sumCounts([
      { pages: 4.9, size: 1 },
      { pages: -2, size: 1, error: 'bad' },
    ]);
    expect(summary.counted).toBe(1);
    expect(summary.totalPages).toBe(4);
    expect(summary.failed).toBe(1);
  });
});

describe('formatPagesLabel', () => {
  it('uses the singular for one page and the plural otherwise', () => {
    expect(formatPagesLabel(0)).toBe('0 pages');
    expect(formatPagesLabel(1)).toBe('1 page');
    expect(formatPagesLabel(2)).toBe('2 pages');
    expect(formatPagesLabel(57)).toBe('57 pages');
  });

  it('adds thousands separators for large counts', () => {
    expect(formatPagesLabel(1234)).toBe('1,234 pages');
    expect(formatPagesLabel(1000000)).toBe('1,000,000 pages');
  });

  it('truncates fractions and rejects invalid values', () => {
    expect(formatPagesLabel(1.9)).toBe('1 page');
    expect(formatPagesLabel(2.5)).toBe('2 pages');
    expect(formatPagesLabel(-1)).toBe('—');
    expect(formatPagesLabel(Number.NaN)).toBe('—');
    expect(formatPagesLabel(Number.POSITIVE_INFINITY)).toBe('—');
  });
});

describe('looksLikePdf', () => {
  it('accepts PDF MIME types regardless of case or surrounding spaces', () => {
    expect(looksLikePdf('download', 'application/pdf')).toBe(true);
    expect(looksLikePdf('download', ' Application/PDF ')).toBe(true);
  });

  it('accepts .pdf file names even when the MIME type is missing', () => {
    expect(looksLikePdf('report.pdf', '')).toBe(true);
    expect(looksLikePdf('REPORT.PDF', 'application/octet-stream')).toBe(true);
    expect(looksLikePdf('  report.pdf  ', '')).toBe(true);
  });

  it('rejects other files', () => {
    expect(looksLikePdf('report.txt', 'text/plain')).toBe(false);
    expect(looksLikePdf('report.pdf.txt', 'text/plain')).toBe(false);
    expect(looksLikePdf('report.pdfx', '')).toBe(false);
    expect(looksLikePdf('pdf', '')).toBe(false);
    expect(looksLikePdf('', '')).toBe(false);
  });
});

describe('pageCountErrorMessage', () => {
  it('recognises encrypted PDFs by error name or message', () => {
    const byName = new Error('anything');
    byName.name = 'EncryptedPDFError';
    expect(pageCountErrorMessage(byName)).toBe(ENCRYPTED_COUNT_MESSAGE);
    expect(pageCountErrorMessage(new Error('Input document is encrypted'))).toBe(ENCRYPTED_COUNT_MESSAGE);
    expect(pageCountErrorMessage(new Error('Password required'))).toBe(ENCRYPTED_COUNT_MESSAGE);
    expect(pageCountErrorMessage('Encrypted file')).toBe(ENCRYPTED_COUNT_MESSAGE);
  });

  it('falls back to the unreadable note for other failures', () => {
    expect(pageCountErrorMessage(new Error('Failed to parse PDF document'))).toBe(UNREADABLE_COUNT_MESSAGE);
    expect(pageCountErrorMessage('No PDF header found')).toBe(UNREADABLE_COUNT_MESSAGE);
    expect(pageCountErrorMessage(null)).toBe(UNREADABLE_COUNT_MESSAGE);
    expect(pageCountErrorMessage(undefined)).toBe(UNREADABLE_COUNT_MESSAGE);
  });

  it('exposes a 50-file cap', () => {
    expect(MAX_COUNT_FILES).toBe(50);
  });
});
