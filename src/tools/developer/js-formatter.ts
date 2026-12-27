/**
 * Pure helpers for the JavaScript Formatter tool.
 *
 * js-beautify's `js` function is imported dynamically inside the UI component; this module
 * builds its option object, supplies the sample and exposes small text statistics.
 */

export type JsIndent = 2 | 4 | 'tab';
export type JsBraceStyle = 'collapse' | 'expand' | 'end-expand';

export const JS_INDENT_OPTIONS: Array<{ value: '2' | '4' | 'tab'; label: string }> = [
  { value: '2', label: '2 spaces' },
  { value: '4', label: '4 spaces' },
  { value: 'tab', label: 'Tab' },
];

export const JS_BRACE_OPTIONS: Array<{ value: JsBraceStyle; label: string }> = [
  { value: 'collapse', label: 'Collapse' },
  { value: 'expand', label: 'Expand' },
  { value: 'end-expand', label: 'End-expand' },
];

export interface JsFormatSettings {
  indent: JsIndent;
  braceStyle: JsBraceStyle;
  /** Add a trailing line break at the end of the output. */
  endWithNewline: boolean;
}

/** The subset of js-beautify's JSBeautifyOptions that this tool passes along. */
export interface JsBeautifyOptions {
  indent_size: number;
  indent_char: string;
  indent_with_tabs: boolean;
  brace_style: JsBraceStyle;
  end_with_newline: boolean;
  preserve_newlines: boolean;
  max_preserve_newlines: number;
}

/** Compact, unformatted-looking script with branches, an arrow reducer and a spread expression. */
export const JS_SAMPLE = `const invoices=[{id:'INV-001',customer:'Acme & Co.',total:98,paid:false},{id:'INV-002',customer:'Globex',total:120,paid:true}];
function summarizeInvoices(invoices){if(!invoices.length){return {count:0,total:0,unpaid:0};}const totals=invoices.reduce((acc,invoice)=>{acc.count+=1;acc.total+=invoice.total;if(!invoice.paid){acc.unpaid+=1;}return acc;},{count:0,total:0,unpaid:0});return {...totals,average:totals.total/totals.count};}
const summary=summarizeInvoices(invoices);console.log('Invoice summary:',JSON.stringify(summary,null,2));`;

export function indentFromValue(value: string): JsIndent {
  if (value === 'tab') return 'tab';
  if (value === '4') return 4;
  return 2;
}

export function isJsBraceStyle(value: string): value is JsBraceStyle {
  return value === 'collapse' || value === 'expand' || value === 'end-expand';
}

/** Indentation fields shared by the js-beautify formatters (tabs use indent_size 1 and a tab char). */
export function indentSettings(indent: JsIndent): { indent_size: number; indent_char: string; indent_with_tabs: boolean } {
  if (indent === 'tab') return { indent_size: 1, indent_char: '\t', indent_with_tabs: true };
  return { indent_size: indent, indent_char: ' ', indent_with_tabs: false };
}

export function buildJsBeautifyOptions(settings: JsFormatSettings): JsBeautifyOptions {
  return {
    ...indentSettings(settings.indent),
    brace_style: settings.braceStyle,
    end_with_newline: settings.endWithNewline,
    preserve_newlines: true,
    max_preserve_newlines: 2,
  };
}

export function endsWithNewline(text: string): boolean {
  return /\n$/.test(text);
}

export function outputFilename(): string {
  return 'formatted.js';
}

export function describeJsBeautifyFailure(error: unknown): string {
  const raw = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (!clean) {
    return 'The JavaScript could not be formatted. Check for an unclosed string, template literal, or comment and try again.';
  }
  const clipped = clean.length > 200 ? `${clean.slice(0, 197)}…` : clean;
  return `The JavaScript could not be formatted: ${clipped}`;
}

export function utf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

/** Number of lines; a trailing newline does not count as an extra line. */
export function countLines(text: string): number {
  if (text === '') return 0;
  const normalized = text.replace(/\r\n?/g, '\n').replace(/\n$/, '');
  if (normalized === '') return text.length > 0 ? 1 : 0;
  return normalized.split('\n').length;
}

/** Count `function` declarations plus arrow functions (`=>`) as a rough code-size indicator. */
export function countFunctions(code: string): number {
  const declarations = code.match(/\bfunction\b/g)?.length ?? 0;
  const arrows = code.match(/=>/g)?.length ?? 0;
  return declarations + arrows;
}

export function percentChange(before: number, after: number): number | null {
  if (before <= 0) return null;
  return Math.round(((after - before) / before) * 100);
}

export function describeSizeChange(before: number, after: number): string {
  const change = percentChange(before, after);
  if (change === null) return 'Input was empty';
  if (change === 0) return 'Same size as input';
  if (change < 0) return `${Math.abs(change)}% smaller than input`;
  return `${change}% larger than input`;
}
