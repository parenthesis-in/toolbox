import { describe, expect, it } from 'vitest';
import {
  JSONPATH_DEFAULT_QUERY,
  JSONPATH_EXAMPLES,
  JSONPATH_SAMPLE,
  JSONPATH_SAMPLE_TEXT,
  JsonPathSyntaxError,
  formatValue,
  parseJsonDocument,
  parseJsonPath,
  queryJsonPath,
  runJsonPath,
  sliceIndices,
} from './jsonpath-tester';

function paths(data: unknown, expression: string): string[] {
  return queryJsonPath(data, expression).map((match) => match.path);
}

function values(data: unknown, expression: string): unknown[] {
  return queryJsonPath(data, expression).map((match) => match.value);
}

function syntaxError(expression: string): JsonPathSyntaxError {
  try {
    queryJsonPath({}, expression);
  } catch (error) {
    expect(error).toBeInstanceOf(JsonPathSyntaxError);
    return error as JsonPathSyntaxError;
  }
  throw new Error(`Expected a JSONPath syntax error for: ${expression}`);
}

/* ------------------------------------------------------------------ */
/* Basic child access                                                  */
/* ------------------------------------------------------------------ */

describe('queryJsonPath — root and child access', () => {
  const doc = {
    store: {
      book: [
        { title: 'A', price: 1 },
        { title: 'B', price: 2 },
      ],
      'magic key': { 'a.b': 'dot', "it's": 'quote' },
    },
  };

  it('returns the whole document for $', () => {
    expect(queryJsonPath({ a: 1 }, '$')).toEqual([{ path: '$', value: { a: 1 } }]);
    expect(queryJsonPath(null, '$')).toEqual([{ path: '$', value: null }]);
    expect(queryJsonPath([1, 2], '  $  ')).toEqual([{ path: '$', value: [1, 2] }]);
  });

  it('walks dot notation', () => {
    expect(queryJsonPath(doc, '$.store.book[0].title')).toEqual([
      { path: '$.store.book[0].title', value: 'A' },
    ]);
    expect(queryJsonPath(doc, '$.store.book[1].price')).toEqual([
      { path: '$.store.book[1].price', value: 2 },
    ]);
  });

  it('supports single and double quoted bracket keys with spaces and dots', () => {
    expect(queryJsonPath(doc, "$['store']['book'][0]['title']")).toEqual([
      { path: '$.store.book[0].title', value: 'A' },
    ]);
    expect(queryJsonPath(doc, '$["store"]["book"][1]["title"]')).toEqual([
      { path: '$.store.book[1].title', value: 'B' },
    ]);
    expect(queryJsonPath(doc, "$.store['magic key']['a.b']")).toEqual([
      { path: "$.store['magic key']['a.b']", value: 'dot' },
    ]);
    expect(queryJsonPath(doc, `$.store['magic key']["it's"]`)).toEqual([
      { path: "$.store['magic key']['it\\'s']", value: 'quote' },
    ]);
    expect(queryJsonPath(doc, "$[ 'store' ][ 'book' ][ 0 ]")).toEqual([
      { path: '$.store.book[0]', value: { title: 'A', price: 1 } },
    ]);
  });

  it('handles string escapes inside bracket keys and filter literals', () => {
    const escaped = { 'a b': 1, 'tab\tkey': 2, 'back\\slash': 3 };
    expect(queryJsonPath(escaped, String.raw`$['a\u0020b']`)).toEqual([{ path: "$['a b']", value: 1 }]);
    expect(queryJsonPath(escaped, String.raw`$['tab\tkey']`)).toEqual([
      { path: "$['tab\\tkey']", value: 2 },
    ]);
    expect(queryJsonPath(escaped, String.raw`$['back\\slash']`)).toEqual([
      { path: "$['back\\\\slash']", value: 3 },
    ]);
  });

  it('supports array indexes and negative indexes', () => {
    expect(queryJsonPath(doc, '$.store.book[0]')).toEqual([
      { path: '$.store.book[0]', value: { title: 'A', price: 1 } },
    ]);
    expect(queryJsonPath(doc, '$.store.book[-1]')).toEqual([
      { path: '$.store.book[1]', value: { title: 'B', price: 2 } },
    ]);
    expect(queryJsonPath(doc, '$.store.book[-2]')).toEqual([
      { path: '$.store.book[0]', value: { title: 'A', price: 1 } },
    ]);
    // -0 is just 0.
    expect(queryJsonPath(doc, '$.store.book[-0].title')).toEqual([
      { path: '$.store.book[0].title', value: 'A' },
    ]);
  });

  it('returns no matches for missing paths, bad indexes and type mismatches', () => {
    expect(queryJsonPath(doc, '$.missing')).toEqual([]);
    expect(queryJsonPath(doc, '$.store.book[99]')).toEqual([]);
    expect(queryJsonPath(doc, '$.store.book[-99]')).toEqual([]);
    expect(queryJsonPath(doc, '$.store.price')).toEqual([]);
    expect(queryJsonPath(doc, '$.store.book.title')).toEqual([]);
    expect(queryJsonPath(doc, '$.store[0]')).toEqual([]);
    expect(queryJsonPath(doc, "$.store.book['0']")).toEqual([]);
  });

  it('bracket-quotes keys that are not plain identifiers', () => {
    const weird = { 'first name': 'Ada', 'a-b': 1, '123': 'digits', _ok: true, $also: 2 };
    expect(paths(weird, '$.*')).toEqual([
      "$['123']",
      "$['first name']",
      "$['a-b']",
      '$._ok',
      '$.$also',
    ]);
    expect(paths(weird, "$['123']")).toEqual(["$['123']"]);
    expect(paths(weird, "$['first name']")).toEqual(["$['first name']"]);
    expect(paths(weird, "$['a-b']")).toEqual(["$['a-b']"]);
    expect(paths(weird, '$._ok')).toEqual(['$._ok']);
    expect(paths(weird, '$.$also')).toEqual(['$.$also']);
    expect(paths({ nested: { 'x y': { 'z.w': 1 } } }, "$.nested['x y']['z.w']")).toEqual([
      "$.nested['x y']['z.w']",
    ]);
  });
});

/* ------------------------------------------------------------------ */
/* Wildcards                                                           */
/* ------------------------------------------------------------------ */

describe('queryJsonPath — wildcards', () => {
  const doc = { a: { x: 1, y: 2 }, list: [10, 20], empty: {}, none: [] };

  it('supports object and array wildcards', () => {
    expect(paths(doc, '$.*')).toEqual(['$.a', '$.list', '$.empty', '$.none']);
    expect(paths(doc, '$.a.*')).toEqual(['$.a.x', '$.a.y']);
    expect(values(doc, '$.list[*]')).toEqual([10, 20]);
    expect(paths(doc, '$.list[*]')).toEqual(['$.list[0]', '$.list[1]']);
    expect(queryJsonPath(doc, '$.a[*]')).toEqual([
      { path: '$.a.x', value: 1 },
      { path: '$.a.y', value: 2 },
    ]);
    expect(queryJsonPath(doc, '$.empty.*')).toEqual([]);
    expect(queryJsonPath(doc, '$.empty[*]')).toEqual([]);
    expect(queryJsonPath(doc, '$.a.x.*')).toEqual([]);
    expect(queryJsonPath(doc, '$.a.x[*]')).toEqual([]);
  });
});

/* ------------------------------------------------------------------ */
/* Slices                                                              */
/* ------------------------------------------------------------------ */

describe('queryJsonPath — slices', () => {
  const doc = { n: [0, 1, 2, 3, 4], obj: { a: 1 } };

  it('supports [start:end] with positive and negative bounds', () => {
    expect(values(doc, '$.n[1:4]')).toEqual([1, 2, 3]);
    expect(paths(doc, '$.n[1:4]')).toEqual(['$.n[1]', '$.n[2]', '$.n[3]']);
    expect(values(doc, '$.n[:2]')).toEqual([0, 1]);
    expect(values(doc, '$.n[3:]')).toEqual([3, 4]);
    expect(values(doc, '$.n[-2:]')).toEqual([3, 4]);
    expect(values(doc, '$.n[:-2]')).toEqual([0, 1, 2]);
    expect(values(doc, '$.n[-4:-1]')).toEqual([1, 2, 3]);
    expect(values(doc, '$.n[-10:2]')).toEqual([0, 1]);
    expect(values(doc, '$.n[10:20]')).toEqual([]);
    expect(values(doc, '$.n[2:2]')).toEqual([]);
    expect(values(doc, '$.n[3:1]')).toEqual([]);
  });

  it('supports [start:end:step], including negative steps', () => {
    expect(values(doc, '$.n[::2]')).toEqual([0, 2, 4]);
    expect(values(doc, '$.n[1:5:2]')).toEqual([1, 3]);
    expect(values(doc, '$.n[0:5:10]')).toEqual([0]);
    expect(values(doc, '$.n[::-1]')).toEqual([4, 3, 2, 1, 0]);
    expect(paths(doc, '$.n[::-1]')).toEqual(['$.n[4]', '$.n[3]', '$.n[2]', '$.n[1]', '$.n[0]']);
    expect(values(doc, '$.n[::-2]')).toEqual([4, 2, 0]);
    expect(values(doc, '$.n[3:0:-1]')).toEqual([3, 2, 1]);
    expect(values(doc, '$.n[-1:-4:-1]')).toEqual([4, 3, 2]);
    expect(values(doc, '$.n[5:0:-1]')).toEqual([4, 3, 2, 1]);
    expect(values(doc, '$.n[0:3:-1]')).toEqual([]);
    expect(values(doc, '$.n[::]')).toEqual([0, 1, 2, 3, 4]);
  });

  it('ignores slices on non-arrays', () => {
    expect(queryJsonPath(doc, '$.obj[0:2]')).toEqual([]);
    expect(queryJsonPath({ a: 1 }, '$.a[::-1]')).toEqual([]);
  });

  it('computes sliceIndices directly', () => {
    expect(sliceIndices(5, undefined, undefined, 1)).toEqual([0, 1, 2, 3, 4]);
    expect(sliceIndices(5, undefined, undefined, -1)).toEqual([4, 3, 2, 1, 0]);
    expect(sliceIndices(0, undefined, undefined, 1)).toEqual([]);
    expect(sliceIndices(5, 1, 4, 0)).toEqual([]);
  });
});

/* ------------------------------------------------------------------ */
/* Unions                                                              */
/* ------------------------------------------------------------------ */

describe('queryJsonPath — unions', () => {
  const doc = {
    a: { x: 1, y: 2, z: 3 },
    list: ['a', 'b', 'c', 'd'],
  };

  it('supports index unions and negative indexes', () => {
    expect(values(doc, '$.list[0,2]')).toEqual(['a', 'c']);
    expect(paths(doc, '$.list[0,2]')).toEqual(['$.list[0]', '$.list[2]']);
    expect(values(doc, '$.list[3,0]')).toEqual(['d', 'a']);
    expect(values(doc, '$.list[0,99,-1]')).toEqual(['a', 'd']);
    expect(values(doc, '$.list[-2,1]')).toEqual(['c', 'b']);
  });

  it('supports key unions and mixed unions', () => {
    expect(values(doc, "$['a']['y','x']")).toEqual([2, 1]);
    expect(paths(doc, "$['a']['y','x']")).toEqual(['$.a.y', '$.a.x']);
    expect(values(doc, "$['a','list']")).toEqual([doc.a, doc.list]);
    expect(queryJsonPath(doc, "$['a']['x', 1]")).toEqual([{ path: '$.a.x', value: 1 }]);
    expect(queryJsonPath(doc, "$['a']['missing']")).toEqual([]);
  });

  it('does not return duplicate paths when the same selector repeats', () => {
    expect(queryJsonPath(doc, '$.list[0,0]')).toEqual([{ path: '$.list[0]', value: 'a' }]);
  });
});

/* ------------------------------------------------------------------ */
/* Recursive descent                                                   */
/* ------------------------------------------------------------------ */

describe('queryJsonPath — recursive descent', () => {
  it('finds every named property in document order', () => {
    expect(values(JSONPATH_SAMPLE, '$..author')).toEqual([
      'Nigel Rees',
      'Evelyn Waugh',
      'Herman Melville',
      'J. R. R. Tolkien',
    ]);
    expect(paths(JSONPATH_SAMPLE, '$..author')).toEqual([
      '$.store.book[0].author',
      '$.store.book[1].author',
      '$.store.book[2].author',
      '$.store.book[3].author',
    ]);
  });

  it('finds prices across books and the bicycle in document order', () => {
    expect(values(JSONPATH_SAMPLE, '$..price')).toEqual([8.95, 12.99, 8.99, 22.99, 19.95]);
    expect(paths(JSONPATH_SAMPLE, '$..price')).toEqual([
      '$.store.book[0].price',
      '$.store.book[1].price',
      '$.store.book[2].price',
      '$.store.book[3].price',
      '$.store.bicycle.price',
    ]);
  });

  it('supports recursive index and bracket-key selectors', () => {
    const doc = { a: [10, 11], b: { c: [20, 21] }, d: [[30]] };
    expect(queryJsonPath(doc, '$..[0]')).toEqual([
      { path: '$.a[0]', value: 10 },
      { path: '$.b.c[0]', value: 20 },
      { path: '$.d[0]', value: [30] },
      { path: '$.d[0][0]', value: 30 },
    ]);
    expect(paths(JSONPATH_SAMPLE, "$..['title']")).toEqual([
      '$.store.book[0].title',
      '$.store.book[1].title',
      '$.store.book[2].title',
      '$.store.book[3].title',
    ]);
  });

  it('supports ..* and yields each non-root node once in pre-order', () => {
    const doc = { a: [1, { b: 2 }], c: 3 };
    expect(queryJsonPath(doc, '$..*')).toEqual([
      { path: '$.a', value: [1, { b: 2 }] },
      { path: '$.c', value: 3 },
      { path: '$.a[0]', value: 1 },
      { path: '$.a[1]', value: { b: 2 } },
      { path: '$.a[1].b', value: 2 },
    ]);
    expect(queryJsonPath(5, '$..*')).toEqual([]);
    expect(queryJsonPath({}, '$..*')).toEqual([]);
    expect(queryJsonPath(doc, '$..[*]')).toEqual(queryJsonPath(doc, '$..*'));
  });

  it('does not duplicate a node matched by a recursive key followed by a step', () => {
    expect(values(JSONPATH_SAMPLE, '$..book[-1]')).toEqual([JSONPATH_SAMPLE.store.book[3]]);
    expect(paths(JSONPATH_SAMPLE, '$..book[-1]')).toEqual(['$.store.book[3]']);
    expect(paths(JSONPATH_SAMPLE, '$..book[0:2]')).toEqual(['$.store.book[0]', '$.store.book[1]']);
    expect(paths(JSONPATH_SAMPLE, '$..book[?(@.isbn)].title')).toEqual([
      '$.store.book[2].title',
      '$.store.book[3].title',
    ]);
    expect(values(JSONPATH_SAMPLE, '$..book[?(@.isbn)].title')).toEqual([
      'Moby Dick',
      'The Lord of the Rings',
    ]);
  });

  it('returns nothing for unmatched recursive names', () => {
    expect(queryJsonPath(JSONPATH_SAMPLE, '$..missing')).toEqual([]);
    expect(queryJsonPath({ a: { b: 1 } }, '$..a..b')).toEqual([{ path: '$.a.b', value: 1 }]);
  });
});

/* ------------------------------------------------------------------ */
/* Filters                                                             */
/* ------------------------------------------------------------------ */

describe('queryJsonPath — filters', () => {
  const doc = {
    items: [
      { name: 'alpha', price: 5, active: true, note: null, tags: ['x'], meta: { k: 1 }, isbn: '111' },
      { name: 'beta', price: 10, active: false, note: null, tags: [], meta: {}, isbn: '' },
      { name: 'gamma', price: 15, active: true, note: 'ok', tags: ['y'] },
      { name: 'delta', price: 20, active: false, note: null },
      { name: 'epsilon', price: 30, active: false },
    ],
    limit: 12,
    nested: { items: [{ name: 'inner', price: 3 }] },
  };

  const names = (expression: string): unknown[] => values(doc, expression).map((item) => {
    if (item !== null && typeof item === 'object' && 'name' in item) {
      return (item as { name: unknown }).name;
    }
    return item;
  });

  it('supports all numeric comparison operators', () => {
    expect(names('$.items[?(@.price < 10)]')).toEqual(['alpha']);
    expect(names('$.items[?(@.price <= 10)]')).toEqual(['alpha', 'beta']);
    expect(names('$.items[?(@.price > 10)]')).toEqual(['gamma', 'delta', 'epsilon']);
    expect(names('$.items[?(@.price >= 15)]')).toEqual(['gamma', 'delta', 'epsilon']);
    expect(names('$.items[?(@.price == 10)]')).toEqual(['beta']);
    expect(names('$.items[?(@.price != 10)]')).toEqual(['alpha', 'gamma', 'delta', 'epsilon']);
  });

  it('supports string comparisons with single and double quotes', () => {
    expect(names("$.items[?(@.name == 'alpha')]")).toEqual(['alpha']);
    expect(names('$.items[?(@.name == "gamma")]')).toEqual(['gamma']);
    expect(names("$.items[?(@.name != 'alpha')]")).toEqual(['beta', 'gamma', 'delta', 'epsilon']);
    expect(names("$.items[?(@.name > 'beta')]")).toEqual(['gamma', 'delta', 'epsilon']);
    expect(names("$.items[?(@.name <= 'beta')]")).toEqual(['alpha', 'beta']);
    expect(names("$.items[?(@.name >= 'delta' && @.name < 'epsilon')]")).toEqual(['delta']);
  });

  it('supports boolean and null comparisons', () => {
    expect(names('$.items[?(@.active == true)]')).toEqual(['alpha', 'gamma']);
    expect(names('$.items[?(@.active != true)]')).toEqual(['beta', 'delta', 'epsilon']);
    expect(names('$.items[?(@.active == false)]')).toEqual(['beta', 'delta', 'epsilon']);
    expect(names('$.items[?(@.note == null)]')).toEqual(['alpha', 'beta', 'delta']);
    expect(names("$.items[?(@.note == 'ok')]")).toEqual(['gamma']);
    // != only compares matching primitive types, so a string note is not "not equal" to null.
    expect(names('$.items[?(@.note != null)]')).toEqual([]);
  });

  it('supports existence checks including ! negation', () => {
    expect(names('$.items[?(@.isbn)]')).toEqual(['alpha', 'beta']);
    expect(names('$.items[?(!@.isbn)]')).toEqual(['gamma', 'delta', 'epsilon']);
    expect(names('$.items[?(@.tags)]')).toEqual(['alpha', 'beta', 'gamma']);
    expect(names('$.items[?(!@.tags)]')).toEqual(['delta', 'epsilon']);
    expect(names('$.items[?(@.meta.k)]')).toEqual(['alpha']);
    expect(names('$.items[?(@.missing.deep)]')).toEqual([]);
    // Existence ignores the value itself: null and empty string still count as present.
    expect(names('$.items[?(@.note)]')).toEqual(['alpha', 'beta', 'gamma', 'delta']);
    expect(names('$.items[?(!@.note)]')).toEqual(['epsilon']);
  });

  it('supports &&, ||, parentheses and unary !', () => {
    expect(names('$.items[?(@.price < 15 && @.active == true)]')).toEqual(['alpha']);
    expect(names('$.items[?(@.price == 5 || @.price == 20)]')).toEqual(['alpha', 'delta']);
    // && binds tighter than ||.
    expect(names('$.items[?(@.price == 5 || @.price == 20 && @.active == false)]')).toEqual([
      'alpha',
      'delta',
    ]);
    expect(names('$.items[?((@.price == 5 || @.price == 20) && @.active == false)]')).toEqual(['delta']);
    expect(names('$.items[?(!(@.price < 15))]')).toEqual(['gamma', 'delta', 'epsilon']);
    // Existence negation checks for a missing property, while == false checks a false boolean.
    expect(names('$.items[?(!@.isbn && @.price < 25)]')).toEqual(['gamma', 'delta']);
    expect(names('$.items[?(@.active == false && @.price < 25)]')).toEqual(['beta', 'delta']);
    expect(names('$.items[?(@.active == true && @.price > 10)]')).toEqual(['gamma']);
    expect(names('$.items[?(@.active && @.price > 10)]')).toEqual(['gamma', 'delta', 'epsilon']);
    expect(names('$.items[?(((@.isbn)))]')).toEqual(['alpha', 'beta']);
  });

  it('supports root references and nested filter paths', () => {
    expect(names('$.items[?(@.price < $.limit)]')).toEqual(['alpha', 'beta']);
    expect(names('$.items[?(@.price > $.limit && @.price < 25)]')).toEqual(['gamma', 'delta']);
    expect(names('$.items[?(@.meta.k == 1)]')).toEqual(['alpha']);
    expect(names('$.items[?(@.meta.k != 2)]')).toEqual(['alpha']);
  });

  it('supports negative filter indexes and bracket-quoted filter keys', () => {
    const doc2 = {
      people: [
        { id: 1, 'first name': 'Ada', 'a.b': 1, scores: [10, 20] },
        { id: 2, 'first name': 'Grace', 'a.b': 2, scores: [5, 30] },
      ],
    };
    expect(queryJsonPath(doc2, "$.people[?(@['first name'] == 'Ada')].id")).toEqual([
      { path: '$.people[0].id', value: 1 },
    ]);
    expect(queryJsonPath(doc2, '$.people[?(@["a.b"] == 2)].id')).toEqual([
      { path: '$.people[1].id', value: 2 },
    ]);
    expect(queryJsonPath(doc2, '$.people[?(@.scores[-1] > 25)].id')).toEqual([
      { path: '$.people[1].id', value: 2 },
    ]);
    expect(queryJsonPath(doc2, '$.people[?(@.scores[0] == 10)].id')).toEqual([
      { path: '$.people[0].id', value: 1 },
    ]);
  });

  it('supports escaped quote strings in filter comparisons', () => {
    const quotes = { list: [{ s: "it's" }, { s: 'say "hi"' }] };
    expect(queryJsonPath(quotes, String.raw`$.list[?(@.s == 'it\'s')].s`)).toEqual([
      { path: '$.list[0].s', value: "it's" },
    ]);
    expect(queryJsonPath(quotes, `$.list[?(@.s == "say \\"hi\\"")].s`)).toEqual([
      { path: '$.list[1].s', value: 'say "hi"' },
    ]);
  });

  it('compares only primitives of the same type; everything else is false', () => {
    expect(names("$.items[?(@.tags == 'x')]")).toEqual([]);
    expect(names("$.items[?(@.tags != 'x')]")).toEqual([]);
    expect(names('$.items[?(@.meta == null)]')).toEqual([]);
    expect(names('$.items[?(@.meta != 1)]')).toEqual([]);
    expect(names("$.items[?(@.price == '5')]")).toEqual([]);
    expect(names("$.items[?(@.price != '5')]")).toEqual([]);
    expect(names("$.items[?(@.price < '10')]")).toEqual([]);
    expect(names('$.items[?(@.active == 1)]')).toEqual([]);
    expect(names('$.items[?(@.active != 0)]')).toEqual([]);
    expect(names('$.items[?(@.note > null)]')).toEqual([]);
    expect(names('$.items[?(@.note == true)]')).toEqual([]);
    expect(names('$.items[?(@.missing == null)]')).toEqual([]);
    expect(names('$.items[?(@.missing != 5)]')).toEqual([]);
    expect(names('$.items[?(@.missing > 1)]')).toEqual([]);
    expect(names('$.items[?(@.scores == 1)]')).toEqual([]);
  });

  it('filters object property values and ignores primitives', () => {
    expect(queryJsonPath(JSONPATH_SAMPLE, "$.store[?(@.color == 'red')]")).toEqual([
      { path: '$.store.bicycle', value: JSONPATH_SAMPLE.store.bicycle },
    ]);
    expect(queryJsonPath(JSONPATH_SAMPLE, '$.store[?(@.price == 19.95)]')).toEqual([
      { path: '$.store.bicycle', value: JSONPATH_SAMPLE.store.bicycle },
    ]);
    expect(queryJsonPath(JSONPATH_SAMPLE, '$.store[?(@.price > 1000)]')).toEqual([]);
    expect(queryJsonPath(JSONPATH_SAMPLE, '$.expensive[?(@ == 10)]')).toEqual([]);
  });

  it('keeps document order across recursive descent and filters', () => {
    expect(names('$..items[?(@.price < 10)]')).toEqual(['alpha', 'inner']);
    expect(paths(doc, '$..items[?(@.price < 10)].name')).toEqual([
      '$.items[0].name',
      '$.nested.items[0].name',
    ]);
    expect(names('$.items[?(@.isbn || @.price == 20)]')).toEqual(['alpha', 'beta', 'delta']);
    expect(names('$.items[?(@.price < 10 || (@.isbn && @.active == true))]')).toEqual(['alpha']);
    expect(names('$.items[?(@.price < 10 || (@.isbn && @.active == false))]')).toEqual(['alpha', 'beta']);
  });

  it('treats a bare path or literal as an existence/truthiness test', () => {
    expect(paths(doc, '$.items[?(@)]')).toEqual([
      '$.items[0]',
      '$.items[1]',
      '$.items[2]',
      '$.items[3]',
      '$.items[4]',
    ]);
    expect(names('$.items[?(@.isbn && @.price == 5)]')).toEqual(['alpha']);
    expect(names('$.items[?(@.price == 10.0)]')).toEqual(['beta']);
    expect(names('$.items[?(@.price == 1e1)]')).toEqual(['beta']);
    expect(names('$.items[?(@.price == -5)]')).toEqual([]);
  });

  it('filters root arrays directly', () => {
    expect(queryJsonPath([{ a: 1 }, { a: 2 }], '$[?(@.a > 1)]')).toEqual([
      { path: '$[1]', value: { a: 2 } },
    ]);
    expect(queryJsonPath(JSONPATH_SAMPLE, '$..book[?(@.price < $.expensive)].title')).toEqual([
      { path: '$.store.book[0].title', value: 'Sayings of the Century' },
      { path: '$.store.book[2].title', value: 'Moby Dick' },
    ]);
  });

  it('returns no matches when nothing satisfies the filter', () => {
    expect(queryJsonPath(doc, '$.items[?(@.price > 1000)]')).toEqual([]);
    expect(queryJsonPath(JSONPATH_SAMPLE, '$..book[?(@.price < 0)]')).toEqual([]);
    expect(queryJsonPath({}, '$[?(@.a)]')).toEqual([]);
  });
});

/* ------------------------------------------------------------------ */
/* Sample document and example queries                                 */
/* ------------------------------------------------------------------ */

describe('sample document and example queries', () => {
  it('round-trips the sample text through JSON.parse', () => {
    expect(JSON.parse(JSONPATH_SAMPLE_TEXT)).toEqual(JSONPATH_SAMPLE);
    expect(JSONPATH_SAMPLE.store.book).toHaveLength(4);
    expect(JSONPATH_SAMPLE.expensive).toBe(10);
  });

  it('includes the default query among the examples', () => {
    expect(JSONPATH_DEFAULT_QUERY).toBe('$.store.book[*].author');
    expect(JSONPATH_EXAMPLES).toContain(JSONPATH_DEFAULT_QUERY);
    expect(JSONPATH_EXAMPLES).toHaveLength(7);
  });

  it('runs every example query without errors', () => {
    for (const expression of JSONPATH_EXAMPLES) {
      const result = runJsonPath(JSONPATH_SAMPLE, expression);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.matches.length).toBeGreaterThan(0);
        expect(Array.isArray(result.matches)).toBe(true);
      }
    }
  });

  it('produces the expected results for each example query', () => {
    expect(values(JSONPATH_SAMPLE, '$.store.book[*].author')).toEqual([
      'Nigel Rees',
      'Evelyn Waugh',
      'Herman Melville',
      'J. R. R. Tolkien',
    ]);
    expect(paths(JSONPATH_SAMPLE, '$.store.book[*].author')).toEqual([
      '$.store.book[0].author',
      '$.store.book[1].author',
      '$.store.book[2].author',
      '$.store.book[3].author',
    ]);

    expect(values(JSONPATH_SAMPLE, '$..price')).toEqual([8.95, 12.99, 8.99, 22.99, 19.95]);
    expect(paths(JSONPATH_SAMPLE, '$..price')).toEqual([
      '$.store.book[0].price',
      '$.store.book[1].price',
      '$.store.book[2].price',
      '$.store.book[3].price',
      '$.store.bicycle.price',
    ]);

    expect(queryJsonPath(JSONPATH_SAMPLE, '$..book[?(@.price < 10)].title')).toEqual([
      { path: '$.store.book[0].title', value: 'Sayings of the Century' },
      { path: '$.store.book[2].title', value: 'Moby Dick' },
    ]);

    expect(queryJsonPath(JSONPATH_SAMPLE, '$.store.book[0:2]')).toEqual([
      { path: '$.store.book[0]', value: JSONPATH_SAMPLE.store.book[0] },
      { path: '$.store.book[1]', value: JSONPATH_SAMPLE.store.book[1] },
    ]);

    expect(queryJsonPath(JSONPATH_SAMPLE, '$..book[-1]')).toEqual([
      { path: '$.store.book[3]', value: JSONPATH_SAMPLE.store.book[3] },
    ]);

    expect(queryJsonPath(JSONPATH_SAMPLE, '$..book[?(@.isbn)].title')).toEqual([
      { path: '$.store.book[2].title', value: 'Moby Dick' },
      { path: '$.store.book[3].title', value: 'The Lord of the Rings' },
    ]);

    expect(queryJsonPath(JSONPATH_SAMPLE, '$.store.*')).toEqual([
      { path: '$.store.book', value: JSONPATH_SAMPLE.store.book },
      { path: '$.store.bicycle', value: JSONPATH_SAMPLE.store.bicycle },
    ]);
  });

  it('handles combined filter examples on the sample', () => {
    expect(values(JSONPATH_SAMPLE, "$..book[?(@.price > 10 && @.category == 'fiction')].title")).toEqual([
      'Sword of Honour',
      'The Lord of the Rings',
    ]);
    expect(values(JSONPATH_SAMPLE, '$..book[?(@.price < 10 || @.isbn)].title')).toEqual([
      'Sayings of the Century',
      'Moby Dick',
      'The Lord of the Rings',
    ]);
    expect(values(JSONPATH_SAMPLE, '$..book[?(!@.isbn)].title')).toEqual([
      'Sayings of the Century',
      'Sword of Honour',
    ]);
  });
});

/* ------------------------------------------------------------------ */
/* Runtime API and formatting                                          */
/* ------------------------------------------------------------------ */

describe('parseJsonPath and runJsonPath', () => {
  it('parses into an AST', () => {
    expect(parseJsonPath('$')).toEqual([]);
    expect(parseJsonPath('$.a[0]')).toEqual([
      { type: 'key', key: 'a' },
      { type: 'index', index: 0 },
    ]);
    expect(parseJsonPath('$..book[0:2]')).toEqual([
      { type: 'recursive', selector: { type: 'key', key: 'book' } },
      { type: 'slice', start: 0, end: 2, step: undefined },
    ]);
    const filterAst = parseJsonPath('$[?(@.a == 1)]');
    expect(filterAst).toHaveLength(1);
    expect(filterAst[0].type).toBe('filter');
  });

  it('runJsonPath returns ok results and structured errors without throwing', () => {
    expect(runJsonPath([1, 2, 3], '$[-1]')).toEqual({ ok: true, matches: [{ path: '$[2]', value: 3 }] });
    const failed = runJsonPath({}, '$.');
    expect(failed.ok).toBe(false);
    if (!failed.ok) {
      expect(failed.error).toContain('Expected a property name');
      expect(failed.position).toBe(2);
    }
  });

  it('formats values as pretty JSON with two spaces', () => {
    expect(formatValue({ a: 1, b: [true, null] })).toBe('{\n  "a": 1,\n  "b": [\n    true,\n    null\n  ]\n}');
    expect(formatValue('hi')).toBe('"hi"');
    expect(formatValue(null)).toBe('null');
    expect(formatValue([])).toBe('[]');
  });
});

/* ------------------------------------------------------------------ */
/* Syntax errors                                                       */
/* ------------------------------------------------------------------ */

describe('JSONPath syntax errors', () => {
  it('reports an empty expression', () => {
    const empty = syntaxError('');
    expect(empty.message).toMatch(/empty/i);
    expect(empty.position).toBe(0);

    const spaces = syntaxError('   ');
    expect(spaces.message).toMatch(/empty/i);
    expect(spaces.position).toBe(3);
  });

  it('requires a leading $', () => {
    const missing = syntaxError('store.book');
    expect(missing.message).toContain('must start with "$"');
    expect(missing.position).toBe(0);

    const current = syntaxError('@.price');
    expect(current.message).toContain('must start with "$"');
    expect(current.position).toBe(0);
  });

  it('reports invalid characters and missing property names', () => {
    const noDot = syntaxError('$store');
    expect(noDot.message).toContain('Unexpected character "s"');
    expect(noDot.position).toBe(1);

    const trailingJunk = syntaxError('$.store extra');
    expect(trailingJunk.message).toContain('Unexpected character "e"');
    expect(trailingJunk.position).toBe(8);

    const dotEnd = syntaxError('$.');
    expect(dotEnd.message).toContain('Expected a property name after "."');
    expect(dotEnd.position).toBe(2);

    const doubleDotEnd = syntaxError('$..');
    expect(doubleDotEnd.message).toContain('after ".."');
    expect(doubleDotEnd.position).toBe(3);

    const dotNumeric = syntaxError('$.0');
    expect(dotNumeric.message).toContain('found "0"');
    expect(dotNumeric.position).toBe(2);
  });

  it('reports malformed brackets, strings and indices', () => {
    const unclosed = syntaxError('$[');
    expect(unclosed.message).toContain('Unclosed "["');
    expect(unclosed.position).toBe(1);

    const emptyBrackets = syntaxError('$[]');
    expect(emptyBrackets.message).toContain('Empty brackets');
    expect(emptyBrackets.position).toBe(1);

    const badBracket = syntaxError('$[abc]');
    expect(badBracket.message).toContain('inside brackets');
    expect(badBracket.position).toBe(2);

    const unterminated = syntaxError("$['unterminated]");
    expect(unterminated.message).toContain('Unterminated string');
    expect(unterminated.position).toBe(2);

    const badEscape = syntaxError(String.raw`$['bad\q']`);
    expect(badEscape.message).toContain('Invalid escape sequence');
    expect(badEscape.position).toBe(6);

    const badUnicode = syntaxError(String.raw`$['bad\u12']`);
    expect(badUnicode.message).toContain('Invalid \\u escape sequence');
    expect(badUnicode.position).toBe(6);

    const missingCloseQuote = syntaxError('$[?(@.a == "yes)]');
    expect(missingCloseQuote.message).toContain('Unterminated string');

    const trailingComma = syntaxError('$[0,]');
    expect(trailingComma.message).toContain('cannot end with a comma');
    expect(trailingComma.position).toBe(4);

    const dashOnly = syntaxError('$[-]');
    expect(dashOnly.message).toContain('Expected an integer');
    expect(dashOnly.position).toBe(2);

    const missingBracketAfterKey = syntaxError("$['a'");
    expect(missingBracketAfterKey.message).toContain('Unclosed "["');
    expect(missingBracketAfterKey.position).toBe(1);

    const keySlice = syntaxError("$['a':2]");
    expect(keySlice.message).toContain('Slices can only use numeric bounds');
    expect(keySlice.position).toBe(5);

    const missingBracketAfterIndex = syntaxError('$[0');
    expect(missingBracketAfterIndex.message).toContain('Unclosed "["');
    expect(missingBracketAfterIndex.position).toBe(1);
  });

  it('reports invalid slices', () => {
    const zeroStep = syntaxError('$[0:2:0]');
    expect(zeroStep.message).toContain('Slice step cannot be 0');
    expect(zeroStep.position).toBe(6);

    const negativeZeroStep = syntaxError('$[::-0]');
    expect(negativeZeroStep.message).toContain('Slice step cannot be 0');
    expect(negativeZeroStep.position).toBe(4);

    const tooMany = syntaxError('$[1:2:3:4]');
    expect(tooMany.message).toContain('Too many ":"');
    expect(tooMany.position).toBe(7);

    const badEnd = syntaxError('$[1:2x]');
    expect(badEnd.message).toContain('Expected "]" after slice');
    expect(badEnd.position).toBe(5);
  });

  it('reports invalid filter wrappers and unbalanced brackets', () => {
    const noParen = syntaxError('$[?');
    expect(noParen.message).toContain('parentheses');
    expect(noParen.position).toBe(3);

    const noParenCondition = syntaxError('$[?@.a]');
    expect(noParenCondition.message).toContain('parentheses');
    expect(noParenCondition.position).toBe(3);

    const emptyFilter = syntaxError('$[?()]');
    expect(emptyFilter.message).toContain('Filter is empty');
    expect(emptyFilter.position).toBe(4);

    const missingCloseParen = syntaxError('$[?(@.a == 1]');
    expect(missingCloseParen.message).toContain('Unexpected character "]" in filter');
    expect(missingCloseParen.position).toBe(12);

    const unclosedFilter = syntaxError('$[?(@.a == 1');
    expect(unclosedFilter.message).toContain('Unclosed filter');
    expect(unclosedFilter.position).toBe(2);

    const missingBracket = syntaxError('$[?(@.a == 1)');
    expect(missingBracket.message).toContain('Expected "]" after filter');
    expect(missingBracket.position).toBe(13);

    const unbalanced = syntaxError('$[?((@.a == 1)]');
    expect(unbalanced.message).toContain('Unexpected character "]" in filter');
    expect(unbalanced.position).toBe(14);

    const unexpectedJunk = syntaxError('$[?(@.a == 1) extra]');
    expect(unexpectedJunk.message).toContain('Expected "]" after filter');
    expect(unexpectedJunk.position).toBe(14);
  });

  it('reports invalid filter expressions with helpful positions', () => {
    const missingRight = syntaxError('$[?(@.price < )]');
    expect(missingRight.message).toContain('Expected a value after "<"');
    expect(missingRight.position).toBe(14);

    const eq = syntaxError('$[?(@.a = 1)]');
    expect(eq.message).toContain('Use "==" for equality comparisons');
    expect(eq.position).toBe(8);

    const emptyAfterEq = syntaxError('$[?(@.a == )]');
    expect(emptyAfterEq.message).toContain('Expected a value after "=="');
    expect(emptyAfterEq.position).toBe(11);

    const danglingAnd = syntaxError('$[?(@.a &&)]');
    expect(danglingAnd.message).toContain('Unexpected character ")" in filter');
    expect(danglingAnd.position).toBe(10);

    const danglingOr = syntaxError('$[?(@.a == 1 ||)]');
    expect(danglingOr.message).toContain('Unexpected character ")" in filter');
    expect(danglingOr.position).toBe(15);

    const unknownLiteral = syntaxError('$[?(@.a == tru)]');
    expect(unknownLiteral.message).toContain('Unknown literal "tru"');
    expect(unknownLiteral.position).toBe(11);

    const invalidNumber = syntaxError('$[?(@.a == 01)]');
    expect(invalidNumber.message).toContain('Invalid number literal');
    expect(invalidNumber.position).toBe(11);

    const danglingNot = syntaxError('$[?(!)]');
    expect(danglingNot.message).toContain('Expected a condition after "!"');
    expect(danglingNot.position).toBe(5);
  });

  it('allows comparing two paths inside a filter', () => {
    expect(queryJsonPath({ items: [{ a: 1, b: 1 }, { a: 1, b: 2 }] }, '$.items[?(@.a == @.b)]')).toEqual([
      { path: '$.items[0]', value: { a: 1, b: 1 } },
    ]);
  });

  it('rejects unsupported constructs with clear messages', () => {
    const recursiveFilter = syntaxError('$..[?(@.a)]');
    expect(recursiveFilter.message).toContain('cannot follow ".."');
    expect(recursiveFilter.position).toBe(1);

    const filterRecursion = syntaxError('$[?(@..a)]');
    expect(filterRecursion.message).toContain('Recursive descent ("..") is not supported inside filters');
    expect(filterRecursion.position).toBe(5);

    const scriptExpr = syntaxError('$[?(@.a.length() > 1)]');
    expect(scriptExpr.message).toContain('in filter');
    expect(scriptExpr.position).toBe(14);

    const badFilterBracket = syntaxError('$[?(@[*] == 1)]');
    expect(badFilterBracket.message).toContain('Filter paths support only quoted keys or integer indexes');
    expect(badFilterBracket.position).toBe(6);

    const badFilterString = syntaxError('$[?(@.a == 1abc)]');
    expect(badFilterString.message).toContain('Invalid number literal');
    expect(badFilterString.position).toBe(11);
  });
});

/* ------------------------------------------------------------------ */
/* JSON document parsing                                               */
/* ------------------------------------------------------------------ */

describe('parseJsonDocument', () => {
  it('parses valid JSON and trims surrounding whitespace', () => {
    expect(parseJsonDocument('  {"a": 1}  ')).toEqual({ ok: true, data: { a: 1 } });
    expect(parseJsonDocument('42')).toEqual({ ok: true, data: 42 });
    expect(parseJsonDocument('null')).toEqual({ ok: true, data: null });
    expect(parseJsonDocument('[1, 2]')).toEqual({ ok: true, data: [1, 2] });
  });

  it('reports empty input', () => {
    expect(parseJsonDocument('   ')).toEqual({ ok: false, error: 'Paste some JSON to get started.' });
  });

  it('reports line, column and snippet for invalid JSON', () => {
    const broken = '{\n  "name": "Toolbox",\n  "tags": ["a", "b",]\n}';
    const result = parseJsonDocument(broken);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe('Trailing commas are not allowed in JSON');
      expect(result.line).toBe(3);
      expect(result.column).toBe(21);
      expect(result.snippet).toBe('"tags": ["a", "b",]');
    }
  });

  it('reports single quotes, comments and unquoted keys', () => {
    const single = parseJsonDocument("{'a': 1}");
    expect(single.ok).toBe(false);
    if (!single.ok) {
      expect(single.line).toBe(1);
      expect(single.column).toBe(2);
      expect(single.error).toContain('single quotes');
    }

    const comment = parseJsonDocument('{"a": 1 // note\n}');
    expect(comment.ok).toBe(false);
    if (!comment.ok) {
      expect(comment.error).toContain('Comments are not allowed');
      expect(comment.line).toBe(1);
    }

    const unquoted = parseJsonDocument('{\n  oops: 1\n}');
    expect(unquoted.ok).toBe(false);
    if (!unquoted.ok) {
      expect(unquoted.error).toContain('double-quoted property name');
      expect(unquoted.line).toBe(2);
      expect(unquoted.column).toBe(3);
    }
  });

  it('reports unterminated input', () => {
    const result = parseJsonDocument('{"a": [1, 2');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain('Unexpected end of input');
      expect(result.line).toBe(1);
    }
  });
});
