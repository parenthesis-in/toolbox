import { describe, expect, it } from 'vitest';
import {
  EMPTY_DOCUMENT_ERROR,
  describeTopLevelType,
  validateDocument,
} from './json-validator';

describe('describeTopLevelType', () => {
  it('names each JSON root type', () => {
    expect(describeTopLevelType({})).toBe('object');
    expect(describeTopLevelType([])).toBe('array');
    expect(describeTopLevelType('text')).toBe('string');
    expect(describeTopLevelType(42)).toBe('number');
    expect(describeTopLevelType(false)).toBe('boolean');
    expect(describeTopLevelType(null)).toBe('null');
  });
});

describe('validateDocument', () => {
  it('accepts an object and reports structure statistics', () => {
    const result = validateDocument('{"name":"Toolbox","tags":["a","b"],"meta":{"offline":true,"score":1.5}}');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.topLevelType).toBe('object');
    expect(result.stats.keys).toBe(5);
    expect(result.stats.objects).toBe(2);
    expect(result.stats.arrays).toBe(1);
    expect(result.stats.depth).toBe(2);
    expect(result.stats.minifiedBytes).toBe(JSON.stringify(JSON.parse('{"name":"Toolbox","tags":["a","b"],"meta":{"offline":true,"score":1.5}}')).length);
  });

  it('handles every top-level primitive and array root', () => {
    const array = validateDocument('  [1, [2, [3]]]  ');
    expect(array.ok && array.topLevelType).toBe('array');
    expect(array.ok && array.stats.depth).toBe(3);

    expect(validateDocument('"hello"')).toMatchObject({ ok: true, topLevelType: 'string' });
    expect(validateDocument('-12.5e2')).toMatchObject({ ok: true, topLevelType: 'number' });
    expect(validateDocument('true')).toMatchObject({ ok: true, topLevelType: 'boolean' });
    expect(validateDocument('null')).toMatchObject({ ok: true, topLevelType: 'null' });
  });

  it('rejects blank input with a friendly message', () => {
    expect(validateDocument('')).toEqual({ ok: false, error: EMPTY_DOCUMENT_ERROR });
    expect(validateDocument('   \n\t ')).toEqual({ ok: false, error: EMPTY_DOCUMENT_ERROR });
  });

  it('locates a trailing comma using the original line numbers', () => {
    const broken = '\n\n{\n  "items": [1, 2,]\n}';
    const result = validateDocument(broken);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('Trailing commas');
    expect(result.line).toBe(4);
    expect(result.column).toBe(18);
    expect(result.snippet).toBe('"items": [1, 2,]');
  });

  it('explains common mistakes such as single quotes and comments', () => {
    const single = validateDocument("{'a': 1}");
    expect(!single.ok && single.error).toContain('double quotes');

    const comment = validateDocument('{\n  "a": 1 // note\n}');
    expect(!comment.ok && comment.error).toContain('Comments are not allowed');
    expect(!comment.ok && comment.line).toBe(2);
  });

  it('reports truncated documents as unexpected end of input', () => {
    const truncated = validateDocument('{"a": [1, 2');
    expect(truncated.ok).toBe(false);
    if (truncated.ok) return;
    expect(truncated.error).toContain('Unexpected end of input');
    expect(truncated.line).toBe(1);
    expect(truncated.column).toBe(12);
  });
});
