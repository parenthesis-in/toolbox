/** Pure JSON formatting helpers for the JSON Formatter and JSON Validator tools. */

export type IndentOption = 2 | 4 | 'tab';

export interface JsonFormatOptions {
  indent: IndentOption;
  sortKeys: boolean;
  minify: boolean;
}

export interface JsonSuccess {
  ok: true;
  output: string;
  stats: JsonStats;
}

export interface JsonFailure {
  ok: false;
  error: string;
  line?: number;
  column?: number;
  /** The offending source line, trimmed to a readable length. */
  snippet?: string;
}

export type JsonResult = JsonSuccess | JsonFailure;

export interface JsonStats {
  /** Total key/value pairs inside objects (including nested ones). */
  keys: number;
  objects: number;
  arrays: number;
  values: number;
  /** Number of nested containers; 1 for `{"a":1}`, 0 for a top-level primitive. */
  depth: number;
  minifiedBytes: number;
  formattedBytes: number;
}

export interface JsonLocation {
  line: number;
  column: number;
  snippet?: string;
}

/** Recursively sort object keys (arrays keep their order). */
export function sortJsonKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortJsonKeys);
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort((a, b) => a.localeCompare(b))) {
      sorted[key] = sortJsonKeys(record[key]);
    }
    return sorted;
  }
  return value;
}

/** Collect key/array/object/depth statistics for a parsed JSON value. */
export function getJsonStats(value: unknown, formattedBytes = 0): JsonStats {
  const stats: JsonStats = { keys: 0, objects: 0, arrays: 0, values: 0, depth: 0, minifiedBytes: 0, formattedBytes };

  function visit(node: unknown, containerDepth: number): void {
    if (Array.isArray(node)) {
      const depth = containerDepth + 1;
      stats.depth = Math.max(stats.depth, depth);
      stats.arrays += 1;
      stats.values += 1;
      for (const item of node) visit(item, depth);
    } else if (node !== null && typeof node === 'object') {
      const depth = containerDepth + 1;
      stats.depth = Math.max(stats.depth, depth);
      stats.objects += 1;
      stats.values += 1;
      const record = node as Record<string, unknown>;
      for (const key of Object.keys(record)) {
        stats.keys += 1;
        visit(record[key], depth);
      }
    } else {
      stats.values += 1;
    }
  }

  visit(value, 0);
  stats.minifiedBytes = new TextEncoder().encode(JSON.stringify(value) ?? '').length;
  return stats;
}

/** Convert a 0-based character offset into a 1-based line/column plus the trimmed source line. */
export function locateOffset(source: string, position: number): JsonLocation {
  const clamped = Math.max(0, Math.min(position, source.length));
  const before = source.slice(0, clamped);
  const lines = before.split(/\r\n|\r|\n/);
  const line = lines.length;
  const column = (lines[lines.length - 1]?.length ?? 0) + 1;
  const sourceLine = source.split(/\r\n|\r|\n/)[line - 1];
  let snippet: string | undefined;
  if (sourceLine !== undefined) {
    const trimmed = sourceLine.trim();
    if (trimmed) snippet = trimmed.length > 120 ? `${trimmed.slice(0, 117)}…` : trimmed;
  }
  return { line, column, snippet };
}

/**
 * Derive a line/column from a native JSON.parse error message. Browser engines
 * differ here ("line X column Y", "position N", or neither in newer V8 builds),
 * which is why the formatter prefers findJsonSyntaxError() for locating errors.
 */
export function locateJsonError(message: string, source: string): { error: string; line?: number; column?: number; snippet?: string } {
  const cleanError =
    message
      .replace(/\s+in JSON at position \d+.*$/i, '')
      .replace(/^JSON\.parse: /, '')
      .replace(/,?\s*\.{3}.*?is not valid JSON\s*$/i, '')
      .trim() || 'Invalid JSON';

  const lineCol = /line (\d+) column (\d+)/i.exec(message);
  if (lineCol) {
    const located = locateOffset(source, 0);
    const line = Number(lineCol[1]);
    const column = Number(lineCol[2]);
    const sourceLine = source.split(/\r\n|\r|\n/)[line - 1]?.trim();
    return { error: cleanError, line, column, snippet: sourceLine ? sourceLine.slice(0, 120) : located.snippet };
  }

  const pos = /position (\d+)/i.exec(message);
  if (pos) {
    const located = locateOffset(source, Number(pos[1]));
    return { error: cleanError, ...located };
  }

  return { error: cleanError };
}

export interface JsonSyntaxIssue {
  message: string;
  position: number;
}

/**
 * A small recursive-descent JSON scanner used ONLY to pinpoint the first syntax
 * error. Valid input is still parsed by the browser's native JSON.parse.
 * Returns null when the document is syntactically valid.
 */
export function findJsonSyntaxError(source: string): JsonSyntaxIssue | null {
  const n = source.length;
  let i = 0;

  const fail = (message: string, position = i): JsonSyntaxIssue => ({ message, position });

  function skipWhitespace(): void {
    while (i < n) {
      const ch = source[i];
      if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') i += 1;
      else break;
    }
  }

  function scanString(): JsonSyntaxIssue | null {
    const start = i;
    i += 1; // opening quote
    while (i < n) {
      const ch = source[i];
      if (ch === '"') {
        i += 1;
        return null;
      }
      if (ch === '\\') {
        i += 1;
        if (i >= n) return fail('Unterminated string — missing closing quote', start);
        const esc = source[i];
        if ('"\\/bfnrt'.includes(esc)) {
          i += 1;
        } else if (esc === 'u') {
          const hex = source.slice(i + 1, i + 5);
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) return fail('Invalid \\u escape sequence in string', i);
          i += 5;
        } else {
          return fail(`Invalid escape sequence "\\${esc}" in string`, i - 1);
        }
        continue;
      }
      if (ch === '\n' || ch === '\r') {
        return fail('Unescaped line break inside a string — use \\n instead', i);
      }
      if (ch.charCodeAt(0) < 0x20) {
        return fail('Control character inside a string must be escaped', i);
      }
      i += 1;
    }
    return fail('Unterminated string — missing closing quote', start);
  }

  function scanNumber(): JsonSyntaxIssue | null {
    const start = i;
    if (source[i] === '-') i += 1;
    if (source[i] === '0' && /[0-9]/.test(source[i + 1] ?? '')) {
      return fail('Leading zeros are not allowed in numbers', start);
    }
    if (!/[0-9]/.test(source[i] ?? '')) return fail('Invalid number', start);
    while (i < n && /[0-9]/.test(source[i])) i += 1;
    if (source[i] === '.') {
      i += 1;
      if (!/[0-9]/.test(source[i] ?? '')) return fail('Invalid number — expected digits after the decimal point', start);
      while (i < n && /[0-9]/.test(source[i])) i += 1;
    }
    if (source[i] === 'e' || source[i] === 'E') {
      i += 1;
      if (source[i] === '+' || source[i] === '-') i += 1;
      if (!/[0-9]/.test(source[i] ?? '')) return fail('Invalid number — expected digits in the exponent', start);
      while (i < n && /[0-9]/.test(source[i])) i += 1;
    }
    if (i < n && /[0-9A-Za-z_.]/.test(source[i])) return fail('Invalid number', start);
    return null;
  }

  function scanObject(): JsonSyntaxIssue | null {
    i += 1; // {
    skipWhitespace();
    if (source[i] === '}') {
      i += 1;
      return null;
    }
    for (;;) {
      skipWhitespace();
      if (i >= n) return fail('Unexpected end of input — missing closing "}"');
      if (source[i] !== '"') {
        if (source[i] === '}') return fail('Trailing commas are not allowed in JSON');
        if (source[i] === "'") return fail('Property names must use double quotes, not single quotes');
        return fail(`Expected a double-quoted property name, found "${source[i]}"`);
      }
      const keyError = scanString();
      if (keyError) return keyError;
      skipWhitespace();
      if (source[i] !== ':') {
        if (i >= n) return fail('Unexpected end of input — expected ":" after property name');
        return fail(`Expected ":" after property name, found "${source[i]}"`);
      }
      i += 1;
      const valueError = scanValue();
      if (valueError) return valueError;
      skipWhitespace();
      if (source[i] === '/' && (source[i + 1] === '/' || source[i + 1] === '*')) {
        return fail('Comments are not allowed in JSON');
      }
      if (source[i] === ',') {
        i += 1;
        skipWhitespace();
        if (source[i] === '}') return fail('Trailing commas are not allowed in JSON');
        continue;
      }
      if (source[i] === '}') {
        i += 1;
        return null;
      }
      if (i >= n) return fail('Unexpected end of input — missing closing "}"');
      return fail(`Expected "," or "}" after property value, found "${source[i]}"`);
    }
  }

  function scanArray(): JsonSyntaxIssue | null {
    i += 1; // [
    skipWhitespace();
    if (source[i] === ']') {
      i += 1;
      return null;
    }
    for (;;) {
      const valueError = scanValue();
      if (valueError) return valueError;
      skipWhitespace();
      if (source[i] === '/' && (source[i + 1] === '/' || source[i + 1] === '*')) {
        return fail('Comments are not allowed in JSON');
      }
      if (source[i] === ',') {
        i += 1;
        skipWhitespace();
        if (source[i] === ']') return fail('Trailing commas are not allowed in JSON');
        continue;
      }
      if (source[i] === ']') {
        i += 1;
        return null;
      }
      if (i >= n) return fail('Unexpected end of input — missing closing "]"');
      return fail(`Expected "," or "]" after array element, found "${source[i]}"`);
    }
  }

  function scanLiteral(word: 'true' | 'false' | 'null'): JsonSyntaxIssue | null {
    if (source.startsWith(word, i) && !/[A-Za-z0-9_$]/.test(source[i + word.length] ?? '')) {
      i += word.length;
      return null;
    }
    return fail(`Unexpected token — expected a valid JSON value`, i);
  }

  function scanValue(): JsonSyntaxIssue | null {
    skipWhitespace();
    if (i >= n) return fail('Unexpected end of input — expected a value');
    const ch = source[i];
    if (ch === '{') return scanObject();
    if (ch === '[') return scanArray();
    if (ch === '"') return scanString();
    if (ch === '-' || (ch >= '0' && ch <= '9')) return scanNumber();
    if (ch === 't') return scanLiteral('true');
    if (ch === 'f') return scanLiteral('false');
    if (ch === 'n') return scanLiteral('null');
    if (ch === "'") return fail('Strings must use double quotes, not single quotes');
    if (ch === '/' && (source[i + 1] === '/' || source[i + 1] === '*')) {
      return fail('Comments are not allowed in JSON');
    }
    if (ch === '}' || ch === ']' || ch === ',' || ch === ':') {
      return fail(`Unexpected "${ch}" — expected a value`);
    }
    return fail(`Unexpected character "${ch}" — expected a value`);
  }

  skipWhitespace();
  if (i >= n) return null; // empty input is handled by callers before scanning
  const error = scanValue();
  if (error) return error;
  skipWhitespace();
  if (i < n) {
    if (source[i] === '/' && (source[i + 1] === '/' || source[i + 1] === '*')) {
      return fail('Comments are not allowed in JSON');
    }
    return fail(`Unexpected character "${source[i]}" after the JSON value`);
  }
  return null;
}

/** Build a JsonFailure from our scanner, falling back to the engine message when it finds nothing. */
export function describeJsonParseError(source: string, nativeMessage: string): JsonFailure {
  const issue = findJsonSyntaxError(source);
  if (issue) {
    return { ok: false, error: issue.message, ...locateOffset(source, issue.position) };
  }
  return { ok: false, ...locateJsonError(nativeMessage, source) };
}

/** Parse, optionally sort keys and re-serialize JSON. */
export function transformJson(input: string, options: JsonFormatOptions): JsonResult {
  const source = input.trim();
  if (!source) {
    return { ok: false, error: 'Paste some JSON to get started.' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch (error) {
    return describeJsonParseError(source, (error as Error).message);
  }

  const value = options.sortKeys ? sortJsonKeys(parsed) : parsed;
  const gap = options.indent === 'tab' ? '\t' : options.indent;
  const formatted = JSON.stringify(value, null, gap);
  const output = options.minify ? JSON.stringify(value) : formatted;
  const stats = getJsonStats(value, new TextEncoder().encode(formatted).length);
  return { ok: true, output, stats };
}

/** Validate without producing formatted output details. */
export function validateJson(input: string): { valid: true; stats: JsonStats } | JsonFailure {
  const result = transformJson(input, { indent: 2, sortKeys: false, minify: false });
  if (!result.ok) return result;
  return { valid: true, stats: result.stats };
}
