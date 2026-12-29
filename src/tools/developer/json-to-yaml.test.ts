import { describe, expect, it } from 'vitest';
import { load } from 'js-yaml';
import {
  JSON_TO_YAML_SAMPLE,
  collectJsonStructure,
  countYamlLines,
  getJsonTopLevelType,
  jsonToYaml,
} from './json-to-yaml';

function bytes(text: string): number {
  return new TextEncoder().encode(text).length;
}

describe('jsonToYaml', () => {
  it('converts nested objects and arrays with 2-space indentation by default', () => {
    const input = JSON.stringify({
      name: 'Toolbox',
      tools: [
        { slug: 'word-counter', offline: true },
        { slug: 'json-formatter', offline: true },
      ],
    });
    const result = jsonToYaml(input, {});
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.output).toBe(
      [
        'name: Toolbox',
        'tools:',
        '  - slug: word-counter',
        '    offline: true',
        '  - slug: json-formatter',
        '    offline: true',
        '',
      ].join('\n'),
    );
    expect(result.output.endsWith('\n')).toBe(true);
    expect(result.stats).toMatchObject({
      topLevelType: 'object',
      keys: 6,
      objects: 3,
      arrays: 1,
      depth: 3,
      lines: 6,
    });
    expect(load(result.output)).toEqual(JSON.parse(input));
  });

  it('supports 2-space and 4-space indentation', () => {
    const input = '{"server":{"host":"localhost","ports":[80,443]}}';
    const two = jsonToYaml(input, { indent: 2 });
    expect(two.ok && two.output).toBe('server:\n  host: localhost\n  ports:\n    - 80\n    - 443\n');
    const four = jsonToYaml(input, { indent: 4 });
    expect(four.ok && four.output).toBe('server:\n    host: localhost\n    ports:\n        - 80\n        - 443\n');
  });

  it('quotes strings that would otherwise be read as another YAML type', () => {
    const input = JSON.stringify({
      yes: 'yes',
      bool: 'true',
      nil: 'null',
      num: '0123',
      colon: 'a: b',
      hash: '#tag',
      empty: '',
      hex: '0x10',
    });
    const result = jsonToYaml(input);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.output).toBe(
      [
        '"yes": "yes"',
        'bool: "true"',
        'nil: "null"',
        'num: "0123"',
        'colon: "a: b"',
        'hash: "#tag"',
        'empty: ""',
        'hex: "0x10"',
        '',
      ].join('\n'),
    );
    expect(load(result.output)).toEqual(JSON.parse(input));
  });

  it('writes multi-line strings as literal block scalars', () => {
    const input = JSON.stringify({
      literal: 'line one\nline two\n',
      strip: 'no trailing newline',
      blank: 'a\n\nb',
    });
    const result = jsonToYaml(input);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.output).toBe(
      ['literal: |', '  line one', '  line two', 'strip: no trailing newline', 'blank: |-', '  a', '', '  b', ''].join(
        '\n',
      ),
    );
    expect(result.stats.lines).toBe(8);
    expect(load(result.output)).toEqual(JSON.parse(input));
  });

  it('handles keys with spaces, punctuation, quotes, newlines and __proto__', () => {
    const input = JSON.stringify({
      'key with space': 1,
      'a:b': 2,
      'quote"key': 3,
      true: 4,
      'line\nkey': 5,
      'café': 6,
    });
    const result = jsonToYaml(input);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.output).toContain('key with space: 1');
    expect(result.output).toContain('a:b: 2');
    expect(result.output).toContain('"true": 4');
    expect(result.output).toContain('? "line\\nkey"');
    expect(load(result.output)).toEqual(JSON.parse(input));

    const protoInput = '{"__proto__": {"polluted": true}, "a": 1}';
    const proto = jsonToYaml(protoInput);
    expect(proto.ok).toBe(true);
    if (!proto.ok) return;
    expect(proto.output).toBe('__proto__:\n  polluted: true\na: 1\n');
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    const parsed = load(proto.output) as Record<string, unknown>;
    expect(Object.prototype.hasOwnProperty.call(parsed, '__proto__')).toBe(true);
    expect(parsed.a).toBe(1);
  });

  it('sorts mapping keys recursively when sortKeys is enabled, keeping array order', () => {
    const input = JSON.stringify({
      b: 1,
      a: 2,
      c: { z: 1, m: 2, 10: 3, 2: 4 },
      arr: [3, 1, 2],
    });
    const result = jsonToYaml(input, { sortKeys: true });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.output).toBe(
      [
        'a: 2',
        'arr:',
        '  - 3',
        '  - 1',
        '  - 2',
        'b: 1',
        'c:',
        '  "10": 3',
        '  "2": 4',
        '  m: 2',
        '  z: 1',
        '',
      ].join('\n'),
    );
    expect(load(result.output)).toEqual(JSON.parse(input));
  });

  it('quotes every string value when quoteAllStrings is enabled', () => {
    const input = JSON.stringify({
      plain: 'hello',
      tricky: 'yes',
      multiline: 'line1\nline2\n',
      colon: 'a: b',
    });
    const result = jsonToYaml(input, { quoteAllStrings: true });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.output).toBe(
      ['plain: "hello"', 'tricky: "yes"', 'multiline: "line1\\nline2\\n"', 'colon: "a: b"', ''].join('\n'),
    );
    expect(load(result.output)).toEqual(JSON.parse(input));
  });

  it('handles JSON primitives at the root', () => {
    const cases: Array<{ input: string; output: string; type: string }> = [
      { input: '"hello"', output: 'hello\n', type: 'string' },
      { input: '"yes"', output: '"yes"\n', type: 'string' },
      { input: '""', output: '""\n', type: 'string' },
      { input: '42', output: '42\n', type: 'number' },
      { input: '-7.5', output: '-7.5\n', type: 'number' },
      { input: 'true', output: 'true\n', type: 'boolean' },
      { input: 'false', output: 'false\n', type: 'boolean' },
      { input: 'null', output: 'null\n', type: 'null' },
      { input: '[1,2]', output: '- 1\n- 2\n', type: 'array' },
      { input: '{}', output: '{}\n', type: 'object' },
      { input: '[]', output: '[]\n', type: 'array' },
      { input: '"a\\nb"', output: '|-\n  a\n  b\n', type: 'string' },
    ];
    for (const item of cases) {
      const result = jsonToYaml(item.input);
      expect(result.ok).toBe(true);
      if (!result.ok) continue;
      expect(result.output).toBe(item.output);
      expect(result.stats.topLevelType).toBe(item.type);
      expect(result.stats.keys).toBe(0);
      expect(result.stats.depth).toBe(item.type === 'array' || item.type === 'object' ? 1 : 0);
    }
  });

  it('handles null values and empty containers', () => {
    const input = JSON.stringify({ empty: {}, list: [], nothing: null });
    const result = jsonToYaml(input);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.output).toBe('empty: {}\nlist: []\nnothing: null\n');
    expect(result.stats).toMatchObject({
      topLevelType: 'object',
      keys: 3,
      objects: 2,
      arrays: 1,
      depth: 2,
      lines: 3,
    });
    expect(load(result.output)).toEqual(JSON.parse(input));
  });

  it('reports invalid JSON with a 1-based line and column and produces no output', () => {
    const missingValue = jsonToYaml('{\n  "a": 1,\n  "b": \n}');
    expect(missingValue.ok).toBe(false);
    if (!missingValue.ok) {
      expect(missingValue.line).toBe(4);
      expect(missingValue.column).toBe(1);
      expect(missingValue.error).toMatch(/expected a value/i);
      expect(missingValue.snippet).toBe('}');
      expect('output' in missingValue).toBe(false);
    }

    const trailingComma = jsonToYaml('{\n  "a": 1,\n  "b": 2,\n}');
    expect(trailingComma.ok).toBe(false);
    if (!trailingComma.ok) {
      expect(trailingComma.line).toBe(4);
      expect(trailingComma.column).toBe(1);
      expect(trailingComma.error).toMatch(/trailing commas/i);
    }

    const trailingGarbage = jsonToYaml('{"a": 1} extra');
    expect(trailingGarbage.ok).toBe(false);
    if (!trailingGarbage.ok) {
      expect(trailingGarbage.line).toBe(1);
      expect(trailingGarbage.column).toBe(10);
      expect(trailingGarbage.error).toMatch(/after the json value/i);
    }

    const unclosed = jsonToYaml('{\n  "a": 1,\n  "b": 2\n');
    expect(unclosed.ok).toBe(false);
    if (!unclosed.ok) {
      expect(unclosed.line).toBe(4);
      expect(unclosed.column).toBe(1);
      expect(unclosed.error).toMatch(/missing closing/i);
    }

    const leadingBlankLines = jsonToYaml('\n\n{"a": }');
    expect(leadingBlankLines.ok).toBe(false);
    if (!leadingBlankLines.ok) {
      expect(leadingBlankLines.line).toBe(3);
      expect(leadingBlankLines.column).toBe(7);
    }
  });

  it('reports empty and whitespace-only input gracefully', () => {
    const empty = jsonToYaml('');
    expect(empty.ok).toBe(false);
    if (!empty.ok) {
      expect(empty.error).toMatch(/paste some json/i);
      expect(empty.line).toBeUndefined();
      expect(empty.column).toBeUndefined();
    }
    const whitespace = jsonToYaml('   \n\t\n');
    expect(whitespace.ok).toBe(false);
    if (!whitespace.ok) expect(whitespace.error).toMatch(/paste some json/i);
  });

  it('reports accurate byte, line and structure statistics', () => {
    const input = '{\n  "a": 1,\n  "b": { "c": [1, { "d": 2 }] }\n}';
    const result = jsonToYaml(input);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.stats).toMatchObject({
      topLevelType: 'object',
      keys: 4,
      objects: 3,
      arrays: 1,
      depth: 4,
    });
    expect(result.stats.inputBytes).toBe(bytes(input));
    expect(result.stats.outputBytes).toBe(bytes(result.output));
    expect(result.stats.lines).toBe(result.output.replace(/\n$/, '').split('\n').length);
    expect(result.stats.lines).toBe(5);
    expect(result.output).toContain('b:\n  c:\n    - 1\n    - d: 2\n');
  });

  it('converts the bundled sample cleanly', () => {
    const result = jsonToYaml(JSON_TO_YAML_SAMPLE);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.stats).toMatchObject({
      topLevelType: 'object',
      keys: 22,
      depth: 3,
      inputBytes: bytes(JSON_TO_YAML_SAMPLE),
      outputBytes: bytes(result.output),
    });
    expect(result.stats.lines).toBeGreaterThan(20);
    expect(result.output).toContain('service: toolbox-api\n');
    expect(result.output).toContain('maintenance: null\n');
    expect(result.output).toContain('releaseChannel: "true"\n');
    expect(result.output).toContain('buildId: "0123"\n');
    expect(result.output).toContain('notes: |-\n  Runs fully in the browser.\n  No uploads, no sign-up.\n');
    expect(result.output).toContain('roles:\n    - admin\n    - developer\n');
    expect(load(result.output)).toEqual(JSON.parse(JSON_TO_YAML_SAMPLE));
  });

  it('accepts the sample with all options enabled', () => {
    for (const indent of [2, 4] as const) {
      for (const sortKeys of [false, true]) {
        for (const quoteAllStrings of [false, true]) {
          const result = jsonToYaml(JSON_TO_YAML_SAMPLE, { indent, sortKeys, quoteAllStrings });
          expect(result.ok).toBe(true);
          if (result.ok) expect(load(result.output)).toEqual(JSON.parse(JSON_TO_YAML_SAMPLE));
        }
      }
    }
  });
});

describe('collectJsonStructure', () => {
  it('counts nested keys, objects, arrays and depth with the top-level type', () => {
    expect(collectJsonStructure({ a: 1, b: { c: [1, { d: 2 }] } })).toEqual({
      topLevelType: 'object',
      keys: 4,
      objects: 3,
      arrays: 1,
      depth: 4,
    });
  });

  it('returns zeros for primitives and classifies each root type', () => {
    expect(collectJsonStructure('hello')).toEqual({
      topLevelType: 'string',
      keys: 0,
      objects: 0,
      arrays: 0,
      depth: 0,
    });
    expect(collectJsonStructure(null)).toEqual({
      topLevelType: 'null',
      keys: 0,
      objects: 0,
      arrays: 0,
      depth: 0,
    });
    expect(collectJsonStructure([1, 2]).topLevelType).toBe('array');
    expect(getJsonTopLevelType(42)).toBe('number');
    expect(getJsonTopLevelType(true)).toBe('boolean');
    expect(getJsonTopLevelType(false)).toBe('boolean');
    expect(getJsonTopLevelType({})).toBe('object');
  });
});

describe('countYamlLines', () => {
  it('ignores the final trailing newline', () => {
    expect(countYamlLines('')).toBe(0);
    expect(countYamlLines('a: 1\n')).toBe(1);
    expect(countYamlLines('a:\n  - 1\n  - 2\n')).toBe(3);
  });
});
