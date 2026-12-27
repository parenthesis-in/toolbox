import { describe, expect, it } from 'vitest';
import { YAML_SAMPLE, collectYamlStats, yamlToJson } from './yaml-to-json';

describe('yamlToJson', () => {
  it('converts nested maps and lists with 2-space indentation by default', () => {
    const yaml = ['name: Toolbox', 'tools:', '  - slug: word-counter', '    offline: true', '  - slug: json-formatter', '    offline: true'].join(
      '\n',
    );
    const result = yamlToJson(yaml, {});
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.output).toBe(
      [
        '{',
        '  "name": "Toolbox",',
        '  "tools": [',
        '    {',
        '      "slug": "word-counter",',
        '      "offline": true',
        '    },',
        '    {',
        '      "slug": "json-formatter",',
        '      "offline": true',
        '    }',
        '  ]',
        '}',
      ].join('\n'),
    );
    expect(result.stats).toMatchObject({ keys: 6, objects: 3, arrays: 1, depth: 3 });
    expect(result.stats.inputBytes).toBeGreaterThan(0);
    expect(result.stats.outputBytes).toBe(new TextEncoder().encode(result.output).length);
  });

  it('supports 4-space indentation and minification', () => {
    const yaml = 'server:\n  host: localhost\n  ports: [80, 443]';
    const four = yamlToJson(yaml, { indent: 4 });
    expect(four.ok && four.output).toBe(
      '{\n    "server": {\n        "host": "localhost",\n        "ports": [\n            80,\n            443\n        ]\n    }\n}',
    );
    const mini = yamlToJson(yaml, { indent: 0 });
    expect(mini.ok && mini.output).toBe('{"server":{"host":"localhost","ports":[80,443]}}');
  });

  it('resolves anchors, aliases and merge keys', () => {
    const yaml = [
      'defaults: &defaults',
      '  adapter: postgres',
      '  host: localhost',
      'development:',
      '  <<: *defaults',
      '  database: dev_db',
      'test:',
      '  <<: *defaults',
      '  database: test_db',
      '  host: db.test',
      'copy: *defaults',
    ].join('\n');
    const result = yamlToJson(yaml, { indent: 0 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(JSON.parse(result.output)).toEqual({
      defaults: { adapter: 'postgres', host: 'localhost' },
      development: { adapter: 'postgres', host: 'localhost', database: 'dev_db' },
      test: { adapter: 'postgres', database: 'test_db', host: 'db.test' },
      copy: { adapter: 'postgres', host: 'localhost' },
    });
  });

  it('supports merging a sequence of aliases', () => {
    const yaml = 'a: &a\n  x: 1\nb: &b\n  y: 2\nc:\n  <<: [*a, *b]\n  z: 3\n';
    const result = yamlToJson(yaml, { indent: 0 });
    expect(result.ok && JSON.parse(result.output)).toEqual({
      a: { x: 1 },
      b: { y: 2 },
      c: { x: 1, y: 2, z: 3 },
    });
  });

  it('handles literal and folded multi-line strings', () => {
    const yaml = ['literal: |', '  line one', '  line two', 'folded: >', '  hello', '  world', 'strip: |-', '  no newline'].join('\n');
    const result = yamlToJson(yaml, { indent: 0 });
    expect(result.ok && JSON.parse(result.output)).toEqual({
      literal: 'line one\nline two\n',
      folded: 'hello world\n',
      strip: 'no newline',
    });
  });

  it('converts numbers, booleans and null with YAML 1.2 core semantics', () => {
    const yaml = [
      'integer: 42',
      'negative: -7',
      'float: 3.14',
      'exponent: 1e3',
      'hex: 0x1F',
      'yesWord: yes',
      'noWord: no',
      'enabled: true',
      'disabled: false',
      'nothing: null',
      'tilde: ~',
      'empty:',
      'date: 2026-12-27',
    ].join('\n');
    const result = yamlToJson(yaml, { indent: 0 });
    expect(result.ok && JSON.parse(result.output)).toEqual({
      integer: 42,
      negative: -7,
      float: 3.14,
      exponent: 1000,
      hex: 31,
      yesWord: 'yes',
      noWord: 'no',
      enabled: true,
      disabled: false,
      nothing: null,
      tilde: null,
      empty: null,
      date: '2026-12-27',
    });
  });

  it('reports invalid YAML with a 1-based line and column', () => {
    const yaml = 'name: Toolbox\nversion: 1.0\n  extra: nope\n';
    const result = yamlToJson(yaml, { indent: 2 });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.line).toBe(3);
    expect(result.column).toBe(8);
    expect(result.error.toLowerCase()).toContain('indentation');
  });

  it('reports tab indentation and duplicate keys with positions', () => {
    const tabs = yamlToJson('a:\n\tb: 1\n', { indent: 2 });
    expect(tabs.ok).toBe(false);
    if (!tabs.ok) {
      expect(tabs.line).toBe(2);
      expect(tabs.column).toBe(1);
      expect(tabs.error).toMatch(/tab/i);
    }

    const duplicate = yamlToJson('a: 1\na: 2\n', { indent: 2 });
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) {
      expect(duplicate.line).toBe(2);
      expect(duplicate.column).toBe(1);
      expect(duplicate.error).toMatch(/duplicated mapping key/i);
    }
  });

  it('reports multi-document streams without a position', () => {
    const result = yamlToJson('---\na: 1\n---\nb: 2\n', { indent: 2 });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.line).toBeUndefined();
      expect(result.error).toMatch(/single document/i);
    }
  });

  it('reports empty and whitespace-only input gracefully', () => {
    const empty = yamlToJson('', { indent: 2 });
    expect(empty.ok).toBe(false);
    if (!empty.ok) {
      expect(empty.error).toMatch(/paste some yaml/i);
      expect(empty.line).toBeUndefined();
    }
    expect(yamlToJson('   \n\t\n', { indent: 2 }).ok).toBe(false);
  });

  it('handles top-level scalars', () => {
    const num = yamlToJson('42', { indent: 2 });
    expect(num.ok && num.output).toBe('42');
    const str = yamlToJson('hello world', { indent: 2 });
    expect(str.ok && str.output).toBe('"hello world"');
    const bool = yamlToJson('true', { indent: 2 });
    expect(bool.ok && bool.output).toBe('true');
    const nil = yamlToJson('null', { indent: 2 });
    expect(nil.ok && nil.output).toBe('null');
    if (num.ok) {
      expect(num.stats).toMatchObject({ keys: 0, objects: 0, arrays: 0, depth: 0 });
    }
  });

  it('accepts JSON as valid YAML', () => {
    const json = '{"name":"Toolbox","tags":["a","b"],"nested":{"count":2,"ok":true}}';
    const result = yamlToJson(json, { indent: 0 });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.output).toBe(json);
  });

  it('handles YAML documents that start with a marker or comments', () => {
    const result = yamlToJson('# comment\n---\nkey: value\n', { indent: 0 });
    expect(result.ok && result.output).toBe('{"key":"value"}');
  });

  it('turns non-finite numbers into null and guards against prototype pollution keys', () => {
    const result = yamlToJson('inf: .inf\nnan: .nan\n__proto__:\n  polluted: true\n', { indent: 0 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.output).toBe('{"inf":null,"nan":null,"__proto__":{"polluted":true}}');
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('breaks circular aliases instead of failing', () => {
    const result = yamlToJson('a: &a\n  name: loop\n  self: *a\n', { indent: 0 });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.output).toBe('{"a":{"name":"loop","self":null}}');
  });

  it('converts the bundled sample cleanly', () => {
    const result = yamlToJson(YAML_SAMPLE, { indent: 2 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const parsed = JSON.parse(result.output) as Record<string, unknown>;
    expect(parsed.maintenance).toBeNull();
    expect(parsed.features).toEqual(['yaml', 'json', 'offline']);
    expect(parsed.workers).toEqual({ timeout: 60, retries: 3, concurrency: 4 });
    expect(parsed.notes).toBe('Runs fully in the browser.\nNo uploads, no sign-up.\n');
    expect(result.stats.keys).toBeGreaterThan(10);
  });
});

describe('collectYamlStats', () => {
  it('counts nested keys, objects, arrays and depth', () => {
    const stats = collectYamlStats({ a: 1, b: { c: [1, { d: 2 }] } });
    expect(stats).toEqual({ keys: 4, objects: 3, arrays: 1, depth: 4 });
  });

  it('returns zeros for primitives', () => {
    expect(collectYamlStats('hello')).toEqual({ keys: 0, objects: 0, arrays: 0, depth: 0 });
    expect(collectYamlStats(null)).toEqual({ keys: 0, objects: 0, arrays: 0, depth: 0 });
  });
});
