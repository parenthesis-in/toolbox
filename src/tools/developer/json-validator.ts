/** Pure JSON validation helpers for the JSON Validator tool. */

import { describeJsonParseError, getJsonStats, type JsonStats } from './json-formatter';

export type JsonTopLevelType = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';

export interface JsonValidationSuccess {
  ok: true;
  /** JSON type of the root value. */
  topLevelType: JsonTopLevelType;
  stats: JsonStats;
}

export interface JsonValidationFailure {
  ok: false;
  error: string;
  line?: number;
  column?: number;
  /** Trimmed text of the line where the parser stopped. */
  snippet?: string;
}

export type JsonValidationResult = JsonValidationSuccess | JsonValidationFailure;

export const EMPTY_DOCUMENT_ERROR = 'Paste some JSON to validate.';

/** Name the JSON type of a parsed root value. */
export function describeTopLevelType(value: unknown): JsonTopLevelType {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'string') return 'string';
  if (typeof value === 'number') return 'number';
  if (typeof value === 'boolean') return 'boolean';
  return 'object';
}

/**
 * Validate a JSON document and return either structural statistics or a
 * located syntax error. Positions refer to the original (untrimmed) input so
 * the reported line and column match what the user sees in the editor.
 */
export function validateDocument(input: string): JsonValidationResult {
  if (!input.trim()) {
    return { ok: false, error: EMPTY_DOCUMENT_ERROR };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(input);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return describeJsonParseError(input, message);
  }

  return {
    ok: true,
    topLevelType: describeTopLevelType(parsed),
    stats: getJsonStats(parsed),
  };
}
