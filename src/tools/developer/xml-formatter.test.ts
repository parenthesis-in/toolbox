import { describe, expect, it } from 'vitest';
import {
  XML_SAMPLE,
  attachDoctype,
  countLines,
  countXmlElements,
  describeSizeChange,
  describeXmlFailure,
  describeXmlValidationError,
  escapeXmlAttribute,
  escapeXmlText,
  extractDoctype,
  formatXmlTree,
  indentFromValue,
  indentUnit,
  isTextNode,
  isXmlMode,
  minifyXmlTree,
  outputFilename,
  percentChange,
  serializeXmlAttributes,
  utf8ByteLength,
  type XmlNode,
} from './xml-formatter';

describe('XML option helpers', () => {
  it('maps indentation options to whitespace units and back', () => {
    expect(indentUnit(2)).toBe('  ');
    expect(indentUnit(4)).toBe('    ');
    expect(indentUnit('tab')).toBe('\t');
    expect(indentFromValue('2')).toBe(2);
    expect(indentFromValue('4')).toBe(4);
    expect(indentFromValue('tab')).toBe('tab');
    expect(indentFromValue('unknown')).toBe(2);
  });

  it('recognises modes and picks download names', () => {
    expect(isXmlMode('format')).toBe(true);
    expect(isXmlMode('minify')).toBe(true);
    expect(isXmlMode('pretty')).toBe(false);
    expect(outputFilename('format')).toBe('formatted.xml');
    expect(outputFilename('minify')).toBe('minified.xml');
  });
});

describe('XML sample', () => {
  it('contains namespaces, entities, CDATA, comments and self-contained tags', () => {
    expect(XML_SAMPLE).toContain('xmlns:tax="urn:toolbox:tax"');
    expect(XML_SAMPLE).toContain('&amp;');
    expect(XML_SAMPLE).toContain('<![CDATA[');
    expect(XML_SAMPLE).toContain('<!--');
    expect(XML_SAMPLE).toContain('</invoice>');
  });

  it('counts opening elements, skipping declarations, comments and CDATA', () => {
    expect(countXmlElements(XML_SAMPLE)).toBe(19);
    expect(
      countXmlElements('<?xml version="1.0"?><!-- <fake/> --><root><a/><b x="1">t</b><![CDATA[<nope/>]]></root>'),
    ).toBe(3);
    expect(countXmlElements('no tags at all')).toBe(0);
  });
});

const DOCUMENT_TREE: XmlNode[] = [
  { '?xml': [{ '#text': '' }], ':@': { '@_version': '1.0', '@_encoding': 'UTF-8' } },
  { '#text': '\n' },
  { '#comment': [{ '#text': ' header comment ' }] },
  { '#text': '\n' },
  {
    catalog: [
      { '#text': '\n  ' },
      {
        book: [
          { '#text': '\n    ' },
          { title: [{ '#text': 'XML &amp; JS Guide' }] },
          { '#text': '\n    ' },
          { note: [{ '#cdata': [{ '#text': "Use <tags> & keep 'quotes'" }] }] },
          { '#text': '\n    ' },
          { empty: [] },
          { '#text': '\n    ' },
          { price: [{ '#text': '44.95' }], ':@': { '@_currency': 'USD' } },
          { '#text': '\n  ' },
        ],
        ':@': { '@_id': 'bk101', '@_available': 'true' },
      },
      { '#text': '\n' },
    ],
    ':@': { '@_count': '2' },
  },
];

describe('formatXmlTree', () => {
  it('indents nested elements, keeps text-only elements and CDATA inline and drops layout whitespace', () => {
    expect(formatXmlTree(DOCUMENT_TREE, 2)).toBe(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<!-- header comment -->',
        '<catalog count="2">',
        '  <book id="bk101" available="true">',
        '    <title>XML &amp; JS Guide</title>',
        "    <note><![CDATA[Use <tags> & keep 'quotes']]></note>",
        '    <empty/>',
        '    <price currency="USD">44.95</price>',
        '  </book>',
        '</catalog>',
      ].join('\n'),
    );
  });

  it('supports four spaces and tabs', () => {
    const four = formatXmlTree([{ root: [{ a: [{ '#text': '1' }] }] }], 4);
    expect(four).toBe('<root>\n    <a>1</a>\n</root>');
    const tab = formatXmlTree([{ root: [{ a: [{ '#text': '1' }] }] }], 'tab');
    expect(tab).toBe('<root>\n\t<a>1</a>\n</root>');
  });

  it('never inserts whitespace into mixed content', () => {
    const tree: XmlNode[] = [
      {
        p: [
          { '#text': 'Hello ' },
          { b: [{ '#text': 'world' }] },
          { '#text': '! Mixed ' },
          { i: [{ '#text': 'content' }] },
          { '#text': ' here.' },
        ],
      },
    ];
    expect(formatXmlTree(tree, 2)).toBe('<p>Hello <b>world</b>! Mixed <i>content</i> here.</p>');
    expect(minifyXmlTree(tree)).toBe('<p>Hello <b>world</b>! Mixed <i>content</i> here.</p>');
  });

  it('keeps CDATA inline inside mixed content', () => {
    const tree: XmlNode[] = [{ a: [{ '#text': 'x' }, { '#cdata': [{ '#text': '[y]' }] }, { '#text': 'z' }] }];
    expect(formatXmlTree(tree, 2)).toBe('<a>x<![CDATA[[y]]]>z</a>');
  });

  it('keeps whitespace-only and padded text inside text-only elements', () => {
    expect(formatXmlTree([{ item: [{ '#text': '  padded text  ' }] }], 2)).toBe('<item>  padded text  </item>');
    expect(formatXmlTree([{ root: [{ '#text': ' ' }] }], 2)).toBe('<root> </root>');
    expect(formatXmlTree([{ root: [] }], 2)).toBe('<root/>');
  });

  it('places sibling comments and elements on separate indented lines', () => {
    const tree: XmlNode[] = [{ c: [{ '#comment': [{ '#text': ' note ' }] }, { d: [] }] }];
    expect(formatXmlTree(tree, 2)).toBe('<c>\n  <!-- note -->\n  <d/>\n</c>');
    expect(formatXmlTree(tree, 'tab')).toBe('<c>\n\t<!-- note -->\n\t<d/>\n</c>');
  });

  it('writes several top-level elements on their own lines', () => {
    expect(formatXmlTree([{ root: [{ a: [] }] }, { extra: [] }], 2)).toBe('<root>\n  <a/>\n</root>\n<extra/>');
  });
});

describe('minifyXmlTree', () => {
  it('joins top-level and nested nodes without adding whitespace', () => {
    expect(minifyXmlTree(DOCUMENT_TREE)).toBe(
      '<?xml version="1.0" encoding="UTF-8"?><!-- header comment --><catalog count="2"><book id="bk101" available="true"><title>XML &amp; JS Guide</title><note><![CDATA[Use <tags> & keep \'quotes\']]></note><empty/><price currency="USD">44.95</price></book></catalog>',
    );
  });

  it('keeps text-only content and handles processing instructions and comments', () => {
    expect(minifyXmlTree([{ '?xml-stylesheet': [{ '#text': '' }], ':@': { '@_href': 'style.xsl' } }, { root: [{ a: [{ '#text': '  x  ' }] }] }])).toBe(
      '<?xml-stylesheet href="style.xsl"?><root><a>  x  </a></root>',
    );
    expect(minifyXmlTree([{ root: [{ '#comment': [{ '#text': ' c ' }] }, { a: [] }] }])).toBe('<root><!-- c --><a/></root>');
  });
});

describe('XML escaping and attributes', () => {
  it('escapes bare ampersands and angle brackets but leaves entity references alone', () => {
    expect(escapeXmlText('a & b < c &amp; &#169; &#xA9; &lt;tag&gt;')).toBe(
      'a &amp; b &lt; c &amp; &#169; &#xA9; &lt;tag&gt;',
    );
    expect(escapeXmlText('1 > 0')).toBe('1 > 0');
  });

  it('escapes attribute values for double quotes and normalises raw whitespace', () => {
    expect(escapeXmlAttribute('say "hi" &amp; more <tag>')).toBe('say &quot;hi&quot; &amp; more &lt;tag>');
    expect(escapeXmlAttribute('line1\nline2\tend')).toBe('line1 line2 end');
  });

  it('serialises the attribute map in order with the @_ prefix removed', () => {
    expect(serializeXmlAttributes({ a: [], ':@': { '@_id': '1', '@_title': 'Tom &amp; "Jerry"' } })).toBe(
      ' id="1" title="Tom &amp; &quot;Jerry&quot;"',
    );
    expect(serializeXmlAttributes({ a: [], ':@': { '@_x': '1 > 0' } })).toBe(' x="1 > 0"');
    expect(serializeXmlAttributes({ a: [] })).toBe('');
    expect(serializeXmlAttributes({ a: [], ':@': {} })).toBe('');
  });

  it('recognises text nodes', () => {
    expect(isTextNode({ '#text': 'x' })).toBe(true);
    expect(isTextNode({ '#text': '' })).toBe(true);
    expect(isTextNode({ a: [] })).toBe(false);
    expect(isTextNode({ '#comment': [{ '#text': 'c' }] })).toBe(false);
  });
});

describe('DOCTYPE preservation', () => {
  it('extracts a DOCTYPE before the root element', () => {
    expect(extractDoctype('<!DOCTYPE note SYSTEM "Note.dtd"><note/>')).toBe('<!DOCTYPE note SYSTEM "Note.dtd">');
    expect(
      extractDoctype(
        '<?xml version="1.0"?>\n<!-- banner -->\n<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-strict.dtd">\n<html/>',
      ),
    ).toBe(
      '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-strict.dtd">',
    );
    expect(extractDoctype('<!DOCTYPE note [\n  <!ENTITY copy "&#169;">\n]>\n<note/>')).toBe(
      '<!DOCTYPE note [\n  <!ENTITY copy "&#169;">\n]>',
    );
  });

  it('returns null when there is no usable DOCTYPE', () => {
    expect(extractDoctype('<root/>')).toBeNull();
    expect(extractDoctype('<root/><!DOCTYPE late>')).toBeNull();
    expect(extractDoctype('<!DOCTYPE broken')).toBeNull();
    expect(extractDoctype('')).toBeNull();
  });

  it('re-attaches the DOCTYPE with a line break for formatted output and none for minified output', () => {
    expect(attachDoctype('<!DOCTYPE note>', '<note/>', 'format')).toBe('<!DOCTYPE note>\n<note/>');
    expect(attachDoctype('<!DOCTYPE note>', '<note/>', 'minify')).toBe('<!DOCTYPE note><note/>');
    expect(attachDoctype(null, '<note/>', 'format')).toBe('<note/>');
  });
});

describe('XML error messages', () => {
  it('formats validator errors with line and column', () => {
    expect(
      describeXmlValidationError({
        code: 'InvalidTag',
        msg: "Expected closing tag 'a' (opened in line 1, col 7) instead of closing tag 'b'.",
        line: 1,
        col: 11,
      }),
    ).toBe("Line 1, column 11: Expected closing tag 'a' (opened in line 1, col 7) instead of closing tag 'b'.");
    expect(describeXmlValidationError({ code: 'InvalidXml', msg: 'Extra text at the end', line: 1, col: 18 })).toBe(
      'Line 1, column 18: Extra text at the end.',
    );
    expect(describeXmlValidationError({ code: 'InvalidXml', msg: 'Start tag expected.', line: 2 })).toBe(
      'Line 2: Start tag expected.',
    );
    expect(describeXmlValidationError({})).toBe('The document is not well-formed XML.');
  });

  it('summarises unexpected exceptions and clips very long messages', () => {
    expect(describeXmlFailure(new Error('Maximum nested tags exceeded'))).toBe(
      'The XML could not be formatted: Maximum nested tags exceeded',
    );
    const long = describeXmlFailure('x'.repeat(400));
    expect(long.length).toBeLessThanOrEqual(240);
    expect(long.endsWith('…')).toBe(true);
    expect(describeXmlFailure(undefined)).toContain('every tag is closed');
  });
});

describe('XML text statistics', () => {
  it('counts lines and UTF-8 bytes', () => {
    expect(countLines('')).toBe(0);
    expect(countLines('<a/>')).toBe(1);
    expect(countLines('<a>\n  <b/>\n</a>')).toBe(3);
    expect(countLines('<a>\n  <b/>\n</a>\n')).toBe(3);
    expect(countLines('\n')).toBe(1);
    expect(utf8ByteLength('café')).toBe(5);
    expect(utf8ByteLength('₹')).toBe(3);
  });

  it('describes size changes as percentages', () => {
    expect(percentChange(200, 150)).toBe(-25);
    expect(percentChange(100, 100)).toBe(0);
    expect(percentChange(0, 10)).toBeNull();
    expect(describeSizeChange(200, 150)).toBe('25% smaller than input');
    expect(describeSizeChange(100, 125)).toBe('25% larger than input');
    expect(describeSizeChange(100, 100)).toBe('Same size as input');
    expect(describeSizeChange(0, 10)).toBe('Input was empty');
  });
});
