/**
 * Pure helpers for the JSON Viewer tool: node summaries, tree statistics,
 * key filtering, path bookkeeping and parsing with located errors.
 *
 * Tree rendering lives in the UI; this module has no React or heavy imports and
 * is safe to run in tests, on the server or in any worker.
 */

import { describeJsonParseError, type JsonFailure } from '@/tools/developer/json-formatter';

export type JsonValueKind = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';

export interface JsonNodeSummary {
  kind: JsonValueKind;
  /** Short one-line label such as `{…} 5 keys`, `[…] 12 items` or `"hello"`. */
  summary: string;
}

export interface JsonViewStats {
  /** Key/value pairs across every object, including nested ones. */
  keys: number;
  objects: number;
  arrays: number;
  /** Every value in the document: containers plus primitives. */
  nodes: number;
  /** Deepest container nesting: 1 for `{"a":1}`, 0 for a top-level primitive. */
  maxDepth: number;
}

export interface JsonViewerSuccess {
  ok: true;
  value: unknown;
  stats: JsonViewStats;
  /** Two-space pretty-printed JSON, ready for copying or downloading. */
  formatted: string;
}

export type JsonViewerResult = JsonViewerSuccess | JsonFailure;

/** Above this node count "Expand all" is disabled so the tab stays responsive. */
export const EXPAND_ALL_NODE_LIMIT = 3000;

/** Depth used before any manual toggle: the root and its direct container children are open. */
export const DEFAULT_OPEN_DEPTH = 2;

/** Path of the document root. Children are addressed as `$/key` with JSON-quoted segments. */
export const JSON_ROOT_PATH = '$';

const MAX_STRING_SUMMARY = 48;

function isContainer(value: unknown): value is Record<string, unknown> | unknown[] {
  return value !== null && typeof value === 'object';
}

function entriesOf(value: unknown): Array<[string, unknown]> {
  if (Array.isArray(value)) return value.map((item, index) => [String(index), item] as [string, unknown]);
  if (isContainer(value)) {
    const record = value as Record<string, unknown>;
    return Object.keys(record).map((key) => [key, record[key]] as [string, unknown]);
  }
  return [];
}

/** Classify any JavaScript value by the JSON type it renders as. */
export function jsonNodeKind(value: unknown): JsonValueKind {
  if (value === null || value === undefined) return 'null';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'object') return 'object';
  if (typeof value === 'string') return 'string';
  if (typeof value === 'number' || typeof value === 'bigint') return 'number';
  if (typeof value === 'boolean') return 'boolean';
  return 'null';
}

/**
 * Describe a node in one line: containers report their child count
 * (`{…} 5 keys`, `[…] 12 items`) and primitives show a compact JSON literal.
 * Long strings are cut at 48 characters with a trailing ellipsis.
 */
export function summarizeJsonNode(value: unknown): JsonNodeSummary {
  const kind = jsonNodeKind(value);
  switch (kind) {
    case 'object': {
      const count = Object.keys(value as Record<string, unknown>).length;
      return { kind, summary: `{…} ${count} ${count === 1 ? 'key' : 'keys'}` };
    }
    case 'array': {
      const count = (value as unknown[]).length;
      return { kind, summary: `[…] ${count} ${count === 1 ? 'item' : 'items'}` };
    }
    case 'string': {
      const text = value as string;
      const summary =
        text.length > MAX_STRING_SUMMARY ? `${JSON.stringify(text.slice(0, MAX_STRING_SUMMARY))}…` : JSON.stringify(text);
      return { kind, summary };
    }
    case 'number':
      return { kind, summary: String(value) };
    case 'boolean':
      return { kind, summary: value ? 'true' : 'false' };
    default:
      return { kind: 'null', summary: 'null' };
  }
}

/** Case-insensitive substring test used by the key filter. An empty query never matches. */
export function matchesFilter(key: string, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return false;
  return key.toLowerCase().includes(needle);
}

/**
 * Split `text` into alternating plain and matched segments for highlighting.
 * Every occurrence of the trimmed query is returned as its own match, keeping
 * the original casing.
 */
export function splitByMatch(text: string, query: string): Array<{ text: string; match: boolean }> {
  const needle = query.trim().toLowerCase();
  if (!text) return [];
  if (!needle) return [{ text, match: false }];
  const haystack = text.toLowerCase();
  const parts: Array<{ text: string; match: boolean }> = [];
  let cursor = 0;
  let index = haystack.indexOf(needle, cursor);
  while (index !== -1) {
    if (index > cursor) parts.push({ text: text.slice(cursor, index), match: false });
    parts.push({ text: text.slice(index, index + needle.length), match: true });
    cursor = index + needle.length;
    index = haystack.indexOf(needle, cursor);
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), match: false });
  return parts;
}

/** Build the path string of a child node. Segments are JSON-quoted so keys may contain "/" or quotes. */
export function childJsonPath(parentPath: string, segment: string): string {
  return `${parentPath}/${JSON.stringify(segment)}`;
}

/** Count keys, objects, arrays, total nodes and nesting depth for a parsed JSON value. */
export function getJsonViewStats(value: unknown): JsonViewStats {
  const stats: JsonViewStats = { keys: 0, objects: 0, arrays: 0, nodes: 0, maxDepth: 0 };

  function visit(node: unknown, containerDepth: number): void {
    stats.nodes += 1;
    if (Array.isArray(node)) {
      const depth = containerDepth + 1;
      stats.arrays += 1;
      if (depth > stats.maxDepth) stats.maxDepth = depth;
      for (const item of node) visit(item, depth);
    } else if (isContainer(node)) {
      const depth = containerDepth + 1;
      stats.objects += 1;
      if (depth > stats.maxDepth) stats.maxDepth = depth;
      const record = node as Record<string, unknown>;
      for (const key of Object.keys(record)) {
        stats.keys += 1;
        visit(record[key], depth);
      }
    }
  }

  visit(value, 0);
  return stats;
}

export interface JsonFilterState {
  /** True when the query contains at least one non-space character. */
  active: boolean;
  /** Number of object keys whose name matches the query (including inside matched subtrees). */
  matches: number;
  /** Paths of every node that should be rendered while the filter is active. */
  visible: Set<string>;
  /** Paths of containers that should be opened to reveal matches. */
  expand: Set<string>;
}

/**
 * Work out which parts of the tree a key filter should show.
 *
 * - A matching key keeps its whole subtree visible and expanded.
 * - Every container on the way to a match is marked visible and expanded.
 * - Array indexes are never matched by name; keys of objects inside arrays are.
 * - An empty or whitespace-only query yields an inactive state with empty sets.
 */
export function collectJsonFilter(value: unknown, query: string): JsonFilterState {
  const visible = new Set<string>();
  const expand = new Set<string>();
  if (!query.trim()) return { active: false, matches: 0, visible, expand };
  let matches = 0;

  function addSubtree(node: unknown, path: string, countMatches: boolean): void {
    visible.add(path);
    if (!isContainer(node)) return;
    expand.add(path);
    for (const [key, child] of entriesOf(node)) {
      if (countMatches && matchesFilter(key, query)) matches += 1;
      addSubtree(child, childJsonPath(path, key), countMatches);
    }
  }

  function visit(node: unknown, key: string | null, path: string): boolean {
    const selfMatch = key !== null && matchesFilter(key, query);
    if (!isContainer(node)) {
      if (selfMatch) {
        matches += 1;
        visible.add(path);
        return true;
      }
      return false;
    }
    if (selfMatch) {
      matches += 1;
      addSubtree(node, path, true);
      return true;
    }
    let any = false;
    for (const [childKey, child] of entriesOf(node)) {
      // Array indexes label positions only, so they are excluded from name matching.
      const childName = Array.isArray(node) ? null : childKey;
      if (visit(child, childName, childJsonPath(path, childKey))) any = true;
    }
    if (any) {
      visible.add(path);
      expand.add(path);
    }
    return any;
  }

  visit(value, null, JSON_ROOT_PATH);
  return { active: true, matches, visible, expand };
}

/**
 * Parse JSON text for the tree view. Syntax errors are located with the same
 * recursive-descent scanner the JSON Formatter uses, so line, column and the
 * offending source line are reported consistently across devices.
 */
export function parseJsonForViewer(input: string): JsonViewerResult {
  const source = input.trim();
  if (!source) return { ok: false, error: 'Paste some JSON to inspect it as a tree.' };
  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch (error) {
    return describeJsonParseError(source, error instanceof Error ? error.message : String(error));
  }
  const formatted = JSON.stringify(value, null, 2) ?? '';
  return { ok: true, value, stats: getJsonViewStats(value), formatted };
}
