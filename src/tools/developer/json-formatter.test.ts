import { describe, expect, it } from 'vitest';
import {
  describeJsonParseError,
  findJsonSyntaxError,
  getJsonStats,
  locateJsonError,
  sortJsonKeys,
  transformJson,
  validateJson,
} from './json-formatter';

describe('transformJson', () => {
  it('pretty-prints with 2 spaces by default', () => {
    const result = transformJson('{"b":1,"a":[1,2]}', { indent: 2, sortKeys: false, minify: false });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.output).toBe('{\n  "b": 1,\n  "a": [\n    1,\n    2\n  ]\n}');
      expect(result.stats.keys).toBe(2);
      expect(result.stats.depth).toBe(2);
    }
  });

  it('supports 4 spaces, tabs and minification', () => {
    const input = '{"a":{"b":1}}';
    const four = transformJson(input, { indent: 4, sortKeys: false, minify: false });
    expect(four.ok && four.output).toBe('{\n    "a": {\n        "b": 1\n    }\n}');
    const tab = transformJson(input, { indent: 'tab', sortKeys: false, minify: false });
    expect(tab.ok && tab.output).toBe('{\n\t"a": {\n\t\t"b": 1\n\t}\n}');
    const mini = transformJson('{ "a" : [ 1, 2 ] }', { indent: 2, sortKeys: false, minify: true });
    expect(mini.ok && mini.output).toBe('{"a":[1,2]}');
  });

  it('sorts keys recursively but keeps array order', () => {
    const result = transformJson('{"z":1,"a":{"y":2,"b":3},"list":[{"d":1,"c":2}]}', {
      indent: 2,
      sortKeys: true,
      minify: true,
    });
    expect(result.ok && result.output).toBe('{"a":{"b":3,"y":2},"list":[{"c":2,"d":1}],"z":1}');
  });

  it('reports empty input', () => {
    const result = transformJson('   ', { indent: 2, sortKeys: false, minify: false });
    expect(result).toEqual({ ok: false, error: 'Paste some JSON to get started.' });
  });

  it('reports the line and column of a syntax error', () => {
    const broken = '{\n  "name": "Toolbox",\n  "tags": ["a", "b",]\n}';
    const result = transformJson(broken, { indent: 2, sortKeys: false, minify: false });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe('Trailing commas are not allowed in JSON');
      expect(result.line).toBe(3);
      expect(result.column).toBe(21);
      expect(result.snippet).toContain('"tags"');
    }
  });

  it('points at unquoted keys, single quotes and comments', () => {
    const unquoted = transformJson('{\n  oops: 1\n}', { indent: 2, sortKeys: false, minify: false });
    expect(!unquoted.ok && unquoted.line).toBe(2);
    expect(!unquoted.ok && unquoted.column).toBe(3);
    expect(!unquoted.ok && unquoted.error).toContain('double-quoted property name');

    const single = transformJson("{'a': 1}", { indent: 2, sortKeys: false, minify: false });
    expect(!single.ok && single.error).toContain('single quotes');

    const comment = transformJson('{"a": 1 // note\n}', { indent: 2, sortKeys: false, minify: false });
    expect(!comment.ok && comment.error).toContain('Comments are not allowed');
  });

  it('handles top-level primitives and null', () => {
    const result = transformJson('null', { indent: 2, sortKeys: false, minify: false });
    expect(result.ok && result.output).toBe('null');
    const str = transformJson('"hello"', { indent: 2, sortKeys: true, minify: false });
    expect(str.ok && str.output).toBe('"hello"');
  });
});

describe('sortJsonKeys', () => {
  it('does not mutate the original object', () => {
    const original = { b: 1, a: 2 };
    const sorted = sortJsonKeys(original) as Record<string, number>;
    expect(Object.keys(sorted)).toEqual(['a', 'b']);
    expect(Object.keys(original)).toEqual(['b', 'a']);
  });
});

describe('getJsonStats', () => {
  it('counts nested keys, objects, arrays and depth', () => {
    const value = { a: 1, b: { c: [1, { d: 2 }] } };
    const stats = getJsonStats(value);
    expect(stats.keys).toBe(4);
    expect(stats.objects).toBe(3);
    expect(stats.arrays).toBe(1);
    expect(stats.depth).toBe(4);
    expect(stats.minifiedBytes).toBe(JSON.stringify(value).length);
  });
});

describe('locateJsonError', () => {
  it('parses V8 line/column messages', () => {
    const located = locateJsonError("Expected ',' or '}' after property value in JSON at position 28 (line 2 column 19)", '{\n  "a": 1,\n  "b": 2,\n}');
    expect(located.line).toBe(2);
    expect(located.column).toBe(19);
    expect(located.error).toBe("Expected ',' or '}' after property value");
  });

  it('derives line/column from a position when needed', () => {
    const located = locateJsonError('Unexpected token } in JSON at position 12', '{\n  "a": 1,\n}');
    expect(located.line).toBe(3);
    expect(located.column).toBe(1);
  });

  it('strips the modern V8 "is not valid JSON" suffix', () => {
    const located = locateJsonError('Unexpected token \']\', ..."x" is not valid JSON', '{"x": ]}');
    expect(located.error).not.toContain('is not valid JSON');
  });
});

describe('findJsonSyntaxError', () => {
  it('returns null for valid JSON', () => {
    expect(findJsonSyntaxError('{"a":[1,2,{"b":null}],"c":"x\\n\\u00e9","d":-1.5e3}')).toBeNull();
  });

  it('detects trailing commas in arrays and objects', () => {
    expect(findJsonSyntaxError('[1, 2,]')?.message).toContain('Trailing commas');
    expect(findJsonSyntaxError('{"a": 1,}')?.message).toContain('Trailing commas');
  });

  it('detects unterminated strings, bad escapes and unescaped newlines', () => {
    expect(findJsonSyntaxError('{"a": "oops}')?.message).toContain('Unterminated string');
    expect(findJsonSyntaxError('{"a": "\\q"}')?.message).toContain('Invalid escape');
    expect(findJsonSyntaxError('{"a": "line\nbreak"}')?.message).toContain('Unescaped line break');
  });

  it('detects missing colons, missing commas and trailing garbage', () => {
    expect(findJsonSyntaxError('{"a" 1}')?.message).toContain('Expected ":"');
    expect(findJsonSyntaxError('{"a": 1 "b": 2}')?.message).toMatch(/Expected "," or "}"/);
    expect(findJsonSyntaxError('{"a": 1} extra')?.message).toContain('after the JSON value');
    expect(findJsonSyntaxError('{"a": tru}')?.message).toContain('expected a valid JSON value');
  });

  it('falls back to the native message when the scanner finds no issue', () => {
    const failure = describeJsonParseError('{"a": 1}', 'engine said no');
    expect(failure.ok).toBe(false);
    expect(failure.error).toBe('engine said no');
  });
});

describe('validateJson', () => {
  it('returns stats for valid JSON and the failure for invalid JSON', () => {
    const ok = validateJson('{"x":[1,2,3]}');
    expect('valid' in ok && ok.valid).toBe(true);
    if ('stats' in ok) expect(ok.stats.arrays).toBe(1);
    const bad = validateJson('{oops}');
    expect('valid' in bad).toBe(false);
    expect('error' in bad && bad.error.length > 0).toBe(true);
  });
});
