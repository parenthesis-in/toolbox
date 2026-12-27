import { describe, expect, it } from 'vitest';
import {
  JS_SAMPLE,
  buildJsBeautifyOptions,
  countFunctions,
  countLines,
  describeJsBeautifyFailure,
  describeSizeChange,
  endsWithNewline,
  indentFromValue,
  indentSettings,
  isJsBraceStyle,
  outputFilename,
  percentChange,
  utf8ByteLength,
} from './js-formatter';

describe('JavaScript option helpers', () => {
  it('maps indentation values', () => {
    expect(indentFromValue('2')).toBe(2);
    expect(indentFromValue('4')).toBe(4);
    expect(indentFromValue('tab')).toBe('tab');
    expect(indentFromValue('8')).toBe(2);
    expect(indentSettings(4)).toEqual({ indent_size: 4, indent_char: ' ', indent_with_tabs: false });
    expect(indentSettings('tab')).toEqual({ indent_size: 1, indent_char: '\t', indent_with_tabs: true });
  });

  it('recognises the supported brace styles', () => {
    expect(isJsBraceStyle('collapse')).toBe(true);
    expect(isJsBraceStyle('expand')).toBe(true);
    expect(isJsBraceStyle('end-expand')).toBe(true);
    expect(isJsBraceStyle('preserve-inline')).toBe(false);
    expect(isJsBraceStyle('none')).toBe(false);
  });

  it('builds the js-beautify option object for every brace style', () => {
    expect(buildJsBeautifyOptions({ indent: 2, braceStyle: 'collapse', endWithNewline: true })).toEqual({
      indent_size: 2,
      indent_char: ' ',
      indent_with_tabs: false,
      brace_style: 'collapse',
      end_with_newline: true,
      preserve_newlines: true,
      max_preserve_newlines: 2,
    });
    expect(buildJsBeautifyOptions({ indent: 'tab', braceStyle: 'expand', endWithNewline: false })).toEqual({
      indent_size: 1,
      indent_char: '\t',
      indent_with_tabs: true,
      brace_style: 'expand',
      end_with_newline: false,
      preserve_newlines: true,
      max_preserve_newlines: 2,
    });
    expect(buildJsBeautifyOptions({ indent: 4, braceStyle: 'end-expand', endWithNewline: true }).brace_style).toBe(
      'end-expand',
    );
  });

  it('names the downloaded file and detects trailing newlines', () => {
    expect(outputFilename()).toBe('formatted.js');
    expect(endsWithNewline('const a = 1;\n')).toBe(true);
    expect(endsWithNewline('const a = 1;')).toBe(false);
    expect(endsWithNewline('')).toBe(false);
  });
});

describe('JavaScript sample and statistics', () => {
  it('is a compact script with a function, an arrow callback and multiple statements', () => {
    expect(JS_SAMPLE).toContain('function summarizeInvoices');
    expect(JS_SAMPLE).toContain('=>');
    expect(JS_SAMPLE.split('\n').length).toBe(3);
    expect(countFunctions(JS_SAMPLE)).toBe(2);
    expect(countFunctions('const a = 1;')).toBe(0);
    expect(countFunctions('function a() { return () => 1; }')).toBe(2);
  });

  it('counts lines and bytes', () => {
    expect(countLines('')).toBe(0);
    expect(countLines('const a = 1;')).toBe(1);
    expect(countLines('const a = 1;\n')).toBe(1);
    expect(countLines('function a() {\n  return 1;\n}\n')).toBe(3);
    expect(utf8ByteLength('héllo')).toBe(6);
    expect(percentChange(100, 150)).toBe(50);
    expect(percentChange(0, 150)).toBeNull();
    expect(describeSizeChange(100, 150)).toBe('50% larger than input');
    expect(describeSizeChange(100, 100)).toBe('Same size as input');
    expect(describeSizeChange(0, 1)).toBe('Input was empty');
  });

  it('summarises beautifier failures in plain language', () => {
    expect(describeJsBeautifyFailure(new Error('Unexpected end of input'))).toBe(
      'The JavaScript could not be formatted: Unexpected end of input',
    );
    expect(describeJsBeautifyFailure('')).toContain('unclosed string');
    expect(describeJsBeautifyFailure('z'.repeat(400)).endsWith('…')).toBe(true);
    const clipped = describeJsBeautifyFailure(new Error('z'.repeat(400)));
    expect(clipped.length).toBeLessThanOrEqual(250);
  });
});
