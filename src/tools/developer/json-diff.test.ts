import { describe, expect, it } from 'vitest';
import {
  SAMPLE_ORIGINAL,
  SAMPLE_UPDATED,
  diffJson,
  formatJsonPath,
  jsonValuesEqual,
  summarizeJsonChanges,
  type JsonDiffResult,
  type JsonDiffSuccess,
} from './json-diff';

function expectSuccess(result: JsonDiffResult): JsonDiffSuccess {
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(`Expected success, got error: ${result.error}`);
  return result;
}

describe('formatJsonPath', () => {
  it('formats the root, identifiers and array indices', () => {
    expect(formatJsonPath([])).toBe('$');
    expect(formatJsonPath(['user', 'name'])).toBe('$.user.name');
    expect(formatJsonPath(['items', 2, 'price'])).toBe('$.items[2].price');
    expect(formatJsonPath(['a', 0, 'b', 12])).toBe('$.a[0].b[12]');
  });

  it('allows $ and underscore identifiers', () => {
    expect(formatJsonPath(['$ref'])).toBe('$.$ref');
    expect(formatJsonPath(['_id'])).toBe('$._id');
    expect(formatJsonPath(['a1', 'Z_9'])).toBe('$.a1.Z_9');
  });

  it('bracket-quotes keys that are not simple identifiers', () => {
    expect(formatJsonPath(['weird key'])).toBe('$["weird key"]');
    expect(formatJsonPath(['a.b'])).toBe('$["a.b"]');
    expect(formatJsonPath(['a-b'])).toBe('$["a-b"]');
    expect(formatJsonPath([''])).toBe('$[""]');
    expect(formatJsonPath(['1st'])).toBe('$["1st"]');
    expect(formatJsonPath(['a"b'])).toBe('$["a\\"b"]');
    expect(formatJsonPath(['a\nb'])).toBe('$["a\\nb"]');
    expect(formatJsonPath(['[x]'])).toBe('$["[x]"]');
    expect(formatJsonPath(['नाम'])).toBe('$["नाम"]');
  });

  it('combines quoted keys with nested keys and indices', () => {
    expect(formatJsonPath(['weird key', 'a.b', 0, 'ok'])).toBe('$["weird key"]["a.b"][0].ok');
  });
});

describe('jsonValuesEqual', () => {
  it('ignores object key order', () => {
    expect(jsonValuesEqual({ a: 1, b: { x: 1, y: 2 } }, { b: { y: 2, x: 1 }, a: 1 })).toBe(true);
    expect(jsonValuesEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
  });

  it('compares arrays by index by default', () => {
    expect(jsonValuesEqual([1, 2, 3], [1, 2, 3])).toBe(true);
    expect(jsonValuesEqual([1, 2, 3], [3, 2, 1])).toBe(false);
  });

  it('compares arrays as multisets when enabled, recursively', () => {
    expect(jsonValuesEqual([1, 2, 3], [3, 2, 1], true)).toBe(true);
    expect(jsonValuesEqual([1, 1, 2], [2, 1, 1], true)).toBe(true);
    expect(jsonValuesEqual([1, 1, 2], [1, 2], true)).toBe(false);
    expect(jsonValuesEqual([[1, 2], [3]], [[3], [2, 1]], true)).toBe(true);
    expect(jsonValuesEqual([[1, 2], [3]], [[3], [2, 1]], false)).toBe(false);
    expect(jsonValuesEqual([{ a: 1 }, { a: 2 }], [{ a: 2 }, { a: 1 }], true)).toBe(true);
  });

  it('distinguishes null, objects, arrays and primitives', () => {
    expect(jsonValuesEqual(null, null)).toBe(true);
    expect(jsonValuesEqual(null, {})).toBe(false);
    expect(jsonValuesEqual(null, [])).toBe(false);
    expect(jsonValuesEqual({}, [], true)).toBe(false);
    expect(jsonValuesEqual(1, '1')).toBe(false);
    expect(jsonValuesEqual(0, false)).toBe(false);
  });
});

describe('diffJson — equal documents', () => {
  it('reports identical documents with no changes and zero summary', () => {
    const result = expectSuccess(diffJson('{"a":1,"b":[1,2]}', '{"a":1,"b":[1,2]}'));
    expect(result.identical).toBe(true);
    expect(result.changes).toEqual([]);
    expect(result.summary).toEqual({ added: 0, removed: 0, changed: 0, total: 0 });
  });

  it('ignores whitespace and object key order', () => {
    const result = expectSuccess(
      diffJson(
        '{\n  "user": {"name": "Mira", "age": 30},\n  "tags": ["a", "b"]\n}',
        '{"tags":["a","b"],"user":{"age":30,"name":"Mira"}}',
      ),
    );
    expect(result.identical).toBe(true);
    expect(result.changes).toEqual([]);
  });

  it('treats null, empty objects and empty arrays as valid equal roots', () => {
    expect(expectSuccess(diffJson('null', 'null')).identical).toBe(true);
    expect(expectSuccess(diffJson('{}', '{}')).identical).toBe(true);
    expect(expectSuccess(diffJson('[]', '[]')).identical).toBe(true);
    expect(expectSuccess(diffJson('{"a":{}}', '{"a":{}}')).identical).toBe(true);
  });
});

describe('diffJson — sample documents', () => {
  it('reports the expected changes in deterministic order', () => {
    const result = expectSuccess(diffJson(SAMPLE_ORIGINAL, SAMPLE_UPDATED));
    expect(result.identical).toBe(false);
    expect(result.changes.map((c) => ({ kind: c.kind, path: c.path }))).toEqual([
      { kind: 'changed', path: '$.version' },
      { kind: 'changed', path: '$.owner.email' },
      { kind: 'changed', path: '$.limits.requestsPerMinute' },
      { kind: 'changed', path: '$.regions[2]' },
      { kind: 'added', path: '$.regions[3]' },
      { kind: 'removed', path: '$.deprecated' },
      { kind: 'added', path: '$.retries' },
    ]);
    expect(result.summary).toEqual({ added: 2, removed: 1, changed: 4, total: 7 });
    expect(result.changes[0]).toEqual({ kind: 'changed', path: '$.version', before: '1.4.0', after: '1.5.0' });
    expect(result.changes[4]).toEqual({ kind: 'added', path: '$.regions[3]', after: 'sydney' });
    expect(result.changes[5]).toEqual({ kind: 'removed', path: '$.deprecated', before: true });
    expect(result.changes[6]).toEqual({ kind: 'added', path: '$.retries', after: 3 });
  });

  it('reports reordered sample arrays as removed and added items when enabled', () => {
    const unordered = expectSuccess(diffJson(SAMPLE_ORIGINAL, SAMPLE_UPDATED, { ignoreArrayOrder: true }));
    expect(unordered.summary).toEqual({ added: 3, removed: 2, changed: 3, total: 8 });
    expect(unordered.changes.map((c) => ({ kind: c.kind, path: c.path }))).toEqual([
      { kind: 'changed', path: '$.version' },
      { kind: 'changed', path: '$.owner.email' },
      { kind: 'changed', path: '$.limits.requestsPerMinute' },
      { kind: 'removed', path: '$.regions[2]' },
      { kind: 'added', path: '$.regions[2]' },
      { kind: 'added', path: '$.regions[3]' },
      { kind: 'removed', path: '$.deprecated' },
      { kind: 'added', path: '$.retries' },
    ]);
  });
});

describe('diffJson — objects and nesting', () => {
  it('reports added, removed and changed object keys with before/after values', () => {
    const result = expectSuccess(
      diffJson('{"keep":1,"drop":"bye","edit":2}', '{"keep":1,"edit":3,"fresh":true}'),
    );
    expect(result.changes).toEqual([
      { kind: 'removed', path: '$.drop', before: 'bye' },
      { kind: 'changed', path: '$.edit', before: 2, after: 3 },
      { kind: 'added', path: '$.fresh', after: true },
    ]);
    expect(result.summary).toEqual({ added: 1, removed: 1, changed: 1, total: 3 });
  });

  it('differs nested objects recursively', () => {
    const result = expectSuccess(
      diffJson(
        '{"user":{"name":"Mira","address":{"city":"Pune","zip":"411001"},"nickname":"M"}}',
        '{"user":{"name":"Mira","address":{"city":"Mumbai","zip":"400001"},"role":"admin"}}',
      ),
    );
    expect(result.changes.map((c) => c.path)).toEqual([
      '$.user.address.city',
      '$.user.address.zip',
      '$.user.nickname',
      '$.user.role',
    ]);
    expect(result.changes[0]).toEqual({
      kind: 'changed',
      path: '$.user.address.city',
      before: 'Pune',
      after: 'Mumbai',
    });
    expect(result.changes[2]).toEqual({ kind: 'removed', path: '$.user.nickname', before: 'M' });
    expect(result.changes[3]).toEqual({ kind: 'added', path: '$.user.role', after: 'admin' });
  });

  it('orders keys in original order followed by added keys', () => {
    const result = expectSuccess(diffJson('{"a":1,"b":2,"c":3}', '{"b":9,"a":1,"d":4}'));
    expect(result.changes).toEqual([
      { kind: 'changed', path: '$.b', before: 2, after: 9 },
      { kind: 'removed', path: '$.c', before: 3 },
      { kind: 'added', path: '$.d', after: 4 },
    ]);
  });

  it('quotes unusual object keys in paths', () => {
    const result = expectSuccess(
      diffJson('{"weird key":{"a.b":1}}', '{"weird key":{"a.b":2}}'),
    );
    expect(result.changes).toEqual([
      { kind: 'changed', path: '$["weird key"]["a.b"]', before: 1, after: 2 },
    ]);
  });

  it('handles empty objects as added, removed and changed values', () => {
    const result = expectSuccess(diffJson('{"a":{},"b":{"x":1}}', '{"a":{},"c":{},"b":{}}'));
    expect(result.changes).toEqual([
      { kind: 'removed', path: '$.b.x', before: 1 },
      { kind: 'added', path: '$.c', after: {} },
    ]);
  });

  it('keeps null values in before/after rather than dropping the property', () => {
    const removedNull = expectSuccess(diffJson('{"a":null}', '{}'));
    expect(removedNull.changes).toHaveLength(1);
    expect(removedNull.changes[0]).toEqual({ kind: 'removed', path: '$.a', before: null });
    expect('before' in removedNull.changes[0]).toBe(true);
    expect('after' in removedNull.changes[0]).toBe(false);

    const addedNull = expectSuccess(diffJson('{}', '{"a":null}'));
    expect(addedNull.changes[0]).toEqual({ kind: 'added', path: '$.a', after: null });
    expect('after' in addedNull.changes[0]).toBe(true);

    const changedNull = expectSuccess(diffJson('{"a":null}', '{"a":0}'));
    expect(changedNull.changes[0]).toEqual({ kind: 'changed', path: '$.a', before: null, after: 0 });
  });
});

describe('diffJson — arrays by index', () => {
  it('reports changed, added and removed array indices in ascending order', () => {
    const result = expectSuccess(diffJson('[1,2,3]', '[1,9,3,4,5]'));
    expect(result.changes).toEqual([
      { kind: 'changed', path: '$[1]', before: 2, after: 9 },
      { kind: 'added', path: '$[3]', after: 4 },
      { kind: 'added', path: '$[4]', after: 5 },
    ]);

    const shorter = expectSuccess(diffJson('[1,2,3]', '[1]'));
    expect(shorter.changes).toEqual([
      { kind: 'removed', path: '$[1]', before: 2 },
      { kind: 'removed', path: '$[2]', before: 3 },
    ]);
  });

  it('recurses into objects inside arrays', () => {
    const result = expectSuccess(
      diffJson(
        '{"items":[{"sku":"A","price":10},{"sku":"B","price":20}]}',
        '{"items":[{"sku":"A","price":12},{"sku":"B","price":20},{"sku":"C","price":5}]}',
      ),
    );
    expect(result.changes).toEqual([
      { kind: 'changed', path: '$.items[0].price', before: 10, after: 12 },
      { kind: 'added', path: '$.items[2]', after: { sku: 'C', price: 5 } },
    ]);
  });

  it('handles nested arrays and empty arrays', () => {
    expect(expectSuccess(diffJson('[]', '[null]')).changes).toEqual([
      { kind: 'added', path: '$[0]', after: null },
    ]);
    expect(expectSuccess(diffJson('{"a":[]}', '{"a":{}}')).changes).toEqual([
      { kind: 'changed', path: '$.a', before: [], after: {} },
    ]);
    expect(expectSuccess(diffJson('{"a":[[1,2]]}', '{"a":[[1,2,3]]}')).changes).toEqual([
      { kind: 'added', path: '$.a[0][2]', after: 3 },
    ]);
  });
});

describe('diffJson — ignore array order', () => {
  it('matches reordered arrays regardless of position', () => {
    const ordered = expectSuccess(diffJson('[1,2,3]', '[3,2,1]'));
    expect(ordered.identical).toBe(false);
    expect(ordered.changes).toEqual([
      { kind: 'changed', path: '$[0]', before: 1, after: 3 },
      { kind: 'changed', path: '$[2]', before: 3, after: 1 },
    ]);

    const unordered = expectSuccess(diffJson('[1,2,3]', '[3,2,1]', { ignoreArrayOrder: true }));
    expect(unordered.identical).toBe(true);
    expect(unordered.changes).toEqual([]);
    expect(unordered.summary).toEqual({ added: 0, removed: 0, changed: 0, total: 0 });
  });

  it('handles duplicates as a multiset', () => {
    const result = expectSuccess(diffJson('[1,1,2]', '[2,1,3]', { ignoreArrayOrder: true }));
    expect(result.changes).toEqual([
      { kind: 'removed', path: '$[1]', before: 1 },
      { kind: 'added', path: '$[2]', after: 3 },
    ]);
    expect(result.summary).toEqual({ added: 1, removed: 1, changed: 0, total: 2 });

    const removedDuplicate = expectSuccess(diffJson('[1,1,1]', '[1,1]', { ignoreArrayOrder: true }));
    expect(removedDuplicate.changes).toEqual([{ kind: 'removed', path: '$[2]', before: 1 }]);

    const addedDuplicate = expectSuccess(diffJson('[1]', '[1,1,1]', { ignoreArrayOrder: true }));
    expect(addedDuplicate.changes).toEqual([
      { kind: 'added', path: '$[1]', after: 1 },
      { kind: 'added', path: '$[2]', after: 1 },
    ]);
  });

  it('matches deep-equal objects and nested arrays in any order', () => {
    const objects = expectSuccess(
      diffJson(
        '{"tags":[{"id":1,"on":true},{"id":2,"on":false}]}',
        '{"tags":[{"on":false,"id":2},{"on":true,"id":1}]}',
        { ignoreArrayOrder: true },
      ),
    );
    expect(objects.identical).toBe(true);

    const nestedArrays = expectSuccess(diffJson('[[1,2],[3]]', '[[3],[2,1]]', { ignoreArrayOrder: true }));
    expect(nestedArrays.identical).toBe(true);
  });

  it('reports unmatched objects as removed and added entries', () => {
    const result = expectSuccess(
      diffJson('[{"id":1,"value":"a"}]', '[{"id":1,"value":"b"}]', { ignoreArrayOrder: true }),
    );
    expect(result.changes).toEqual([
      { kind: 'removed', path: '$[0]', before: { id: 1, value: 'a' } },
      { kind: 'added', path: '$[0]', after: { id: 1, value: 'b' } },
    ]);
    expect(result.summary).toEqual({ added: 1, removed: 1, changed: 0, total: 2 });
  });

  it('applies to arrays nested inside objects and arrays', () => {
    const equal = expectSuccess(
      diffJson(
        '{"owner":{"roles":["admin","editor"]},"matrix":[[1,2],[3,4]]}',
        '{"owner":{"roles":["editor","admin"]},"matrix":[[4,3],[2,1]]}',
        { ignoreArrayOrder: true },
      ),
    );
    expect(equal.identical).toBe(true);

    const result = expectSuccess(
      diffJson('{"owner":{"roles":["admin","editor"]}}', '{"owner":{"roles":["editor","viewer"]}}', {
        ignoreArrayOrder: true,
      }),
    );
    expect(result.changes).toEqual([
      { kind: 'removed', path: '$.owner.roles[0]', before: 'admin' },
      { kind: 'added', path: '$.owner.roles[1]', after: 'viewer' },
    ]);
  });

  it('ignores array order only when the option is true', () => {
    const ordered = expectSuccess(diffJson('{"list":["a","b"]}', '{"list":["b","a"]}'));
    expect(ordered.identical).toBe(false);
    const unordered = expectSuccess(
      diffJson('{"list":["a","b"]}', '{"list":["b","a"]}', { ignoreArrayOrder: true }),
    );
    expect(unordered.identical).toBe(true);
  });
});

describe('diffJson — type changes', () => {
  it('reports nested primitive type changes with before/after', () => {
    const result = expectSuccess(
      diffJson('{"a":1,"b":true,"c":"x"}', '{"a":"1","b":1,"c":null}'),
    );
    expect(result.changes).toEqual([
      { kind: 'changed', path: '$.a', before: 1, after: '1' },
      { kind: 'changed', path: '$.b', before: true, after: 1 },
      { kind: 'changed', path: '$.c', before: 'x', after: null },
    ]);
  });

  it('reports root type changes', () => {
    const objectToArray = expectSuccess(diffJson('{"a":1}', '[1,2]'));
    expect(objectToArray.changes).toEqual([
      { kind: 'changed', path: '$', before: { a: 1 }, after: [1, 2] },
    ]);
    expect(objectToArray.identical).toBe(false);

    const primitiveToObject = expectSuccess(diffJson('42', '{"answer":42}'));
    expect(primitiveToObject.changes).toEqual([
      { kind: 'changed', path: '$', before: 42, after: { answer: 42 } },
    ]);

    const nullToArray = expectSuccess(diffJson('null', '[]'));
    expect(nullToArray.changes).toEqual([{ kind: 'changed', path: '$', before: null, after: [] }]);

    const stringToNull = expectSuccess(diffJson('"hello"', 'null'));
    expect(stringToNull.changes).toEqual([
      { kind: 'changed', path: '$', before: 'hello', after: null },
    ]);
  });

  it('reports object vs array and object vs primitive as a single change at that path', () => {
    const result = expectSuccess(diffJson('{"a":{"x":1},"b":[1]}', '{"a":[1],"b":"one"}'));
    expect(result.changes).toEqual([
      { kind: 'changed', path: '$.a', before: { x: 1 }, after: [1] },
      { kind: 'changed', path: '$.b', before: [1], after: 'one' },
    ]);
  });
});

describe('diffJson — invalid JSON', () => {
  it('reports the original side with line and column for a syntax error', () => {
    const result = diffJson('{\n  "a": 1,\n}', '{"a":1}');
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('Expected failure');
    expect(result.side).toBe('original');
    expect(result.error).toBe('Trailing commas are not allowed in JSON');
    expect(result.line).toBe(3);
    expect(result.column).toBe(1);
    expect(result.snippet).toBe('}');
  });

  it('reports the updated side when only the updated document is invalid', () => {
    const result = diffJson('{"a":1}', '{"a": }');
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('Expected failure');
    expect(result.side).toBe('updated');
    expect(result.error.length).toBeGreaterThan(0);
    expect(result.line).toBe(1);
    expect(result.column).toBeGreaterThan(0);
  });

  it('reports the original side first when both documents are invalid', () => {
    const result = diffJson('{oops}', 'not json');
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('Expected failure');
    expect(result.side).toBe('original');
    expect(result.error).toContain('double-quoted property name');
  });

  it('reports empty input with the side that is missing', () => {
    const emptyOriginal = diffJson('   ', '{}');
    expect(emptyOriginal.ok).toBe(false);
    if (!emptyOriginal.ok) {
      expect(emptyOriginal.side).toBe('original');
      expect(emptyOriginal.error).toContain('Original JSON is empty');
      expect(emptyOriginal.line).toBeUndefined();
    }

    const emptyUpdated = diffJson('{}', '\n');
    expect(emptyUpdated.ok).toBe(false);
    if (!emptyUpdated.ok) {
      expect(emptyUpdated.side).toBe('updated');
      expect(emptyUpdated.error).toContain('Updated JSON is empty');
    }
  });

  it('distinguishes empty updated JSON from a valid null original', () => {
    const result = diffJson('null', '');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.side).toBe('updated');
  });
});

describe('summarizeJsonChanges', () => {
  it('counts each kind and total', () => {
    expect(
      summarizeJsonChanges([
        { kind: 'added', path: '$[0]', after: 1 },
        { kind: 'removed', path: '$[1]', before: 2 },
        { kind: 'changed', path: '$.a', before: 1, after: 2 },
        { kind: 'changed', path: '$.b', before: null, after: 2 },
        { kind: 'added', path: '$.c', after: 3 },
      ]),
    ).toEqual({ added: 2, removed: 1, changed: 2, total: 5 });
    expect(summarizeJsonChanges([])).toEqual({ added: 0, removed: 0, changed: 0, total: 0 });
  });
});
