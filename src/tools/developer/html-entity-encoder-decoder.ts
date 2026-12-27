/**
 * Pure HTML entity encoding and decoding helpers.
 *
 * - encodeHtmlEntities(text, { mode }) escapes markup characters; the `extended`
 *   mode also turns common symbols into named entities and any remaining
 *   non-ASCII character into a hexadecimal numeric entity.
 * - decodeHtmlEntities(text) resolves named entities from the table below plus
 *   decimal (`&#123;`) and hexadecimal (`&#x1F600;`) numeric references in a
 *   single pass, so `&amp;lt;` becomes `&lt;` rather than `<`.
 */

export type HtmlEntityEncodeMode = 'basic' | 'extended';

export interface HtmlEntityEncodeOptions {
  mode: HtmlEntityEncodeMode;
}

export interface HtmlEntityDecodeResult {
  output: string;
  /** Entity-looking sequences that could not be decoded (left untouched). */
  unknown: string[];
}

/* ------------------------------------------------------------------ */
/* Entity table                                                        */
/* ------------------------------------------------------------------ */

/** The five characters that matter for HTML markup safety. */
const BASIC_ENTITIES: ReadonlyArray<readonly [string, number]> = [
  ['amp', 38],
  ['lt', 60],
  ['gt', 62],
  ['quot', 34],
  ['apos', 39],
];

/** HTML4 Latin-1 named entities: code points U+00A0 … U+00FF in order. */
const LATIN1_NAMES: readonly string[] = [
  'nbsp', 'iexcl', 'cent', 'pound', 'curren', 'yen', 'brvbar', 'sect', 'uml', 'copy', 'ordf', 'laquo',
  'not', 'shy', 'reg', 'macr', 'deg', 'plusmn', 'sup2', 'sup3', 'acute', 'micro', 'para', 'middot',
  'cedil', 'sup1', 'ordm', 'raquo', 'frac14', 'frac12', 'frac34', 'iquest',
  'Agrave', 'Aacute', 'Acirc', 'Atilde', 'Auml', 'Aring', 'AElig', 'Ccedil', 'Egrave', 'Eacute', 'Ecirc',
  'Euml', 'Igrave', 'Iacute', 'Icirc', 'Iuml', 'ETH', 'Ntilde', 'Ograve', 'Oacute', 'Ocirc', 'Otilde',
  'Ouml', 'times', 'Oslash', 'Ugrave', 'Uacute', 'Ucirc', 'Uuml', 'Yacute', 'THORN', 'szlig',
  'agrave', 'aacute', 'acirc', 'atilde', 'auml', 'aring', 'aelig', 'ccedil', 'egrave', 'eacute', 'ecirc',
  'euml', 'igrave', 'iacute', 'icirc', 'iuml', 'eth', 'ntilde', 'ograve', 'oacute', 'ocirc', 'otilde',
  'ouml', 'divide', 'oslash', 'ugrave', 'uacute', 'ucirc', 'uuml', 'yacute', 'thorn', 'yuml',
];

/** HTML4 symbol, punctuation and Greek entities (plus the euro sign). */
const SYMBOL_ENTITIES: ReadonlyArray<readonly [string, number]> = [
  ['OElig', 338], ['oelig', 339], ['Scaron', 352], ['scaron', 353], ['Yuml', 376], ['fnof', 402],
  ['circ', 710], ['tilde', 732],
  ['Alpha', 913], ['Beta', 914], ['Gamma', 915], ['Delta', 916], ['Epsilon', 917], ['Zeta', 918],
  ['Eta', 919], ['Theta', 920], ['Iota', 921], ['Kappa', 922], ['Lambda', 923], ['Mu', 924],
  ['Nu', 925], ['Xi', 926], ['Omicron', 927], ['Pi', 928], ['Rho', 929], ['Sigma', 931], ['Tau', 932],
  ['Upsilon', 933], ['Phi', 934], ['Chi', 935], ['Psi', 936], ['Omega', 937],
  ['alpha', 945], ['beta', 946], ['gamma', 947], ['delta', 948], ['epsilon', 949], ['zeta', 950],
  ['eta', 951], ['theta', 952], ['iota', 953], ['kappa', 954], ['lambda', 955], ['mu', 956],
  ['nu', 957], ['xi', 958], ['omicron', 959], ['pi', 960], ['rho', 961], ['sigmaf', 962],
  ['sigma', 963], ['tau', 964], ['upsilon', 965], ['phi', 966], ['chi', 967], ['psi', 968],
  ['omega', 969], ['thetasym', 977], ['upsih', 978], ['piv', 982],
  ['ensp', 8194], ['emsp', 8195], ['thinsp', 8201], ['zwnj', 8204], ['zwj', 8205], ['lrm', 8206],
  ['rlm', 8207], ['ndash', 8211], ['mdash', 8212], ['lsquo', 8216], ['rsquo', 8217], ['sbquo', 8218],
  ['ldquo', 8220], ['rdquo', 8221], ['bdquo', 8222], ['dagger', 8224], ['Dagger', 8225], ['bull', 8226],
  ['hellip', 8230], ['permil', 8240], ['prime', 8242], ['Prime', 8243], ['lsaquo', 8249],
  ['rsaquo', 8250], ['oline', 8254], ['frasl', 8260], ['euro', 8364],
  ['image', 8465], ['weierp', 8472], ['real', 8476], ['trade', 8482], ['alefsym', 8501],
  ['larr', 8592], ['uarr', 8593], ['rarr', 8594], ['darr', 8595], ['harr', 8596], ['crarr', 8629],
  ['lArr', 8656], ['uArr', 8657], ['rArr', 8658], ['dArr', 8659], ['hArr', 8660],
  ['forall', 8704], ['part', 8706], ['exist', 8707], ['empty', 8709], ['nabla', 8711], ['isin', 8712],
  ['notin', 8713], ['ni', 8715], ['prod', 8719], ['sum', 8721], ['minus', 8722], ['lowast', 8727],
  ['radic', 8730], ['prop', 8733], ['infin', 8734], ['ang', 8736], ['and', 8743], ['or', 8744],
  ['cap', 8745], ['cup', 8746], ['int', 8747], ['there4', 8756], ['sim', 8764], ['cong', 8773],
  ['asymp', 8776], ['ne', 8800], ['equiv', 8801], ['le', 8804], ['ge', 8805], ['sub', 8834],
  ['sup', 8835], ['nsub', 8836], ['sube', 8838], ['supe', 8839], ['oplus', 8853], ['otimes', 8855],
  ['perp', 8869], ['sdot', 8901], ['lceil', 8968], ['rceil', 8969], ['lfloor', 8970], ['rfloor', 8971],
  ['lang', 9001], ['rang', 9002], ['loz', 9674], ['spades', 9824], ['clubs', 9827], ['hearts', 9829],
  ['diams', 9830],
];

function buildTables(): {
  decode: Readonly<Record<string, string>>;
  encode: ReadonlyMap<string, string>;
} {
  const decode: Record<string, string> = {};
  const encode = new Map<string, string>();

  const add = (name: string, codePoint: number) => {
    const char = String.fromCodePoint(codePoint);
    decode[name] = char;
    // First name registered for a character wins when encoding.
    if (!encode.has(char)) encode.set(char, `&${name};`);
  };

  for (const [name, codePoint] of BASIC_ENTITIES) add(name, codePoint);
  LATIN1_NAMES.forEach((name, index) => add(name, 160 + index));
  for (const [name, codePoint] of SYMBOL_ENTITIES) add(name, codePoint);

  // Apostrophes are encoded numerically for compatibility with HTML4 parsers.
  encode.set("'", '&#39;');

  return { decode, encode };
}

const TABLES = buildTables();

/** Named entity → character, e.g. `NAMED_ENTITIES.euro === '€'`. */
export const NAMED_ENTITIES: Readonly<Record<string, string>> = TABLES.decode;

/** Number of named entities recognised while decoding. */
export const NAMED_ENTITY_COUNT = Object.keys(NAMED_ENTITIES).length;

/** Character → entity used by extended encoding (basic five come first). */
const ENCODE_MAP: ReadonlyMap<string, string> = TABLES.encode;

/* ------------------------------------------------------------------ */
/* Encoding                                                            */
/* ------------------------------------------------------------------ */

const BASIC_ENCODE_PATTERN = /[&<>"']/g;
const BASIC_ENCODE_REPLACEMENTS: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function toNumericEntity(codePoint: number): string {
  return `&#x${codePoint.toString(16).toUpperCase()};`;
}

/**
 * Escape HTML entities in text.
 *
 * - `basic`: only `&`, `<`, `>`, `"` and `'` are escaped — enough to place text
 *   inside HTML elements and quoted attribute values.
 * - `extended`: the basic five plus every named symbol in the table (©, €, —,
 *   “ ” … and around 200 more) and any other non-ASCII character as a
 *   hexadecimal numeric entity. Astral characters such as emoji are encoded as
 *   one code point (`🚀` → `&#x1F680;`).
 */
export function encodeHtmlEntities(text: string, options: HtmlEntityEncodeOptions = { mode: 'basic' }): string {
  if (text.length === 0) return '';

  if (options.mode === 'basic') {
    return text.replace(BASIC_ENCODE_PATTERN, (char) => BASIC_ENCODE_REPLACEMENTS[char] ?? char);
  }

  let out = '';
  for (const char of text) {
    const named = ENCODE_MAP.get(char);
    if (named !== undefined) {
      out += named;
      continue;
    }
    const codePoint = char.codePointAt(0);
    if (codePoint !== undefined && codePoint > 0x7f) {
      out += toNumericEntity(codePoint);
      continue;
    }
    out += char;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Decoding                                                            */
/* ------------------------------------------------------------------ */

const ENTITY_PATTERN = /&(?:#([0-9]+)|#[xX]([0-9a-fA-F]+)|([a-zA-Z][a-zA-Z0-9]*));/g;

function isValidCodePoint(codePoint: number): boolean {
  if (!Number.isInteger(codePoint)) return false;
  if (codePoint < 0x1 || codePoint > 0x10ffff) return false;
  // Lone surrogate code points cannot be represented in UTF-16 text.
  if (codePoint >= 0xd800 && codePoint <= 0xdfff) return false;
  return true;
}

/**
 * Decode HTML entities in a single pass.
 *
 * Named entities come from the built-in table; decimal (`&#8377;`) and
 * hexadecimal (`&#x20B9;`) numeric references are supported, including code
 * points above U+FFFF such as emoji. Malformed or unknown references — for
 * example `&bogus;`, `&#0;`, `&#xD800;` or `&#x110000;` — are left exactly as
 * they appear and reported in `unknown` (each distinct sequence once, in order
 * of first appearance). Bare ampersands such as "Tom & Jerry" are untouched.
 */
export function decodeHtmlEntities(text: string): HtmlEntityDecodeResult {
  if (text.length === 0 || !text.includes('&')) return { output: text, unknown: [] };

  const unknown: string[] = [];
  const seenUnknown = new Set<string>();

  const output = text.replace(
    ENTITY_PATTERN,
    (match: string, decimal: string | undefined, hex: string | undefined, name: string | undefined) => {
      let codePoint: number | null = null;

      if (decimal !== undefined) {
        codePoint = Number(decimal);
      } else if (hex !== undefined) {
        codePoint = parseInt(hex, 16);
      } else if (name !== undefined) {
        const char = NAMED_ENTITIES[name];
        if (char !== undefined) return char;
      }

      if (codePoint !== null && isValidCodePoint(codePoint)) {
        return String.fromCodePoint(codePoint);
      }

      if (!seenUnknown.has(match)) {
        seenUnknown.add(match);
        unknown.push(match);
      }
      return match;
    },
  );

  return { output, unknown };
}
