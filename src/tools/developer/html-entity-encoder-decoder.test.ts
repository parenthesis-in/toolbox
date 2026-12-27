import { describe, expect, it } from 'vitest';
import {
  NAMED_ENTITIES,
  NAMED_ENTITY_COUNT,
  decodeHtmlEntities,
  encodeHtmlEntities,
} from './html-entity-encoder-decoder';

describe('encodeHtmlEntities', () => {
  it('escapes the basic five characters in basic mode', () => {
    expect(encodeHtmlEntities(`<a href="x" title='y'>Tom & Jerry</a>`, { mode: 'basic' })).toBe(
      '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;Tom &amp; Jerry&lt;/a&gt;',
    );
  });

  it('leaves ampersands already part of text intact by escaping them once', () => {
    expect(encodeHtmlEntities('a & b &amp; c', { mode: 'basic' })).toBe('a &amp; b &amp;amp; c');
  });

  it('returns an empty string for empty input', () => {
    expect(encodeHtmlEntities('', { mode: 'basic' })).toBe('');
    expect(encodeHtmlEntities('', { mode: 'extended' })).toBe('');
  });

  it('encodes common symbols as named entities in extended mode', () => {
    expect(encodeHtmlEntities('© ® ™ € £ ¥', { mode: 'extended' })).toBe(
      '&copy; &reg; &trade; &euro; &pound; &yen;',
    );
    expect(encodeHtmlEntities('— – … •', { mode: 'extended' })).toBe('&mdash; &ndash; &hellip; &bull;');
    expect(encodeHtmlEntities('“ ” ‘ ’ « »', { mode: 'extended' })).toBe(
      '&ldquo; &rdquo; &lsquo; &rsquo; &laquo; &raquo;',
    );
    expect(encodeHtmlEntities('° ± × ÷ µ § ¶', { mode: 'extended' })).toBe(
      '&deg; &plusmn; &times; &divide; &micro; &sect; &para;',
    );
  });

  it('keeps the basic five encoded the same way in extended mode', () => {
    expect(encodeHtmlEntities(`<p class="x">It's 1 & 2</p>`, { mode: 'extended' })).toBe(
      '&lt;p class=&quot;x&quot;&gt;It&#39;s 1 &amp; 2&lt;/p&gt;',
    );
  });

  it('encodes symbols without a common named entity and other non-ASCII text as numeric entities', () => {
    // ₹ (U+20B9) has no HTML4 named entity; é is in the table, ж is not.
    expect(encodeHtmlEntities('₹500', { mode: 'extended' })).toBe('&#x20B9;500');
    expect(encodeHtmlEntities('café ж', { mode: 'extended' })).toBe('caf&eacute; &#x436;');
  });

  it('encodes astral characters such as emoji as a single code point', () => {
    expect(encodeHtmlEntities('🚀', { mode: 'extended' })).toBe('&#x1F680;');
    expect(encodeHtmlEntities('hi 👋🏽!', { mode: 'extended' })).toBe('hi &#x1F44B;&#x1F3FD;!');
  });

  it('leaves ASCII text unchanged in extended mode', () => {
    expect(encodeHtmlEntities('Hello, World 123!', { mode: 'extended' })).toBe('Hello, World 123!');
  });
});

describe('decodeHtmlEntities', () => {
  it('decodes named entities', () => {
    const result = decodeHtmlEntities('&lt;div&gt;Tom &amp; Jerry&nbsp;&copy;&hellip;&euro;&rsquo;&lt;/div&gt;');
    expect(result.output).toBe('<div>Tom & Jerry\u00a0©…€’</div>');
    expect(result.unknown).toEqual([]);
  });

  it('decodes apos, case-sensitive names and Greek letters', () => {
    expect(decodeHtmlEntities('it&apos;s &Alpha;&beta;&Omega;').output).toBe('it\'s ΑβΩ');
    // Named entities are case-sensitive: &Eacute; and &eacute; differ.
    expect(decodeHtmlEntities('&Eacute;&eacute;').output).toBe('Éé');
  });

  it('decodes decimal and hexadecimal numeric entities, including emoji above U+FFFF', () => {
    expect(decodeHtmlEntities('&#65;&#x42;&#X43;').output).toBe('ABC');
    expect(decodeHtmlEntities('&#8377;499').output).toBe('₹499');
    expect(decodeHtmlEntities('&#128640; &#x1F600; &#x1f680;').output).toBe('🚀 😀 🚀');
  });

  it('does not decode twice in a single pass', () => {
    expect(decodeHtmlEntities('&amp;lt;b&amp;gt;').output).toBe('&lt;b&gt;');
    expect(decodeHtmlEntities('&amp;#65;').output).toBe('&#65;');
  });

  it('leaves unknown entities untouched and lists each once in order', () => {
    const result = decodeHtmlEntities('&bogus; &amp; &alsofake; &bogus; &nbsp;');
    expect(result.output).toBe('&bogus; & &alsofake; &bogus; \u00a0');
    expect(result.unknown).toEqual(['&bogus;', '&alsofake;']);
  });

  it('leaves invalid numeric code points untouched and lists them', () => {
    const result = decodeHtmlEntities('&#0; &#xD800; &#xDFFF; &#x110000; &#999999999999999999999; &#xZZ;');
    expect(result.output).toBe('&#0; &#xD800; &#xDFFF; &#x110000; &#999999999999999999999; &#xZZ;');
    expect(result.unknown).toEqual([
      '&#0;',
      '&#xD800;',
      '&#xDFFF;',
      '&#x110000;',
      '&#999999999999999999999;',
    ]);
  });

  it('does not treat bare ampersands or entities without a semicolon as entities', () => {
    const result = decodeHtmlEntities('Tom & Jerry &amp &copy &#65 &#x41');
    expect(result.output).toBe('Tom & Jerry &amp &copy &#65 &#x41');
    expect(result.unknown).toEqual([]);
  });

  it('handles empty and ampersand-free input', () => {
    expect(decodeHtmlEntities('')).toEqual({ output: '', unknown: [] });
    expect(decodeHtmlEntities('plain text')).toEqual({ output: 'plain text', unknown: [] });
  });
});

describe('entity table integrity and round-trips', () => {
  it('exposes a sizeable table of named entities', () => {
    expect(NAMED_ENTITY_COUNT).toBe(Object.keys(NAMED_ENTITIES).length);
    expect(NAMED_ENTITY_COUNT).toBeGreaterThan(200);
    expect(NAMED_ENTITIES.copy).toBe('©');
    expect(NAMED_ENTITIES.sharp).toBeUndefined();
  });

  it('decodes every named entity to the character that extended encoding maps back to it', () => {
    for (const [name, char] of Object.entries(NAMED_ENTITIES)) {
      expect(char).toHaveLength(1);
      expect(decodeHtmlEntities(`&${name};`)).toEqual({ output: char, unknown: [] });
      const encoded = encodeHtmlEntities(char, { mode: 'extended' });
      if (name === 'apos') expect(encoded).toBe('&#39;');
      else expect(encoded).toBe(`&${name};`);
    }
  });

  it('round-trips arbitrary text through extended encode then decode', () => {
    const samples = [
      'Hello <world> & "friends" — it\'s 2026!',
      'Café ☕ costs ₹250 or €3.50 (≈ $4)… 🚀',
      'Ελληνικά, русский, 日本語, 한국어, العربية, हिन्दी',
      'Emoji family 👨‍👩‍👧‍👦 and flags 🇮🇳 🇪🇺',
      'Line 1\nLine 2\twith tabs & <tags attr="v">',
    ];
    for (const sample of samples) {
      const encoded = encodeHtmlEntities(sample, { mode: 'extended' });
      expect(encoded).not.toBe(sample);
      expect(/^[\x09\x0a\x20-\x7e]*$/.test(encoded)).toBe(true);
      const decoded = decodeHtmlEntities(encoded);
      expect(decoded.output).toBe(sample);
      expect(decoded.unknown).toEqual([]);
    }
  });

  it('round-trips basic encoding for markup characters', () => {
    const sample = `5 < 6 & 7 > 2, "quoted" and 'single'`;
    const decoded = decodeHtmlEntities(encodeHtmlEntities(sample, { mode: 'basic' }));
    expect(decoded.output).toBe(sample);
    expect(decoded.unknown).toEqual([]);
  });
});
