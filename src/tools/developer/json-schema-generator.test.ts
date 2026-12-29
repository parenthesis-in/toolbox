import { describe, expect, it } from 'vitest';
import {
  collectSchemaStats,
  detectStringFormat,
  generateJsonSchema,
  inferSchema,
  JSON_SCHEMA_OPTIONS,
  SAMPLE_JSON,
  SCHEMA_DRAFT_URLS,
  type JsonSchemaOptions,
} from './json-schema-generator';

function withOptions(overrides: Partial<JsonSchemaOptions>): JsonSchemaOptions {
  return { ...JSON_SCHEMA_OPTIONS, ...overrides };
}

describe('JSON_SCHEMA_OPTIONS defaults', () => {
  it('uses 2020-12, requires all properties, allows extra keys and detects formats', () => {
    expect(JSON_SCHEMA_OPTIONS).toEqual({
      draft: '2020-12',
      allPropertiesRequired: true,
      additionalProperties: true,
      detectFormats: true,
    });
    expect(SCHEMA_DRAFT_URLS['2020-12']).toBe('https://json-schema.org/draft/2020-12/schema');
    expect(SCHEMA_DRAFT_URLS['draft-07']).toBe('http://json-schema.org/draft-07/schema#');
  });
});

describe('inferSchema – primitives', () => {
  it('maps strings, integers, floats, booleans and null', () => {
    expect(inferSchema('hello')).toEqual({ type: 'string' });
    expect(inferSchema(42)).toEqual({ type: 'integer' });
    expect(inferSchema(-7)).toEqual({ type: 'integer' });
    expect(inferSchema(0)).toEqual({ type: 'integer' });
    expect(inferSchema(4.75)).toEqual({ type: 'number' });
    expect(inferSchema(1e3)).toEqual({ type: 'integer' });
    expect(inferSchema(true)).toEqual({ type: 'boolean' });
    expect(inferSchema(false)).toEqual({ type: 'boolean' });
    expect(inferSchema(null)).toEqual({ type: 'null' });
  });

  it('handles empty root objects and empty root arrays', () => {
    expect(inferSchema({})).toEqual({ type: 'object', properties: {} });
    expect(inferSchema([])).toEqual({ type: 'array' });
  });
});

describe('inferSchema – objects', () => {
  it('lists nested properties in source order with every key required', () => {
    const schema = inferSchema({
      name: 'Ada',
      age: 36,
      address: { city: 'London', zip: 'E1' },
    });
    expect(schema).toEqual({
      type: 'object',
      properties: {
        name: { type: 'string' },
        age: { type: 'integer' },
        address: {
          type: 'object',
          properties: { city: { type: 'string' }, zip: { type: 'string' } },
          required: ['city', 'zip'],
        },
      },
      required: ['name', 'age', 'address'],
    });
    expect(Object.keys(schema.properties as Record<string, unknown>)).toEqual(['name', 'age', 'address']);
  });

  it('omits required everywhere when allPropertiesRequired is off', () => {
    const schema = inferSchema(
      { a: 1, b: { c: true }, list: [{ x: 1 }, { y: 2 }] },
      withOptions({ allPropertiesRequired: false }),
    );
    expect(schema).toEqual({
      type: 'object',
      properties: {
        a: { type: 'integer' },
        b: { type: 'object', properties: { c: { type: 'boolean' } } },
        list: {
          type: 'array',
          items: {
            type: 'object',
            properties: { x: { type: 'integer' }, y: { type: 'integer' } },
          },
        },
      },
    });
    expect(JSON.stringify(schema)).not.toContain('required');
  });

  it('adds additionalProperties: false to every object when requested', () => {
    const schema = inferSchema(
      { a: 1, nested: { b: 2 }, list: [{ x: 1 }, { y: 2 }] },
      withOptions({ additionalProperties: false }),
    );
    expect(schema).toEqual({
      type: 'object',
      properties: {
        a: { type: 'integer' },
        nested: {
          type: 'object',
          properties: { b: { type: 'integer' } },
          required: ['b'],
          additionalProperties: false,
        },
        list: {
          type: 'array',
          items: {
            type: 'object',
            properties: { x: { type: 'integer' }, y: { type: 'integer' } },
            additionalProperties: false,
          },
        },
      },
      required: ['a', 'nested', 'list'],
      additionalProperties: false,
    });
    expect('additionalProperties' in inferSchema({ a: 1 })).toBe(false);
  });

  it('keeps an empty object schema clean when additionalProperties is false', () => {
    expect(inferSchema({ meta: {} }, withOptions({ additionalProperties: false }))).toEqual({
      type: 'object',
      properties: {
        meta: { type: 'object', properties: {}, additionalProperties: false },
      },
      required: ['meta'],
      additionalProperties: false,
    });
  });
});

describe('inferSchema – arrays', () => {
  it('wraps homogeneous primitive arrays', () => {
    expect(inferSchema([1, 2, 3])).toEqual({ type: 'array', items: { type: 'integer' } });
    expect(inferSchema([1, 2.5, 3])).toEqual({ type: 'array', items: { type: 'number' } });
    expect(inferSchema(['a', 'b'])).toEqual({ type: 'array', items: { type: 'string' } });
    expect(inferSchema([true, false])).toEqual({ type: 'array', items: { type: 'boolean' } });
    expect(inferSchema([null, null])).toEqual({ type: 'array', items: { type: 'null' } });
  });

  it('returns a bare array schema for empty arrays', () => {
    expect(inferSchema({ tags: [] })).toEqual({
      type: 'object',
      properties: { tags: { type: 'array' } },
      required: ['tags'],
    });
  });

  it('unions heterogeneous primitive types in sorted unique order', () => {
    expect(inferSchema(['a', 1, true, null])).toEqual({
      type: 'array',
      items: { type: ['boolean', 'integer', 'null', 'string'] },
    });
    expect(inferSchema([1.5, 'a', null])).toEqual({
      type: 'array',
      items: { type: ['null', 'number', 'string'] },
    });
    expect(inferSchema([1, 'a', 2.5])).toEqual({
      type: 'array',
      items: { type: ['number', 'string'] },
    });
    expect(inferSchema([true, true, null])).toEqual({
      type: 'array',
      items: { type: ['boolean', 'null'] },
    });
  });

  it('merges array-of-object properties and keeps only common keys as required', () => {
    const schema = inferSchema({
      items: [
        { id: 1, name: 'a' },
        { id: 2, price: 3.5, name: 'b' },
      ],
    });
    expect(schema).toEqual({
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'integer' },
              name: { type: 'string' },
              price: { type: 'number' },
            },
            required: ['id', 'name'],
          },
        },
      },
      required: ['items'],
    });
  });

  it('merges nested objects and conflicting property types across array items', () => {
    const schema = inferSchema([
      { customer: { name: 'A' }, v: 1 },
      { customer: { name: 'B', vip: true }, v: 'x', total: 10 },
      { customer: { name: 'C' }, v: null },
    ]);
    expect(schema).toEqual({
      type: 'array',
      items: {
        type: 'object',
        properties: {
          customer: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              vip: { type: 'boolean' },
            },
            required: ['name'],
          },
          v: { type: ['integer', 'null', 'string'] },
          total: { type: 'integer' },
        },
        required: ['customer', 'v'],
      },
    });
  });

  it('merges integer and float values for the same key into number', () => {
    expect(inferSchema([{ v: 1 }, { v: 2.5 }])).toEqual({
      type: 'array',
      items: {
        type: 'object',
        properties: { v: { type: 'number' } },
        required: ['v'],
      },
    });
  });

  it('merges nested arrays and ignores empty elements when flattening', () => {
    expect(inferSchema([[1, 2], [3.5]])).toEqual({
      type: 'array',
      items: { type: 'array', items: { type: 'number' } },
    });
    expect(inferSchema([[], [1, 2], []])).toEqual({
      type: 'array',
      items: { type: 'array', items: { type: 'integer' } },
    });
    expect(inferSchema([[], []])).toEqual({ type: 'array', items: { type: 'array' } });
    expect(inferSchema([[1], ['a', null]])).toEqual({
      type: 'array',
      items: {
        type: 'array',
        items: { type: ['integer', 'null', 'string'] },
      },
    });
  });

  it('uses anyOf when array elements mix structural categories', () => {
    expect(inferSchema([{ a: 1 }, 'x', 2])).toEqual({
      type: 'array',
      items: {
        anyOf: [
          {
            type: 'object',
            properties: { a: { type: 'integer' } },
            required: ['a'],
          },
          { type: ['integer', 'string'] },
        ],
      },
    });

    expect(inferSchema([1, [2], { a: true }])).toEqual({
      type: 'array',
      items: {
        anyOf: [
          { type: 'integer' },
          { type: 'array', items: { type: 'integer' } },
          {
            type: 'object',
            properties: { a: { type: 'boolean' } },
            required: ['a'],
          },
        ],
      },
    });
  });

  it('merges objects and arrays separately within an anyOf union', () => {
    expect(inferSchema([{ a: 1 }, 'x', { b: 2 }])).toEqual({
      type: 'array',
      items: {
        anyOf: [
          {
            type: 'object',
            properties: { a: { type: 'integer' }, b: { type: 'integer' } },
          },
          { type: 'string' },
        ],
      },
    });
  });

  it('applies additionalProperties: false inside anyOf branches', () => {
    const schema = inferSchema([{ a: 1 }, 'x'], withOptions({ additionalProperties: false }));
    expect(schema).toEqual({
      type: 'array',
      items: {
        anyOf: [
          {
            type: 'object',
            properties: { a: { type: 'integer' } },
            required: ['a'],
            additionalProperties: false,
          },
          { type: 'string' },
        ],
      },
    });
  });
});

describe('detectStringFormat', () => {
  it('recognises all seven supported formats', () => {
    expect(detectStringFormat('ada@example.com')).toBe('email');
    expect(detectStringFormat('2026-12-29T09:30:00Z')).toBe('date-time');
    expect(detectStringFormat('2026-12-29T09:30:00.123+05:30')).toBe('date-time');
    expect(detectStringFormat('2026-12-29')).toBe('date');
    expect(detectStringFormat('22:00:00Z')).toBe('time');
    expect(detectStringFormat('22:00:00+05:30')).toBe('time');
    expect(detectStringFormat('https://example.com/ada?x=1#top')).toBe('uri');
    expect(detectStringFormat('3f2504e0-4f89-41d3-9a0c-0305e82c3301')).toBe('uuid');
    expect(detectStringFormat('3F2504E0-4F89-41D3-9A0C-0305E82C3301')).toBe('uuid');
    expect(detectStringFormat('203.0.113.42')).toBe('ipv4');
    expect(detectStringFormat('0.0.0.0')).toBe('ipv4');
  });

  it('stays conservative and leaves doubtful strings without a format', () => {
    expect(detectStringFormat('plain text')).toBeNull();
    expect(detectStringFormat('hello')).toBeNull();
    expect(detectStringFormat('')).toBeNull();
    // Emails need a dotted domain with an alphabetic TLD.
    expect(detectStringFormat('ada@localhost')).toBeNull();
    expect(detectStringFormat('ada@example.c')).toBeNull();
    expect(detectStringFormat('ada@example.123')).toBeNull();
    // Dates must exist on the calendar and avoid out-of-range parts.
    expect(detectStringFormat('2026-02-30')).toBeNull();
    expect(detectStringFormat('2026-02-29')).toBeNull();
    expect(detectStringFormat('2024-02-29')).toBe('date');
    expect(detectStringFormat('2026-13-01')).toBeNull();
    expect(detectStringFormat('2026-02-30T09:30:00Z')).toBeNull();
    expect(detectStringFormat('2026-12-29T25:00:00Z')).toBeNull();
    // Times and date-times require an explicit offset.
    expect(detectStringFormat('22:00:00')).toBeNull();
    expect(detectStringFormat('2026-12-29T09:30:00')).toBeNull();
    expect(detectStringFormat('24:00:00Z')).toBeNull();
    // URIs require a scheme and an authority after ://.
    expect(detectStringFormat('example.com/ada')).toBeNull();
    expect(detectStringFormat('https://')).toBeNull();
    expect(detectStringFormat('mailto:ada@example.com')).toBeNull();
    // UUIDs require a valid version (1–8) and variant nibble (8, 9, a or b).
    expect(detectStringFormat('3f2504e0-4f89-01d3-9a0c-0305e82c3301')).toBeNull();
    expect(detectStringFormat('3f2504e0-4f89-41d3-7a0c-0305e82c3301')).toBeNull();
    expect(detectStringFormat('3f2504e0-4f89-41d3-9a0c-0305e82c330')).toBeNull();
    // IPv4 octets are range-checked and leading zeros are rejected.
    expect(detectStringFormat('256.1.1.1')).toBeNull();
    expect(detectStringFormat('1.2.3')).toBeNull();
    expect(detectStringFormat('01.2.3.4')).toBeNull();
    expect(detectStringFormat('1.2.3.4.5')).toBeNull();
  });
});

describe('inferSchema – string formats', () => {
  it('adds format when detection is on and drops it when detection is off', () => {
    const on = inferSchema({ email: 'ada@example.com', id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301' });
    expect(on).toEqual({
      type: 'object',
      properties: {
        email: { type: 'string', format: 'email' },
        id: { type: 'string', format: 'uuid' },
      },
      required: ['email', 'id'],
    });

    const off = inferSchema(
      { email: 'ada@example.com', id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301' },
      withOptions({ detectFormats: false }),
    );
    expect(off).toEqual({
      type: 'object',
      properties: {
        email: { type: 'string' },
        id: { type: 'string' },
      },
      required: ['email', 'id'],
    });
    expect(JSON.stringify(off)).not.toContain('format');
  });

  it('keeps a format for arrays only when every string shares it', () => {
    expect(inferSchema(['ada@example.com', 'grace@example.org'])).toEqual({
      type: 'array',
      items: { type: 'string', format: 'email' },
    });
    expect(inferSchema(['ada@example.com', 'https://example.com'])).toEqual({
      type: 'array',
      items: { type: 'string' },
    });
    expect(inferSchema(['ada@example.com', 'not an email'])).toEqual({
      type: 'array',
      items: { type: 'string' },
    });
  });

  it('drops format when strings are mixed with other primitive types', () => {
    expect(inferSchema(['ada@example.com', 1])).toEqual({
      type: 'array',
      items: { type: ['integer', 'string'] },
    });
    expect(inferSchema(['ada@example.com', null])).toEqual({
      type: 'array',
      items: { type: ['null', 'string'] },
    });
  });
});

describe('generateJsonSchema', () => {
  it('prefixes the 2020-12 draft URL and pretty-prints with 2 spaces', () => {
    const result = generateJsonSchema('{"name":"Ada"}');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.schema).toEqual({
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      properties: { name: { type: 'string' } },
      required: ['name'],
    });
    expect(Object.keys(result.schema)[0]).toBe('$schema');
    expect(result.output).toBe(
      [
        '{',
        '  "$schema": "https://json-schema.org/draft/2020-12/schema",',
        '  "type": "object",',
        '  "properties": {',
        '    "name": {',
        '      "type": "string"',
        '    }',
        '  },',
        '  "required": [',
        '    "name"',
        '  ]',
        '}',
      ].join('\n'),
    );
    expect(JSON.parse(result.output)).toEqual(result.schema);
  });

  it('supports Draft 7 for the $schema keyword', () => {
    const result = generateJsonSchema('{"a":1}', withOptions({ draft: 'draft-07' }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.schema.$schema).toBe('http://json-schema.org/draft-07/schema#');
    expect(result.output).toContain('"$schema": "http://json-schema.org/draft-07/schema#"');
  });

  it('applies all options together deterministically', () => {
    const input = '{"id":1,"tags":["a"],"nested":{"flag":true}}';
    const options = withOptions({
      draft: 'draft-07',
      allPropertiesRequired: false,
      additionalProperties: false,
      detectFormats: false,
    });
    const first = generateJsonSchema(input, options);
    const second = generateJsonSchema(input, options);
    expect(first).toEqual(second);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(JSON.parse(first.output)).toEqual({
      $schema: 'http://json-schema.org/draft-07/schema#',
      type: 'object',
      properties: {
        id: { type: 'integer' },
        tags: { type: 'array', items: { type: 'string' } },
        nested: {
          type: 'object',
          properties: { flag: { type: 'boolean' } },
          additionalProperties: false,
        },
      },
      additionalProperties: false,
    });
  });

  it('works for root primitives, arrays and null', () => {
    expect(generateJsonSchema('[]')).toMatchObject({
      ok: true,
      schema: { $schema: SCHEMA_DRAFT_URLS['2020-12'], type: 'array' },
    });
    expect(generateJsonSchema('null')).toMatchObject({
      ok: true,
      schema: { type: 'null' },
    });
    expect(generateJsonSchema('"ada@example.com"')).toMatchObject({
      ok: true,
      schema: { type: 'string', format: 'email' },
    });
  });

  it('reports empty input without throwing', () => {
    expect(generateJsonSchema('   \n ')).toEqual({ ok: false, error: 'Paste some JSON to get started.' });
  });

  it('reports invalid JSON with a friendly line and column', () => {
    const single = generateJsonSchema('{"name": }');
    expect(single.ok).toBe(false);
    if (single.ok) return;
    expect(single.error).toBe('Unexpected "}" — expected a value');
    expect(single.line).toBe(1);
    expect(single.column).toBe(10);
    expect(single.snippet).toBe('{"name": }');

    const multiline = generateJsonSchema('{\n  "a": 1,\n  "b": [1, 2,]\n}');
    expect(multiline.ok).toBe(false);
    if (multiline.ok) return;
    expect(multiline.error).toContain('Trailing commas');
    expect(multiline.line).toBe(3);
    expect(multiline.column).toBe(14);
    expect(multiline.snippet).toBe('"b": [1, 2,]');

    const unquoted = generateJsonSchema('{\n  oops: 1\n}');
    expect(unquoted.ok).toBe(false);
    if (unquoted.ok) return;
    expect(unquoted.line).toBe(2);
    expect(unquoted.column).toBe(3);
    expect(unquoted.error).toContain('double-quoted property name');
  });
});

describe('statistics', () => {
  it('counts properties, required keys, max depth and formats', () => {
    const result = generateJsonSchema(
      '{"a":1,"b":{"c":"x@y.co","d":[1,2]},"e":[]}',
      withOptions({ additionalProperties: false }),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.stats).toEqual({
      properties: 5,
      maxDepth: 4,
      required: 5,
      formats: ['email'],
    });
  });

  it('deduplicates repeated formats in first-seen order', () => {
    const result = generateJsonSchema(
      '{"id":"3f2504e0-4f89-41d3-9a0c-0305e82c3301","backup":{"email":"a@b.co"},"email":"c@d.co"}',
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.stats.formats).toEqual(['uuid', 'email']);
  });

  it('collects stats directly from a schema body', () => {
    const stats = collectSchemaStats(inferSchema([{ a: '203.0.113.42' }, { a: '198.51.100.7' }]));
    expect(stats).toEqual({
      properties: 1,
      maxDepth: 3,
      required: 1,
      formats: ['ipv4'],
    });
  });

  it('reports zero stats for a schema without properties, formats or required keys', () => {
    const stats = collectSchemaStats(inferSchema([], withOptions({ allPropertiesRequired: false })));
    expect(stats).toEqual({ properties: 0, maxDepth: 1, required: 0, formats: [] });
  });
});

describe('SAMPLE_JSON', () => {
  it('is valid JSON covering nested objects, arrays, primitives, null and all formats', () => {
    const parsed: unknown = JSON.parse(SAMPLE_JSON);
    expect(parsed).toBeTypeOf('object');
    const result = generateJsonSchema(SAMPLE_JSON);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.stats.formats).toEqual(['uuid', 'email', 'uri', 'date-time', 'date', 'ipv4', 'time']);
    expect(result.stats.formats).toHaveLength(7);
    expect(result.stats.properties).toBe(27);
    expect(result.stats.required).toBe(26);
    expect(result.stats.maxDepth).toBe(4);
    const schema = result.schema as {
      properties: Record<string, Record<string, unknown>>;
      required: string[];
    };
    expect(schema.properties.orders).toMatchObject({
      type: 'array',
      items: {
        type: 'object',
        required: ['orderId', 'total', 'placedAt', 'shipped'],
      },
    });
    expect(schema.properties.lastLoginAt).toEqual({ type: 'null' });
    expect(schema.properties.metadata).toEqual({ type: 'object', properties: {} });
    expect(schema.properties.tags).toEqual({
      type: 'array',
      items: { type: 'string' },
    });
    expect(schema.properties.preferences).toEqual({
      type: 'object',
      properties: {
        theme: { type: 'string' },
        quietHoursStart: { type: 'string', format: 'time' },
      },
      required: ['theme', 'quietHoursStart'],
    });
  });

  it('generates the same output on repeated runs', () => {
    const first = generateJsonSchema(SAMPLE_JSON);
    const second = generateJsonSchema(SAMPLE_JSON);
    expect(first).toEqual(second);
    expect(first.ok && first.output.endsWith('}')).toBe(true);
    expect(first.ok && first.output.split('\n').length > 40).toBe(true);
  });
});
