import { describe, expect, it } from 'vitest';
import {
  childJsonPath,
  collectJsonFilter,
  getJsonViewStats,
  JSON_ROOT_PATH,
  jsonNodeKind,
  matchesFilter,
  parseJsonForViewer,
  splitByMatch,
  summarizeJsonNode,
} from './json-viewer';

describe('summarizeJsonNode', () => {
  it('summarises objects with singular and plural key counts', () => {
    expect(summarizeJsonNode({ a: 1 })).toEqual({ kind: 'object', summary: '{…} 1 key' });
    expect(summarizeJsonNode({ a: 1, b: 2, c: 3 })).toEqual({ kind: 'object', summary: '{…} 3 keys' });
    expect(summarizeJsonNode({})).toEqual({ kind: 'object', summary: '{…} 0 keys' });
  });

  it('summarises arrays with singular and plural item counts', () => {
    expect(summarizeJsonNode([1, 2])).toEqual({ kind: 'array', summary: '[…] 2 items' });
    expect(summarizeJsonNode(['only'])).toEqual({ kind: 'array', summary: '[…] 1 item' });
    expect(summarizeJsonNode([])).toEqual({ kind: 'array', summary: '[…] 0 items' });
  });

  it('renders primitives as compact JSON literals', () => {
    expect(summarizeJsonNode('hello')).toEqual({ kind: 'string', summary: '"hello"' });
    expect(summarizeJsonNode('')).toEqual({ kind: 'string', summary: '""' });
    expect(summarizeJsonNode(42)).toEqual({ kind: 'number', summary: '42' });
    expect(summarizeJsonNode(-1.5)).toEqual({ kind: 'number', summary: '-1.5' });
    expect(summarizeJsonNode(true)).toEqual({ kind: 'boolean', summary: 'true' });
    expect(summarizeJsonNode(false)).toEqual({ kind: 'boolean', summary: 'false' });
    expect(summarizeJsonNode(null)).toEqual({ kind: 'null', summary: 'null' });
  });

  it('escapes quotes in strings and truncates long ones with an ellipsis', () => {
    expect(summarizeJsonNode('say "hi"')).toEqual({ kind: 'string', summary: '"say \\"hi\\""' });
    const long = 'x'.repeat(80);
    const result = summarizeJsonNode(long);
    expect(result.kind).toBe('string');
    expect(result.summary.endsWith('…')).toBe(true);
    expect(result.summary).toContain('x'.repeat(48));
    expect(result.summary).not.toContain('x'.repeat(49));
  });
});

describe('jsonNodeKind', () => {
  it('classifies containers, primitives and undefined', () => {
    expect(jsonNodeKind({})).toBe('object');
    expect(jsonNodeKind([])).toBe('array');
    expect(jsonNodeKind('text')).toBe('string');
    expect(jsonNodeKind(0)).toBe('number');
    expect(jsonNodeKind(false)).toBe('boolean');
    expect(jsonNodeKind(null)).toBe('null');
    expect(jsonNodeKind(undefined)).toBe('null');
  });
});

describe('matchesFilter', () => {
  it('matches case-insensitively anywhere in the key', () => {
    expect(matchesFilter('userName', 'name')).toBe(true);
    expect(matchesFilter('userName', 'NAME')).toBe(true);
    expect(matchesFilter('userName', '  Name  ')).toBe(true);
    expect(matchesFilter('userName', 'email')).toBe(false);
  });

  it('never matches an empty or whitespace query', () => {
    expect(matchesFilter('userName', '')).toBe(false);
    expect(matchesFilter('userName', '   ')).toBe(false);
  });
});

describe('splitByMatch', () => {
  it('returns a single plain segment when the query is empty', () => {
    expect(splitByMatch('userName', '')).toEqual([{ text: 'userName', match: false }]);
    expect(splitByMatch('', 'name')).toEqual([]);
  });

  it('highlights every occurrence and preserves original casing', () => {
    expect(splitByMatch('userName', 'name')).toEqual([
      { text: 'user', match: false },
      { text: 'Name', match: true },
    ]);
    expect(splitByMatch('name_first_name', 'NAME')).toEqual([
      { text: 'name', match: true },
      { text: '_first_', match: false },
      { text: 'name', match: true },
    ]);
    expect(splitByMatch('abc', 'z')).toEqual([{ text: 'abc', match: false }]);
  });
});

describe('getJsonViewStats', () => {
  it('counts keys, objects, arrays, total nodes and nesting depth', () => {
    const value = {
      name: 'Toolbox',
      tools: [{ slug: 'a', offline: true }, { slug: 'b', offline: false }],
      meta: { version: 2, tags: ['x', 'y'], empty: {} },
    };
    const stats = getJsonViewStats(value);
    expect(stats).toEqual({ keys: 10, objects: 5, arrays: 2, nodes: 15, maxDepth: 3 });
  });

  it('handles root primitives and empty containers', () => {
    expect(getJsonViewStats(null)).toEqual({ keys: 0, objects: 0, arrays: 0, nodes: 1, maxDepth: 0 });
    expect(getJsonViewStats([])).toEqual({ keys: 0, objects: 0, arrays: 1, nodes: 1, maxDepth: 1 });
    expect(getJsonViewStats({})).toEqual({ keys: 0, objects: 1, arrays: 0, nodes: 1, maxDepth: 1 });
  });
});

describe('collectJsonFilter', () => {
  const doc = {
    project: 'Toolbox',
    tools: [
      { slug: 'json-viewer', title: 'JSON Viewer' },
      { slug: 'csv-viewer', title: 'CSV Viewer' },
    ],
    meta: { version: 2 },
  };
  const root = JSON_ROOT_PATH;
  const toolsPath = childJsonPath(root, 'tools');
  const firstToolPath = childJsonPath(toolsPath, '0');
  const secondToolPath = childJsonPath(toolsPath, '1');

  it('is inactive for an empty query', () => {
    const state = collectJsonFilter(doc, '   ');
    expect(state.active).toBe(false);
    expect(state.matches).toBe(0);
    expect(state.visible.size).toBe(0);
    expect(state.expand.size).toBe(0);
  });

  it('auto-expands ancestors of matching keys and hides unrelated branches', () => {
    const state = collectJsonFilter(doc, 'slug');
    expect(state.active).toBe(true);
    expect(state.matches).toBe(2);
    expect(state.expand).toEqual(new Set([root, toolsPath, firstToolPath, secondToolPath]));
    expect(state.visible).toEqual(
      new Set([
        root,
        toolsPath,
        firstToolPath,
        childJsonPath(firstToolPath, 'slug'),
        secondToolPath,
        childJsonPath(secondToolPath, 'slug'),
      ]),
    );
    expect(state.visible.has(childJsonPath(root, 'project'))).toBe(false);
    expect(state.visible.has(childJsonPath(secondToolPath, 'title'))).toBe(false);
  });

  it('keeps the whole subtree of a matched container visible', () => {
    const state = collectJsonFilter(doc, 'meta');
    expect(state.matches).toBe(1);
    const metaPath = childJsonPath(root, 'meta');
    expect(state.visible).toEqual(new Set([root, metaPath, childJsonPath(metaPath, 'version')]));
    expect(state.expand).toEqual(new Set([root, metaPath]));
  });

  it('reports no matches for a query that hits nothing', () => {
    const state = collectJsonFilter(doc, 'missing-key');
    expect(state.active).toBe(true);
    expect(state.matches).toBe(0);
    expect(state.visible.size).toBe(0);
    expect(state.expand.size).toBe(0);
  });

  it('matches object keys inside arrays but not array indexes', () => {
    expect(collectJsonFilter(doc, 'title').matches).toBe(2);
    const byIndex = collectJsonFilter(doc, '1');
    expect(byIndex.matches).toBe(0);
    expect(byIndex.visible.size).toBe(0);
  });

  it('returns nothing for a primitive root document', () => {
    const state = collectJsonFilter('just a string', 'just');
    expect(state.matches).toBe(0);
  });
});

describe('parseJsonForViewer', () => {
  it('parses valid JSON and returns stats plus pretty output', () => {
    const result = parseJsonForViewer('{"name":"Toolbox","tools":[1,2,3],"ok":true,"note":null}');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.stats).toEqual({ keys: 4, objects: 1, arrays: 1, nodes: 8, maxDepth: 2 });
    expect(result.formatted).toBe(
      '{\n  "name": "Toolbox",\n  "tools": [\n    1,\n    2,\n    3\n  ],\n  "ok": true,\n  "note": null\n}',
    );
  });

  it('accepts a top-level primitive or null', () => {
    const result = parseJsonForViewer('  "hello"  ');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toBe('hello');
    expect(result.formatted).toBe('"hello"');
    expect(result.stats.nodes).toBe(1);
  });

  it('reports line, column and a snippet for invalid JSON', () => {
    const result = parseJsonForViewer('{\n  "name": "Toolbox",\n  "tools": [1, 2,]\n}');
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.line).toBe(3);
    expect(result.column).toBe(18);
    expect(result.error.toLowerCase()).toContain('trailing comma');
    expect(result.snippet).toBe('"tools": [1, 2,]');
  });

  it('rejects empty input with a friendly message', () => {
    const result = parseJsonForViewer('   ');
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('Paste some JSON');
  });
});
