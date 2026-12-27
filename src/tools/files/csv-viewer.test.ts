import { describe, expect, it } from 'vitest';
import {
  csvDelimiterLabel,
  CSV_VIEWER_DELIMITERS,
  formatCsvCell,
  formatCsvIssue,
  formatCsvIssues,
  limitRows,
  MAX_RENDERED_ROWS,
  summarizeCsv,
} from './csv-viewer';

describe('limitRows', () => {
  const rows = Array.from({ length: 10 }, (_, index) => [`row-${index + 1}`]);

  it('returns every row when the list fits within the cap', () => {
    const result = limitRows(rows.slice(0, 4), 500);
    expect(result.rows).toHaveLength(4);
    expect(result.total).toBe(4);
    expect(result.truncated).toBe(false);
  });

  it('returns a copy rather than the original array', () => {
    const result = limitRows(rows, 500);
    expect(result.rows).not.toBe(rows);
    expect(result.rows).toEqual(rows);
  });

  it('truncates to the cap and reports the full total', () => {
    const result = limitRows(rows, 3);
    expect(result.rows).toEqual([['row-1'], ['row-2'], ['row-3']]);
    expect(result.total).toBe(10);
    expect(result.truncated).toBe(true);
  });

  it('treats a cap equal to the row count as not truncated', () => {
    const result = limitRows(rows, 10);
    expect(result.rows).toHaveLength(10);
    expect(result.truncated).toBe(false);
  });

  it('handles zero, negative and non-finite caps without throwing', () => {
    expect(limitRows(rows, 0)).toEqual({ rows: [], total: 10, truncated: true });
    expect(limitRows(rows, -5)).toEqual({ rows: [], total: 10, truncated: true });
    expect(limitRows(rows, Number.NaN)).toEqual({ rows: [], total: 10, truncated: true });
    expect(limitRows([], 500)).toEqual({ rows: [], total: 0, truncated: false });
    expect(limitRows([], 0)).toEqual({ rows: [], total: 0, truncated: false });
  });

  it('exposes a 500-row default cap', () => {
    expect(MAX_RENDERED_ROWS).toBe(500);
  });
});

describe('formatCsvCell', () => {
  it('keeps strings exactly as written, including newlines and quotes', () => {
    expect(formatCsvCell('plain')).toBe('plain');
    expect(formatCsvCell('line one\nline two')).toBe('line one\nline two');
    expect(formatCsvCell('Said "hello"')).toBe('Said "hello"');
    expect(formatCsvCell('  padded  ')).toBe('  padded  ');
  });

  it('renders blank values as an empty string', () => {
    expect(formatCsvCell('')).toBe('');
    expect(formatCsvCell(null)).toBe('');
    expect(formatCsvCell(undefined)).toBe('');
  });

  it('stringifies numbers, booleans and bigints', () => {
    expect(formatCsvCell(42)).toBe('42');
    expect(formatCsvCell(0)).toBe('0');
    expect(formatCsvCell(-1.5)).toBe('-1.5');
    expect(formatCsvCell(true)).toBe('true');
    expect(formatCsvCell(false)).toBe('false');
    expect(formatCsvCell(BigInt('9007199254740993'))).toBe('9007199254740993');
  });

  it('formats dates and falls back to JSON for objects and arrays', () => {
    expect(formatCsvCell(new Date('2026-12-27T10:30:00.000Z'))).toBe('2026-12-27T10:30:00.000Z');
    expect(formatCsvCell(new Date('not a date'))).toBe('');
    expect(formatCsvCell(['a', 'b'])).toBe('["a","b"]');
    expect(formatCsvCell({ a: 1 })).toBe('{"a":1}');
  });

  it('copes with circular objects', () => {
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    expect(formatCsvCell(circular)).toBe('[object Object]');
  });
});

describe('summarizeCsv', () => {
  it('counts rows, widest-row columns, empty cells and uneven rows', () => {
    const summary = summarizeCsv([
      ['name', 'role', 'city'],
      ['Ada', 'Analyst', 'London'],
      ['Grace', '', 'Arlington', 'extra'],
      ['  ', 'Admiral'],
    ]);
    expect(summary).toEqual({ rows: 4, columns: 4, emptyCells: 2, unevenRows: 3 });
  });

  it('returns zeroes for an empty table or rows without cells', () => {
    expect(summarizeCsv([])).toEqual({ rows: 0, columns: 0, emptyCells: 0, unevenRows: 0 });
    expect(summarizeCsv([[], []])).toEqual({ rows: 2, columns: 0, emptyCells: 0, unevenRows: 0 });
  });

  it('uses the widest row as the column count even when the header is shorter', () => {
    expect(summarizeCsv([['a', 'b'], ['1', '2', '3']])).toEqual({
      rows: 2,
      columns: 3,
      emptyCells: 0,
      unevenRows: 1,
    });
  });
});

describe('csvDelimiterLabel', () => {
  it('names common delimiters and quotes unknown ones', () => {
    expect(csvDelimiterLabel(',')).toBe('Comma');
    expect(csvDelimiterLabel(';')).toBe('Semicolon');
    expect(csvDelimiterLabel('\t')).toBe('Tab');
    expect(csvDelimiterLabel('|')).toBe('Pipe');
    expect(csvDelimiterLabel(' ')).toBe('Space');
    expect(csvDelimiterLabel('')).toBe('Auto');
    expect(csvDelimiterLabel(':')).toBe('“:”');
  });

  it('offers the four viewer options in order', () => {
    expect(CSV_VIEWER_DELIMITERS.map((option) => option.value)).toEqual(['auto', ',', ';', '\t']);
  });
});

describe('formatCsvIssue / formatCsvIssues', () => {
  it('adds a 1-based row number and closing punctuation', () => {
    expect(formatCsvIssue({ code: 'MissingQuotes', message: 'Quoted field unterminated', row: 2 })).toBe(
      'Row 3: Quoted field unterminated.',
    );
    expect(formatCsvIssue({ message: 'Too many fields', row: 0 })).toBe('Row 1: Too many fields.');
    expect(formatCsvIssue({ message: 'Already punctuated!', row: 4 })).toBe('Row 5: Already punctuated!');
  });

  it('omits the row prefix when the parser gives no row and uses a fallback message', () => {
    expect(formatCsvIssue({ message: 'weird quoting' })).toBe('Weird quoting.');
    expect(formatCsvIssue({})).toBe('Malformed CSV row.');
  });

  it('drops the benign UndetectableDelimiter notice', () => {
    expect(
      formatCsvIssue({
        code: 'UndetectableDelimiter',
        message: "Unable to auto-detect delimiting character; defaulted to ','",
      }),
    ).toBeNull();
  });

  it('formats only reportable issues from a mixed list', () => {
    const issues = [
      { code: 'UndetectableDelimiter', message: 'Unable to auto-detect delimiting character', row: 0 },
      { code: 'MissingQuotes', message: 'Quoted field unterminated', row: 1 },
      { code: 'FieldMismatch', message: 'Too few fields: expected 3 fields but parsed 2', row: 4 },
    ];
    expect(formatCsvIssues(issues)).toEqual([
      'Row 2: Quoted field unterminated.',
      'Row 5: Too few fields: expected 3 fields but parsed 2.',
    ]);
    expect(formatCsvIssues([])).toEqual([]);
  });
});
