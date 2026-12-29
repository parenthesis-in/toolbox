/**
 * Pure, dependency-free JSONPath parser and evaluator for the JSONPath Tester.
 *
 * The implementation is a hand-written recursive-descent parser plus a tree
 * walker, so it never uses eval / new Function and works under a strict CSP.
 *
 * Supported subset:
 *   - Root `$` and current node `@` (inside filters)
 *   - Dot and bracket child access, including quoted keys with escapes
 *   - Array indexes (negative allowed)
 *   - Wildcards `.*`, `[*]`
 *   - Slices `[start:end]`, `[start:end:step]` (negative bounds, step !== 0)
 *   - Unions `[0,2]`, `['a','b']`
 *   - Recursive descent `..name`, `..*`, `$..[0]`, `$..['key']`
 *   - Filters `[?(...)]` with comparisons (== != < <= > >=), existence checks,
 *     `!`, `&&`, `||` and parentheses. Comparisons only apply to primitives of
 *     the same type; anything else evaluates to false.
 */

import { describeJsonParseError, type JsonFailure } from './json-formatter';

export interface JsonPathMatch {
  path: string;
  value: unknown;
}

/* ------------------------------------------------------------------ */
/* AST types                                                           */
/* ------------------------------------------------------------------ */

export type FilterComparisonOperator = '==' | '!=' | '<' | '<=' | '>' | '>=';

export type FilterLiteralValue = string | number | boolean | null;

export type FilterPathSegment = { type: 'key'; key: string } | { type: 'index'; index: number };

export interface FilterPath {
  kind: 'path';
  from: 'current' | 'root';
  segments: FilterPathSegment[];
}

export interface FilterLiteral {
  kind: 'literal';
  value: FilterLiteralValue;
}

export type FilterOperand = FilterPath | FilterLiteral;

export type FilterExpression =
  | { type: 'comparison'; operator: FilterComparisonOperator; left: FilterOperand; right: FilterOperand }
  | { type: 'exists'; operand: FilterOperand }
  | { type: 'not'; operand: FilterExpression }
  | { type: 'and'; left: FilterExpression; right: FilterExpression }
  | { type: 'or'; left: FilterExpression; right: FilterExpression };

export type UnionItem = { type: 'key'; key: string } | { type: 'index'; index: number };

export interface SliceSelector {
  type: 'slice';
  start?: number;
  end?: number;
  step?: number;
}

export interface UnionSelector {
  type: 'union';
  items: UnionItem[];
}

export type DescendantSelector =
  | { type: 'key'; key: string }
  | { type: 'index'; index: number }
  | { type: 'wildcard' }
  | SliceSelector
  | UnionSelector;

export type BracketSegment =
  | { type: 'key'; key: string }
  | { type: 'index'; index: number }
  | { type: 'wildcard' }
  | SliceSelector
  | UnionSelector
  | { type: 'filter'; expression: FilterExpression };

export type JsonPathSegment = BracketSegment | { type: 'recursive'; selector: DescendantSelector };

/* ------------------------------------------------------------------ */
/* Errors                                                              */
/* ------------------------------------------------------------------ */

/** Thrown for malformed JSONPath expressions, with the 0-based character index. */
export class JsonPathSyntaxError extends Error {
  readonly position: number;

  constructor(message: string, position: number) {
    super(message);
    this.name = 'JsonPathSyntaxError';
    this.position = position;
  }
}

/* ------------------------------------------------------------------ */
/* Parser                                                              */
/* ------------------------------------------------------------------ */

function isDigit(ch: string | undefined): boolean {
  return ch !== undefined && ch >= '0' && ch <= '9';
}

function isIdentifierStart(ch: string | undefined): boolean {
  return ch !== undefined && /[A-Za-z_$]/.test(ch);
}

function isIdentifierPart(ch: string | undefined): boolean {
  return ch !== undefined && /[A-Za-z0-9_$]/.test(ch);
}

class JsonPathParser {
  private readonly source: string;
  private readonly length: number;
  private index = 0;

  constructor(source: string) {
    this.source = source;
    this.length = source.length;
  }

  private fail(message: string, position: number): never {
    throw new JsonPathSyntaxError(message, position);
  }

  private skipWhitespace(): void {
    while (this.index < this.length && /\s/.test(this.source[this.index])) {
      this.index += 1;
    }
  }

  private expect(char: string, message: string): void {
    if (this.index >= this.length) {
      this.fail(`${message} — reached the end of the expression`, this.index);
    }
    if (this.source[this.index] !== char) {
      this.fail(`${message} (found "${this.source[this.index]}")`, this.index);
    }
    this.index += 1;
  }

  private parseIdentifier(): string {
    const start = this.index;
    if (!isIdentifierStart(this.source[this.index])) {
      this.fail('Expected a property name', this.index);
    }
    this.index += 1;
    while (isIdentifierPart(this.source[this.index])) this.index += 1;
    return this.source.slice(start, this.index);
  }

  private parseInteger(): number {
    const start = this.index;
    if (this.source[this.index] === '-') this.index += 1;
    if (!isDigit(this.source[this.index])) {
      this.fail('Expected an integer', start);
    }
    while (isDigit(this.source[this.index])) this.index += 1;
    return Number(this.source.slice(start, this.index));
  }

  private parseNumberLiteral(): number {
    const start = this.index;
    const match = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(this.source.slice(this.index));
    if (!match) {
      this.fail('Invalid number literal', start);
    }
    const text = match[0];
    this.index += text.length;
    const next = this.source[this.index];
    if (isIdentifierPart(next) || next === '.') {
      this.fail('Invalid number literal', start);
    }
    return Number(text);
  }

  private parseStringLiteral(): string {
    const quote = this.source[this.index];
    const start = this.index;
    this.index += 1;
    let result = '';
    while (this.index < this.length) {
      const ch = this.source[this.index];
      if (ch === quote) {
        this.index += 1;
        return result;
      }
      if (ch === '\\') {
        const escapeIndex = this.index;
        this.index += 1;
        if (this.index >= this.length) {
          this.fail('Unterminated escape sequence in string', escapeIndex);
        }
        const esc = this.source[this.index];
        switch (esc) {
          case "'":
          case '"':
          case '\\':
          case '/':
            result += esc;
            this.index += 1;
            break;
          case 'b':
            result += '\b';
            this.index += 1;
            break;
          case 'f':
            result += '\f';
            this.index += 1;
            break;
          case 'n':
            result += '\n';
            this.index += 1;
            break;
          case 'r':
            result += '\r';
            this.index += 1;
            break;
          case 't':
            result += '\t';
            this.index += 1;
            break;
          case 'u': {
            const hex = this.source.slice(this.index + 1, this.index + 5);
            if (!/^[0-9a-fA-F]{4}$/.test(hex)) {
              this.fail('Invalid \\u escape sequence — expected four hex digits', escapeIndex);
            }
            result += String.fromCharCode(parseInt(hex, 16));
            this.index += 5;
            break;
          }
          default:
            this.fail(`Invalid escape sequence "\\${esc}" in string`, escapeIndex);
        }
        continue;
      }
      result += ch;
      this.index += 1;
    }
    this.fail('Unterminated string — missing closing quote', start);
  }

  parse(): JsonPathSegment[] {
    this.skipWhitespace();
    if (this.index >= this.length) {
      this.fail('Expression is empty — start with $, for example $.store.book[*].author', this.index);
    }
    if (this.source[this.index] !== '$') {
      this.fail(`JSONPath must start with "$" (found "${this.source[this.index]}")`, this.index);
    }
    this.index += 1;
    const segments: JsonPathSegment[] = [];
    for (;;) {
      this.skipWhitespace();
      if (this.index >= this.length) break;
      const ch = this.source[this.index];
      if (ch === '.') {
        segments.push(this.parseDotSegment());
      } else if (ch === '[') {
        segments.push(this.parseBracketSegment());
      } else {
        this.fail(`Unexpected character "${ch}" — expected "." or "["`, this.index);
      }
    }
    return segments;
  }

  private parseDotSegment(): JsonPathSegment {
    this.index += 1; // consume '.'
    if (this.source[this.index] === '.') {
      const doubleDotIndex = this.index - 1;
      this.index += 1; // consume second '.'
      const ch = this.source[this.index];
      if (ch === '*') {
        this.index += 1;
        return { type: 'recursive', selector: { type: 'wildcard' } };
      }
      if (ch === '[') {
        const bracket = this.parseBracketSegment();
        if (bracket.type === 'filter') {
          this.fail(
            'A filter cannot follow ".." directly — place it after a property, e.g. $..book[?(...)]',
            doubleDotIndex,
          );
        }
        return { type: 'recursive', selector: bracket };
      }
      if (isIdentifierStart(ch)) {
        return { type: 'recursive', selector: { type: 'key', key: this.parseIdentifier() } };
      }
      if (this.index >= this.length) {
        this.fail('Expected a property name, "*" or "[" after ".."', this.index);
      }
      this.fail(`Expected a property name, "*" or "[" after ".." (found "${ch}")`, this.index);
    }

    const ch = this.source[this.index];
    if (ch === '*') {
      this.index += 1;
      return { type: 'wildcard' };
    }
    if (isIdentifierStart(ch)) {
      return { type: 'key', key: this.parseIdentifier() };
    }
    if (this.index >= this.length) {
      this.fail('Expected a property name after "."', this.index);
    }
    this.fail(`Expected a property name after "." (found "${ch}")`, this.index);
  }

  private parseBracketSegment(): BracketSegment {
    const openIndex = this.index;
    this.index += 1; // consume '['
    this.skipWhitespace();
    if (this.index >= this.length) {
      this.fail('Unclosed "[" — expected a selector and "]"', openIndex);
    }
    const ch = this.source[this.index];

    if (ch === '*') {
      this.index += 1;
      this.skipWhitespace();
      this.expect(']', 'Expected "]" after "*"');
      return { type: 'wildcard' };
    }

    if (ch === '?') {
      const filterIndex = this.index;
      this.index += 1;
      this.skipWhitespace();
      if (this.source[this.index] !== '(') {
        this.fail('Filter selector must be wrapped in parentheses: ?( ... )', this.index);
      }
      this.index += 1;
      this.skipWhitespace();
      if (this.source[this.index] === ')') {
        this.fail('Filter is empty — add a condition such as @.price < 10', this.index);
      }
      const expression = this.parseFilterOr();
      this.skipWhitespace();
      if (this.index >= this.length) {
        this.fail('Unclosed filter — missing ")"', filterIndex);
      }
      if (this.source[this.index] !== ')') {
        this.fail(
          `Unexpected character "${this.source[this.index]}" in filter — expected "&&", "||" or ")"`,
          this.index,
        );
      }
      this.index += 1;
      this.skipWhitespace();
      this.expect(']', 'Expected "]" after filter');
      return { type: 'filter', expression };
    }

    if (ch === ']') {
      this.fail('Empty brackets "[]" — add a key, index, slice, * or filter', openIndex);
    }

    if (ch === "'" || ch === '"') {
      const key = this.parseStringLiteral();
      this.skipWhitespace();
      if (this.source[this.index] === ']') {
        this.index += 1;
        return { type: 'key', key };
      }
      if (this.source[this.index] === ',') {
        return this.parseUnionFromFirst({ type: 'key', key }, openIndex);
      }
      if (this.source[this.index] === ':') {
        this.fail('Slices can only use numeric bounds', this.index);
      }
      if (this.index >= this.length) {
        this.fail('Unclosed "[" — expected "]" after quoted key', openIndex);
      }
      this.fail(`Expected "]", "," or ":" after quoted key (found "${this.source[this.index]}")`, this.index);
    }

    if (ch === '-' || isDigit(ch)) {
      const first = this.parseInteger();
      this.skipWhitespace();
      if (this.source[this.index] === ':') {
        return this.parseSlice(first, openIndex);
      }
      if (this.source[this.index] === ']') {
        this.index += 1;
        return { type: 'index', index: first };
      }
      if (this.source[this.index] === ',') {
        return this.parseUnionFromFirst({ type: 'index', index: first }, openIndex);
      }
      if (this.index >= this.length) {
        this.fail('Unclosed "[" — expected "]" after index', openIndex);
      }
      this.fail(`Expected "]", "," or ":" after index (found "${this.source[this.index]}")`, this.index);
    }

    if (ch === ':') {
      return this.parseSlice(undefined, openIndex);
    }

    this.fail(
      `Unexpected character "${ch}" inside brackets — expected a quoted key, index, slice, "*" or filter`,
      this.index,
    );
  }

  private parseUnionFromFirst(first: UnionItem, openIndex: number): UnionSelector {
    const items: UnionItem[] = [first];
    while (this.source[this.index] === ',') {
      this.index += 1;
      this.skipWhitespace();
      if (this.index >= this.length) {
        this.fail('Unclosed union — expected a quoted key or index after ","', openIndex);
      }
      const ch = this.source[this.index];
      if (ch === "'" || ch === '"') {
        items.push({ type: 'key', key: this.parseStringLiteral() });
      } else if (ch === '-' || isDigit(ch)) {
        items.push({ type: 'index', index: this.parseInteger() });
      } else if (ch === ']') {
        this.fail('Union list cannot end with a comma', this.index);
      } else {
        this.fail(`Expected a quoted key or integer index in union (found "${ch}")`, this.index);
      }
      this.skipWhitespace();
    }
    this.expect(']', 'Expected "]" to close the union');
    return { type: 'union', items };
  }

  private parseSlice(first: number | undefined, openIndex: number): SliceSelector {
    this.index += 1; // consume ':'
    this.skipWhitespace();
    let end: number | undefined;
    if (this.source[this.index] === '-' || isDigit(this.source[this.index])) {
      end = this.parseInteger();
      this.skipWhitespace();
    }
    let step: number | undefined;
    if (this.source[this.index] === ':') {
      this.index += 1;
      this.skipWhitespace();
      if (this.source[this.index] === '-' || isDigit(this.source[this.index])) {
        const stepIndex = this.index;
        step = this.parseInteger();
        if (step === 0) {
          this.fail('Slice step cannot be 0', stepIndex);
        }
        this.skipWhitespace();
      }
    }
    if (this.source[this.index] === ':') {
      this.fail('Too many ":" separators in slice — use [start:end:step]', this.index);
    }
    if (this.index >= this.length) {
      this.fail('Unclosed "[" — expected "]" after slice', openIndex);
    }
    if (this.source[this.index] !== ']') {
      this.fail(`Expected "]" after slice (found "${this.source[this.index]}")`, this.index);
    }
    this.index += 1;
    return { type: 'slice', start: first, end, step };
  }

  /* --------------------------- Filters --------------------------- */

  private parseFilterOr(): FilterExpression {
    let left = this.parseFilterAnd();
    for (;;) {
      this.skipWhitespace();
      if (!this.source.startsWith('||', this.index)) break;
      this.index += 2;
      const right = this.parseFilterAnd();
      left = { type: 'or', left, right };
    }
    return left;
  }

  private parseFilterAnd(): FilterExpression {
    let left = this.parseFilterUnary();
    for (;;) {
      this.skipWhitespace();
      if (!this.source.startsWith('&&', this.index)) break;
      this.index += 2;
      const right = this.parseFilterUnary();
      left = { type: 'and', left, right };
    }
    return left;
  }

  private parseFilterUnary(): FilterExpression {
    this.skipWhitespace();
    if (this.source[this.index] === '!' && this.source[this.index + 1] !== '=') {
      const start = this.index;
      this.index += 1;
      this.skipWhitespace();
      if (this.index >= this.length || this.source[this.index] === ')') {
        this.fail('Expected a condition after "!"', this.index >= this.length ? start : this.index);
      }
      const operand = this.parseFilterUnary();
      return { type: 'not', operand };
    }
    return this.parseFilterPrimary();
  }

  private parseFilterPrimary(): FilterExpression {
    this.skipWhitespace();
    if (this.index >= this.length) {
      this.fail('Unexpected end of expression in filter — expected a condition', this.index);
    }
    if (this.source[this.index] === '(') {
      const openIndex = this.index;
      this.index += 1;
      this.skipWhitespace();
      if (this.source[this.index] === ')') {
        this.fail('Empty parentheses in filter — expected a condition', this.index);
      }
      const expression = this.parseFilterOr();
      this.skipWhitespace();
      if (this.index >= this.length) {
        this.fail('Unclosed "(" in filter — missing ")"', openIndex);
      }
      if (this.source[this.index] !== ')') {
        this.fail(`Expected ")" to close group (found "${this.source[this.index]}")`, this.index);
      }
      this.index += 1;
      return expression;
    }
    return this.parseFilterComparison();
  }

  private matchComparisonOperator(): FilterComparisonOperator | null {
    const two = this.source.slice(this.index, this.index + 2);
    if (two === '==' || two === '!=' || two === '<=' || two === '>=') {
      this.index += 2;
      return two;
    }
    const ch = this.source[this.index];
    if (ch === '<' || ch === '>') {
      this.index += 1;
      return ch;
    }
    if (ch === '=') {
      this.fail('Use "==" for equality comparisons', this.index);
    }
    if (ch === '!') {
      this.fail('Unexpected "!" — use "!=" for inequality or put "!" before a condition', this.index);
    }
    return null;
  }

  private parseFilterComparison(): FilterExpression {
    this.skipWhitespace();
    const left = this.parseFilterOperand();
    this.skipWhitespace();
    const operator = this.matchComparisonOperator();
    if (!operator) {
      return { type: 'exists', operand: left };
    }
    this.skipWhitespace();
    if (this.index >= this.length || this.source[this.index] === ')' || this.source[this.index] === ']') {
      this.fail(`Expected a value after "${operator}"`, this.index);
    }
    const right = this.parseFilterOperand();
    return { type: 'comparison', operator, left, right };
  }

  private parseFilterOperand(): FilterOperand {
    this.skipWhitespace();
    if (this.index >= this.length) {
      this.fail('Unexpected end of filter — expected @.path, $ or a literal value', this.index);
    }
    const ch = this.source[this.index];

    if (ch === '@' || ch === '$') {
      const from: FilterPath['from'] = ch === '@' ? 'current' : 'root';
      this.index += 1;
      const segments: FilterPathSegment[] = [];
      for (;;) {
        if (this.source[this.index] === '.') {
          if (this.source[this.index + 1] === '.') {
            this.fail('Recursive descent ("..") is not supported inside filters', this.index);
          }
          const dotIndex = this.index;
          this.index += 1;
          if (!isIdentifierStart(this.source[this.index])) {
            if (this.index >= this.length) {
              this.fail('Expected a property name after "." in filter', dotIndex);
            }
            this.fail(`Expected a property name after "." in filter (found "${this.source[this.index]}")`, this.index);
          }
          segments.push({ type: 'key', key: this.parseIdentifier() });
        } else if (this.source[this.index] === '[') {
          const bracketIndex = this.index;
          this.index += 1;
          this.skipWhitespace();
          if (this.index >= this.length) {
            this.fail('Unclosed "[" in filter path', bracketIndex);
          }
          const inner = this.source[this.index];
          if (inner === "'" || inner === '"') {
            const key = this.parseStringLiteral();
            this.skipWhitespace();
            if (this.index >= this.length) {
              this.fail('Unclosed "[" in filter path — expected "]"', bracketIndex);
            }
            if (this.source[this.index] !== ']') {
              this.fail(`Expected "]" after quoted key in filter path (found "${this.source[this.index]}")`, this.index);
            }
            this.index += 1;
            segments.push({ type: 'key', key });
          } else if (inner === '-' || isDigit(inner)) {
            const indexValue = this.parseInteger();
            this.skipWhitespace();
            if (this.index >= this.length) {
              this.fail('Unclosed "[" in filter path — expected "]"', bracketIndex);
            }
            if (this.source[this.index] !== ']') {
              this.fail(`Expected "]" after index in filter path (found "${this.source[this.index]}")`, this.index);
            }
            this.index += 1;
            segments.push({ type: 'index', index: indexValue });
          } else {
            this.fail('Filter paths support only quoted keys or integer indexes inside brackets', this.index);
          }
        } else {
          break;
        }
      }
      return { kind: 'path', from, segments };
    }

    if (ch === "'" || ch === '"') {
      return { kind: 'literal', value: this.parseStringLiteral() };
    }
    if (ch === '-' || isDigit(ch)) {
      return { kind: 'literal', value: this.parseNumberLiteral() };
    }
    if (isIdentifierStart(ch)) {
      const start = this.index;
      this.index += 1;
      while (isIdentifierPart(this.source[this.index])) this.index += 1;
      const word = this.source.slice(start, this.index);
      if (word === 'true') return { kind: 'literal', value: true };
      if (word === 'false') return { kind: 'literal', value: false };
      if (word === 'null') return { kind: 'literal', value: null };
      this.fail(`Unknown literal "${word}" — use true, false, null or quote text as a string`, start);
    }

    this.fail(`Unexpected character "${ch}" in filter — expected @.path, $ or a literal value`, this.index);
  }
}

/* ------------------------------------------------------------------ */
/* Evaluation                                                          */
/* ------------------------------------------------------------------ */

interface NodeRef {
  value: unknown;
  path: string;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasOwnKey(record: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, key);
}

function normalizeIndex(index: number, length: number): number | null {
  const resolved = index < 0 ? length + index : index;
  return resolved >= 0 && resolved < length ? resolved : null;
}

/** Format a single key as a dot property when safe, otherwise as a quoted bracket key. */
function formatPathKey(key: string): string {
  if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key)) return `.${key}`;
  const escaped = key
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t');
  return `['${escaped}']`;
}

/** Python-style slice bounds translated to concrete array indexes. */
export function sliceIndices(length: number, start: number | undefined, end: number | undefined, step: number): number[] {
  if (length <= 0 || step === 0) return [];
  const indices: number[] = [];
  if (step > 0) {
    let from = start === undefined ? 0 : start < 0 ? start + length : start;
    let to = end === undefined ? length : end < 0 ? end + length : end;
    from = Math.max(0, Math.min(length, from));
    to = Math.max(0, Math.min(length, to));
    for (let i = from; i < to; i += step) indices.push(i);
  } else {
    let from = start === undefined ? length - 1 : start < 0 ? start + length : start;
    let to = end === undefined ? -1 : end < 0 ? end + length : end;
    from = Math.max(-1, Math.min(length - 1, from));
    to = Math.max(-1, Math.min(length - 1, to));
    for (let i = from; i > to; i += step) indices.push(i);
  }
  return indices;
}

function selectKey(node: NodeRef, key: string): NodeRef | null {
  if (!isPlainObject(node.value) || !hasOwnKey(node.value, key)) return null;
  return { value: node.value[key], path: `${node.path}${formatPathKey(key)}` };
}

function selectIndex(node: NodeRef, index: number): NodeRef | null {
  if (!Array.isArray(node.value)) return null;
  const resolved = normalizeIndex(index, node.value.length);
  if (resolved === null) return null;
  return { value: node.value[resolved], path: `${node.path}[${resolved}]` };
}

function selectChildren(node: NodeRef): NodeRef[] {
  const children: NodeRef[] = [];
  if (Array.isArray(node.value)) {
    for (let i = 0; i < node.value.length; i += 1) {
      children.push({ value: node.value[i], path: `${node.path}[${i}]` });
    }
  } else if (isPlainObject(node.value)) {
    for (const key of Object.keys(node.value)) {
      children.push({ value: node.value[key], path: `${node.path}${formatPathKey(key)}` });
    }
  }
  return children;
}

function selectUnionItem(node: NodeRef, item: UnionItem): NodeRef | null {
  return item.type === 'key' ? selectKey(node, item.key) : selectIndex(node, item.index);
}

function applySelector(nodes: NodeRef[], selector: DescendantSelector): NodeRef[] {
  const out: NodeRef[] = [];
  for (const node of nodes) {
    switch (selector.type) {
      case 'key': {
        const child = selectKey(node, selector.key);
        if (child) out.push(child);
        break;
      }
      case 'index': {
        const child = selectIndex(node, selector.index);
        if (child) out.push(child);
        break;
      }
      case 'wildcard': {
        out.push(...selectChildren(node));
        break;
      }
      case 'slice': {
        if (Array.isArray(node.value)) {
          const step = selector.step ?? 1;
          for (const index of sliceIndices(node.value.length, selector.start, selector.end, step)) {
            out.push({ value: node.value[index], path: `${node.path}[${index}]` });
          }
        }
        break;
      }
      case 'union': {
        for (const item of selector.items) {
          const child = selectUnionItem(node, item);
          if (child) out.push(child);
        }
        break;
      }
    }
  }
  return out;
}

/** Pre-order list of a node and every descendant, in document order. */
function collectSubtree(root: NodeRef): NodeRef[] {
  const collected: NodeRef[] = [];
  const stack: NodeRef[] = [root];
  while (stack.length > 0) {
    const node = stack.pop();
    if (!node) continue;
    collected.push(node);
    if (Array.isArray(node.value)) {
      for (let i = node.value.length - 1; i >= 0; i -= 1) {
        stack.push({ value: node.value[i], path: `${node.path}[${i}]` });
      }
    } else if (isPlainObject(node.value)) {
      const keys = Object.keys(node.value);
      for (let i = keys.length - 1; i >= 0; i -= 1) {
        const key = keys[i];
        stack.push({ value: node.value[key], path: `${node.path}${formatPathKey(key)}` });
      }
    }
  }
  return collected;
}

interface ResolvedOperand {
  present: boolean;
  value: unknown;
}

function resolveFilterPath(path: FilterPath, current: unknown, root: unknown): ResolvedOperand {
  let value: unknown = path.from === 'current' ? current : root;
  for (const segment of path.segments) {
    if (segment.type === 'key') {
      if (!isPlainObject(value) || !hasOwnKey(value, segment.key)) return { present: false, value: undefined };
      value = value[segment.key];
    } else {
      if (!Array.isArray(value)) return { present: false, value: undefined };
      const resolved = normalizeIndex(segment.index, value.length);
      if (resolved === null) return { present: false, value: undefined };
      value = value[resolved];
    }
  }
  return { present: true, value };
}

function evaluateOperand(operand: FilterOperand, current: unknown, root: unknown): ResolvedOperand {
  if (operand.kind === 'literal') return { present: true, value: operand.value };
  return resolveFilterPath(operand, current, root);
}

type PrimitiveKind = 'null' | 'number' | 'string' | 'boolean';

function primitiveKindOf(value: unknown): PrimitiveKind | null {
  if (value === null) return 'null';
  if (typeof value === 'number') return 'number';
  if (typeof value === 'string') return 'string';
  if (typeof value === 'boolean') return 'boolean';
  return null;
}

function comparePrimitives(operator: FilterComparisonOperator, left: unknown, right: unknown): boolean {
  const leftKind = primitiveKindOf(left);
  const rightKind = primitiveKindOf(right);
  if (leftKind === null || rightKind === null || leftKind !== rightKind) return false;
  if (operator === '==') return left === right;
  if (operator === '!=') return left !== right;
  if (leftKind === 'number') {
    const a = left as number;
    const b = right as number;
    switch (operator) {
      case '<':
        return a < b;
      case '<=':
        return a <= b;
      case '>':
        return a > b;
      case '>=':
        return a >= b;
      default:
        return false;
    }
  }
  if (leftKind === 'string') {
    const a = left as string;
    const b = right as string;
    switch (operator) {
      case '<':
        return a < b;
      case '<=':
        return a <= b;
      case '>':
        return a > b;
      case '>=':
        return a >= b;
      default:
        return false;
    }
  }
  return false;
}

/** Evaluate a parsed filter expression against one candidate node. */
export function evaluateFilter(expression: FilterExpression, current: unknown, root: unknown): boolean {
  switch (expression.type) {
    case 'comparison': {
      const left = evaluateOperand(expression.left, current, root);
      const right = evaluateOperand(expression.right, current, root);
      if (!left.present || !right.present) return false;
      return comparePrimitives(expression.operator, left.value, right.value);
    }
    case 'exists': {
      if (expression.operand.kind === 'path') {
        return resolveFilterPath(expression.operand, current, root).present;
      }
      return Boolean(expression.operand.value);
    }
    case 'not':
      return !evaluateFilter(expression.operand, current, root);
    case 'and':
      return evaluateFilter(expression.left, current, root) && evaluateFilter(expression.right, current, root);
    case 'or':
      return evaluateFilter(expression.left, current, root) || evaluateFilter(expression.right, current, root);
  }
}

function applySegment(nodes: NodeRef[], segment: JsonPathSegment, root: unknown): NodeRef[] {
  if (segment.type === 'recursive') {
    const out: NodeRef[] = [];
    for (const node of nodes) {
      const subtree = collectSubtree(node);
      out.push(...applySelector(subtree, segment.selector));
    }
    return out;
  }

  if (segment.type === 'filter') {
    const out: NodeRef[] = [];
    for (const node of nodes) {
      if (Array.isArray(node.value)) {
        for (let i = 0; i < node.value.length; i += 1) {
          const candidate = node.value[i];
          if (evaluateFilter(segment.expression, candidate, root)) {
            out.push({ value: candidate, path: `${node.path}[${i}]` });
          }
        }
      } else if (isPlainObject(node.value)) {
        for (const key of Object.keys(node.value)) {
          const candidate = node.value[key];
          if (evaluateFilter(segment.expression, candidate, root)) {
            out.push({ value: candidate, path: `${node.path}${formatPathKey(key)}` });
          }
        }
      }
    }
    return out;
  }

  return applySelector(nodes, segment);
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

/** Parse a JSONPath expression into an AST. Throws JsonPathSyntaxError with a 0-based position. */
export function parseJsonPath(expression: string): JsonPathSegment[] {
  return new JsonPathParser(expression).parse();
}

/** Evaluate a pre-parsed JSONPath AST against a JSON value. */
export function evaluateJsonPath(data: unknown, segments: readonly JsonPathSegment[]): JsonPathMatch[] {
  let nodes: NodeRef[] = [{ value: data, path: '$' }];
  for (const segment of segments) {
    nodes = applySegment(nodes, segment, data);
  }
  const seen = new Set<string>();
  const matches: JsonPathMatch[] = [];
  for (const node of nodes) {
    if (seen.has(node.path)) continue;
    seen.add(node.path);
    matches.push({ path: node.path, value: node.value });
  }
  return matches;
}

/**
 * Query a JSON value with a JSONPath expression.
 * Returns matches in document order as `{ path, value }`, or throws JsonPathSyntaxError.
 */
export function queryJsonPath(data: unknown, expression: string): JsonPathMatch[] {
  return evaluateJsonPath(data, parseJsonPath(expression));
}

export type JsonPathRunResult =
  | { ok: true; matches: JsonPathMatch[] }
  | { ok: false; error: string; position: number };

/** Non-throwing wrapper around queryJsonPath for UI usage. */
export function runJsonPath(data: unknown, expression: string): JsonPathRunResult {
  try {
    return { ok: true, matches: queryJsonPath(data, expression) };
  } catch (error) {
    if (error instanceof JsonPathSyntaxError) {
      return { ok: false, error: error.message, position: error.position };
    }
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Invalid JSONPath expression',
      position: 0,
    };
  }
}

export type JsonDocumentResult =
  | { ok: true; data: unknown }
  | { ok: false; error: string; line?: number; column?: number; snippet?: string };

/** Parse JSON text, producing friendly line/column errors via describeJsonParseError. */
export function parseJsonDocument(input: string): JsonDocumentResult {
  const source = input.trim();
  if (!source) return { ok: false, error: 'Paste some JSON to get started.' };
  try {
    return { ok: true, data: JSON.parse(source) as unknown };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const failure: JsonFailure = describeJsonParseError(source, message);
    return failure;
  }
}

/** Pretty-print a matched value as 2-space indented JSON. */
export function formatValue(value: unknown): string {
  const formatted = JSON.stringify(value, null, 2);
  return formatted === undefined ? String(value) : formatted;
}

/* ------------------------------------------------------------------ */
/* Sample data and example queries                                     */
/* ------------------------------------------------------------------ */

/** Classic bookstore document used as the default sample. */
export const JSONPATH_SAMPLE = {
  store: {
    book: [
      {
        category: 'reference',
        author: 'Nigel Rees',
        title: 'Sayings of the Century',
        price: 8.95,
      },
      {
        category: 'fiction',
        author: 'Evelyn Waugh',
        title: 'Sword of Honour',
        price: 12.99,
      },
      {
        category: 'fiction',
        author: 'Herman Melville',
        title: 'Moby Dick',
        isbn: '0-553-21311-3',
        price: 8.99,
      },
      {
        category: 'fiction',
        author: 'J. R. R. Tolkien',
        title: 'The Lord of the Rings',
        isbn: '0-395-19395-8',
        price: 22.99,
      },
    ],
    bicycle: {
      color: 'red',
      price: 19.95,
    },
  },
  expensive: 10,
} as const;

/** Pretty-printed sample JSON for the textarea. */
export const JSONPATH_SAMPLE_TEXT = JSON.stringify(JSONPATH_SAMPLE, null, 2);

/** Query preloaded in the query input. */
export const JSONPATH_DEFAULT_QUERY = '$.store.book[*].author';

/** Example query chips shown under the query input. */
export const JSONPATH_EXAMPLES = [
  '$.store.book[*].author',
  '$..price',
  '$..book[?(@.price < 10)].title',
  '$.store.book[0:2]',
  '$..book[-1]',
  '$..book[?(@.isbn)].title',
  '$.store.*',
] as const;
