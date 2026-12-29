/**
 * Pure JSON Schema inference helpers for the JSON Schema Generator tool.
 * Everything here operates on plain parsed JSON values — no DOM, no network.
 */

import { describeJsonParseError } from './json-formatter';

export type SchemaDraft = '2020-12' | 'draft-07';

export interface JsonSchemaOptions {
  /** Which JSON Schema draft URL to place in the root `$schema` keyword. */
  draft: SchemaDraft;
  /**
   * When true, object schemas include a `required` array: every key for a single
   * object, or keys present in every element for objects merged from an array.
   * When false, `required` is omitted completely.
   */
  allPropertiesRequired: boolean;
  /**
   * When false, every object schema receives `"additionalProperties": false`.
   * When true, the keyword is left out so extra properties remain allowed.
   */
  additionalProperties: boolean;
  /** Detect conservative string formats (email, date-time, date, time, uri, uuid, ipv4). */
  detectFormats: boolean;
}

export const JSON_SCHEMA_OPTIONS: JsonSchemaOptions = {
  draft: '2020-12',
  allPropertiesRequired: true,
  additionalProperties: true,
  detectFormats: true,
};

export const SCHEMA_DRAFT_URLS: Record<SchemaDraft, string> = {
  '2020-12': 'https://json-schema.org/draft/2020-12/schema',
  'draft-07': 'http://json-schema.org/draft-07/schema#',
};

export type JsonSchema = Record<string, unknown>;

export interface JsonSchemaStats {
  /** Object properties declared across the whole schema. */
  properties: number;
  /** Deepest schema level; the root schema counts as level 1. */
  maxDepth: number;
  /** Total keys listed inside `required` arrays. */
  required: number;
  /** Distinct string formats emitted, in first-seen order. */
  formats: string[];
}

export interface JsonSchemaSuccess {
  ok: true;
  schema: JsonSchema;
  output: string;
  stats: JsonSchemaStats;
}

export interface JsonSchemaFailure {
  ok: false;
  error: string;
  line?: number;
  column?: number;
  snippet?: string;
}

export type JsonSchemaResult = JsonSchemaSuccess | JsonSchemaFailure;

/** Realistic sample covering nested objects, arrays of objects, all primitive types and every detected format. */
export const SAMPLE_JSON = `{
  "id": "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
  "name": "Ada Lovelace",
  "email": "ada@example.com",
  "website": "https://example.com/ada",
  "isActive": true,
  "lastLoginAt": null,
  "createdAt": "2026-12-29T09:30:00Z",
  "birthDate": "1990-12-10",
  "loyaltyScore": 4.75,
  "lastSeenIp": "203.0.113.42",
  "address": {
    "city": "London",
    "postcode": "E1 6AN",
    "coordinates": {
      "lat": 51.5155,
      "lng": -0.0722
    }
  },
  "orders": [
    {
      "orderId": 1001,
      "total": 49.9,
      "placedAt": "2026-12-20T14:05:00Z",
      "shipped": false,
      "coupon": "WELCOME10"
    },
    {
      "orderId": 1002,
      "total": 12.5,
      "placedAt": "2026-12-22T08:15:00Z",
      "shipped": true
    }
  ],
  "preferences": {
    "theme": "dark",
    "quietHoursStart": "22:00:00Z"
  },
  "tags": ["vip", "early-adopter"],
  "metadata": {}
}`;

/* ------------------------------------------------------------------ */
/* String format heuristics (deliberately conservative)                */
/* ------------------------------------------------------------------ */

const EMAIL_RE =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:[Zz]|[+-](\d{2}):(\d{2}))$/;
const DATE_TIME_RE =
  /^(\d{4})-(\d{2})-(\d{2})[Tt ](\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:[Zz]|[+-](\d{2}):(\d{2}))$/;
const URI_RE = /^[A-Za-z][A-Za-z0-9+.-]*:\/\/[^\s/?#]+(?:[/?#][^\s]*)?$/;
const IPV4_RE = /^(?:(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)$/;

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 100 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year && probe.getUTCMonth() === month - 1 && probe.getUTCDate() === day
  );
}

/**
 * Return the JSON Schema `format` that fits a string, or null when unsure.
 * Checks run from most specific to least specific:
 * uuid → date-time → date → time → email → uri → ipv4.
 */
export function detectStringFormat(value: string): string | null {
  if (UUID_RE.test(value)) return 'uuid';

  const dateTime = DATE_TIME_RE.exec(value);
  if (dateTime) {
    const [, year, month, day, hour, minute, second, offsetHour, offsetMinute] = dateTime;
    const validDate = isValidCalendarDate(Number(year), Number(month), Number(day));
    const validTime = Number(hour) <= 23 && Number(minute) <= 59 && Number(second) <= 59;
    const validOffset =
      offsetHour === undefined || (Number(offsetHour) <= 23 && Number(offsetMinute) <= 59);
    return validDate && validTime && validOffset ? 'date-time' : null;
  }

  const date = DATE_RE.exec(value);
  if (date) {
    return isValidCalendarDate(Number(date[1]), Number(date[2]), Number(date[3])) ? 'date' : null;
  }

  const time = TIME_RE.exec(value);
  if (time) {
    const [, hour, minute, second, offsetHour, offsetMinute] = time;
    const validTime = Number(hour) <= 23 && Number(minute) <= 59 && Number(second) <= 59;
    const validOffset = offsetHour === undefined || (Number(offsetHour) <= 23 && Number(offsetMinute) <= 59);
    return validTime && validOffset ? 'time' : null;
  }

  if (EMAIL_RE.test(value)) return 'email';
  if (URI_RE.test(value)) return 'uri';
  if (IPV4_RE.test(value)) return 'ipv4';
  return null;
}

function commonStringFormat(values: string[]): string | null {
  let shared: string | null = null;
  for (let index = 0; index < values.length; index += 1) {
    const format = detectStringFormat(values[index]);
    if (!format) return null;
    if (index === 0) shared = format;
    else if (format !== shared) return null;
  }
  return shared;
}

/* ------------------------------------------------------------------ */
/* Inference                                                           */
/* ------------------------------------------------------------------ */

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isPrimitive(value: unknown): boolean {
  return (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  );
}

function inferPrimitives(values: unknown[], options: JsonSchemaOptions): JsonSchema {
  const types = new Set<string>();
  const strings: string[] = [];

  for (const value of values) {
    if (value === null) {
      types.add('null');
    } else if (typeof value === 'string') {
      types.add('string');
      strings.push(value);
    } else if (typeof value === 'number') {
      types.add(Number.isInteger(value) ? 'integer' : 'number');
    } else if (typeof value === 'boolean') {
      types.add('boolean');
    }
  }

  // "number" already accepts integers, so a mix of integer and float collapses to "number".
  if (types.has('number')) types.delete('integer');

  const sorted = [...types].sort();
  if (sorted.length === 0) return {};

  if (sorted.length === 1 && sorted[0] === 'string') {
    if (options.detectFormats && strings.length > 0) {
      const format = commonStringFormat(strings);
      if (format) return { type: 'string', format };
    }
    return { type: 'string' };
  }

  return sorted.length === 1 ? { type: sorted[0] } : { type: sorted };
}

function inferObjects(records: Record<string, unknown>[], options: JsonSchemaOptions): JsonSchema {
  const keys: string[] = [];
  const seen = new Set<string>();
  for (const record of records) {
    for (const key of Object.keys(record)) {
      if (!seen.has(key)) {
        seen.add(key);
        keys.push(key);
      }
    }
  }

  const properties: Record<string, JsonSchema> = {};
  for (const key of keys) {
    const values: unknown[] = [];
    for (const record of records) {
      if (Object.prototype.hasOwnProperty.call(record, key)) values.push(record[key]);
    }
    properties[key] = inferFromValues(values, options);
  }

  const schema: JsonSchema = { type: 'object', properties };

  if (options.allPropertiesRequired) {
    const required = keys.filter((key) =>
      records.every((record) => Object.prototype.hasOwnProperty.call(record, key)),
    );
    if (required.length > 0) schema.required = required;
  }

  if (!options.additionalProperties) schema.additionalProperties = false;
  return schema;
}

function inferArrays(items: unknown[][], options: JsonSchemaOptions): JsonSchema {
  const flattened: unknown[] = [];
  for (const item of items) {
    for (const value of item) flattened.push(value);
  }
  if (flattened.length === 0) return { type: 'array' };
  return { type: 'array', items: inferFromValues(flattened, options) };
}

function inferFromValues(values: unknown[], options: JsonSchemaOptions): JsonSchema {
  if (values.length === 0) return {};

  let allPrimitive = true;
  let allObjects = true;
  let allArrays = true;
  for (const value of values) {
    if (!isPrimitive(value)) allPrimitive = false;
    if (!isRecord(value)) allObjects = false;
    if (!Array.isArray(value)) allArrays = false;
  }

  if (allObjects) return inferObjects(values as Record<string, unknown>[], options);
  if (allArrays) return inferArrays(values as unknown[][], options);
  if (allPrimitive) return inferPrimitives(values, options);

  // Mixed categories (for example objects alongside strings): one anyOf branch
  // per category, in first-seen order, with branches of the same kind merged.
  const primitives: unknown[] = [];
  const objects: Record<string, unknown>[] = [];
  const arrays: unknown[][] = [];
  const order: Array<'primitive' | 'object' | 'array'> = [];

  for (const value of values) {
    if (Array.isArray(value)) {
      if (!order.includes('array')) order.push('array');
      arrays.push(value);
    } else if (isRecord(value)) {
      if (!order.includes('object')) order.push('object');
      objects.push(value);
    } else {
      if (!order.includes('primitive')) order.push('primitive');
      primitives.push(value);
    }
  }

  const branches: JsonSchema[] = [];
  for (const kind of order) {
    if (kind === 'primitive' && primitives.length > 0) branches.push(inferPrimitives(primitives, options));
    else if (kind === 'object' && objects.length > 0) branches.push(inferObjects(objects, options));
    else if (kind === 'array' && arrays.length > 0) branches.push(inferArrays(arrays, options));
  }

  if (branches.length === 1) return branches[0];
  return { anyOf: branches };
}

/**
 * Infer a JSON Schema body (without `$schema`) for an already-parsed JSON value.
 * Deterministic: source key order is preserved and type unions are sorted.
 */
export function inferSchema(
  value: unknown,
  options: JsonSchemaOptions = JSON_SCHEMA_OPTIONS,
): JsonSchema {
  return inferFromValues([value], options);
}

/** Walk a schema and collect property, depth, required and format statistics. */
export function collectSchemaStats(schema: JsonSchema): JsonSchemaStats {
  const stats: JsonSchemaStats = { properties: 0, maxDepth: 0, required: 0, formats: [] };
  const seenFormats = new Set<string>();

  function visit(node: unknown, depth: number): void {
    if (!isRecord(node)) return;
    if (depth > stats.maxDepth) stats.maxDepth = depth;

    if (typeof node.format === 'string' && !seenFormats.has(node.format)) {
      seenFormats.add(node.format);
      stats.formats.push(node.format);
    }

    if (Array.isArray(node.required)) {
      for (const key of node.required) {
        if (typeof key === 'string') stats.required += 1;
      }
    }

    const properties = node.properties;
    if (isRecord(properties)) {
      for (const key of Object.keys(properties)) {
        stats.properties += 1;
        visit(properties[key], depth + 1);
      }
    }

    if (isRecord(node.items)) visit(node.items, depth + 1);
    if (Array.isArray(node.anyOf)) {
      for (const branch of node.anyOf) visit(branch, depth + 1);
    }
  }

  visit(schema, 1);
  return stats;
}

/**
 * Parse sample JSON and generate a pretty-printed JSON Schema for it.
 * Invalid JSON returns a friendly failure with 1-based line and column when locatable.
 */
export function generateJsonSchema(
  input: string,
  options: JsonSchemaOptions = JSON_SCHEMA_OPTIONS,
): JsonSchemaResult {
  const source = input.trim();
  if (!source) return { ok: false, error: 'Paste some JSON to get started.' };

  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch (error) {
    const failure = describeJsonParseError(source, (error as Error).message);
    return {
      ok: false,
      error: failure.error,
      ...(failure.line !== undefined ? { line: failure.line } : {}),
      ...(failure.column !== undefined ? { column: failure.column } : {}),
      ...(failure.snippet !== undefined ? { snippet: failure.snippet } : {}),
    };
  }

  const inferred = inferSchema(parsed, options);
  const schema: JsonSchema = { $schema: SCHEMA_DRAFT_URLS[options.draft], ...inferred };
  const output = JSON.stringify(schema, null, 2);
  const stats = collectSchemaStats(schema);
  return { ok: true, schema, output, stats };
}
