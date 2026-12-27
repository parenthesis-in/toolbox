/**
 * Pure CSV → JSON conversion for the CSV to JSON Converter tool.
 *
 * PapaParse handles quoting, delimiter detection and row splitting. Dynamic
 * typing is applied here rather than through Papa's own option so that only
 * numbers and booleans are converted: dates, hex literals, leading-zero IDs and
 * integers beyond Number.MAX_SAFE_INTEGER stay exactly as written in the CSV.
 */

import Papa from 'papaparse';

export type CsvDelimiterOption = 'auto' | ',' | ';' | '\t';

export const CSV_TO_JSON_DELIMITERS: ReadonlyArray<{ value: CsvDelimiterOption; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: ',', label: 'Comma' },
  { value: ';', label: 'Semicolon' },
  { value: '\t', label: 'Tab' },
];

export interface CsvToJsonOptions {
  /** Treat the first row as column names. Default: true. */
  header?: boolean;
  /** Field separator, or "auto" to let PapaParse guess. Default: "auto". */
  delimiter?: CsvDelimiterOption;
  /** Convert numeric and boolean cells (true/false) to JSON numbers and booleans. Default: false. */
  dynamicTyping?: boolean;
}

export interface CsvToJsonSuccess {
  ok: true;
  /** Pretty-printed JSON with two-space indentation. */
  json: string;
  /** Number of parsed data rows. */
  rows: number;
  /** Number of columns (header fields, or the widest row when header is off). */
  columns: number;
  /** The delimiter that was actually used, e.g. "," or ";". */
  delimiter: string;
  /** Maps auto-renamed duplicate headers (e.g. name_1) back to their original label. */
  renamedHeaders: Record<string, string>;
}

export interface CsvToJsonFailure {
  ok: false;
  /** One-line summary suitable for an ErrorNote. */
  error: string;
  /** Every parser issue that caused the failure, already formatted with row numbers. */
  errors?: string[];
}

export type CsvToJsonResult = CsvToJsonSuccess | CsvToJsonFailure;

interface ParserIssue {
  code?: string;
  message?: string;
  row?: number;
}

/** Decimal literals only — no leading zeros, hex, binary, NaN/Infinity or thousands separators. */
const NUMERIC_LITERAL_RE = /^[+-]?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/;

/**
 * Type a single CSV cell when dynamic typing is enabled.
 *
 * - "true" / "false" (any case, surrounding spaces ignored) → boolean
 * - Plain decimal numbers within the safe-integer range → number
 * - Everything else is returned untouched: "007", "0x10", "1,234", "2024-01-15",
 *   "9007199254740993", "NaN" and empty cells all stay strings.
 */
export function autoTypeValue(raw: string): string | number | boolean {
  const trimmed = raw.trim();
  if (trimmed === '') return raw;

  const lower = trimmed.toLowerCase();
  if (lower === 'true') return true;
  if (lower === 'false') return false;

  if (NUMERIC_LITERAL_RE.test(trimmed)) {
    const value = Number(trimmed);
    if (Number.isFinite(value)) {
      const isIntegerLiteral = !/[.eE]/.test(trimmed);
      if (!isIntegerLiteral || Number.isSafeInteger(value)) return value;
    }
  }
  return raw;
}

function collectParseErrors(issues: readonly ParserIssue[], header: boolean): string[] {
  const messages: string[] = [];
  for (const issue of issues) {
    // Auto-detection falls back to a comma for single-column input; that is not an error.
    if (issue.code === 'UndetectableDelimiter') continue;
    // Quote errors report the physical line index (header included); field-count
    // mismatches report the data record index. Convert both to 1-based file rows.
    const physical = issue.code === 'MissingQuotes' || issue.code === 'InvalidQuotes';
    const rowNumber =
      typeof issue.row === 'number' ? (physical ? issue.row + 1 : issue.row + (header ? 2 : 1)) : null;
    const rawMessage = (issue.message ?? 'Malformed row').trim();
    const message = rawMessage.charAt(0).toUpperCase() + rawMessage.slice(1);
    const suffix = /[.!?]$/.test(message) ? '' : '.';
    messages.push(`${rowNumber !== null ? `Row ${rowNumber}: ` : ''}${message}${suffix}`);
  }
  return messages;
}

function failureFrom(errors: string[]): CsvToJsonFailure {
  const first = errors[0] ?? 'The CSV could not be parsed.';
  const rest = errors.length - 1;
  return {
    ok: false,
    error: rest > 0 ? `${first} (and ${rest} more ${rest === 1 ? 'issue' : 'issues'})` : first,
    errors,
  };
}

/** Human label for a delimiter character, e.g. "\t" → "Tab". */
export function delimiterLabel(delimiter: string): string {
  if (delimiter === ',') return 'Comma';
  if (delimiter === ';') return 'Semicolon';
  if (delimiter === '\t') return 'Tab';
  if (delimiter === '|') return 'Pipe';
  if (delimiter === '') return 'Auto';
  return delimiter;
}

/**
 * Parse CSV text into JSON.
 *
 * - With header on (default), each row becomes an object keyed by the first row.
 *   Duplicate headers are renamed by PapaParse (`name`, `name_1`, …) and reported
 *   in `renamedHeaders`.
 * - With header off, each row becomes an array of cells.
 * - Ragged rows (too few or too many fields compared with the header), unclosed
 *   quotes and similar parser issues fail the conversion with row-numbered messages.
 * - An empty header-only document returns `[]`; completely empty input is an error.
 */
export function csvToJson(input: string, options: CsvToJsonOptions = {}): CsvToJsonResult {
  const header = options.header ?? true;
  const delimiterOption = options.delimiter ?? 'auto';
  const dynamicTyping = options.dynamicTyping ?? false;

  if (!input.trim()) return { ok: false, error: 'Paste some CSV to get started.' };

  // PapaParse treats an empty delimiter as "detect automatically".
  const delimiter = delimiterOption === 'auto' ? '' : delimiterOption;

  if (header) {
    const parsed = Papa.parse<Record<string, unknown>>(input, {
      header: true,
      delimiter,
      skipEmptyLines: 'greedy',
      dynamicTyping: false,
    });
    const issues = collectParseErrors(parsed.errors, true);
    if (issues.length > 0) return failureFrom(issues);

    const fields = parsed.meta.fields ?? [];
    if (fields.length === 0) {
      return { ok: false, error: 'No CSV columns were found. Check that the input contains a header row.' };
    }

    const records = parsed.data.map((row) => {
      const record: Record<string, unknown> = {};
      for (const field of fields) {
        const raw = row[field];
        const value = typeof raw === 'string' ? raw : '';
        record[field] = dynamicTyping ? autoTypeValue(value) : value;
      }
      return record;
    });

    return {
      ok: true,
      json: JSON.stringify(records, null, 2),
      rows: records.length,
      columns: fields.length,
      delimiter: parsed.meta.delimiter,
      renamedHeaders: parsed.meta.renamedHeaders ?? {},
    };
  }

  const parsed = Papa.parse<string[]>(input, {
    header: false,
    delimiter,
    skipEmptyLines: 'greedy',
    dynamicTyping: false,
  });
  const issues = collectParseErrors(parsed.errors, false);
  if (issues.length > 0) return failureFrom(issues);
  if (parsed.data.length === 0) {
    return { ok: false, error: 'No CSV rows were found. Check that the input contains data.' };
  }

  const rows = parsed.data.map((row) => row.map((cell) => (dynamicTyping ? autoTypeValue(cell) : cell)));
  const columns = rows.reduce((widest, row) => Math.max(widest, row.length), 0);

  return {
    ok: true,
    json: JSON.stringify(rows, null, 2),
    rows: rows.length,
    columns,
    delimiter: parsed.meta.delimiter,
    renamedHeaders: {},
  };
}
