import { describe, expect, it } from 'vitest';
import { JSON_TO_CSV_DELIMITERS, jsonToCsv, type JsonToCsvSuccess } from './json-to-csv';

function expectOk(result: ReturnType<typeof jsonToCsv>): JsonToCsvSuccess {
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(`expected success, got: ${result.error}`);
  return result;
}

function expectFailure(result: ReturnType<typeof jsonToCsv>): string {
  expect(result.ok).toBe(false);
  if (result.ok) throw new Error('expected failure, got success');
  return result.error;
}

describe('jsonToCsv — basic shapes', () => {
  it('converts a simple array of objects', () => {
    const result = expectOk(
      jsonToCsv('[{"name":"Alice","age":30},{"name":"Bob","age":25}]'),
    );
    expect(result.csv).toBe('name,age\nAlice,30\nBob,25');
    expect(result.columns).toEqual(['name', 'age']);
    expect(result.rows).toBe(2);
  });

  it('treats a single object as one row', () => {
    const result = expectOk(jsonToCsv('{"tool":"Toolbox","offline":true,"stars":null}'));
    expect(result.csv).toBe('tool,offline,stars\nToolbox,true,');
    expect(result.rows).toBe(1);
  });

  it('builds the column union across rows in first-seen order', () => {
    const result = expectOk(
      jsonToCsv('[{"a":1,"b":2},{"b":3,"c":4},{"a":5,"d":6}]'),
    );
    expect(result.columns).toEqual(['a', 'b', 'c', 'd']);
    expect(result.csv).toBe('a,b,c,d\n1,2,,\n,3,4,\n5,,,6');
    expect(result.rows).toBe(3);
  });

  it('quotes values containing commas, quotes and newlines', () => {
    const result = expectOk(
      jsonToCsv('[{"name":"Doe, John","note":"He said \\"hi\\"\\nThen left"}]'),
    );
    expect(result.csv).toBe('name,note\n"Doe, John","He said ""hi""\nThen left"');
  });

  it('quotes column names that contain the delimiter', () => {
    const result = expectOk(jsonToCsv('[{"first,name":"Alice","age":30}]'));
    expect(result.csv).toBe('"first,name",age\nAlice,30');
  });

  it('writes empty strings, zeros and booleans faithfully', () => {
    const result = expectOk(jsonToCsv('[{"empty":"","zero":0,"no":false,"yes":true}]'));
    expect(result.csv).toBe('empty,zero,no,yes\n,0,false,true');
  });

  it('handles unicode keys and values', () => {
    const result = expectOk(jsonToCsv('[{"नाम":"आरव","emoji":"🚀"}]'));
    expect(result.csv).toBe('नाम,emoji\nआरव,🚀');
  });
});

describe('jsonToCsv — flattening', () => {
  it('flattens nested objects with dot notation by default', () => {
    const result = expectOk(
      jsonToCsv(
        '[{"id":1,"user":{"name":"Ada","address":{"city":"London","zip":"SW1"}}},{"id":2,"user":{"name":"Linus","address":{"city":"Portland"}}}]',
      ),
    );
    expect(result.columns).toEqual(['id', 'user.name', 'user.address.city', 'user.address.zip']);
    expect(result.csv).toBe(
      'id,user.name,user.address.city,user.address.zip\n1,Ada,London,SW1\n2,Linus,Portland,',
    );
  });

  it('keeps nested objects as JSON strings when flattening is off', () => {
    const result = expectOk(
      jsonToCsv('[{"id":1,"user":{"name":"Ada"},"tags":["a","b"]}]', { flatten: false }),
    );
    expect(result.columns).toEqual(['id', 'user', 'tags']);
    const lines = result.csv.split('\n');
    expect(lines[0]).toBe('id,user,tags');
    expect(lines[1]).toBe('1,"{""name"":""Ada""}","[""a"",""b""]"');
  });

  it('writes arrays as compact JSON when flattening is on', () => {
    const result = expectOk(jsonToCsv('[{"id":1,"tags":["a","b"],"meta":{"ids":[1,2]}}]'));
    const lines = result.csv.split('\n');
    expect(result.columns).toEqual(['id', 'tags', 'meta.ids']);
    expect(lines[1]).toBe('1,"[""a"",""b""]","[1,2]"');
  });

  it('keeps empty objects visible as {} instead of dropping the column', () => {
    const result = expectOk(jsonToCsv('[{"a":{},"b":{"c":{}},"d":1}]'));
    expect(result.columns).toEqual(['a', 'b.c', 'd']);
    expect(result.csv).toBe('a,b.c,d\n{},{},1');
  });

  it('treats keys containing dots literally when there is no collision', () => {
    const result = expectOk(jsonToCsv('[{"a.b":1,"a":{"c":2}}]'));
    expect(result.columns).toEqual(['a.b', 'a.c']);
    expect(result.csv).toBe('a.b,a.c\n1,2');
  });

  it('reports a clear error when flattening collides', () => {
    const error = expectFailure(jsonToCsv('[{"a.b":1,"a":{"b":2}}]'));
    expect(error).toContain('Row 1');
    expect(error).toContain('a.b');
    expect(error).toContain('turn off flattening');
  });

  it('allows the colliding data when flattening is turned off', () => {
    const result = expectOk(jsonToCsv('[{"a.b":1,"a":{"b":2}}]', { flatten: false }));
    expect(result.columns).toEqual(['a.b', 'a']);
    expect(result.csv.split('\n')[1]).toBe('1,"{""b"":2}"');
  });
});

describe('jsonToCsv — options', () => {
  it('supports semicolon and tab delimiters', () => {
    const row = '[{"a":"x;y","b":"z"},{"a":"1","b":"2"}]';
    const semi = expectOk(jsonToCsv(row, { delimiter: ';' }));
    expect(semi.csv).toBe('a;b\n"x;y";z\n1;2');

    const tab = expectOk(jsonToCsv('[{"a":"x\\ty","b":"z"}]', { delimiter: '\t' }));
    expect(tab.csv).toBe('a\tb\n"x\ty"\tz');
  });

  it('can omit the header row', () => {
    const result = expectOk(jsonToCsv('[{"name":"Alice","age":30},{"name":"Bob","age":25}]', { includeHeader: false }));
    expect(result.csv).toBe('Alice,30\nBob,25');
  });

  it('exposes the delimiter choices used by the UI', () => {
    expect(JSON_TO_CSV_DELIMITERS.map((option) => option.value)).toEqual([',', ';', '\t']);
  });
});

describe('jsonToCsv — errors and edge cases', () => {
  it('rejects empty input', () => {
    expect(expectFailure(jsonToCsv('   '))).toBe('Paste a JSON array or object to convert.');
    expect(expectFailure(jsonToCsv(''))).toBe('Paste a JSON array or object to convert.');
  });

  it('reports a JSON syntax error', () => {
    const error = expectFailure(jsonToCsv('[{"a":1},]'));
    expect(error).toMatch(/^Invalid JSON: /);
  });

  it('rejects an empty array', () => {
    const error = expectFailure(jsonToCsv('[]'));
    expect(error).toMatch(/array is empty/);
  });

  it('rejects primitive top-level values', () => {
    expect(expectFailure(jsonToCsv('"hello"'))).toMatch(/Top-level JSON/);
    expect(expectFailure(jsonToCsv('42'))).toMatch(/Found a number/);
    expect(expectFailure(jsonToCsv('null'))).toMatch(/Found null/);
  });

  it('rejects non-object rows with the row number and type', () => {
    expect(expectFailure(jsonToCsv('[{"a":1}, 2]'))).toMatch(/Row 2 is a number, not an object/);
    expect(expectFailure(jsonToCsv('[null]'))).toMatch(/Row 1 is null, not an object/);
    expect(expectFailure(jsonToCsv('[[1,2]]'))).toMatch(/Row 1 is an array, not an object/);
    expect(expectFailure(jsonToCsv('[{"a":1},"text"]'))).toMatch(/Row 2 is a string, not an object/);
  });

  it('rejects objects with no keys at all, but accepts objects of empty objects', () => {
    expect(expectFailure(jsonToCsv('[{}]'))).toMatch(/No columns found/);
    const nestedEmpty = expectOk(jsonToCsv('[{"a":{}}]'));
    expect(nestedEmpty.csv).toBe('a\n{}');
    expect(nestedEmpty.columns).toEqual(['a']);
  });

  it('accepts rows with all-empty objects alongside populated ones', () => {
    const result = expectOk(jsonToCsv('[{"a":1},{}]'));
    expect(result.csv).toBe('a\n1\n');
    expect(result.rows).toBe(2);
  });
});
