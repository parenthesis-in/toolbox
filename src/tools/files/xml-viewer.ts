/**
 * Pure helpers for the XML Viewer tool.
 *
 * fast-xml-parser is loaded lazily in the UI and produces an "ordered" tree:
 * an array of single-key objects such as
 *   { book: [ …children ], ':@': { '@_id': 'b1' } }
 * with '#text' objects for text content and '?xml' for processing instructions.
 * Everything here works on that plain structure, so it can be unit-tested with
 * hand-written fixtures and never pulls the parser into a bundle by itself.
 */

export interface XmlAttribute {
  name: string;
  value: string;
}

export type XmlViewNode =
  | { kind: 'element'; name: string; attributes: XmlAttribute[]; children: XmlViewNode[] }
  | { kind: 'text'; value: string }
  | { kind: 'instruction'; name: string; attributes: XmlAttribute[] };

export interface XmlSummary {
  /** Element tags (processing instructions, comments and text nodes excluded). */
  elements: number;
  /** Attributes across all elements; the XML declaration's pseudo-attributes are skipped. */
  attributes: number;
  /** Non-empty text nodes, after trimming indentation whitespace. */
  textNodes: number;
  /** Deepest element nesting; a single top-level element has depth 1. */
  maxDepth: number;
}

/** Options passed to `new XMLParser(...)` in the UI so attributes and text survive untouched. */
export const XML_PARSER_OPTIONS = {
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  preserveOrder: true,
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: false,
} as const;

const ATTRS_KEY = ':@';
const ATTR_PREFIX = '@_';
const TEXT_KEY = '#text';
const CDATA_KEY = '#cdata';

interface XmlErrorDetail {
  code?: string;
  msg?: string;
  line?: number;
  col?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** First key of an ordered node that is not the attribute bag. */
function tagKeyOf(node: Record<string, unknown>): string | null {
  for (const key of Object.keys(node)) {
    if (key !== ATTRS_KEY) return key;
  }
  return null;
}

function stringValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') return String(value);
  return '';
}

/** Read the `:@` attribute bag of a raw node, stripping the `@_` prefix from names. */
function rawAttributes(node: Record<string, unknown>): XmlAttribute[] {
  const bag = node[ATTRS_KEY];
  if (!isRecord(bag)) return [];
  const attributes: XmlAttribute[] = [];
  for (const [key, value] of Object.entries(bag)) {
    const name = key.startsWith(ATTR_PREFIX) ? key.slice(ATTR_PREFIX.length) : key;
    if (!name) continue;
    attributes.push({ name, value: stringValue(value) });
  }
  return attributes;
}

function rawAttributeCount(node: Record<string, unknown>): number {
  const bag = node[ATTRS_KEY];
  if (!isRecord(bag)) return 0;
  return Object.keys(bag).filter((key) => key.startsWith(ATTR_PREFIX) && key.length > ATTR_PREFIX.length).length;
}

function convertNode(raw: unknown): XmlViewNode | null {
  if (typeof raw === 'string') {
    const value = raw.trim();
    return value ? { kind: 'text', value } : null;
  }
  if (!isRecord(raw)) return null;
  const tagKey = tagKeyOf(raw);
  if (tagKey === null) return null;
  const value = raw[tagKey];

  if (tagKey === TEXT_KEY || tagKey === CDATA_KEY) {
    const text = stringValue(value).trim();
    return text ? { kind: 'text', value: text } : null;
  }
  if (tagKey.startsWith('?')) {
    return { kind: 'instruction', name: tagKey, attributes: rawAttributes(raw) };
  }
  if (tagKey.startsWith('#')) {
    // Comments and other special nodes are omitted from the tree.
    return null;
  }

  const children: XmlViewNode[] = [];
  if (Array.isArray(value)) {
    for (const child of value) {
      const converted = convertNode(child);
      if (converted) children.push(converted);
    }
  }
  return { kind: 'element', name: tagKey, attributes: rawAttributes(raw), children };
}

/**
 * Convert the ordered tree returned by fast-xml-parser into a clean view model.
 * Whitespace-only text nodes are dropped, text is trimmed, comments are omitted
 * and the XML declaration is kept as an `instruction` node so it can be shown
 * above the root element.
 */
export function buildXmlTree(parsedOrderedTree: unknown): XmlViewNode[] {
  const roots = Array.isArray(parsedOrderedTree) ? parsedOrderedTree : [parsedOrderedTree];
  const nodes: XmlViewNode[] = [];
  for (const raw of roots) {
    const converted = convertNode(raw);
    if (converted) nodes.push(converted);
  }
  return nodes;
}

/**
 * Count elements, attributes, non-empty text nodes and maximum element depth
 * directly from fast-xml-parser's ordered tree.
 */
export function summarizeXmlTree(parsedOrderedTree: unknown): XmlSummary {
  const summary: XmlSummary = { elements: 0, attributes: 0, textNodes: 0, maxDepth: 0 };

  function visitNode(raw: unknown, depth: number): void {
    if (typeof raw === 'string') {
      if (raw.trim()) summary.textNodes += 1;
      return;
    }
    if (!isRecord(raw)) return;
    const tagKey = tagKeyOf(raw);
    if (tagKey === null) return;
    const value = raw[tagKey];

    if (tagKey === TEXT_KEY || tagKey === CDATA_KEY) {
      if (stringValue(value).trim()) summary.textNodes += 1;
      return;
    }
    // Processing instructions (?xml, ?pi) and comments (#comment) are not elements.
    if (tagKey.startsWith('?') || tagKey.startsWith('#')) return;

    summary.elements += 1;
    summary.attributes += rawAttributeCount(raw);
    const nextDepth = depth + 1;
    if (nextDepth > summary.maxDepth) summary.maxDepth = nextDepth;
    if (Array.isArray(value)) {
      for (const child of value) visitNode(child, nextDepth);
    }
  }

  const roots = Array.isArray(parsedOrderedTree) ? parsedOrderedTree : [parsedOrderedTree];
  for (const root of roots) visitNode(root, 0);
  return summary;
}

function extractErrorDetail(err: unknown): XmlErrorDetail | null {
  if (typeof err === 'string') return err.trim() ? { msg: err } : null;
  if (!isRecord(err)) return null;
  // XMLValidator.validate() wraps its details in { err: { … } }.
  if (isRecord(err.err)) return extractErrorDetail(err.err);
  const detail: XmlErrorDetail = {};
  if (typeof err.code === 'string') detail.code = err.code;
  if (typeof err.msg === 'string') detail.msg = err.msg;
  if (typeof err.line === 'number') detail.line = err.line;
  if (typeof err.col === 'number') detail.col = err.col;
  return detail.msg || detail.code || detail.line !== undefined ? detail : null;
}

/**
 * Turn the error object returned by `XMLValidator.validate()` (or a thrown
 * parser error) into one readable line such as
 * `Line 4, column 12: Expected closing tag 'b'…`.
 */
export function xmlErrorText(err: unknown): string {
  const detail = extractErrorDetail(err);
  if (!detail) {
    return 'This does not look like well-formed XML. Check that every tag is closed and that “<”, “>” and “&” inside text are escaped.';
  }
  const message = (detail.msg ?? '').trim() || detail.code || 'Invalid XML';
  if (detail.line === undefined) return message;
  const column = detail.col !== undefined ? `, column ${detail.col}` : '';
  return `Line ${detail.line}${column}: ${message}`;
}
