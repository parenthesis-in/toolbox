/**
 * Pure JSON → CSV conversion for the JSON to CSV Converter tool.
 *
 * PapaParse (already installed) handles RFC 4180 quoting, so commas, quotes and
 * line breaks inside values survive the round trip. The module is imported only
 * by its own tool chunk, keeping the library out of every other page.
 */

import Papa from 'papaparse';

export type CsvDelimiterOption = ',' | ';' | '\t';

export const JSON_TO_CSV_DELIMITERS: ReadonlyArray<{ value: CsvDelimiterOption; label: string }> = [
  { value: ',', label: 'Comma' },
  { value: ';', label: 'Semicolon' },
  { value: '\t', label: 'Tab' },
];

export interface JsonToCsvOptions {
  /** Field separator. Default: comma. */
  delimiter?: CsvDelimiterOption;
  /** Flatten nested objects into dot-notation columns. Default: true. */
  flatten?: boolean;
  /** Emit a header row with column names. Default: true. */
  includeHeader?: boolean;
}

export interface JsonToCsvSuccess {
  ok: true;
  csv: string;
  /** Column names in first-seen order (the union of keys across all rows). */
  columns: string[];
  /** Number of data rows, excluding the header. */
  rows: number;
}

export interface JsonToCsvFailure {
  ok: false;
  error: string;
}

export type JsonToCsvResult = JsonToCsvSuccess | JsonToCsvFailure;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Serialize a leaf value for a CSV cell. Null/undefined become empty cells. */
function cellToString(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return JSON.stringify(value);
  return JSON.stringify(value) ?? '';
}

function describeKind(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'an array';
  return `a ${typeof value}`;
}

/**
 * Flatten one record into path → string cells. Returns the colliding column
 * name when two different keys resolve to the same dotted path.
 */
function flattenIntoCells(
  record: Record<string, unknown>,
  prefix: string,
  target: Map<string, string>,
): string | null {
  for (const [key, value] of Object.entries(record)) {
    const path = prefix ? `${prefix}.${key}` : key;
    const hasChildren = isPlainObject(value) && Object.keys(value).length > 0;
    if (hasChildren) {
      const collision = flattenIntoCells(value as Record<string, unknown>, path, target);
      if (collision !== null) return collision;
      continue;
    }
    if (target.has(path)) return path;
    // An empty object has no leaf to recurse into; keep it visible as {}.
    target.set(path, isPlainObject(value) ? '{}' : cellToString(value));
  }
  return null;
}

/**
 * Convert JSON text into CSV.
 *
 * - Accepts an array of objects, or a single object treated as one row.
 * - Columns are the union of all keys across rows, in first-seen order; missing
 *   values become empty cells.
 * - With flatten enabled, nested objects become dotted columns (`user.name`);
 *   arrays are written as compact JSON so their structure is preserved.
 *   If flattening makes two keys collide (`{"a.b": 1, "a": {"b": 2}}`) the
 *   conversion stops with an error instead of silently dropping a value.
 * - Cell values are written verbatim. Formula-looking strings such as `=SUM(A1)`
 *   are not altered, so treat CSV made from untrusted JSON with care.
 */
export function jsonToCsv(input: string, options: JsonToCsvOptions = {}): JsonToCsvResult {
  const delimiter = options.delimiter ?? ',';
  const flatten = options.flatten ?? true;
  const includeHeader = options.includeHeader ?? true;

  if (!input.trim()) return { ok: false, error: 'Paste a JSON array or object to convert.' };

  let parsed: unknown;
  try {
    parsed = JSON.parse(input);
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'syntax error';
    return { ok: false, error: `Invalid JSON: ${detail}` };
  }

  let records: unknown[];
  if (Array.isArray(parsed)) {
    records = parsed;
  } else if (isPlainObject(parsed)) {
    records = [parsed];
  } else {
    return {
      ok: false,
      error: `Top-level JSON must be an array of objects or a single object. Found ${describeKind(parsed)}.`,
    };
  }

  if (records.length === 0) {
    return { ok: false, error: 'The JSON array is empty. Add at least one object to convert to CSV.' };
  }

  const columns: string[] = [];
  const seenColumns = new Set<string>();
  const rowCells: Array<Map<string, string>> = [];

  for (let index = 0; index < records.length; index += 1) {
    const record = records[index];
    if (!isPlainObject(record)) {
      return {
        ok: false,
        error: `Row ${index + 1} is ${describeKind(record)}, not an object. Every row must be a JSON object to become a CSV record.`,
      };
    }

    const cells = new Map<string, string>();
    if (flatten) {
      const collision = flattenIntoCells(record, '', cells);
      if (collision !== null) {
        return {
          ok: false,
          error: `Row ${index + 1}: flattening produced two values for the column “${collision}”. Rename the conflicting keys or turn off flattening.`,
        };
      }
    } else {
      for (const [key, value] of Object.entries(record)) {
        cells.set(
          key,
          isPlainObject(value) || Array.isArray(value) ? (JSON.stringify(value) ?? '') : cellToString(value),
        );
      }
    }

    for (const key of cells.keys()) {
      if (!seenColumns.has(key)) {
        seenColumns.add(key);
        columns.push(key);
      }
    }
    rowCells.push(cells);
  }

  if (columns.length === 0) {
    return { ok: false, error: 'No columns found — the JSON objects are empty.' };
  }

  const data = rowCells.map((cells) => columns.map((column) => cells.get(column) ?? ''));
  const csv = Papa.unparse(
    { fields: columns, data },
    { delimiter, header: includeHeader, newline: '\n' },
  );

  return { ok: true, csv, columns, rows: rowCells.length };
}
