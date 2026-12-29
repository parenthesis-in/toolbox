import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * Developer tools, part C (Phase 2, 5 tools): HTML Entity Encoder & Decoder, YAML to JSON, JSON to TypeScript, HMAC Generator, URL Parser.
 *   - html-entity-encoder-decoder
 *   - yaml-to-json
 *   - json-to-typescript
 *   - hmac-generator
 *   - url-parser
 */
export const developerP2Tools: ToolEntry[] = [
  {
    slug: 'html-entity-encoder-decoder',
    name: 'HTML Entity Encoder & Decoder',
    category: 'developer',
    title: buildToolTitle('HTML Entity Encoder & Decoder', 'developer'),
    description:
      'Free HTML entity encoder and decoder. Escape &, <, >, quotes and symbols to named or numeric entities, then decode text back — offline, in your browser.',
    nameHi: 'HTML एंटिटी एन्कोडर और डिकोडर',
    descriptionHi: 'मुफ़्त HTML एंटिटी एन्कोडर और डिकोडर। &, <, >, कोट्स और सिंबल को नामित या संख्यात्मक एंटिटी में बदलें, फिर टेक्स्ट वापस डिकोड करें — ब्राउज़र में, ऑफ़लाइन।',
    keywords: [
      'html entity encoder',
      'html entity decoder',
      'encode html entities',
      'decode html entities',
      'html escape',
      'html unescape',
    ],
    primaryKeyword: 'html entity encoder',
    intro:
      'This free HTML entity encoder converts reserved characters such as &, <, > and quotes into safe HTML entities, while the decoder resolves named, decimal and hexadecimal references back into readable text. Choose basic escaping for markup or extended encoding for symbols, accents and emoji. Every conversion runs inside your browser tab, so drafts and templates stay with you.',
    about: [
      'HTML reserves &, <, >, " and the apostrophe for markup, so printing them as literal text inside an element or attribute can break a page or invite cross-site scripting. Basic mode escapes exactly those five characters: & becomes &amp;, < becomes &lt;, > becomes &gt;, " becomes &quot; and the apostrophe becomes &#39;. Use it before inserting user-supplied text into a template, data attribute or meta tag.',
      'Extended mode also replaces common symbols with familiar names, so © becomes &copy;, € becomes &euro; and — becomes &mdash;, covering typographic punctuation, currencies, Greek letters, arrows and maths operators. Symbols without a widely supported name, such as the Indian rupee sign, become hexadecimal numeric references like &#x20B9;, as does any other non-ASCII character. Emoji are encoded as one code point, so 🚀 becomes &#x1F680;.',
      'Decoding works in one pass, so &amp;lt; turns into &lt; rather than being decoded twice. Named entities come from a table of more than 200 HTML4 references, decimal values such as &#8377; and hexadecimal values such as &#x1F600; are resolved with full support for code points above U+FFFF, and invalid references such as &#0;, lone surrogates or values beyond U+10FFFF stay as written. Unknown names like &bogus; are also kept and listed beneath the output.',
    ],
    features: [
      'Basic escaping for & < > " and the apostrophe, or extended encoding with named and hex numeric entities',
      'Decode named, decimal and hexadecimal references, including emoji above U+FFFF',
      'Single-pass decoding avoids double-unescaping sequences like &amp;lt;',
      'Unknown names and invalid code points are left untouched and listed in a warning panel',
      'Round-trips accents, Greek, CJK scripts and emoji through encode and decode',
      'Character and entity counts as you type; copy or download the output',
    ],
    howTo: [
      'Pick Encode or Decode at the top of the panel.',
      'Choose Basic for the five markup characters or All supported symbols for named and numeric entities.',
      'Type or paste text, or press “Load sample” for a ready-made example.',
      'Review the output and, when decoding, any sequences listed as left untouched.',
      'Copy the result or download it as a plain-text file.',
    ],
    faq: [
      {
        q: 'What does an HTML entity encoder do?',
        a: 'It replaces characters that carry special meaning in HTML, mainly the ampersand, angle brackets and quotes, with entity references such as &amp; and &lt;. The browser then displays the original character instead of treating it as markup.',
      },
      {
        q: 'When should I use Basic mode versus All supported symbols?',
        a: 'Basic mode suits text placed inside an HTML element, attribute value or meta tag. Extended mode suits content that must pass through email pipelines, legacy systems or ASCII-only channels, because accents, symbols and emoji become named or numeric references.',
      },
      {
        q: 'Which entities can the decoder recognise?',
        a: 'It resolves more than 200 named HTML4 entities, including &copy;, &euro;, &mdash;, &nbsp; and Greek letters, plus decimal references such as &#8377; and hexadecimal references such as &#x1F680;. Names are case-sensitive, so &Eacute; and &eacute; differ.',
      },
      {
        q: 'Why does the decoder leave some entities unchanged?',
        a: 'Sequences that look like entities but cannot be resolved, such as an unknown name &bogus;, zero, a lone surrogate or a code point above U+10FFFF, are kept exactly as written and listed in the warning panel so you can fix the source.',
      },
      {
        q: 'Does decoding run twice, turning &amp;lt; into a tag?',
        a: 'No. The decoder scans the input once and replaces each valid reference as it goes, so &amp;lt; becomes &lt; and &amp;#65; becomes &#65;. That avoids corrupting text that was already escaped and contains nested entities.',
      },
      {
        q: 'Is it safe to paste private text into this tool?',
        a: 'Yes. Encoding and decoding are plain string operations performed by JavaScript inside your browser tab. Nothing is sent over the network, stored on a server or logged, and the page keeps working offline after your first visit.',
      },
      {
        q: 'Can I encode emoji outside the Basic Multilingual Plane?',
        a: 'Yes. Extended encoding writes an emoji such as 🚀 as one hexadecimal reference, &#x1F680;, instead of a pair of surrogate values. Decoding is code-point aware, so the same emoji comes back as a single character.',
      },
    ],
    related: ['url-encoder-decoder', 'base64-encoder-decoder', 'json-formatter', 'markdown-previewer', 'text-reverser'],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'yaml-to-json',
    name: 'YAML to JSON Converter',
    category: 'developer',
    title: buildToolTitle('YAML to JSON Converter', 'developer'),
    description:
      'Convert YAML to JSON online with this free YAML to JSON converter. Handles anchors, aliases, merge keys and multi-line strings, and pinpoints syntax errors.',
    nameHi: 'YAML से JSON कन्वर्टर',
    descriptionHi: 'इस मुफ़्त YAML से JSON कन्वर्टर से YAML को ऑनलाइन JSON बनाएँ। एंकर, एलियस, मर्ज कीज़ और मल्टी-लाइन स्ट्रिंग संभालें और सिंटैक्स त्रुटि का सटीक स्थान पाएँ।',
    keywords: [
      'yaml to json',
      'yaml converter',
      'convert yaml to json',
      'yaml parser online',
      'yaml to json online',
    ],
    primaryKeyword: 'yaml to json',
    intro:
      'Paste a YAML document into this free YAML to JSON converter and get clean, indented JSON instantly. Anchors, aliases, merge keys, multi-line strings and nested lists are handled for you, and syntax errors point to the exact line and column. Conversion runs inside your browser, so configuration files and manifests never leave your machine.',
    about: [
      'The converter feeds your document to js-yaml, a YAML 1.2 parser, then serialises the result with the native JSON engine. The core schema keeps behaviour predictable: yes and no stay strings rather than booleans, dates stay as written, hexadecimal and octal numbers become decimals, and duplicate mapping keys raise a positioned error instead of silently overwriting each other. Anchors, aliases and the << merge key are enabled, so templates that inherit from a shared block expand as their authors intended.',
      'Not every YAML value maps directly to JSON. Non-finite numbers such as .inf and .nan become null, because JSON cannot express them. If an anchor contains an alias to itself, the circular branch is replaced with null instead of crashing the tab, while ordinary shared aliases are copied as independent values. Empty input and multi-document streams are rejected with a plain-language message.',
      'Choose two spaces, four spaces or fully minified output depending on whether the JSON is for people or for a request body. A summary strip reports key, object, array and depth counts alongside input and output sizes. Parsing and serialisation use local JavaScript only, so service definitions and CI pipelines can be converted offline.',
    ],
    features: [
      'Convert YAML 1.2 documents into pretty-printed or minified JSON',
      'Anchors, aliases and << merge keys, including merges from a list of aliases',
      'Literal | and folded > multi-line strings preserved exactly',
      'YAML errors reported with a 1-based line and column plus the offending source line',
      'Non-finite numbers and circular aliases become null instead of invalid JSON',
      'Key, object, array, depth and size statistics; copy or download as .json',
    ],
    howTo: [
      'Paste YAML into the left-hand box, or press “Load sample” for a working service configuration.',
      'Pick 2 spaces, 4 spaces or Minify for the JSON indentation.',
      'Read the JSON on the right; it updates as soon as the YAML parses.',
      'If something is wrong, fix the line named in the error message.',
      'Copy the JSON or download it as converted.json.',
    ],
    faq: [
      {
        q: 'Which YAML version does the converter support?',
        a: 'It parses YAML 1.2 with the core schema using js-yaml, the parser generation used by Kubernetes and most modern tooling. The merge key << is enabled as an extension, so YAML 1.1 templates still expand correctly.',
      },
      {
        q: 'Why do yes, no, on and off stay as strings?',
        a: 'In YAML 1.2 only true and false are booleans. Words like yes, no, on and off are plain text unless a parser opts into older YAML 1.1 rules. This converter follows the 1.2 core schema, so write true or false explicitly.',
      },
      {
        q: 'How are anchors, aliases and merge keys converted?',
        a: 'An alias such as *defaults is replaced by a copy of the anchored value, because JSON has no reference syntax. A merge key like <<: *defaults copies that mapping’s keys into the current one, and explicit keys win when names overlap.',
      },
      {
        q: 'What happens to multi-line strings, dates and special numbers?',
        a: 'Literal blocks written with | keep their line breaks, folded blocks written with > join lines with spaces, and both honour chomping indicators such as |-. Dates stay strings, while .inf and .nan become null.',
      },
      {
        q: 'Where does the converter report YAML syntax errors?',
        a: 'When the parser can locate the problem you get the line and column, a short reason such as “bad indentation of a mapping entry”, and the trimmed source line. Errors without a location show only the reason.',
      },
      {
        q: 'Does the converter handle large or deeply nested files?',
        a: 'It handles documents that fit comfortably in browser memory; there is no hard-coded size limit. Very deep nesting or many aliases can be slow or rejected by the parser, and a message will ask you to simplify the structure.',
      },
      {
        q: 'Is my configuration file uploaded anywhere?',
        a: 'No. The YAML text is parsed by JavaScript running in this tab, and the JSON is generated by your own browser. Nothing is sent to a server, saved or added to analytics, and the tool works without an internet connection.',
      },
    ],
    related: ['json-formatter', 'json-validator', 'json-to-csv', 'csv-to-json', 'json-to-typescript'],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'json-to-typescript',
    name: 'JSON to TypeScript',
    category: 'developer',
    title: buildToolTitle('JSON to TypeScript', 'developer'),
    description:
      'Generate TypeScript from JSON. This free JSON to TypeScript converter merges array shapes, adds optional keys and names nested types — all in your browser.',
    nameHi: 'JSON से TypeScript',
    descriptionHi: 'JSON से TypeScript बनाएँ। यह मुफ़्त JSON से TypeScript कन्वर्टर ऐरे शेप मर्ज करता है, वैकल्पिक कीज़ जोड़ता है और नेस्टेड टाइप नाम देता है — सब आपके ब्राउज़र में।',
    keywords: [
      'json to typescript',
      'json to ts',
      'json to typescript interface',
      'typescript type generator',
      'json to typescript online',
    ],
    primaryKeyword: 'json to typescript',
    intro:
      'Turn any JSON sample into clean TypeScript declarations with this free JSON to TypeScript converter. Nested objects get their own PascalCase names, arrays of objects are merged so missing keys become optional, and mixed values become unions. Everything is generated in your browser as you type, with no sign-up and no data leaving the page.',
    about: [
      'Paste a JSON response or configuration object and the generator infers a type tree, then prints exported interface or type declarations with two-space indentation. Objects under keys such as user or shipping-address become separate declarations named User and ShippingAddress; arrays take the singular of their key, so items produces Item. When two names clash, a numeric suffix keeps both: Item, Item2 and so on.',
      'Arrays are where most generators get vague, so this one merges shapes instead. Every object in an array contributes its keys to one type, keys absent from some items are marked optional with ?, and conflicting types for one key become a union such as number | string. Mixed primitive arrays render as (string | number)[], null joins the union last as T | null, empty arrays become unknown[], and empty objects become Record<string, never>. Roots that are not objects are exported as type aliases.',
      'You choose the root name and declaration style. The name is sanitised into a valid PascalCase identifier: spaces, hyphens and accents are folded away, digit-leading names gain a Type prefix, and an empty value falls back to Root. Keys that are not plain identifiers are quoted automatically. Parsing uses the browser’s JSON.parse, so errors surface immediately, and nothing in your payload is uploaded.',
    ],
    features: [
      'Generate exported interfaces or type aliases with two-space indentation',
      'Merge array-of-object shapes and mark keys missing from some items with ?',
      'Union mixed types including null, and render nested arrays like (string | number)[][]',
      'Separate PascalCase declarations for nested objects, with numeric suffixes on collisions',
      'Sanitised, configurable root name; non-identifier keys are quoted automatically',
      'Handles root arrays, scalars, empty arrays, empty objects and null; copy or download .ts',
    ],
    howTo: [
      'Paste JSON on the left, or press “Load sample” for a nested user-and-orders example.',
      'Type the root type name, for example ApiResponse; it becomes PascalCase automatically.',
      'Choose interface or type for object declarations.',
      'Read the TypeScript on the right; declarations update as you edit.',
      'Copy the generated code or download it as a .ts file.',
    ],
    faq: [
      {
        q: 'How are keys that appear in only some array items handled?',
        a: 'All objects inside an array are merged into one type. A key missing from at least one item becomes optional and gets a question mark, so the generated type describes every item without pretending each one always carries that field.',
      },
      {
        q: 'What does the generator do with mixed-type arrays?',
        a: 'Different primitive types become a union in first-seen order, wrapped in parentheses before the array brackets, for example (string | number)[]. If null appears, it is appended last as T | null. Empty arrays carry no element information, so they become unknown[].',
      },
      {
        q: 'How are nested objects and their names chosen?',
        a: 'Each object shape with at least one property becomes its own declaration. The name comes from the property key in PascalCase, with the plural ending removed for array elements, so users becomes User. Name clashes get a numeric suffix: Item2, Item3.',
      },
      {
        q: 'Why are some property keys wrapped in double quotes?',
        a: 'TypeScript only allows bare property names that are valid identifiers. Keys containing spaces, hyphens, leading digits or punctuation are quoted so the code compiles. Reserved words such as class and default are valid property names in TypeScript, so they stay unquoted.',
      },
      {
        q: 'Can I use type aliases instead of interfaces?',
        a: 'Yes. The declaration style toggle switches every object declaration between export interface and export type. Roots that are not objects, such as arrays, primitives, null or an empty object, always use export type because interfaces cannot describe them.',
      },
      {
        q: 'Does the generated code work for deeply nested JSON?',
        a: 'It works for any well-formed JSON the browser can parse, with one declaration per distinct object shape. Extremely deep nesting can exhaust the call stack, in which case the tool shows an error instead of crashing. Review generated types before committing them.',
      },
      {
        q: 'Is my JSON sent to a server when generating types?',
        a: 'Never. JSON.parse and the type generator run as local JavaScript inside your browser, and the output stays on your device unless you copy or download it. You can safely paste internal schemas, API responses and sample tokens.',
      },
    ],
    related: ['json-formatter', 'json-validator', 'yaml-to-json', 'json-to-csv', 'csv-to-json'],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'hmac-generator',
    name: 'HMAC Generator',
    category: 'developer',
    title: buildToolTitle('HMAC Generator', 'developer'),
    description:
      'Free HMAC generator for SHA-256, SHA-384, SHA-512 and SHA-1. Compute hex or Base64 message authentication codes in your browser — keys never leave your device.',
    nameHi: 'HMAC जनरेटर',
    descriptionHi: 'SHA-256, SHA-384, SHA-512 और SHA-1 के लिए मुफ़्त HMAC जनरेटर। ब्राउज़र में हेक्स या Base64 मैसेज ऑथेंटिकेशन कोड बनाएँ — कुंजियाँ आपके डिवाइस से बाहर नहीं जातीं।',
    keywords: ['hmac generator', 'hmac sha256', 'hmac calculator', 'generate hmac', 'hmac sha512', 'online hmac'],
    primaryKeyword: 'hmac generator',
    intro:
      'This free HMAC generator signs a message with a shared secret key using SHA-256, SHA-384, SHA-512 or SHA-1, and prints the message authentication code as hex or Base64. The signature is computed by your browser’s Web Crypto engine as you type, so neither the key nor the message is transmitted. Use it to verify webhook signatures or test API request signing.',
    about: [
      'HMAC combines a secret key with a message and a cryptographic hash to prove integrity and authenticity. The message and key are encoded as UTF-8, imported as an HMAC key, and signed through the Web Crypto API with the algorithm you pick. Because the same bytes are signed everywhere, the output matches Node’s createHmac, OpenSSL, Python’s hmac module and most server frameworks, which makes the tool handy for reproducing a signature your backend calculated.',
      'Choose SHA-256 as the default for new integrations. SHA-384 and SHA-512 produce longer digests and are often faster on 64-bit hardware, while SHA-1 sits in a clearly labelled legacy section for older OAuth 1.0, TOTP or bank feeds. An empty message is valid and yields the MAC of zero bytes, and a key made of spaces counts as a real key. A completely empty key is rejected, because Web Crypto refuses zero-length HMAC keys.',
      'Results refresh after a short pause in typing, and stale computations are discarded so the digest on screen always belongs to the current message, key, algorithm and encoding. The panel reports digest, message and key sizes and warns whenever SHA-1 is selected. Signing happens only inside this tab: nothing is uploaded or logged, though as a general rule you should avoid pasting production secrets into any website you do not trust.',
    ],
    features: [
      'Generate HMAC signatures with SHA-256, SHA-384, SHA-512 or legacy SHA-1',
      'Output lowercase hex or standard padded Base64',
      'Debounced live results with a stale-result guard so every digest matches the visible inputs',
      'Masked secret key with a show/hide toggle; empty keys are rejected with a clear message',
      'Legacy warning badge and explanation whenever SHA-1 is selected',
      'UTF-8 handling for accents, CJK text, emoji and multi-line messages, with digest and size summaries',
    ],
    howTo: [
      'Enter or paste the message to authenticate; it can be empty.',
      'Type the shared secret key, using Show to check what you entered.',
      'Pick an algorithm — SHA-256 is the sensible default — and choose Hex or Base64.',
      'Read the HMAC below, or press “Load sample” to try a demo key and message.',
      'Copy the HMAC into your test, script or API client.',
    ],
    faq: [
      {
        q: 'What is an HMAC and what is it used for?',
        a: 'A hash-based message authentication code is a signature made from a message and a shared secret key. It confirms that a payload, such as a webhook body or signed API request, came from someone who knows the key and was not altered.',
      },
      {
        q: 'Which hash algorithm should I choose?',
        a: 'SHA-256 is the recommended default for new systems and is accepted by most APIs. Choose SHA-384 or SHA-512 when a protocol specifies a larger digest, and select SHA-1 only for existing services, because SHA-1 is broken for collision resistance.',
      },
      {
        q: 'Why does the tool reject an empty secret key?',
        a: 'Web Crypto will not import a zero-length key for HMAC, and an empty key offers no security anyway. Enter at least one character; whitespace counts, so a key containing only spaces is accepted and signed like any other key.',
      },
      {
        q: 'Is an empty message allowed?',
        a: 'Yes. Signing an empty string is well defined and returns the HMAC of zero bytes, which helps when reproducing a server that signs an empty payload. The message size card then shows 0 bytes.',
      },
      {
        q: 'Do the generated HMACs match Node, OpenSSL or Python?',
        a: 'They should match byte for byte, provided both sides sign the same message bytes, key bytes and algorithm. This tool encodes text as UTF-8, which is what Node’s createHmac, OpenSSL and Python’s hmac module do by default.',
      },
      {
        q: 'Does the hex output use uppercase or lowercase letters?',
        a: 'Hex output is always lowercase, two characters per byte, with no prefix or separators. Convert the string yourself if a service expects uppercase hex. Base64 output uses the standard alphabet with padding.',
      },
      {
        q: 'Is it safe to enter a real secret key here?',
        a: 'The key is processed only by JavaScript in this tab and is never sent, stored or logged. Still, treat any website with healthy suspicion: use this tool offline if you prefer, and try throwaway keys first.',
      },
    ],
    related: ['hash-generator', 'base64-encoder-decoder', 'url-encoder-decoder', 'jwt-decoder', 'uuid-generator'],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'url-parser',
    name: 'URL Parser',
    category: 'developer',
    title: buildToolTitle('URL Parser', 'developer'),
    description:
      'Parse any URL into protocol, host, port, path, query parameters and fragment. This free URL parser decodes values and keeps duplicate keys — all in the browser.',
    nameHi: 'URL पार्सर',
    descriptionHi: 'किसी भी URL को प्रोटोकॉल, होस्ट, पोर्ट, पाथ, क्वेरी पैरामीटर और फ़्रैगमेंट में बाँटें। यह मुफ़्त URL पार्सर मान डिकोड करता है और डुप्लिकेट कीज़ रखता है — ब्राउज़र में ही।',
    keywords: ['url parser', 'parse url online', 'url query string parser', 'url components', 'url decoder'],
    primaryKeyword: 'url parser',
    intro:
      'Break any web address into its parts with this free URL parser: protocol, username, password, hostname, port, origin, path segments, query string and fragment. Query parameters are decoded into a table that keeps duplicate keys in order and marks the occurrence of each one. Parsing uses the URL engine built into your browser, so nothing you paste is sent anywhere.',
    about: [
      'The parser hands your input to the standard URL constructor, the same rules browsers apply when following a link. It reports the protocol, decoded credentials, hostname, explicit port, origin, pathname, query string and hash, then splits the path into percent-decoded segments. Query parameters are read through URLSearchParams, so plus signs become spaces, percent-escapes are resolved, repeated keys such as tag=js&tag=css keep their order, and valueless flags appear with an empty value.',
      'Real-world input is often incomplete, so addresses without a recognisable scheme are retried with https:// prepended and flagged with a note showing exactly what was parsed. That means example.com/blog, localhost:3000/api and user:pass@example.com:8080/path all work, while mailto:, tel: or postgres:// URLs stay as written. Default ports are normalised by the URL standard: http://example.com:80 and https://example.com:443 show an empty port, and the port card names the default that applies.',
      'Credentials are masked by default because URLs containing passwords are easy to expose in screenshots or screen shares; press Show to reveal the decoded value. Origin, pathname and the raw query string appear as the URL parser normalises them, while segment and parameter values are displayed decoded for readability. Invalid addresses such as text with spaces or a missing host produce a clear error, and all processing happens locally in the tab.',
    ],
    features: [
      'Parses protocol, username, password, hostname, port, origin, pathname, query string and hash',
      'Decoded query-parameter table with duplicate-key occurrence badges and counts',
      'Path segments split and percent-decoded for easy reading',
      'Retries scheme-less addresses with https:// and explains what was assumed',
      'Password masked by default with a show/hide toggle',
      'Explains default and custom ports; clear errors for invalid URLs; works offline',
    ],
    howTo: [
      'Paste a URL into the input field, or press “Load sample” for one with credentials, a port, duplicate tags and a fragment.',
      'Read the summary cards for parameter, path segment and host counts.',
      'Inspect each component in the URL components grid; use Show to reveal a masked password.',
      'Review decoded path segments and the parameter table, where repeated keys show their occurrence.',
      'Edit the URL to test another address; results update instantly.',
    ],
    faq: [
      {
        q: 'What does a URL parser do?',
        a: 'It takes a web address and breaks it into its standard parts: scheme, optional username and password, host, port, path, query string and fragment. Developers use the breakdown to debug links, check tracking parameters, validate redirect targets or build request URLs correctly.',
      },
      {
        q: 'How are duplicate query parameters handled?',
        a: 'Every occurrence is kept as its own row in source order, so tag=js&tag=css produces two entries keyed tag. The occurrence column marks duplicates such as #1 of 2 and #2 of 2, while unique keys show 1 of 1.',
      },
      {
        q: 'How are encoded characters in the path and query decoded?',
        a: 'Parameter keys and values follow URLSearchParams rules: %20 and plus signs become spaces, and escapes such as %E2%82%B9 become the character they represent. The pathname stays encoded, while path segments are listed decoded.',
      },
      {
        q: 'What happens when my URL has no scheme?',
        a: 'If the input has no recognisable scheme, the parser prepends https:// and shows a note with the resulting address. Explicit schemes such as mailto:, tel: or postgres:// stay untouched, and localhost:3000 is treated as host and port.',
      },
      {
        q: 'Why is the port sometimes blank for http://example.com:80?',
        a: 'The URL standard removes default ports, so :80 for http and :443 for https disappear from the parsed port and origin. The port card still names the default that applies to the scheme, and non-default ports such as 8080 are shown as written.',
      },
      {
        q: 'Why is my password hidden?',
        a: 'Credentials in URLs are frequently leaked through screenshots, shared links and logs. The password stays masked behind dots until you press Show, and the hidden value is never copied, logged or transmitted anywhere by this tool.',
      },
      {
        q: 'Which URLs are rejected as invalid?',
        a: 'Addresses the browser’s URL parser cannot resolve, such as text containing spaces, a missing host, or an incomplete scheme like http://, return a readable error instead of partial results. Percent-encoded input that is malformed is kept as-is rather than throwing.',
      },
    ],
    related: ['url-encoder-decoder', 'jwt-decoder', 'html-entity-encoder-decoder', 'base64-encoder-decoder', 'http-status-codes'],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
