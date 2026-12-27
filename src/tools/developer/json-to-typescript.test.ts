import { describe, expect, it } from 'vitest';
import {
  formatPropertyKey,
  jsonToTypeScript,
  sanitizeTypeName,
  singularize,
  type JsonToTypeScriptOptions,
} from './json-to-typescript';

function generate(input: string, options: JsonToTypeScriptOptions = {}): string {
  const result = jsonToTypeScript(input, options);
  expect(result.ok).toBe(true);
  return result.ok ? result.code : '';
}

describe('jsonToTypeScript – objects', () => {
  it('hoists nested objects into separate PascalCase declarations', () => {
    const code = generate(
      JSON.stringify({
        id: 1,
        user: {
          name: 'Ada',
          address: { city: 'London', zip: 'E1' },
        },
      }),
    );
    expect(code).toBe(
      [
        'export interface Root {',
        '  id: number;',
        '  user: User;',
        '}',
        '',
        'export interface User {',
        '  name: string;',
        '  address: Address;',
        '}',
        '',
        'export interface Address {',
        '  city: string;',
        '  zip: string;',
        '}',
      ].join('\n'),
    );
  });

  it('maps strings, numbers, booleans and null to primitive types', () => {
    const code = generate('{"str":"x","int":1,"float":1.5,"exp":1e3,"bool":false,"nil":null,"$id":7,"_meta":{}}');
    expect(code).toBe(
      [
        'export interface Root {',
        '  str: string;',
        '  int: number;',
        '  float: number;',
        '  exp: number;',
        '  bool: boolean;',
        '  nil: null;',
        '  $id: number;',
        '  _meta: Record<string, never>;',
        '}',
      ].join('\n'),
    );
  });

  it('quotes keys that are not valid identifiers and keeps valid ones bare', () => {
    const code = generate('{"first-name":1,"1st":"x","valid_key":true,"class":null,"with space":{"a":1},"":0}');
    expect(code).toBe(
      [
        'export interface Root {',
        '  "first-name": number;',
        '  "1st": string;',
        '  valid_key: boolean;',
        '  class: null;',
        '  "with space": WithSpace;',
        '  "": number;',
        '}',
        '',
        'export interface WithSpace {',
        '  a: number;',
        '}',
      ].join('\n'),
    );
  });

  it('supports the type alias declaration style', () => {
    const code = generate('{"user":{"name":"Ada","active":true,"meta":{}}}', { style: 'type', rootName: 'Account' });
    expect(code).toBe(
      [
        'export type Account = {',
        '  user: User;',
        '};',
        '',
        'export type User = {',
        '  name: string;',
        '  active: boolean;',
        '  meta: Record<string, never>;',
        '};',
      ].join('\n'),
    );
  });

  it('supports 4-space indentation', () => {
    const code = generate('{"a":{"b":1}}', { indent: 4 });
    expect(code).toBe(
      ['export interface Root {', '    a: A;', '}', '', 'export interface A {', '    b: number;', '}'].join('\n'),
    );
  });
});

describe('jsonToTypeScript – arrays', () => {
  it('merges array-of-object shapes and marks missing keys optional', () => {
    const code = generate('{"items":[{"id":1,"name":"a"},{"id":2,"price":3.5}]}');
    expect(code).toBe(
      [
        'export interface Root {',
        '  items: Item[];',
        '}',
        '',
        'export interface Item {',
        '  id: number;',
        '  name?: string;',
        '  price?: number;',
        '}',
      ].join('\n'),
    );
  });

  it('merges nested objects across array items recursively', () => {
    const code = generate(
      '{"orders":[{"customer":{"name":"A"}},{"customer":{"name":"B","vip":true},"total":10}]}',
    );
    expect(code).toBe(
      [
        'export interface Root {',
        '  orders: Order[];',
        '}',
        '',
        'export interface Order {',
        '  customer: Customer;',
        '  total?: number;',
        '}',
        '',
        'export interface Customer {',
        '  name: string;',
        '  vip?: boolean;',
        '}',
      ].join('\n'),
    );
  });

  it('unions conflicting types for the same key across array items', () => {
    const code = generate('{"values":[{"v":1},{"v":"x"},{"v":null}]}');
    expect(code).toBe(
      [
        'export interface Root {',
        '  values: Value[];',
        '}',
        '',
        'export interface Value {',
        '  v: number | string | null;',
        '}',
      ].join('\n'),
    );
  });

  it('handles mixed primitive arrays as parenthesised unions', () => {
    const code = generate('{"tags":["a","b"],"scores":[1,"two",true],"flags":[true,null],"empty":[]}');
    expect(code).toBe(
      [
        'export interface Root {',
        '  tags: string[];',
        '  scores: (number | string | boolean)[];',
        '  flags: (boolean | null)[];',
        '  empty: unknown[];',
        '}',
      ].join('\n'),
    );
  });

  it('nulls in arrays become a union with null and never duplicate', () => {
    const code = generate('{"users":[{"id":1},null,{"id":2,"email":"x@y.z"}],"ids":[null,null]}');
    expect(code).toBe(
      [
        'export interface Root {',
        '  users: (User | null)[];',
        '  ids: null[];',
        '}',
        '',
        'export interface User {',
        '  id: number;',
        '  email?: string;',
        '}',
      ].join('\n'),
    );
  });

  it('handles nested arrays of numbers and strings', () => {
    const code = generate('{"matrix":[[1,2],[3,4]],"grid":[["a"],[]],"empty":[[],[]]}');
    expect(code).toBe(
      [
        'export interface Root {',
        '  matrix: number[][];',
        '  grid: string[][];',
        '  empty: unknown[][];',
        '}',
      ].join('\n'),
    );
  });

  it('names object members inside mixed arrays from the singular key', () => {
    const code = generate('{"tags":["a",1,{"label":"x"}],"data":[{"a":1},[1,2]]}');
    expect(code).toBe(
      [
        'export interface Root {',
        '  tags: (string | number | Tag)[];',
        '  data: (Data | number[])[];',
        '}',
        '',
        'export interface Tag {',
        '  label: string;',
        '}',
        '',
        'export interface Data {',
        '  a: number;',
        '}',
      ].join('\n'),
    );
  });
});

describe('jsonToTypeScript – root shapes', () => {
  it('handles a root array of objects', () => {
    const code = generate('[{"id":1},{"id":2,"title":"x"}]');
    expect(code).toBe(
      [
        'export type Root = Item[];',
        '',
        'export interface Item {',
        '  id: number;',
        '  title?: string;',
        '}',
      ].join('\n'),
    );
  });

  it('handles root arrays of primitives and empty arrays', () => {
    expect(generate('[1,2,3]')).toBe('export type Root = number[];');
    expect(generate('[]')).toBe('export type Root = unknown[];');
  });

  it('handles root primitives and null', () => {
    expect(generate('"hello"')).toBe('export type Root = string;');
    expect(generate('42')).toBe('export type Root = number;');
    expect(generate('true')).toBe('export type Root = boolean;');
    expect(generate('null')).toBe('export type Root = null;');
  });

  it('handles an empty root object', () => {
    expect(generate('{}')).toBe('export type Root = Record<string, never>;');
  });

  it('reports the sanitised root name and declaration count', () => {
    const result = jsonToTypeScript('{"user":{"name":"Ada"}}', { rootName: 'api response' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.rootName).toBe('ApiResponse');
      expect(result.typeCount).toBe(2);
      expect(result.code.startsWith('export interface ApiResponse {')).toBe(true);
    }
  });
});

describe('jsonToTypeScript – naming and collisions', () => {
  it('dedupes nested name collisions with numeric suffixes', () => {
    const code = generate('{"item":{"a":1},"items":[{"b":2},{"c":3}]}');
    expect(code).toBe(
      [
        'export interface Root {',
        '  item: Item;',
        '  items: Item2[];',
        '}',
        '',
        'export interface Item {',
        '  a: number;',
        '}',
        '',
        'export interface Item2 {',
        '  b?: number;',
        '  c?: number;',
        '}',
      ].join('\n'),
    );
  });

  it('avoids colliding with the root type name', () => {
    const code = generate('{"user":{"name":"x"}}', { rootName: 'User' });
    expect(code).toBe(
      [
        'export interface User {',
        '  user: User2;',
        '}',
        '',
        'export interface User2 {',
        '  name: string;',
        '}',
      ].join('\n'),
    );
  });

  it('derives names from hyphenated, snake_case and camelCase keys', () => {
    const code = generate('{"shipping-address":{"zip":"123"},"user_profiles":[{"full_name":"A"}]}');
    expect(code).toBe(
      [
        'export interface Root {',
        '  "shipping-address": ShippingAddress;',
        '  user_profiles: UserProfile[];',
        '}',
        '',
        'export interface ShippingAddress {',
        '  zip: string;',
        '}',
        '',
        'export interface UserProfile {',
        '  full_name: string;',
        '}',
      ].join('\n'),
    );
  });
});

describe('jsonToTypeScript – invalid input', () => {
  it('reports invalid JSON without throwing', () => {
    const result = jsonToTypeScript('{"name": }', {});
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/^Invalid JSON: /);
  });

  it('reports empty input', () => {
    const result = jsonToTypeScript('   \n ', {});
    expect(result).toEqual({ ok: false, error: 'Paste some JSON to get started.' });
  });

  it('does not produce declarations for invalid input', () => {
    const broken = jsonToTypeScript('{items: [1, 2,]}', { rootName: 'Root' });
    expect(broken.ok).toBe(false);
  });
});

describe('naming helpers', () => {
  it('sanitises root names to valid PascalCase identifiers', () => {
    expect(sanitizeTypeName('user profile')).toBe('UserProfile');
    expect(sanitizeTypeName('my-api_v2')).toBe('MyApiV2');
    expect(sanitizeTypeName('API response')).toBe('APIResponse');
    expect(sanitizeTypeName('café menu')).toBe('CafeMenu');
    expect(sanitizeTypeName('123 data')).toBe('Type123Data');
    expect(sanitizeTypeName('!!!')).toBe('Root');
    expect(sanitizeTypeName('', 'Item')).toBe('Item');
    expect(sanitizeTypeName('用户')).toBe('Root');
  });

  it('singularises common English plural endings', () => {
    expect(singularize('users')).toBe('user');
    expect(singularize('categories')).toBe('category');
    expect(singularize('addresses')).toBe('address');
    expect(singularize('boxes')).toBe('box');
    expect(singularize('status')).toBe('status');
    expect(singularize('class')).toBe('class');
    expect(singularize('data')).toBe('data');
    expect(singularize('a')).toBe('a');
  });

  it('quotes only keys that need it', () => {
    expect(formatPropertyKey('name')).toBe('name');
    expect(formatPropertyKey('valid_key')).toBe('valid_key');
    expect(formatPropertyKey('$id')).toBe('$id');
    expect(formatPropertyKey('first-name')).toBe('"first-name"');
    expect(formatPropertyKey('123')).toBe('"123"');
    expect(formatPropertyKey('say "hi"')).toBe('"say \\"hi\\""');
  });
});
