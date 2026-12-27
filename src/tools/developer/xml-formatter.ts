/**
 * Pure helpers for the XML Formatter tool.
 *
 * The fast-xml-parser calls (validation and parsing) live in the UI component and are loaded
 * dynamically. This module re-serialises the parsed, order-preserving tree itself so that
 * layout whitespace can be added without disturbing text inside mixed content, and so that
 * every helper stays dependency-free and unit-testable.
 */

export type XmlIndent = 2 | 4 | 'tab';
export type XmlMode = 'format' | 'minify';

/** Segments for the indentation control, in display order. */
export const XML_INDENT_OPTIONS: Array<{ value: '2' | '4' | 'tab'; label: string }> = [
  { value: '2', label: '2 spaces' },
  { value: '4', label: '4 spaces' },
  { value: 'tab', label: 'Tab' },
];

/** Compact sample invoice with namespaces, attributes, entities, CDATA and a self-closing tag. */
export const XML_SAMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Invoice export from Toolbox -->
<invoice id="INV-2026-0042" currency="USD" xmlns:tax="urn:toolbox:tax">
  <customer id="C-108"><name>Acme &amp; Co.</name><email>billing@acme.example</email><address><line>221 Market Street</line><city>San Francisco</city><country>US</country></address></customer>
  <items>
    <item sku="TB-PRO-1" quantity="2"><description>Toolbox Pro licence</description><unitPrice>49.00</unitPrice><tax:rate>0.08</tax:rate></item>
    <item sku="TB-TEAM-5" quantity="1"><description>Team add-on &lt;5 seats&gt;</description><unitPrice>120.00</unitPrice><tax:rate>0.08</tax:rate></item>
  </items>
  <notes><![CDATA[Net 30 — pay within 30 days & avoid late fees.]]></notes>
  <paid>false</paid>
</invoice>`;

/**
 * One node of the preserveOrder tree produced by fast-xml-parser. A node has a single tag key
 * (the element name, or `#text` / `#comment` / `#cdata` / `?xml`) whose value is a child array,
 * plus an optional `:@` attribute map.
 */
export type XmlNode = Record<string, unknown>;

export function indentUnit(indent: XmlIndent): string {
  return indent === 'tab' ? '\t' : ' '.repeat(indent);
}

export function indentFromValue(value: string): XmlIndent {
  if (value === 'tab') return 'tab';
  if (value === '4') return 4;
  return 2;
}

export function isXmlMode(value: string): value is XmlMode {
  return value === 'format' || value === 'minify';
}

/** Output filename offered in the download button. */
export function outputFilename(mode: XmlMode): string {
  return mode === 'minify' ? 'minified.xml' : 'formatted.xml';
}

/* ------------------------------------------------------------------ */
/* Tree inspection                                                     */
/* ------------------------------------------------------------------ */

/** True when a node is a text node (`#text` is its only content key). */
export function isTextNode(node: XmlNode): boolean {
  return typeof node['#text'] === 'string' && Object.keys(node).every((key) => key === '#text' || key === ':@');
}

/** The single content key of a node: an element name, `#text`, `#comment`, `#cdata` or `?xml`. */
function tagOfNode(node: XmlNode): string {
  return Object.keys(node).find((key) => key !== ':@') ?? '';
}

function childNodes(node: XmlNode): XmlNode[] {
  const tag = tagOfNode(node);
  const value = node[tag];
  return Array.isArray(value) ? (value as XmlNode[]) : [];
}

function nodeText(node: XmlNode): string {
  return typeof node['#text'] === 'string' ? (node['#text'] as string) : '';
}

function markupBody(node: XmlNode): string {
  return childNodes(node).map(nodeText).join('');
}

/* ------------------------------------------------------------------ */
/* Escaping                                                            */
/* ------------------------------------------------------------------ */

const VALID_ENTITY = /^&(?:#\d+|#x[0-9a-fA-F]+|[A-Za-z][A-Za-z0-9]*);/;

/**
 * Escape characters that would be markup in element text. The parser runs with
 * `processEntities: false`, so entity references such as `&amp;` and `&#169;` are already
 * stored in their original written form and must not be double-escaped; only a bare `&` or `<`
 * is rewritten.
 */
export function escapeXmlText(text: string): string {
  let result = '';
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '&') {
      result += VALID_ENTITY.test(text.slice(i)) ? '&' : '&amp;';
    } else if (ch === '<') {
      result += '&lt;';
    } else {
      result += ch;
    }
  }
  return result;
}

/**
 * Escape an attribute value for double quotes. Entity references already present in the parsed
 * value are kept, a bare `&` or `<` is escaped, raw double quotes (from single-quoted source
 * attributes) become `&quot;`, and raw tabs or line breaks are normalised to spaces the way an
 * XML parser would on input.
 */
export function escapeXmlAttribute(value: string): string {
  const normalised = value.replace(/[\t\r\n]/g, ' ');
  let result = '';
  for (let i = 0; i < normalised.length; i += 1) {
    const ch = normalised[i];
    if (ch === '&') {
      result += VALID_ENTITY.test(normalised.slice(i)) ? '&' : '&amp;';
    } else if (ch === '<') {
      result += '&lt;';
    } else if (ch === '"') {
      result += '&quot;';
    } else {
      result += ch;
    }
  }
  return result;
}

/** Serialise the `:@` attribute map of a node as ` name="value"` pairs, or an empty string. */
export function serializeXmlAttributes(node: XmlNode): string {
  const attributes = node[':@'];
  if (!attributes || typeof attributes !== 'object') return '';
  const parts: string[] = [];
  for (const [key, value] of Object.entries(attributes as Record<string, unknown>)) {
    if (!key.startsWith('@_')) continue;
    parts.push(`${key.slice(2)}="${escapeXmlAttribute(String(value))}"`);
  }
  return parts.length > 0 ? ` ${parts.join(' ')}` : '';
}

/* ------------------------------------------------------------------ */
/* Serialisation                                                       */
/* ------------------------------------------------------------------ */

function serializeMarkupInline(node: XmlNode): string {
  const tag = tagOfNode(node);
  if (tag === '#comment') return `<!--${markupBody(node)}-->`;
  if (tag === '#cdata') return `<![CDATA[${markupBody(node)}]]>`;
  if (tag.startsWith('?')) {
    return `<?${tag.slice(1)}${serializeXmlAttributes(node)}?>`;
  }
  return serializeElement(node, 0, '', 'minify');
}

function serializeElement(node: XmlNode, depth: number, indent: string, mode: XmlMode): string {
  const tag = tagOfNode(node);
  const open = `<${tag}${serializeXmlAttributes(node)}`;
  const children = childNodes(node);
  const textChildren = children.filter(isTextNode);
  const structuralChildren = children.filter((child) => !isTextNode(child));
  const hasNonWhitespaceText = textChildren.some((child) => nodeText(child).trim() !== '');

  // Empty or text-only element: content is data, so keep it exactly (no reflowing).
  if (structuralChildren.length === 0) {
    const content = textChildren.map((child) => escapeXmlText(nodeText(child))).join('');
    return content === '' ? `${open}/>` : `${open}>${content}</${tag}>`;
  }

  // Mixed content: text and elements interleave, so never inject whitespace.
  if (hasNonWhitespaceText) {
    const inner = children
      .map((child) => (isTextNode(child) ? escapeXmlText(nodeText(child)) : serializeMarkupInline(child)))
      .join('');
    return `${open}>${inner}</${tag}>`;
  }

  // Element-only content from here on: whitespace between children is layout, not data.
  if (mode === 'minify') {
    return `${open}>${structuralChildren.map(serializeMarkupInline).join('')}</${tag}>`;
  }

  // A single comment or CDATA child reads best on the same line as its element.
  if (structuralChildren.length === 1) {
    const onlyTag = tagOfNode(structuralChildren[0]);
    if (onlyTag === '#comment' || onlyTag === '#cdata') {
      return `${open}>${serializeMarkupInline(structuralChildren[0])}</${tag}>`;
    }
  }

  const childIndent = indent.repeat(depth + 1);
  const lines = structuralChildren.map((child) => {
    const childTag = tagOfNode(child);
    const rendered =
      childTag === '#comment' || childTag === '#cdata' || childTag.startsWith('?')
        ? serializeMarkupInline(child)
        : serializeElement(child, depth + 1, indent, 'format');
    return `${childIndent}${rendered}`;
  });
  return `${open}>\n${lines.join('\n')}\n${indent.repeat(depth)}</${tag}>`;
}

/**
 * Rebuild a parsed XML tree with clean indentation. Top-level nodes (XML declaration, comments,
 * processing instructions, root element) each start on a new line at column zero; element-only
 * parents put each child on its own line; text-only elements and mixed content stay on one line.
 */
export function formatXmlTree(nodes: XmlNode[], indent: XmlIndent): string {
  const unit = indentUnit(indent);
  const lines: string[] = [];
  for (const node of nodes) {
    if (isTextNode(node)) continue; // whitespace between top-level nodes is layout
    const tag = tagOfNode(node);
    if (tag === '#comment' || tag === '#cdata' || tag.startsWith('?')) {
      lines.push(serializeMarkupInline(node));
    } else if (tag) {
      lines.push(serializeElement(node, 0, unit, 'format'));
    }
  }
  return lines.join('\n');
}

/**
 * Rebuild a parsed XML tree on as few characters as possible: layout whitespace between
 * elements is dropped, while whitespace inside text-only elements and mixed content is kept.
 */
export function minifyXmlTree(nodes: XmlNode[]): string {
  let result = '';
  for (const node of nodes) {
    if (isTextNode(node)) continue;
    const tag = tagOfNode(node);
    if (tag === '#comment' || tag === '#cdata' || tag.startsWith('?')) {
      result += serializeMarkupInline(node);
    } else if (tag) {
      result += serializeElement(node, 0, '', 'minify');
    }
  }
  return result;
}

/* ------------------------------------------------------------------ */
/* DOCTYPE preservation                                                */
/* ------------------------------------------------------------------ */

/**
 * Find the DOCTYPE declaration that precedes the root element, if any. fast-xml-parser skips
 * DOCTYPE nodes, so the formatter re-attaches this prefix verbatim after rebuilding the tree.
 * Returns null when there is no DOCTYPE, when it is unterminated, or when it appears after the
 * first element.
 */
export function extractDoctype(xml: string): string | null {
  const length = xml.length;
  let i = 0;

  while (i < length) {
    while (i < length && /\s/.test(xml[i])) i += 1;
    if (i >= length) return null;
    if (xml.startsWith('<?', i)) {
      const end = xml.indexOf('?>', i + 2);
      if (end === -1) return null;
      i = end + 2;
      continue;
    }
    if (xml.startsWith('<!--', i)) {
      const end = xml.indexOf('-->', i + 4);
      if (end === -1) return null;
      i = end + 3;
      continue;
    }
    if (/^<!DOCTYPE\b/i.test(xml.slice(i, i + 9))) {
      let j = i + 9;
      let bracketDepth = 0;
      let quote: string | null = null;
      while (j < length) {
        const ch = xml[j];
        if (quote) {
          if (ch === quote) quote = null;
        } else if (ch === '"' || ch === "'") {
          quote = ch;
        } else if (ch === '[') {
          bracketDepth += 1;
        } else if (ch === ']') {
          bracketDepth = Math.max(0, bracketDepth - 1);
        } else if (ch === '>' && bracketDepth === 0) {
          return xml.slice(i, j + 1).trim();
        }
        j += 1;
      }
      return null;
    }
    return null;
  }
  return null;
}

/** Put a preserved DOCTYPE back in front of the rebuilt document. */
export function attachDoctype(doctype: string | null, body: string, mode: XmlMode): string {
  if (!doctype) return body;
  return mode === 'minify' ? `${doctype}${body}` : `${doctype}\n${body}`;
}

/* ------------------------------------------------------------------ */
/* Errors                                                              */
/* ------------------------------------------------------------------ */

export interface XmlValidatorIssue {
  code?: string;
  msg?: string;
  line?: number;
  col?: number;
}

/** Turn a fast-xml-parser ValidationError payload into one readable sentence with line and column. */
export function describeXmlValidationError(err: XmlValidatorIssue): string {
  const rawMessage = (err.msg ?? '').trim() || 'The document is not well-formed XML.';
  const message = /[.!?]$/.test(rawMessage) ? rawMessage : `${rawMessage}.`;
  if (typeof err.line === 'number' && typeof err.col === 'number') {
    return `Line ${err.line}, column ${err.col}: ${message}`;
  }
  if (typeof err.line === 'number') {
    return `Line ${err.line}: ${message}`;
  }
  return message;
}

/** Friendly message for an unexpected exception thrown while parsing or rebuilding. */
export function describeXmlFailure(error: unknown): string {
  const raw = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (!clean) return 'The XML could not be formatted. Check that every tag is closed and attribute values are quoted.';
  const clipped = clean.length > 200 ? `${clean.slice(0, 197)}…` : clean;
  return `The XML could not be formatted: ${clipped}`;
}

/* ------------------------------------------------------------------ */
/* Statistics                                                          */
/* ------------------------------------------------------------------ */

export function utf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

/** Number of lines; an empty string counts as zero lines and a trailing newline adds no extra line. */
export function countLines(text: string): number {
  if (text === '') return 0;
  const normalized = text.replace(/\r\n?/g, '\n').replace(/\n$/, '');
  if (normalized === '') return text.length > 0 ? 1 : 0;
  return normalized.split('\n').length;
}

/** Count opening element tags, ignoring comments, CDATA sections, processing instructions and DOCTYPE. */
export function countXmlElements(xml: string): number {
  const withoutMarkupNoise = xml
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\?[\s\S]*?\?>/g, '')
    .replace(/<!DOCTYPE\b[\s\S]*?>/gi, '');
  const matches = withoutMarkupNoise.match(/<[A-Za-z_][\w:.-]*(?=[\s/>])/g);
  return matches ? matches.length : 0;
}

/** Signed percentage change from `before` to `after`, rounded to an integer; null when `before` is 0. */
export function percentChange(before: number, after: number): number | null {
  if (before <= 0) return null;
  return Math.round(((after - before) / before) * 100);
}

/** Short human sentence describing how the output size compares with the input size. */
export function describeSizeChange(before: number, after: number): string {
  const change = percentChange(before, after);
  if (change === null) return 'Input was empty';
  if (change === 0) return 'Same size as input';
  if (change < 0) return `${Math.abs(change)}% smaller than input`;
  return `${change}% larger than input`;
}
