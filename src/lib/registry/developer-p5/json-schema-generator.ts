import { buildToolTitle } from '../../seo';
import type { ToolEntry } from '../../types';

export const tool: ToolEntry = {
  slug: 'json-schema-generator',
  name: 'JSON Schema Generator',
  category: 'developer',
  title: buildToolTitle('JSON Schema Generator', 'developer'),
  description:
    'Generate a JSON Schema from sample JSON in your browser. This free JSON schema generator infers types, string formats and required keys offline.',
  nameHi: 'JSON स्कीमा जेनरेटर',
  descriptionHi:
    'मुफ़्त JSON स्कीमा जेनरेटर से सैंपल JSON में से JSON Schema बनाएँ। ऑब्जेक्ट, ऐरे, स्ट्रिंग फ़ॉर्मेट और ज़रूरी प्रॉपर्टी अपने-आप पहचानें — सारी प्रोसेस ब्राउज़र में, ऑफ़लाइन।',
  keywords: [
    'json schema generator',
    'generate json schema',
    'json to json schema',
    'json schema creator',
    'infer json schema',
    'json schema online',
  ],
  primaryKeyword: 'json schema generator',
  intro:
    'Turn a sample JSON payload into a valid JSON Schema with this free JSON schema generator. It reads nested objects, arrays, primitives and null values in your browser, detects common string formats, and prints a pretty schema you can copy or download as schema.json. Nothing you paste is uploaded.',
  about: [
    'The generator parses your sample with the browser’s native JSON parser, then walks the value tree to infer a schema for every node. Strings become type string, whole numbers become integer, decimals become number, and booleans and null map to their matching JSON Schema types. Object keys are listed under properties in source order. With All properties required switched on, those keys also appear in required; switch it off to omit required arrays. The additionalProperties: false checkbox closes every object against unknown keys.',
    'Arrays are merged instead of guessed from the first element. Homogeneous items collapse to one schema, and mixed primitives produce a sorted list of unique types such as ["integer","string"], with integer folded into number when both appear. Objects inside an array contribute all their properties, while required lists only keys present in every element, keeping optional fields honest. When an array mixes objects with primitives or nested arrays, the generator emits an anyOf union so each shape keeps its constraints.',
    'Format checks are deliberately cautious. A string is tagged email only with a local part, an @ sign and a dotted domain; dates must be real calendar days; date-time and time values need an explicit UTC or numeric offset; URIs need a scheme and :// authority; UUIDs need a valid version and variant nibble; and IPv4 addresses are checked octet by octet. Switch Detect string formats off to skip these checks. Pick 2020-12 or Draft 7 for the $schema header.',
  ],
  features: [
    'Infer JSON Schema types from objects, arrays, strings, numbers, booleans and null in one pass',
    'Merge array elements, union heterogeneous primitives into sorted unique types, and use anyOf for mixed shapes',
    'All properties required is on by default, with an optional additionalProperties: false on every object',
    'Detect email, date-time, date, time, uri, uuid and ipv4 formats, or switch format detection off',
    'Choose JSON Schema 2020-12 or Draft 7 for the root $schema keyword',
    'Pretty-printed two-space output with copy and schema.json download, plus property, depth, required and format stats',
  ],
  howTo: [
    'Paste a JSON sample into the left-hand editor, or press “Load sample” to start from a realistic user and order payload.',
    'Pick the schema draft — JSON Schema 2020-12 is the current default and Draft 7 suits older validators.',
    'Toggle All properties required, additionalProperties: false and Detect string formats to match how strict your schema should be.',
    'Read the generated schema on the right, which updates as you edit; fix any JSON error called out with its line and column.',
    'Copy the schema to your clipboard or download it as schema.json.',
  ],
  faq: [
    {
      q: 'What does a JSON schema generator do?',
      a: 'It reads a representative JSON document and writes a JSON Schema that describes the same shapes: object properties, which keys are required, array item types and primitive value types. Use that schema to validate payloads in tests, APIs or editors.',
    },
    {
      q: 'How are arrays with different item types handled?',
      a: 'Different primitive kinds become one type array with unique entries sorted alphabetically, such as ["boolean","integer","string"]. Objects are merged so every key is described and required keeps only common keys; mixing categories produces an anyOf list.',
    },
    {
      q: 'Which string formats can be detected?',
      a: 'Seven formats: email, date-time, date, time, uri, uuid and ipv4. The checks are conservative, so an invalid date like 2026-02-30, an IPv4 octet above 255 or a date-time without a timezone offset stays a plain string.',
    },
    {
      q: 'What is the difference between JSON Schema 2020-12 and Draft 7?',
      a: 'Both drafts use the same keywords here, but the $schema value at the top differs. Use 2020-12 for current validators and Draft 7 for older libraries. You can switch drafts at any time.',
    },
    {
      q: 'What does the additionalProperties: false option change?',
      a: 'It adds "additionalProperties": false to every object schema the generator emits, including objects merged from array elements. A validator then rejects keys missing from the sample, which suits strict contracts but can be tight for evolving APIs.',
    },
    {
      q: 'How does required work for objects inside arrays?',
      a: 'A key is listed as required only when every object in that array contains it. With All properties required switched off, the generator omits required arrays completely so validators treat every property as optional.',
    },
    {
      q: 'Is my JSON uploaded when I generate a schema?',
      a: 'No. Parsing, inference and formatting run as JavaScript inside your browser tab, and the page works offline once loaded. Your payload stays on your device unless you copy the output or download schema.json.',
    },
  ],
  related: ['json-formatter', 'json-validator', 'json-to-typescript', 'json-to-yaml', 'json-diff', 'jsonpath-tester'],
  phase: 5,
  offlineCapable: true,
  lastUpdated: '2026-12-29',
};
