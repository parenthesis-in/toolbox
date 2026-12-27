import { describe, expect, it } from 'vitest';
import { buildXmlTree, summarizeXmlTree, xmlErrorText, type XmlViewNode } from './xml-viewer';

/**
 * Hand-written fixture shaped exactly like fast-xml-parser's preserveOrder output
 * for:
 *   <?xml version="1.0" encoding="UTF-8"?>
 *   <library name="City">
 *     <book id="b1" lang="en">
 *       <title>Hello &amp; World</title>
 *       <price currency="USD">12.5</price>
 *       <tags><tag>fiction</tag><tag>classic</tag></tags>
 *       <empty/>
 *     </book>
 *     <book id="b2">
 *       <title>Mixed <b>bold</b> text</title>
 *     </book>
 *   </library>
 */
const ORDERED_TREE: unknown[] = [
  {
    '?xml': [{ '#text': '' }],
    ':@': { '@_version': '1.0', '@_encoding': 'UTF-8' },
  },
  { '#text': '\n' },
  {
    library: [
      { '#text': '\n  ' },
      {
        book: [
          { '#text': '\n    ' },
          { title: [{ '#text': 'Hello & World' }] },
          { '#text': '\n    ' },
          { price: [{ '#text': '12.5' }], ':@': { '@_currency': 'USD' } },
          { '#text': '\n    ' },
          {
            tags: [
              { '#text': '\n      ' },
              { tag: [{ '#text': 'fiction' }] },
              { '#text': '\n      ' },
              { tag: [{ '#text': 'classic' }] },
              { '#text': '\n    ' },
            ],
          },
          { '#text': '\n    ' },
          { empty: [] },
          { '#text': '\n  ' },
        ],
        ':@': { '@_id': 'b1', '@_lang': 'en' },
      },
      { '#text': '\n  ' },
      {
        book: [
          {
            title: [{ '#text': 'Mixed ' }, { b: [{ '#text': 'bold' }] }, { '#text': ' text' }],
          },
        ],
        ':@': { '@_id': 'b2' },
      },
      { '#text': '\n' },
    ],
    ':@': { '@_name': 'City' },
  },
];

describe('summarizeXmlTree', () => {
  it('counts elements, attributes, non-empty text nodes and max depth', () => {
    expect(summarizeXmlTree(ORDERED_TREE)).toEqual({
      elements: 11, // library, 2 book, 2 title, price, tags, 2 tag, empty, b
      attributes: 5, // library name; b1 id + lang; price currency; b2 id — XML declaration excluded
      textNodes: 7, // 2 titles' text, price, 2 tags, "Mixed", "bold", "text" → 7
      maxDepth: 4, // library → book → title → b
    });
  });

  it('ignores comments, processing instructions and whitespace-only text', () => {
    const tree = [
      { '?xml': [{ '#text': '' }], ':@': { '@_version': '1.0' } },
      { '#comment': [{ '#text': ' a comment ' }] },
      { root: [{ '#text': '   \n  ' }, { '#comment': 'x' }, { leaf: [{ '#text': '  ' }], ':@': { '@_a': '1' } }] },
    ];
    expect(summarizeXmlTree(tree)).toEqual({ elements: 2, attributes: 1, textNodes: 0, maxDepth: 2 });
  });

  it('handles empty, primitive and non-object input defensively', () => {
    expect(summarizeXmlTree([])).toEqual({ elements: 0, attributes: 0, textNodes: 0, maxDepth: 0 });
    expect(summarizeXmlTree(null)).toEqual({ elements: 0, attributes: 0, textNodes: 0, maxDepth: 0 });
    expect(summarizeXmlTree('plain text')).toEqual({ elements: 0, attributes: 0, textNodes: 1, maxDepth: 0 });
    expect(summarizeXmlTree([42, true, { ':@': { '@_orphan': 'x' } }])).toEqual({
      elements: 0,
      attributes: 0,
      textNodes: 0,
      maxDepth: 0,
    });
  });

  it('accepts a single root node that is not wrapped in an array', () => {
    expect(summarizeXmlTree({ note: [{ '#text': 'hi' }] })).toEqual({
      elements: 1,
      attributes: 0,
      textNodes: 1,
      maxDepth: 1,
    });
  });
});

describe('buildXmlTree', () => {
  it('converts the ordered fixture into instructions and clean element nodes', () => {
    const nodes = buildXmlTree(ORDERED_TREE);
    expect(nodes).toHaveLength(2);

    const [instruction, library] = nodes;
    expect(instruction).toEqual({
      kind: 'instruction',
      name: '?xml',
      attributes: [
        { name: 'version', value: '1.0' },
        { name: 'encoding', value: 'UTF-8' },
      ],
    });
    if (!library || library.kind !== 'element') throw new Error('expected library element');
    expect(library.name).toBe('library');
    expect(library.attributes).toEqual([{ name: 'name', value: 'City' }]);
    expect(library.children.map((child) => (child.kind === 'element' ? child.name : child.kind))).toEqual([
      'book',
      'book',
    ]);

    const firstBook = library.children[0];
    if (!firstBook || firstBook.kind !== 'element') throw new Error('expected first book');
    expect(firstBook.attributes).toEqual([
      { name: 'id', value: 'b1' },
      { name: 'lang', value: 'en' },
    ]);
    expect(firstBook.children).toEqual<XmlViewNode[]>([
      { kind: 'element', name: 'title', attributes: [], children: [{ kind: 'text', value: 'Hello & World' }] },
      {
        kind: 'element',
        name: 'price',
        attributes: [{ name: 'currency', value: 'USD' }],
        children: [{ kind: 'text', value: '12.5' }],
      },
      {
        kind: 'element',
        name: 'tags',
        attributes: [],
        children: [
          { kind: 'element', name: 'tag', attributes: [], children: [{ kind: 'text', value: 'fiction' }] },
          { kind: 'element', name: 'tag', attributes: [], children: [{ kind: 'text', value: 'classic' }] },
        ],
      },
      { kind: 'element', name: 'empty', attributes: [], children: [] },
    ]);
  });

  it('keeps mixed content in document order and trims text runs', () => {
    const nodes = buildXmlTree(ORDERED_TREE);
    const library = nodes[1];
    if (!library || library.kind !== 'element') throw new Error('expected library element');
    const secondBook = library.children[1];
    if (!secondBook || secondBook.kind !== 'element') throw new Error('expected second book');
    expect(secondBook.children[0]).toEqual<XmlViewNode>({
      kind: 'element',
      name: 'title',
      attributes: [],
      children: [
        { kind: 'text', value: 'Mixed' },
        { kind: 'element', name: 'b', attributes: [], children: [{ kind: 'text', value: 'bold' }] },
        { kind: 'text', value: 'text' },
      ],
    });
  });

  it('drops comments, whitespace-only text and invalid nodes', () => {
    const nodes = buildXmlTree([
      { '?pi': [{ '#text': '' }], ':@': { '@_target': 'x' } },
      { '#comment': ' hidden ' },
      { '#text': '   ' },
      { root: [{ '#text': '\n  ' }, { '#comment': [{ '#text': 'skip' }] }, { ok: [{ '#text': ' yes ' }] }] },
      null,
      7,
    ]);
    expect(nodes).toEqual<XmlViewNode[]>([
      { kind: 'instruction', name: '?pi', attributes: [{ name: 'target', value: 'x' }] },
      {
        kind: 'element',
        name: 'root',
        attributes: [],
        children: [{ kind: 'element', name: 'ok', attributes: [], children: [{ kind: 'text', value: 'yes' }] }],
      },
    ]);
  });

  it('stringifies non-string attribute values and returns [] for junk input', () => {
    const nodes = buildXmlTree([{ item: [], ':@': { '@_count': 3, '@_open': false } }]);
    expect(nodes).toEqual<XmlViewNode[]>([
      {
        kind: 'element',
        name: 'item',
        attributes: [
          { name: 'count', value: '3' },
          { name: 'open', value: 'false' },
        ],
        children: [],
      },
    ]);
    expect(buildXmlTree(null)).toEqual([]);
    expect(buildXmlTree('  stray  ')).toEqual([{ kind: 'text', value: 'stray' }]);
    expect(buildXmlTree('   ')).toEqual([]);
  });
});

describe('xmlErrorText', () => {
  it('formats validator errors with line and column', () => {
    const err = {
      code: 'InvalidTag',
      msg: "Expected closing tag 'b' (opened in line 1, col 4) instead of closing tag 'a'.",
      line: 1,
      col: 7,
    };
    expect(xmlErrorText(err)).toBe(
      "Line 1, column 7: Expected closing tag 'b' (opened in line 1, col 4) instead of closing tag 'a'.",
    );
  });

  it('omits the column when the validator does not report one', () => {
    expect(xmlErrorText({ code: 'InvalidXml', msg: 'Start tag expected.', line: 2 })).toBe(
      'Line 2: Start tag expected.',
    );
  });

  it('unwraps the { err: … } envelope returned by XMLValidator.validate', () => {
    expect(xmlErrorText({ err: { code: 'InvalidAttr', msg: "Attribute 'x' is without value.", line: 3, col: 9 } })).toBe(
      "Line 3, column 9: Attribute 'x' is without value.",
    );
  });

  it('falls back to the code or a generic hint for unexpected shapes', () => {
    expect(xmlErrorText({ code: 'InvalidXml' })).toBe('InvalidXml');
    expect(xmlErrorText('Unexpected end of input')).toBe('Unexpected end of input');
    const fallback = xmlErrorText(undefined);
    expect(fallback).toContain('well-formed XML');
    expect(xmlErrorText(null)).toBe(fallback);
    expect(xmlErrorText({})).toBe(fallback);
    expect(xmlErrorText('   ')).toBe(fallback);
  });
});
