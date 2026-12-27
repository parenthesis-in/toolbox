import { describe, expect, it } from 'vitest';
import {
  CASE_MODES,
  convertCase,
  splitWords,
  toCamelCase,
  toKebabCase,
  toLower,
  toPascalCase,
  toSentenceCase,
  toSnakeCase,
  toTitleCase,
  toUpper,
} from './case-converter';

describe('splitWords', () => {
  it('splits on whitespace, punctuation and existing separators', () => {
    expect(splitWords('hello_world-test case')).toEqual(['hello', 'world', 'test', 'case']);
    expect(splitWords('  ...  ')).toEqual([]);
    expect(splitWords('')).toEqual([]);
  });

  it('detects camelCase, PascalCase and acronym boundaries', () => {
    expect(splitWords('helloWorld')).toEqual(['hello', 'World']);
    expect(splitWords('XMLHttpRequest')).toEqual(['XML', 'Http', 'Request']);
    expect(splitWords('getHTTPResponseCode')).toEqual(['get', 'HTTP', 'Response', 'Code']);
    expect(splitWords('userID')).toEqual(['user', 'ID']);
  });

  it('splits digit-to-letter boundaries and drops inner apostrophes', () => {
    expect(splitWords('hello2World')).toEqual(['hello2', 'World']);
    expect(splitWords("don't stop")).toEqual(['dont', 'stop']);
    expect(splitWords("rock 'n' roll")).toEqual(['rock', 'n', 'roll']);
  });
});

describe('toUpper / toLower', () => {
  it('changes letter case and keeps line breaks', () => {
    expect(toUpper('Hello world')).toBe('HELLO WORLD');
    expect(toLower('Hello WORLD')).toBe('hello world');
    expect(toUpper('first line\nsecond line')).toBe('FIRST LINE\nSECOND LINE');
    expect(toLower('MIXED Case\r\nSecond Line')).toBe('mixed case\nsecond line');
  });

  it('handles empty input', () => {
    expect(toUpper('')).toBe('');
    expect(toLower('')).toBe('');
  });
});

describe('toTitleCase', () => {
  it('capitalizes significant words and lowercases minor words', () => {
    expect(toTitleCase('the lord of the rings')).toBe('The Lord of the Rings');
    expect(toTitleCase('the quick brown fox jumps over the lazy dog')).toBe('The Quick Brown Fox Jumps Over the Lazy Dog');
  });

  it('normalizes shouting and contractions', () => {
    expect(toTitleCase("WHAT'S THE MATTER, DON'T STOP")).toBe("What's the Matter, Don't Stop");
  });

  it('keeps minor words lowercase inside hyphenated words and after edges', () => {
    expect(toTitleCase('state-of-the-art design with API')).toBe('State-of-the-Art Design With Api');
    expect(toTitleCase('what to look for')).toBe('What to Look For');
  });

  it('starts a new segment after a colon or dash', () => {
    expect(toTitleCase('a tale of two cities: the best of times')).toBe('A Tale of Two Cities: The Best of Times');
    expect(toTitleCase('part one — the beginning')).toBe('Part One — The Beginning');
  });

  it('preserves punctuation and treats each line as a fresh start', () => {
    expect(toTitleCase('hello, world! (again)')).toBe('Hello, World! (Again)');
    expect(toTitleCase('hello world\nof mice and men\n\nTHE END')).toBe('Hello World\nOf Mice and Men\n\nThe End');
  });
});

describe('toSentenceCase', () => {
  it('lowercases text and capitalizes the start of every sentence', () => {
    expect(toSentenceCase('HELLO WORLD. HOW ARE YOU? GREAT!')).toBe('Hello world. How are you? Great!');
  });

  it('capitalizes the pronoun I and its contractions', () => {
    expect(toSentenceCase("i think i'm right. i am sure.")).toBe("I think I'm right. I am sure.");
  });

  it('handles quotes, brackets and decimals', () => {
    expect(toSentenceCase('hello world. how are you? "fine, thanks."')).toBe('Hello world. How are you? "Fine, thanks."');
    expect(toSentenceCase('version 2.0 is out now. next up: v3.')).toBe('Version 2.0 is out now. Next up: v3.');
  });

  it('capitalizes each line independently', () => {
    expect(toSentenceCase('FIRST LINE\nsecond LINE\n\nthird.')).toBe('First line\nSecond line\n\nThird.');
  });
});

describe('camelCase and PascalCase', () => {
  it('joins words and removes punctuation', () => {
    expect(toCamelCase('Hello, World!')).toBe('helloWorld');
    expect(toPascalCase('hello world')).toBe('HelloWorld');
    expect(toCamelCase('hello_world-test case')).toBe('helloWorldTestCase');
    expect(toPascalCase('hello_world-test case')).toBe('HelloWorldTestCase');
  });

  it('normalizes acronyms and rounds-trips existing camelCase', () => {
    expect(toCamelCase('XMLHttpRequest')).toBe('xmlHttpRequest');
    expect(toCamelCase('API response')).toBe('apiResponse');
    expect(toPascalCase('API response')).toBe('ApiResponse');
    expect(toPascalCase('XMLHttpRequest')).toBe('XmlHttpRequest');
    expect(toCamelCase('user ID')).toBe('userId');
  });

  it('strips inner apostrophes and keeps leading digits', () => {
    expect(toCamelCase("don't stop believing")).toBe('dontStopBelieving');
    expect(toCamelCase('3d model')).toBe('3dModel');
    expect(toPascalCase('3d model')).toBe('3DModel');
  });
});

describe('snake_case and kebab-case', () => {
  it('joins lowercased words with the right separator', () => {
    expect(toSnakeCase('HelloWorld')).toBe('hello_world');
    expect(toSnakeCase('hello world-test')).toBe('hello_world_test');
    expect(toSnakeCase('API response')).toBe('api_response');
    expect(toKebabCase('HelloWorld')).toBe('hello-world');
    expect(toKebabCase('hello_world test')).toBe('hello-world-test');
    expect(toKebabCase('XMLHttpRequest')).toBe('xml-http-request');
  });
});

describe('convertCase', () => {
  it('dispatches every mode to its helper', () => {
    const sample = 'The quick brown fox\njumps over the lazy dog';
    expect(convertCase(sample, 'upper')).toBe(toUpper(sample));
    expect(convertCase(sample, 'lower')).toBe(toLower(sample));
    expect(convertCase(sample, 'title')).toBe(toTitleCase(sample));
    expect(convertCase(sample, 'sentence')).toBe(toSentenceCase(sample));
    expect(convertCase(sample, 'camel')).toBe(toCamelCase(sample));
    expect(convertCase(sample, 'pascal')).toBe(toPascalCase(sample));
    expect(convertCase(sample, 'snake')).toBe(toSnakeCase(sample));
    expect(convertCase(sample, 'kebab')).toBe(toKebabCase(sample));
  });

  it('preserves line breaks in every mode', () => {
    for (const { value } of CASE_MODES) {
      const output = convertCase('Hello World\r\nSecond Line', value);
      expect(output.split('\n')).toHaveLength(2);
    }
  });

  it('returns an empty string for empty input in every mode', () => {
    for (const { value } of CASE_MODES) {
      expect(convertCase('', value)).toBe('');
    }
  });

  it('handles punctuation-only lines in joined modes', () => {
    expect(convertCase('---\nhello world', 'camel')).toBe('\nhelloWorld');
    expect(convertCase('hello world\n---', 'snake')).toBe('hello_world\n');
  });

  it('exposes all eight modes in display order', () => {
    expect(CASE_MODES.map((m) => m.value)).toEqual([
      'upper',
      'lower',
      'title',
      'sentence',
      'camel',
      'pascal',
      'snake',
      'kebab',
    ]);
  });
});
