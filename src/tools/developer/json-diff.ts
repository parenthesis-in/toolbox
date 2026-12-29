/**
 * Pure semantic JSON diff helpers for the JSON Diff Checker tool.
 *
 * Object key order is ignored. Arrays compare by index unless
 * `ignoreArrayOrder` is enabled, in which case arrays are treated as multisets:
 * equal items match regardless of position and unmatched items are reported as
 * added or removed with their original indices.
 */

import { describeJsonParseError } from './json-formatter';

export type JsonDiffSide = 'original' | 'updated';
export type JsonChangeKind = 'added' | 'removed' | 'changed';

export interface JsonDiffOptions {
  /** Compare arrays as multisets instead of by index. Defaults to false. */
  ignoreArrayOrder?: boolean;
}

export interface JsonChange {
  kind: JsonChangeKind;
  /** Readable path, e.g. `$`, `$.user.name`, `$.items[2].price`, `$["weird key"]`. */
  path: string;
  /** Value in the original document. Present for `removed` and `changed`. */
  before?: unknown;
  /** Value in the updated document. Present for `added` and `changed`. */
  after?: unknown;
}

export interface JsonDiffSummary {
  added: number;
  removed: number;
  changed: number;
  total: number;
}

export interface JsonDiffSuccess {
  ok: true;
  identical: boolean;
  changes: JsonChange[];
  summary: JsonDiffSummary;
}

export interface JsonDiffFailure {
  ok: false;
  side: JsonDiffSide;
  error: string;
  line?: number;
  column?: number;
  snippet?: string;
}

export type JsonDiffResult = JsonDiffSuccess | JsonDiffFailure;

/** Small sample pair containing changed, added, removed, nested and array differences. */
export const SAMPLE_ORIGINAL = `{
  "service": "Toolbox API",
  "version": "1.4.0",
  "maintenance": false,
  "owner": {
    "name": "Mira Shah",
    "email": "mira@example.com",
    "team": "Platform"
  },
  "limits": {
    "requestsPerMinute": 60,
    "burst": 120
  },
  "regions": ["mumbai", "frankfurt", "virginia"],
  "deprecated": true
}`;

export const SAMPLE_UPDATED = `{
  "service": "Toolbox API",
  "version": "1.5.0",
  "maintenance": false,
  "owner": {
    "name": "Mira Shah",
    "email": "mira.shah@example.com",
    "team": "Platform"
  },
  "limits": {
    "requestsPerMinute": 90,
    "burst": 120
  },
  "regions": ["mumbai", "frankfurt", "singapore", "sydney"],
  "retries": 3
}`;

const IDENTIFIER_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Format a list of path segments as a readable JSON path.
 * Simple identifier keys use dot notation; anything else is bracket-quoted
 * with JSON string escaping, e.g. `["weird key"]` or `["a.b"]`.
 */
export function formatJsonPath(segments: ReadonlyArray<string | number>): string {
  let path = '$';
  for (const segment of segments) {
    if (typeof segment === 'number') {
      path += `[${segment}]`;
    } else if (IDENTIFIER_RE.test(segment)) {
      path += `.${segment}`;
    } else {
      path += `[${JSON.stringify(segment)}]`;
    }
  }
  return path;
}

/**
 * Deep semantic equality for parsed JSON values. Object key order never matters.
 * When `ignoreArrayOrder` is true, arrays are equal when their items can be
 * paired as a multiset (recursively under the same rules).
 */
export function jsonValuesEqual(a: unknown, b: unknown, ignoreArrayOrder = false): boolean {
  if (a === b) return true;

  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    if (!ignoreArrayOrder) {
      for (let i = 0; i < a.length; i += 1) {
        if (!jsonValuesEqual(a[i], b[i], false)) return false;
      }
      return true;
    }
    const used = new Array<boolean>(b.length).fill(false);
    for (const item of a) {
      let matched = false;
      for (let j = 0; j < b.length; j += 1) {
        if (!used[j] && jsonValuesEqual(item, b[j], true)) {
          used[j] = true;
          matched = true;
          break;
        }
      }
      if (!matched) return false;
    }
    return true;
  }

  if (isRecord(a) && isRecord(b)) {
    const aKeys = Object.keys(a);
    if (aKeys.length !== Object.keys(b).length) return false;
    for (const key of aKeys) {
      if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
      if (!jsonValuesEqual(a[key], b[key], ignoreArrayOrder)) return false;
    }
    return true;
  }

  return false;
}

/** Count changes by kind and total. */
export function summarizeJsonChanges(changes: ReadonlyArray<JsonChange>): JsonDiffSummary {
  const summary: JsonDiffSummary = { added: 0, removed: 0, changed: 0, total: changes.length };
  for (const change of changes) {
    if (change.kind === 'added') summary.added += 1;
    else if (change.kind === 'removed') summary.removed += 1;
    else summary.changed += 1;
  }
  return summary;
}

function diffValues(
  before: unknown,
  after: unknown,
  segments: Array<string | number>,
  options: Required<JsonDiffOptions>,
  changes: JsonChange[],
): void {
  if (jsonValuesEqual(before, after, options.ignoreArrayOrder)) return;

  if (Array.isArray(before) && Array.isArray(after)) {
    if (options.ignoreArrayOrder) {
      // Multiset comparison: pair equal items first, then report leftovers.
      // Removed items are emitted in original-index order, followed by added
      // items in updated-index order, so output is deterministic.
      const usedAfter = new Array<boolean>(after.length).fill(false);
      const unmatchedBefore: number[] = [];
      for (let i = 0; i < before.length; i += 1) {
        let match = -1;
        for (let j = 0; j < after.length; j += 1) {
          if (!usedAfter[j] && jsonValuesEqual(before[i], after[j], true)) {
            match = j;
            break;
          }
        }
        if (match >= 0) usedAfter[match] = true;
        else unmatchedBefore.push(i);
      }
      for (const i of unmatchedBefore) {
        segments.push(i);
        changes.push({ kind: 'removed', path: formatJsonPath(segments), before: before[i] });
        segments.pop();
      }
      for (let j = 0; j < after.length; j += 1) {
        if (usedAfter[j]) continue;
        segments.push(j);
        changes.push({ kind: 'added', path: formatJsonPath(segments), after: after[j] });
        segments.pop();
      }
      return;
    }

    const max = Math.max(before.length, after.length);
    for (let i = 0; i < max; i += 1) {
      segments.push(i);
      if (i >= after.length) {
        changes.push({ kind: 'removed', path: formatJsonPath(segments), before: before[i] });
      } else if (i >= before.length) {
        changes.push({ kind: 'added', path: formatJsonPath(segments), after: after[i] });
      } else {
        diffValues(before[i], after[i], segments, options, changes);
      }
      segments.pop();
    }
    return;
  }

  if (isRecord(before) && isRecord(after)) {
    // Original keys first (including removed keys), then keys added in updated.
    for (const key of Object.keys(before)) {
      segments.push(key);
      if (Object.prototype.hasOwnProperty.call(after, key)) {
        diffValues(before[key], after[key], segments, options, changes);
      } else {
        changes.push({ kind: 'removed', path: formatJsonPath(segments), before: before[key] });
      }
      segments.pop();
    }
    for (const key of Object.keys(after)) {
      if (Object.prototype.hasOwnProperty.call(before, key)) continue;
      segments.push(key);
      changes.push({ kind: 'added', path: formatJsonPath(segments), after: after[key] });
      segments.pop();
    }
    return;
  }

  // Type changes (object vs array vs primitive), null handled by equality above.
  changes.push({ kind: 'changed', path: formatJsonPath(segments), before, after });
}

function parseSide(
  source: string,
  side: JsonDiffSide,
): { ok: true; value: unknown } | JsonDiffFailure {
  if (!source.trim()) {
    const label = side === 'original' ? 'Original' : 'Updated';
    return { ok: false, side, error: `${label} JSON is empty — paste a document to compare.` };
  }
  try {
    return { ok: true, value: JSON.parse(source) as unknown };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const failure = describeJsonParseError(source, message);
    return {
      ok: false,
      side,
      error: failure.error,
      ...(failure.line !== undefined ? { line: failure.line } : {}),
      ...(failure.column !== undefined ? { column: failure.column } : {}),
      ...(failure.snippet !== undefined ? { snippet: failure.snippet } : {}),
    };
  }
}

/**
 * Parse and semantically compare two JSON documents.
 * Original is validated first; the first failure is returned with its side.
 */
export function diffJson(
  beforeSource: string,
  afterSource: string,
  options: JsonDiffOptions = {},
): JsonDiffResult {
  const before = parseSide(beforeSource, 'original');
  if (!before.ok) return before;

  const after = parseSide(afterSource, 'updated');
  if (!after.ok) return after;

  const resolved: Required<JsonDiffOptions> = { ignoreArrayOrder: Boolean(options.ignoreArrayOrder) };
  const changes: JsonChange[] = [];
  diffValues(before.value, after.value, [], resolved, changes);
  const summary = summarizeJsonChanges(changes);
  return { ok: true, identical: changes.length === 0, changes, summary };
}
