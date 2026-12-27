import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CSV_TO_JSON_DELIMITERS,
  autoTypeValue,
  csvToJson,
  delimiterLabel,
  type CsvToJsonSuccess,
} from './csv-to-json';

function expectOk(result: ReturnType<typeof csvToJson>): CsvToJsonSuccess {
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(`expected success, got: ${result.error}`);
  return result;
}

function expectFailure(result: ReturnType<typeof csvToJson>) {
  expect(result.ok).toBe(false);
  if (result.ok) throw new Error('expected failure, got success');
  return result;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('csvToJson — header mode (default)', () => {
  it('parses a simple CSV with a header row', () => {
    const result = expectOk(csvToJson('name,age\nAlice,30\nBob,25'));
    expect(JSON.parse(result.json)).toEqual([
      { name: 'Alice', age: '30' },
      { name: 'Bob', age: '25' },
    ]);
    expect(result.json).toBe('[\n  {\n    "name": "Alice",\n    "age": "30"\n  },\n  {\n    "name": "Bob",\n    "age": "25"\n  }\n]');
    expect(result.rows).toBe(2);
    expect(result.columns).toBe(2);
    expect(result.delimiter).toBe(',');
  });

  it('handles CRLF line endings and a trailing newline', () => {
    const result = expectOk(csvToJson('name,age\r\nAlice,30\r\nBob,25\r\n'));
    expect(JSON.parse(result.json)).toEqual([
      { name: 'Alice', age: '30' },
      { name: 'Bob', age: '25' },
    ]);
  });

  it('handles quoted fields with commas, quotes and line breaks', () => {
    const csv = 'name,note\n"Doe, John","Line 1\nLine 2"\n"Say ""hi""",plain';
    const result = expectOk(csvToJson(csv));
    expect(JSON.parse(result.json)).toEqual([
      { name: 'Doe, John', note: 'Line 1\nLine 2' },
      { name: 'Say "hi"', note: 'plain' },
    ]);
    expect(result.rows).toBe(2);
  });

  it('skips blank lines between records', () => {
    const result = expectOk(csvToJson('name,age\n\nAlice,30\n\n\nBob,25\n\n'));
    expect(result.rows).toBe(2);
    expect(JSON.parse(result.json)).toHaveLength(2);
  });

  it('returns an empty array for a header-only document', () => {
    const result = expectOk(csvToJson('name,age\n'));
    expect(result.json).toBe('[]');
    expect(result.rows).toBe(0);
    expect(result.columns).toBe(2);
  });

  it('strips a UTF-8 byte order mark from the first header', () => {
    const result = expectOk(csvToJson('\uFEFFname,age\nAlice,30'));
    expect(JSON.parse(result.json)).toEqual([{ name: 'Alice', age: '30' }]);
  });

  it('renames duplicate headers and reports the mapping', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const result = expectOk(csvToJson('name,name,age\nA,B,3'));
    expect(JSON.parse(result.json)).toEqual([{ name: 'A', name_1: 'B', age: '3' }]);
    expect(result.renamedHeaders).toEqual({ name_1: 'name' });
    expect(result.columns).toBe(3);
    expect(warn).toHaveBeenCalled();
  });

  it('keeps values that contain the other delimiter types', () => {
    const result = expectOk(csvToJson('city,country\nParis,France'));
    expect(JSON.parse(result.json)).toEqual([{ city: 'Paris', country: 'France' }]);
  });
});

describe('csvToJson — no-header mode', () => {
  it('returns arrays including the first row', () => {
    const result = expectOk(csvToJson('name,age\nAlice,30\nBob,25', { header: false }));
    expect(JSON.parse(result.json)).toEqual([
      ['name', 'age'],
      ['Alice', '30'],
      ['Bob', '25'],
    ]);
    expect(result.rows).toBe(3);
    expect(result.columns).toBe(2);
  });

  it('reports the widest row as the column count', () => {
    const result = expectOk(csvToJson('a,b\n1,2,3\n4', { header: false }));
    expect(JSON.parse(result.json)).toEqual([
      ['a', 'b'],
      ['1', '2', '3'],
      ['4'],
    ]);
    expect(result.rows).toBe(3);
    expect(result.columns).toBe(3);
  });

  it('applies dynamic typing to every cell', () => {
    const result = expectOk(csvToJson('1,true,007\n2.5,false,text', { header: false, dynamicTyping: true }));
    expect(JSON.parse(result.json)).toEqual([
      [1, true, '007'],
      [2.5, false, 'text'],
    ]);
  });

  it('supports quoted headers and fields', () => {
    const result = expectOk(csvToJson('"first,name",city\n"Doe, John",Paris', { header: false }));
    expect(JSON.parse(result.json)).toEqual([
      ['first,name', 'city'],
      ['Doe, John', 'Paris'],
    ]);
  });
});

describe('csvToJson — delimiters', () => {
  it('auto-detects semicolons and tabs', () => {
    const semicolon = expectOk(csvToJson('name;age\nAlice;30\nBob;25'));
    expect(semicolon.delimiter).toBe(';');
    expect(JSON.parse(semicolon.json)).toEqual([
      { name: 'Alice', age: '30' },
      { name: 'Bob', age: '25' },
    ]);

    const tab = expectOk(csvToJson('name\tage\nAlice\t30'));
    expect(tab.delimiter).toBe('\t');
    expect(JSON.parse(tab.json)).toEqual([{ name: 'Alice', age: '30' }]);
  });

  it('honours an explicit delimiter', () => {
    const semicolon = expectOk(csvToJson('name;note\nAlice;"a,b"', { delimiter: ';' }));
    expect(JSON.parse(semicolon.json)).toEqual([{ name: 'Alice', note: 'a,b' }]);

    const comma = expectOk(csvToJson('name,age\nAlice,30', { delimiter: ',' }));
    expect(JSON.parse(comma.json)).toEqual([{ name: 'Alice', age: '30' }]);

    const tab = expectOk(csvToJson('name\tage\nAlice\t30', { delimiter: '\t' }));
    expect(tab.delimiter).toBe('\t');
  });

  it('treats a single-column CSV as valid even though auto-detection is inconclusive', () => {
    const result = expectOk(csvToJson('name\nAlice\nBob'));
    expect(JSON.parse(result.json)).toEqual([{ name: 'Alice' }, { name: 'Bob' }]);
    expect(result.rows).toBe(2);
    expect(result.columns).toBe(1);
    expect(result.delimiter).toBe(',');
  });

  it('maps delimiters to readable labels', () => {
    expect(CSV_TO_JSON_DELIMITERS.map((option) => option.value)).toEqual(['auto', ',', ';', '\t']);
    expect(delimiterLabel(',')).toBe('Comma');
    expect(delimiterLabel(';')).toBe('Semicolon');
    expect(delimiterLabel('\t')).toBe('Tab');
    expect(delimiterLabel('|')).toBe('Pipe');
    expect(delimiterLabel('')).toBe('Auto');
    expect(delimiterLabel('~')).toBe('~');
  });
});

describe('csvToJson — dynamic typing', () => {
  it('leaves everything as strings when dynamic typing is off', () => {
    const result = expectOk(csvToJson('a,b,c\n42,true,3.5'));
    expect(JSON.parse(result.json)).toEqual([{ a: '42', b: 'true', c: '3.5' }]);
  });

  it('converts numbers and booleans but protects risky strings', () => {
    const csv = [
      'id,count,price,active,gone,zip,hex,date,huge,empty,spaced',
      '007,-3,19.99,TRUE,false,01234,0x1F,2024-01-15,9007199254740993,, 42 ',
    ].join('\n');
    const result = expectOk(csvToJson(csv, { dynamicTyping: true }));
    expect(JSON.parse(result.json)).toEqual([
      {
        id: '007',
        count: -3,
        price: 19.99,
        active: true,
        gone: false,
        zip: '01234',
        hex: '0x1F',
        date: '2024-01-15',
        huge: '9007199254740993',
        empty: '',
        spaced: 42,
      },
    ]);
  });

  it('works together with no-header mode and explicit delimiters', () => {
    const result = expectOk(csvToJson('a;1;true\nb;2.5;false', { header: false, delimiter: ';', dynamicTyping: true }));
    expect(JSON.parse(result.json)).toEqual([
      ['a', 1, true],
      ['b', 2.5, false],
    ]);
  });

  it('autoTypeValue converts only safe decimal numbers and booleans', () => {
    expect(autoTypeValue('42')).toBe(42);
    expect(autoTypeValue('-1.5')).toBe(-1.5);
    expect(autoTypeValue('+7')).toBe(7);
    expect(autoTypeValue('0')).toBe(0);
    expect(autoTypeValue('0.25')).toBe(0.25);
    expect(autoTypeValue('1e3')).toBe(1000);
    expect(autoTypeValue(' 42 ')).toBe(42);
    expect(autoTypeValue('true')).toBe(true);
    expect(autoTypeValue('False')).toBe(false);
    expect(autoTypeValue('TRUE')).toBe(true);

    for (const untouched of ['', '   ', '007', '01', '0x10', '1,234', '2024-01-15', 'NaN', 'Infinity', '9007199254740993', '.5', '1.', '12abc', 'yes', '-']) {
      expect(autoTypeValue(untouched)).toBe(untouched);
    }
    expect(Object.is(autoTypeValue('-0'), -0)).toBe(true);
  });
});

describe('csvToJson — malformed rows and errors', () => {
  it('fails on a row with too few fields and reports the row number', () => {
    const failure = expectFailure(csvToJson('name,age\nAlice\nBob,25'));
    expect(failure.error).toBe('Row 2: Too few fields: expected 2 fields but parsed 1.');
    expect(failure.errors).toHaveLength(1);
  });

  it('fails on a row with too many fields', () => {
    const failure = expectFailure(csvToJson('name,age\nAlice,30,extra'));
    expect(failure.error).toBe('Row 2: Too many fields: expected 2 fields but parsed 3.');
  });

  it('summarises several malformed rows', () => {
    const failure = expectFailure(csvToJson('a,b\n1\n2\n3,4,5'));
    expect(failure.errors).toHaveLength(3);
    expect(failure.errors?.[0]).toMatch(/^Row 2: Too few fields/);
    expect(failure.errors?.[2]).toMatch(/^Row 4: Too many fields/);
    expect(failure.error).toMatch(/\(and 2 more issues\)$/);
  });

  it('reports an unclosed quoted field on the physical row', () => {
    const failure = expectFailure(csvToJson('name,note\nAlice,"unclosed'));
    expect(failure.errors?.[0]).toBe('Row 2: Quoted field unterminated.');

    const laterLine = expectFailure(csvToJson('name,note\n"ok",fine\nAlice,"unclosed'));
    expect(laterLine.errors?.[0]).toBe('Row 3: Quoted field unterminated.');
  });

  it('reports physical row numbers without a header too', () => {
    const failure = expectFailure(csvToJson('a;b\n"unclosed;1', { header: false, delimiter: ';' }));
    expect(failure.errors?.[0]).toMatch(/^Row 2: Quoted field unterminated/);

    const laterLine = expectFailure(csvToJson('a;b\n1;2\n"unclosed;1', { header: false, delimiter: ';' }));
    expect(laterLine.errors?.[0]).toMatch(/^Row 3: Quoted field unterminated/);
  });

  it('rejects empty or whitespace-only input', () => {
    expect(expectFailure(csvToJson('')).error).toBe('Paste some CSV to get started.');
    expect(expectFailure(csvToJson('  \n\t \n')).error).toBe('Paste some CSV to get started.');
  });

  it('fails when no rows can be found without a header', () => {
    expect(expectFailure(csvToJson(',,', { header: false })).error).toMatch(/No CSV rows were found/);
  });
});
