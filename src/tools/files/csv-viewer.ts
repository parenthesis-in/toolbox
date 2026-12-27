/**
 * Pure helpers for the CSV Viewer tool. PapaParse runs lazily in the UI; this
 * module only contains row limiting, cell formatting, summary statistics,
 * delimiter labels and parser-issue formatting, so it stays dependency-free.
 */

export type CsvDelimiterOption = 'auto' | ',' | ';' | '\t';

export const CSV_VIEWER_DELIMITERS: ReadonlyArray<{ value: CsvDelimiterOption; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: ',', label: 'Comma' },
  { value: ';', label: 'Semicolon' },
  { value: '\t', label: 'Tab' },
];

/** Data rows rendered in the table before the view stops and shows a truncation note. */
export const MAX_RENDERED_ROWS = 500;

export interface LimitedRows<T> {
  /** At most `max` leading rows. */
  rows: T[];
  /** Number of rows passed in. */
  total: number;
  /** True when at least one row was left out. */
  truncated: boolean;
}

/** Keep at most `max` leading rows and report how many rows exist in total. */
export function limitRows<T>(rows: readonly T[], max: number): LimitedRows<T> {
  const total = rows.length;
  const cap = Number.isFinite(max) ? Math.max(0, Math.floor(max)) : 0;
  if (total <= cap) return { rows: rows.slice(), total, truncated: false };
  return { rows: rows.slice(0, cap), total, truncated: true };
}

/**
 * Turn a parsed CSV cell into display text without changing what the user wrote.
 * Nullish values become an empty string, Dates use ISO 8601, plain scalars use
 * their normal string form and unexpected objects fall back to JSON.
 */
export function formatCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') return String(value);
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : value.toISOString();
  try {
    return JSON.stringify(value) ?? '';
  } catch {
    return String(value);
  }
}

export interface CsvSummary {
  /** Number of rows analysed. */
  rows: number;
  /** Width of the widest row (0 when there are no cells). */
  columns: number;
  /** Cells that are empty or contain only whitespace. */
  emptyCells: number;
  /** Rows whose cell count differs from the widest row. */
  unevenRows: number;
}

/** Summarise parsed rows: row count, widest-row column count, blank cells and ragged rows. */
export function summarizeCsv(rows: readonly (readonly unknown[])[]): CsvSummary {
  let columns = 0;
  let emptyCells = 0;
  for (const row of rows) {
    if (row.length > columns) columns = row.length;
    for (const cell of row) {
      if (formatCsvCell(cell).trim() === '') emptyCells += 1;
    }
  }
  let unevenRows = 0;
  for (const row of rows) {
    if (row.length !== columns) unevenRows += 1;
  }
  return { rows: rows.length, columns, emptyCells, unevenRows };
}

/** Human label for a delimiter character, e.g. "\t" → "Tab". */
export function csvDelimiterLabel(delimiter: string): string {
  if (delimiter === '') return 'Auto';
  if (delimiter === ',') return 'Comma';
  if (delimiter === ';') return 'Semicolon';
  if (delimiter === '\t') return 'Tab';
  if (delimiter === '|') return 'Pipe';
  if (delimiter === ' ') return 'Space';
  return `“${delimiter}”`;
}

export interface CsvParseIssue {
  code?: string;
  message?: string;
  row?: number;
  type?: string;
}

/**
 * Format one PapaParse issue as a sentence with a 1-based physical row number.
 * `UndetectableDelimiter` is skipped: PapaParse emits it for single-column
 * input and falls back to a comma, which is harmless for a viewer.
 * Returns null when the issue should not be shown.
 */
export function formatCsvIssue(issue: CsvParseIssue): string | null {
  if (issue.code === 'UndetectableDelimiter') return null;
  const raw = (issue.message ?? '').trim() || 'Malformed CSV row';
  const capitalised = raw.charAt(0).toUpperCase() + raw.slice(1);
  const sentence = /[.!?]$/.test(capitalised) ? capitalised : `${capitalised}.`;
  const rowNumber = typeof issue.row === 'number' && Number.isFinite(issue.row) ? issue.row + 1 : null;
  return `${rowNumber !== null ? `Row ${rowNumber}: ` : ''}${sentence}`;
}

/** Format every reportable parser issue, dropping benign ones. */
export function formatCsvIssues(issues: readonly CsvParseIssue[]): string[] {
  const out: string[] = [];
  for (const issue of issues) {
    const formatted = formatCsvIssue(issue);
    if (formatted) out.push(formatted);
  }
  return out;
}
