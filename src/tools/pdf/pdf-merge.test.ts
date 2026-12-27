import { describe, expect, it } from 'vitest';
import {
  MAX_MERGE_FILES,
  canMerge,
  formatPageCount,
  isDuplicateFile,
  isPdfFile,
  moveItem,
  suggestedMergeName,
  tallyPages,
  totalSize,
} from './pdf-merge';

describe('isPdfFile', () => {
  it('accepts files whose MIME type is application/pdf', () => {
    expect(isPdfFile({ name: 'report.pdf', size: 10, type: 'application/pdf' })).toBe(true);
    expect(isPdfFile({ name: 'report', size: 10, type: 'APPLICATION/PDF' })).toBe(true);
    expect(isPdfFile({ name: 'scan.bin', size: 10, type: ' application/pdf ' })).toBe(true);
  });

  it('falls back to the .pdf extension when the browser reports no type or a generic one', () => {
    expect(isPdfFile({ name: 'Invoice.PDF', size: 10, type: '' })).toBe(true);
    expect(isPdfFile({ name: 'notes.pdf', size: 10 })).toBe(true);
    expect(isPdfFile({ name: 'notes.pdf', size: 10, type: 'application/octet-stream' })).toBe(true);
  });

  it('rejects other types, even when the name ends in .pdf', () => {
    expect(isPdfFile({ name: 'photo.jpg', size: 10, type: 'image/jpeg' })).toBe(false);
    expect(isPdfFile({ name: 'fake.pdf', size: 10, type: 'image/png' })).toBe(false);
    expect(isPdfFile({ name: 'fake.pdf', size: 10, type: 'text/plain' })).toBe(false);
    expect(isPdfFile({ name: 'notes.txt', size: 10, type: '' })).toBe(false);
    expect(isPdfFile({ name: 'pdf', size: 10, type: '' })).toBe(false);
    expect(isPdfFile({ name: '   ', size: 0, type: '' })).toBe(false);
  });
});

describe('isDuplicateFile', () => {
  const existing = [
    { name: 'Report.pdf', size: 1200, type: 'application/pdf' },
    { name: 'invoice.pdf', size: 800, type: 'application/pdf' },
  ];

  it('matches on name and size, ignoring name casing', () => {
    expect(isDuplicateFile(existing, { name: 'report.pdf', size: 1200 })).toBe(true);
    expect(isDuplicateFile(existing, { name: ' invoice.PDF ', size: 800 })).toBe(true);
  });

  it('treats a different size or different name as a new file', () => {
    expect(isDuplicateFile(existing, { name: 'Report.pdf', size: 1201 })).toBe(false);
    expect(isDuplicateFile(existing, { name: 'report-copy.pdf', size: 1200 })).toBe(false);
  });

  it('returns false for an empty list', () => {
    expect(isDuplicateFile([], { name: 'a.pdf', size: 1 })).toBe(false);
  });
});

describe('moveItem', () => {
  const items = ['a', 'b', 'c', 'd'];

  it('moves an item up and down by one position', () => {
    expect(moveItem(items, 1, 0)).toEqual(['b', 'a', 'c', 'd']);
    expect(moveItem(items, 1, 2)).toEqual(['a', 'c', 'b', 'd']);
    expect(moveItem(items, 3, 2)).toEqual(['a', 'b', 'd', 'c']);
    expect(moveItem(items, 0, 3)).toEqual(['b', 'c', 'd', 'a']);
  });

  it('never mutates the input array', () => {
    const source = ['a', 'b', 'c'];
    const moved = moveItem(source, 0, 2);
    expect(source).toEqual(['a', 'b', 'c']);
    expect(moved).not.toBe(source);
    expect(moved).toEqual(['b', 'c', 'a']);
  });

  it('returns an unchanged copy for no-op moves', () => {
    expect(moveItem(items, 0, 0)).toEqual(items);
    expect(moveItem(items, 0, -1)).toEqual(items);
    expect(moveItem(items, 3, 4)).toEqual(items);
    expect(moveItem(items, 9, 0)).toEqual(items);
    expect(moveItem(items, 0, 9)).toEqual(items);
    expect(moveItem(items, 0.5, 1)).toEqual(items);
    expect(moveItem(items, Number.NaN, 1)).toEqual(items);
    expect(moveItem([], 0, 0)).toEqual([]);
  });

  it('works with objects and single-element lists', () => {
    const files = [{ id: 1 }, { id: 2 }];
    expect(moveItem(files, 0, 1)).toEqual([{ id: 2 }, { id: 1 }]);
    expect(moveItem(files, 1, 1)).toEqual(files);
    expect(moveItem([{ id: 1 }], 0, 0)).toEqual([{ id: 1 }]);
  });
});

describe('canMerge', () => {
  const file = (size: number) => ({ size });

  it('requires at least two files', () => {
    expect(canMerge([])).toBe(false);
    expect(canMerge([file(100)])).toBe(false);
    expect(canMerge([file(100), file(200)])).toBe(true);
  });

  it('rejects empty files and lists above the 20-file ceiling', () => {
    expect(canMerge([file(100), file(0)])).toBe(false);
    expect(canMerge([file(100), file(-5)])).toBe(false);
    const twenty = Array.from({ length: MAX_MERGE_FILES }, () => file(10));
    expect(canMerge(twenty)).toBe(true);
    expect(canMerge([...twenty, file(10)])).toBe(false);
  });
});

describe('totalSize', () => {
  it('adds byte sizes and ignores invalid values', () => {
    expect(totalSize([])).toBe(0);
    expect(totalSize([{ size: 100 }, { size: 250 }])).toBe(350);
    expect(totalSize([{ size: 100 }, { size: -1 }, { size: Number.NaN }, { size: 50 }])).toBe(150);
  });
});

describe('tallyPages', () => {
  it('sums known counts and reports how many are unknown', () => {
    expect(tallyPages([3, 5, 2])).toEqual({ total: 10, unknown: 0 });
    expect(tallyPages([3, null, 2, undefined])).toEqual({ total: 5, unknown: 2 });
    expect(tallyPages([null, null])).toEqual({ total: 0, unknown: 2 });
    expect(tallyPages([])).toEqual({ total: 0, unknown: 0 });
    expect(tallyPages([0, 4])).toEqual({ total: 4, unknown: 0 });
    expect(tallyPages([Number.NaN, -2, 1])).toEqual({ total: 1, unknown: 2 });
  });
});

describe('formatPageCount', () => {
  it('formats known counts and marks unknowns with a question mark', () => {
    expect(formatPageCount(1)).toBe('1 page');
    expect(formatPageCount(2)).toBe('2 pages');
    expect(formatPageCount(12)).toBe('12 pages');
    expect(formatPageCount(0)).toBe('0 pages');
    expect(formatPageCount(null)).toBe('?');
    expect(formatPageCount(undefined)).toBe('?');
    expect(formatPageCount(Number.NaN)).toBe('?');
    expect(formatPageCount(-3)).toBe('?');
  });
});

describe('suggestedMergeName', () => {
  it('defaults to merged.pdf', () => {
    expect(suggestedMergeName()).toBe('merged.pdf');
    expect(suggestedMergeName(0)).toBe('merged.pdf');
    expect(suggestedMergeName(1)).toBe('merged.pdf');
    expect(suggestedMergeName(-4)).toBe('merged.pdf');
    expect(suggestedMergeName(Number.NaN)).toBe('merged.pdf');
  });

  it('appends an ordinal when one is requested', () => {
    expect(suggestedMergeName(2)).toBe('merged-2.pdf');
    expect(suggestedMergeName(3.9)).toBe('merged-3.pdf');
    expect(suggestedMergeName(12)).toBe('merged-12.pdf');
  });
});
