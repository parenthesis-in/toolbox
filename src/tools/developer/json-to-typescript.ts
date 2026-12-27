/**
 * Pure JSON → TypeScript type generator.
 *
 * The input is parsed with `JSON.parse` and walked once to build an internal
 * type tree. Arrays are merged into a single element type:
 * - objects are merged key-by-key, and a key missing from any item becomes optional;
 * - different primitives become a union (`string | number`);
 * - `null` is unioned in (`string | null`) and always rendered last;
 * - an empty array has the element type `unknown`.
 *
 * Named objects are hoisted into their own exported declarations with PascalCase
 * names derived from their property key. Name collisions are resolved with a
 * numeric suffix (`Item`, `Item2`, `Item3`, …).
 */

export type DeclarationStyle = 'interface' | 'type';

export interface JsonToTypeScriptOptions {
  /** Desired root type name; sanitised to a valid PascalCase identifier. Default `Root`. */
  rootName?: string;
  /** `interface` (default) or `type` alias for object declarations. */
  style?: DeclarationStyle;
  /** Spaces per indentation level: 2 (default) or 4. */
  indent?: 2 | 4;
}

export interface JsonToTypeScriptSuccess {
  ok: true;
  code: string;
  /** The sanitised root identifier actually used in the output. */
  rootName: string;
  /** Number of exported declarations (the root plus nested types). */
  typeCount: number;
}

export interface JsonToTypeScriptFailure {
  ok: false;
  error: string;
}

export type JsonToTypeScriptResult = JsonToTypeScriptSuccess | JsonToTypeScriptFailure;

/* ------------------------------------------------------------------ */
/* Internal type tree                                                  */
/* ------------------------------------------------------------------ */

type PrimitiveName = 'string' | 'number' | 'boolean' | 'null' | 'unknown';

interface PrimitiveNode {
  kind: 'primitive';
  name: PrimitiveName;
}

interface FieldNode {
  key: string;
  optional: boolean;
  type: TypeNode;
}

interface ObjectNode {
  kind: 'object';
  fields: FieldNode[];
  hint: string;
}

interface ArrayNode {
  kind: 'array';
  element: TypeNode;
}

interface UnionNode {
  kind: 'union';
  members: TypeNode[];
}

type TypeNode = PrimitiveNode | ObjectNode | ArrayNode | UnionNode;

const PRIMITIVE: Record<PrimitiveName, PrimitiveNode> = {
  string: { kind: 'primitive', name: 'string' },
  number: { kind: 'primitive', name: 'number' },
  boolean: { kind: 'primitive', name: 'boolean' },
  null: { kind: 'primitive', name: 'null' },
  unknown: { kind: 'primitive', name: 'unknown' },
};

/* ------------------------------------------------------------------ */
/* Naming helpers                                                      */
/* ------------------------------------------------------------------ */

/** Crude English singulariser used only for naming array element types. */
export function singularize(word: string): string {
  const trimmed = word.trim();
  if (trimmed.length <= 1) return trimmed;
  if (/ies$/i.test(trimmed) && trimmed.length > 3) return `${trimmed.slice(0, -3)}y`;
  if (/(sses|shes|ches|xes|zes)$/i.test(trimmed)) return trimmed.slice(0, -2);
  if (/s$/i.test(trimmed) && !/(ss|us|is)$/i.test(trimmed)) return trimmed.slice(0, -1);
  return trimmed;
}

/**
 * Turn arbitrary text into a valid PascalCase TypeScript identifier.
 * Diacritics are folded (`café` → `Cafe`), non-alphanumeric characters split
 * words, all-caps acronyms are preserved, digit-leading names get a `Type`
 * prefix, and empty results fall back to `fallback`.
 */
export function sanitizeTypeName(raw: string, fallback = 'Root'): string {
  const folded = raw.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  const words = folded.split(/[^A-Za-z0-9]+/).filter(Boolean);
  if (words.length === 0) return fallback;

  const name = words
    .map((word) => {
      if (word.length > 1 && word === word.toUpperCase() && /[A-Z]/.test(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join('');

  return /^[0-9]/.test(name) ? `Type${name}` : name;
}

const IDENTIFIER_PATTERN = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

/** Quote object keys that are not plain JavaScript identifiers. */
export function formatPropertyKey(key: string): string {
  return IDENTIFIER_PATTERN.test(key) ? key : JSON.stringify(key);
}

interface KeyHints {
  /** Name for an object stored directly under this key: `user` → `User`. */
  direct: string;
  /** Name for an object inside an array under this key: `users` → `Item`-style singular. */
  element: string;
}

function hintsForKey(key: string): KeyHints {
  return {
    direct: sanitizeTypeName(key, 'Item'),
    element: sanitizeTypeName(singularize(key), 'Item'),
  };
}

/* ------------------------------------------------------------------ */
/* Inference and shape merging                                         */
/* ------------------------------------------------------------------ */

function inferType(value: unknown, hint: string, elementHint: string): TypeNode {
  if (value === null) return PRIMITIVE.null;

  const valueType = typeof value;
  if (valueType === 'string') return PRIMITIVE.string;
  if (valueType === 'number') return PRIMITIVE.number;
  if (valueType === 'boolean') return PRIMITIVE.boolean;
  if (valueType === 'undefined') return PRIMITIVE.unknown;

  if (Array.isArray(value)) {
    if (value.length === 0) return { kind: 'array', element: PRIMITIVE.unknown };
    const itemTypes = value.map((item) => inferType(item, elementHint, elementHint));
    return { kind: 'array', element: mergeTypes(itemTypes) };
  }

  const fields: FieldNode[] = Object.entries(value as Record<string, unknown>).map(([key, item]) => {
    const childHints = hintsForKey(key);
    return {
      key,
      optional: false,
      type: inferType(item, childHints.direct, childHints.element),
    };
  });
  return { kind: 'object', fields, hint };
}

function flattenUnion(node: TypeNode): TypeNode[] {
  if (node.kind === 'union') return node.members.flatMap(flattenUnion);
  return [node];
}

function mergeObjects(a: ObjectNode, b: ObjectNode): ObjectNode {
  const fields: FieldNode[] = [];
  const keysInA = new Set<string>();
  const bByKey = new Map(b.fields.map((field) => [field.key, field] as const));

  for (const fieldA of a.fields) {
    keysInA.add(fieldA.key);
    const fieldB = bByKey.get(fieldA.key);
    if (fieldB) {
      fields.push({
        key: fieldA.key,
        optional: fieldA.optional || fieldB.optional,
        type: mergeTypes([fieldA.type, fieldB.type]),
      });
    } else {
      // Present in one shape but not the other → optional.
      fields.push({ key: fieldA.key, optional: true, type: fieldA.type });
    }
  }
  for (const fieldB of b.fields) {
    if (!keysInA.has(fieldB.key)) {
      fields.push({ key: fieldB.key, optional: true, type: fieldB.type });
    }
  }
  return { kind: 'object', fields, hint: a.hint };
}

/**
 * Merge several inferred types into one. `unknown` acts as "no information"
 * and yields to any concrete type; `null` is collected and appended last.
 */
function mergeTypes(types: TypeNode[]): TypeNode {
  const members: TypeNode[] = [];
  let sawNull = false;

  for (const raw of types) {
    for (const member of flattenUnion(raw)) {
      if (member.kind === 'primitive') {
        if (member.name === 'null') {
          sawNull = true;
          continue;
        }
        if (member.name === 'unknown') continue;
        if (!members.some((existing) => existing.kind === 'primitive' && existing.name === member.name)) {
          members.push(member);
        }
        continue;
      }

      if (member.kind === 'object') {
        const index = members.findIndex((existing) => existing.kind === 'object');
        if (index === -1) members.push(member);
        else members[index] = mergeObjects(members[index] as ObjectNode, member);
        continue;
      }

      if (member.kind !== 'array') continue; // flattenUnion never yields nested unions

      // Array member: merge element types with any earlier array member.
      const index = members.findIndex((existing) => existing.kind === 'array');
      if (index === -1) {
        members.push(member);
      } else {
        const existingArray = members[index] as ArrayNode;
        members[index] = { kind: 'array', element: mergeTypes([existingArray.element, member.element]) };
      }
    }
  }

  if (members.length === 0) return sawNull ? PRIMITIVE.null : PRIMITIVE.unknown;
  if (sawNull) members.push(PRIMITIVE.null);
  return members.length === 1 ? members[0] : { kind: 'union', members };
}

/* ------------------------------------------------------------------ */
/* Declaration collection and rendering                                */
/* ------------------------------------------------------------------ */

interface BuildContext {
  names: Map<ObjectNode, string>;
  used: Set<string>;
  ordered: Array<{ node: ObjectNode; name: string }>;
}

function claimName(ctx: BuildContext, base: string): string {
  let candidate = base;
  let suffix = 2;
  while (ctx.used.has(candidate)) {
    candidate = `${base}${suffix}`;
    suffix += 1;
  }
  ctx.used.add(candidate);
  return candidate;
}

function registerFields(ctx: BuildContext, node: ObjectNode): void {
  for (const field of node.fields) {
    const hints = hintsForKey(field.key);
    registerType(ctx, field.type, hints.direct, hints.element);
  }
}

function registerType(ctx: BuildContext, node: TypeNode, objectHint: string, elementHint: string): void {
  if (node.kind === 'object') {
    if (node.fields.length === 0) return; // rendered inline as Record<string, never>
    if (ctx.names.has(node)) return;
    const name = claimName(ctx, sanitizeTypeName(objectHint, 'Item'));
    ctx.names.set(node, name);
    ctx.ordered.push({ node, name });
    registerFields(ctx, node);
    return;
  }
  if (node.kind === 'array') {
    registerType(ctx, node.element, elementHint, elementHint);
    return;
  }
  if (node.kind === 'union') {
    // Unions only arise from merging array items, so objects inside them take the element hint.
    for (const member of node.members) registerType(ctx, member, elementHint, elementHint);
  }
}

function renderType(node: TypeNode, ctx: BuildContext): string {
  switch (node.kind) {
    case 'primitive':
      return node.name;
    case 'object':
      return node.fields.length === 0 ? 'Record<string, never>' : (ctx.names.get(node) ?? 'Record<string, never>');
    case 'array': {
      const inner = renderType(node.element, ctx);
      // Union elements need parentheses before the [] suffix: (string | number)[].
      return node.element.kind === 'union' ? `(${inner})[]` : `${inner}[]`;
    }
    case 'union':
      return node.members.map((member) => renderType(member, ctx)).join(' | ');
  }
}

function renderObjectDeclaration(
  node: ObjectNode,
  name: string,
  style: DeclarationStyle,
  indent: string,
  ctx: BuildContext,
): string {
  const lines: string[] = [style === 'interface' ? `export interface ${name} {` : `export type ${name} = {`];
  for (const field of node.fields) {
    const optional = field.optional ? '?' : '';
    lines.push(`${indent}${formatPropertyKey(field.key)}${optional}: ${renderType(field.type, ctx)};`);
  }
  lines.push(style === 'interface' ? '}' : '};');
  return lines.join('\n');
}

function describeJsonError(error: unknown): string {
  if (error instanceof RangeError) {
    return 'This JSON is nested too deeply to convert into TypeScript types.';
  }
  const message = error instanceof Error && error.message ? error.message : 'Unexpected token';
  return `Invalid JSON: ${message}`;
}

/**
 * Generate TypeScript declarations for a JSON document.
 *
 * The root value is always exported under the sanitised `rootName`. Objects
 * become `interface` (default) or `type` declarations, nested objects become
 * separate named declarations, arrays become `T[]`, and an empty array becomes
 * `unknown[]`. The root may be an object, an array, a scalar or `null`.
 */
export function jsonToTypeScript(input: string, options: JsonToTypeScriptOptions = {}): JsonToTypeScriptResult {
  if (input.trim().length === 0) {
    return { ok: false, error: 'Paste some JSON to get started.' };
  }

  let value: unknown;
  try {
    value = JSON.parse(input);
  } catch (error) {
    return { ok: false, error: describeJsonError(error) };
  }

  try {
    const style: DeclarationStyle = options.style === 'type' ? 'type' : 'interface';
    const indentUnit = ' '.repeat(options.indent === 4 ? 4 : 2);
    const rootName = sanitizeTypeName(options.rootName ?? 'Root', 'Root');

    const root = inferType(value, rootName, 'Item');
    const ctx: BuildContext = { names: new Map(), used: new Set([rootName]), ordered: [] };

    const rootIsNamedObject = root.kind === 'object' && root.fields.length > 0;
    const blocks: string[] = [];

    if (rootIsNamedObject) {
      ctx.names.set(root, rootName);
      ctx.ordered.push({ node: root, name: rootName });
      registerFields(ctx, root);
    } else {
      // Root primitives, arrays, unions and empty objects stay type aliases.
      registerType(ctx, root, 'Item', 'Item');
      blocks.push(`export type ${rootName} = ${renderType(root, ctx)};`);
    }

    for (const entry of ctx.ordered) {
      blocks.push(renderObjectDeclaration(entry.node, entry.name, style, indentUnit, ctx));
    }

    return { ok: true, code: blocks.join('\n\n'), rootName, typeCount: blocks.length };
  } catch (error) {
    if (error instanceof RangeError) {
      return { ok: false, error: 'This JSON is nested too deeply to convert into TypeScript types.' };
    }
    return { ok: false, error: error instanceof Error ? error.message : 'Could not convert this JSON.' };
  }
}
