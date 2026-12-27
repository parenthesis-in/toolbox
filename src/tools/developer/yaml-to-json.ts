/**
 * Pure YAML → JSON conversion built on js-yaml.
 *
 * js-yaml parses YAML 1.2 with the core schema (so `yes`/`no` stay strings and
 * dates stay strings) plus the `<<` merge tag, while anchors and aliases work
 * out of the box. The parsed value is normalised into JSON-safe data before
 * `JSON.stringify` runs, so `undefined`, non-finite numbers and circular
 * aliases never produce invalid JSON.
 */

import { CORE_SCHEMA, YAMLException, load, mergeTag } from 'js-yaml';

/** 2 or 4 spaces of indentation, or 0 to minify. */
export type YamlIndent = 0 | 2 | 4;

export interface YamlToJsonOptions {
  indent?: YamlIndent;
}

export interface YamlStats {
  /** UTF-8 bytes in the YAML input. */
  inputBytes: number;
  /** UTF-8 bytes in the JSON output. */
  outputBytes: number;
  /** Total key/value pairs inside objects, including nested ones. */
  keys: number;
  objects: number;
  arrays: number;
  /** Number of nested containers; 1 for `{"a":1}`, 0 for a top-level scalar. */
  depth: number;
}

export interface YamlToJsonSuccess {
  ok: true;
  output: string;
  stats: YamlStats;
}

export interface YamlToJsonFailure {
  ok: false;
  error: string;
  /** 1-based line of the problem, when js-yaml reports a position. */
  line?: number;
  /** 1-based column of the problem, when js-yaml reports a position. */
  column?: number;
}

export type YamlToJsonResult = YamlToJsonSuccess | YamlToJsonFailure;

/** Core schema with the YAML 1.1 merge key (`<<`) enabled. */
const YAML_SCHEMA = CORE_SCHEMA.withTags(mergeTag);

export const YAML_SAMPLE = `# Toolbox service configuration
service:
  name: toolbox-api
  port: 8080
  enabled: true
  tags:
    - developer
    - offline
  owner:
    name: Ada Lovelace
    email: ada@example.com

defaults: &defaults
  timeout: 30
  retries: 3

workers:
  <<: *defaults
  concurrency: 4
  timeout: 60

notes: |
  Runs fully in the browser.
  No uploads, no sign-up.
features: [yaml, json, offline]
maintenance: null
`;

function utf8Length(text: string): number {
  return new TextEncoder().encode(text).length;
}

function isYamlException(error: unknown): error is YAMLException {
  if (error instanceof YAMLException) return true;
  return (
    error instanceof Error &&
    error.name === 'YAMLException' &&
    typeof (error as { reason?: unknown }).reason === 'string'
  );
}

/**
 * Convert parsed YAML into something `JSON.stringify` understands:
 * - `undefined` values are dropped from objects and become `null` in arrays.
 * - Non-finite numbers (`.inf`, `.nan`) become `null`, as JSON has no way to
 *   represent them.
 * - Dates become ISO strings.
 * - Circular alias references (an anchor that contains itself) become `null`
 *   instead of throwing; shared, non-circular aliases are duplicated as values.
 */
function toJsonSafe(value: unknown, ancestors: Set<object>): unknown {
  if (value === null) return null;

  switch (typeof value) {
    case 'string':
    case 'boolean':
      return value;
    case 'number':
      return Number.isFinite(value) ? value : null;
    case 'bigint': {
      const asNumber = Number(value);
      return Number.isFinite(asNumber) ? asNumber : value.toString();
    }
    case 'undefined':
    case 'function':
    case 'symbol':
      return undefined;
    default:
      break;
  }

  const objectValue = value as object;
  if (objectValue instanceof Date) {
    return Number.isNaN(objectValue.getTime()) ? null : objectValue.toISOString();
  }
  if (ancestors.has(objectValue)) return null;

  ancestors.add(objectValue);
  try {
    if (Array.isArray(objectValue)) {
      return objectValue.map((item) => {
        const safe = toJsonSafe(item, ancestors);
        return safe === undefined ? null : safe;
      });
    }

    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(objectValue as Record<string, unknown>)) {
      const safe = toJsonSafe(item, ancestors);
      if (safe === undefined) continue;
      // defineProperty keeps a literal "__proto__" key as data instead of
      // invoking the prototype setter.
      Object.defineProperty(result, key, { value: safe, enumerable: true, writable: true, configurable: true });
    }
    return result;
  } finally {
    ancestors.delete(objectValue);
  }
}

/** Count keys, objects, arrays and nesting depth of a JSON-safe value. */
export function collectYamlStats(value: unknown): Pick<YamlStats, 'keys' | 'objects' | 'arrays' | 'depth'> {
  const stats = { keys: 0, objects: 0, arrays: 0, depth: 0 };

  function visit(node: unknown, containerDepth: number): void {
    if (Array.isArray(node)) {
      const depth = containerDepth + 1;
      if (depth > stats.depth) stats.depth = depth;
      stats.arrays += 1;
      for (const item of node) visit(item, depth);
    } else if (node !== null && typeof node === 'object') {
      const depth = containerDepth + 1;
      if (depth > stats.depth) stats.depth = depth;
      stats.objects += 1;
      for (const key of Object.keys(node as Record<string, unknown>)) {
        stats.keys += 1;
        visit((node as Record<string, unknown>)[key], depth);
      }
    }
  }

  visit(value, 0);
  return stats;
}

function describeError(error: unknown): YamlToJsonFailure {
  if (isYamlException(error)) {
    const reason = (error.reason || error.message || 'Invalid YAML').replace(/\s*\(\d+:\d+\)\s*$/, '').trim();
    const mark = error.mark;
    if (mark && typeof mark.line === 'number' && typeof mark.column === 'number') {
      return { ok: false, error: reason || 'Invalid YAML', line: mark.line + 1, column: mark.column + 1 };
    }
    return { ok: false, error: reason || 'Invalid YAML' };
  }
  if (error instanceof RangeError) {
    return {
      ok: false,
      error: 'This YAML is nested too deeply to convert. Simplify the deeply nested or aliased structure and try again.',
    };
  }
  return {
    ok: false,
    error: error instanceof Error && error.message ? error.message : 'Could not parse the YAML input.',
  };
}

/**
 * Parse YAML and render it as JSON.
 *
 * Returns a discriminated result: on success the pretty-printed (or minified)
 * JSON together with size and structure statistics; on failure a readable
 * message plus the 1-based line and column reported by js-yaml whenever the
 * parser could locate the problem.
 */
export function yamlToJson(input: string, options: YamlToJsonOptions = {}): YamlToJsonResult {
  if (input.trim().length === 0) {
    return { ok: false, error: 'Paste some YAML to convert, or load the sample.' };
  }

  const indent: YamlIndent = options.indent === 4 || options.indent === 0 ? options.indent : 2;

  let parsed: unknown;
  try {
    // The merge tag lets `<<: *anchor` and `<<: [*a, *b]` splice keys as YAML 1.1 authors expect.
    parsed = load(input, { schema: YAML_SCHEMA });
  } catch (error) {
    return describeError(error);
  }

  try {
    const safe = toJsonSafe(parsed, new Set<object>());
    const normalised = safe === undefined ? null : safe;
    const output = JSON.stringify(normalised, null, indent);
    const structure = collectYamlStats(normalised);
    return {
      ok: true,
      output,
      stats: {
        ...structure,
        inputBytes: utf8Length(input),
        outputBytes: utf8Length(output),
      },
    };
  } catch (error) {
    return describeError(error);
  }
}
