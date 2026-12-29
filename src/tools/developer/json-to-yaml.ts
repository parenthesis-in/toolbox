/**
 * Pure JSON → YAML conversion built on js-yaml.
 *
 * Input is validated with the browser's JSON.parse and then serialised with
 * js-yaml's dump using a fixed, predictable configuration: double quotes when
 * quoting is required, no anchors or aliases (JSON trees are acyclic), a line
 * width of 80 and the requested indentation. JSON.parse only yields plain
 * objects, arrays, strings, finite numbers, booleans and null, so every value
 * maps cleanly onto YAML without custom tags.
 */

import { dump } from 'js-yaml';
import { describeJsonParseError } from './json-formatter';

export type JsonToYamlIndent = 2 | 4;

export interface JsonToYamlOptions {
  /** Spaces per indentation level. Defaults to 2. */
  indent?: JsonToYamlIndent;
  /** Sort mapping keys A–Z at every level; lists keep their order. Defaults to false. */
  sortKeys?: boolean;
  /** Wrap every string value in double quotes, even unambiguous ones. Defaults to false. */
  quoteAllStrings?: boolean;
}

export type JsonToYamlTopLevelType = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';

export interface JsonToYamlStats {
  /** UTF-8 bytes in the JSON input. */
  inputBytes: number;
  /** UTF-8 bytes in the YAML output, including its trailing newline. */
  outputBytes: number;
  /** Number of lines in the YAML output, ignoring the final newline. */
  lines: number;
  topLevelType: JsonToYamlTopLevelType;
  /** Total key/value pairs inside objects, including nested ones. */
  keys: number;
  objects: number;
  arrays: number;
  /** Number of nested containers; 1 for `{"a":1}`, 0 for a top-level scalar. */
  depth: number;
}

export interface JsonToYamlStructure {
  topLevelType: JsonToYamlTopLevelType;
  keys: number;
  objects: number;
  arrays: number;
  depth: number;
}

export interface JsonToYamlSuccess {
  ok: true;
  output: string;
  stats: JsonToYamlStats;
}

export interface JsonToYamlFailure {
  ok: false;
  error: string;
  /** 1-based line of the syntax error, when it can be located. */
  line?: number;
  /** 1-based column of the syntax error, when it can be located. */
  column?: number;
  /** Trimmed source line containing the problem, for display under the error. */
  snippet?: string;
}

export type JsonToYamlResult = JsonToYamlSuccess | JsonToYamlFailure;

export const JSON_TO_YAML_SAMPLE = `{
  "service": "toolbox-api",
  "version": "1.2.0",
  "enabled": true,
  "maintenance": null,
  "owner": {
    "name": "Ada Lovelace",
    "email": "ada@example.com",
    "roles": ["admin", "developer"]
  },
  "ports": [8080, 8443, 443],
  "notes": "Runs fully in the browser.\\nNo uploads, no sign-up.",
  "labels": {
    "app.kubernetes.io/name": "toolbox",
    "tier": "backend",
    "releaseChannel": "true",
    "buildId": "0123"
  },
  "workers": [
    { "name": "primary", "concurrency": 4, "timeoutSeconds": 30 },
    { "name": "backup", "concurrency": 1, "timeoutSeconds": 60 }
  ]
}`;

function utf8Length(text: string): number {
  return new TextEncoder().encode(text).length;
}

/** Classify a JSON value by its top-level type. */
export function getJsonTopLevelType(value: unknown): JsonToYamlTopLevelType {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'string') return 'string';
  if (typeof value === 'number') return 'number';
  if (typeof value === 'boolean') return 'boolean';
  return 'object';
}

/** Count keys, objects, arrays and nesting depth for a parsed JSON value. */
export function collectJsonStructure(value: unknown): JsonToYamlStructure {
  const structure: JsonToYamlStructure = {
    topLevelType: getJsonTopLevelType(value),
    keys: 0,
    objects: 0,
    arrays: 0,
    depth: 0,
  };

  function visit(node: unknown, containerDepth: number): void {
    if (Array.isArray(node)) {
      const depth = containerDepth + 1;
      if (depth > structure.depth) structure.depth = depth;
      structure.arrays += 1;
      for (const item of node) visit(item, depth);
    } else if (node !== null && typeof node === 'object') {
      const depth = containerDepth + 1;
      if (depth > structure.depth) structure.depth = depth;
      structure.objects += 1;
      const record = node as Record<string, unknown>;
      for (const key of Object.keys(record)) {
        structure.keys += 1;
        visit(record[key], depth);
      }
    }
  }

  visit(value, 0);
  return structure;
}

/** Count lines in YAML output that ends with a trailing newline. */
export function countYamlLines(output: string): number {
  if (output.length === 0) return 0;
  return output.replace(/\n$/, '').split('\n').length;
}

function describeDumpError(error: unknown): JsonToYamlFailure {
  if (error instanceof RangeError) {
    return {
      ok: false,
      error: 'This JSON is nested too deeply to convert. Simplify the structure and try again.',
    };
  }
  return {
    ok: false,
    error: error instanceof Error && error.message ? error.message : 'Could not convert the JSON to YAML.',
  };
}

/**
 * Parse JSON and render it as YAML.
 *
 * Returns a discriminated result: on success the YAML document plus size and
 * structure statistics; on failure a readable message with the 1-based line
 * and column of the first JSON syntax error whenever it can be located.
 */
export function jsonToYaml(input: string, options: JsonToYamlOptions = {}): JsonToYamlResult {
  if (input.trim().length === 0) {
    return { ok: false, error: 'Paste some JSON to convert, or load the sample.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(input);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid JSON';
    return describeJsonParseError(input, message);
  }

  const indent: JsonToYamlIndent = options.indent === 4 ? 4 : 2;

  try {
    // js-yaml 5 names the quoting option `quoteStyle` (values: 'single' | 'double').
    const output = dump(parsed, {
      indent,
      lineWidth: 80,
      noRefs: true,
      sortKeys: options.sortKeys === true,
      quoteStyle: 'double',
      forceQuotes: options.quoteAllStrings === true,
    });
    const structure = collectJsonStructure(parsed);
    return {
      ok: true,
      output,
      stats: {
        ...structure,
        inputBytes: utf8Length(input),
        outputBytes: utf8Length(output),
        lines: countYamlLines(output),
      },
    };
  } catch (error) {
    return describeDumpError(error);
  }
}
