import { buildToolTitle } from '../../seo';
import type { ToolEntry } from '../../types';

export const tool: ToolEntry = {
  slug: 'json-to-yaml',
  name: 'JSON to YAML Converter',
  category: 'developer',
  title: buildToolTitle('JSON to YAML Converter', 'developer'),
  description:
    'Convert JSON to YAML online with this free JSON to YAML converter. Choose 2 or 4 spaces, sort keys, quote strings and catch JSON errors by line and column.',
  nameHi: 'JSON से YAML कन्वर्टर',
  descriptionHi:
    'मुफ़्त JSON से YAML कन्वर्टर। JSON को ऑनलाइन YAML में बदलें, 2 या 4 स्पेस इंडेंटेशन, की-सॉर्ट और कोट विकल्प चुनें, और JSON त्रुटि की लाइन-कॉलम देखें — सब आपके ब्राउज़र में।',
  keywords: [
    'json to yaml',
    'json to yaml converter',
    'convert json to yaml',
    'json to yaml online',
    'json to yml',
    'json yaml converter',
  ],
  primaryKeyword: 'json to yaml',
  intro:
    'Turn a JSON document into readable YAML with this free JSON to YAML converter. Paste an object, array or plain value and the YAML appears as you type, with optional key sorting, two- or four-space indentation and a choice to quote every string. The conversion runs entirely in your browser, so configuration files and API samples stay on your device.',
  about: [
    'Conversion follows two simple stages. The browser’s JSON.parse validates the text first, so trailing commas, missing quotes and unclosed brackets are caught before any YAML is written. The parsed tree is then handed to js-yaml’s dump routine with a line width of 80 characters and no anchors, because JSON cannot contain shared or circular references. Numbers, booleans and null keep their JSON meanings, while strings are quoted with double quotes whenever YAML would otherwise read them as another type.',
    'Real JSON often carries awkward strings, and the output handles them deliberately. Plain words stay unquoted for readability, but values such as “true”, “null”, “0123” or “key: value” receive double quotes so they reload as text. Multi-line strings become literal block scalars with preserved line breaks unless “Quote all strings” is switched on, in which case every string value is wrapped in double quotes with escaped newlines. Mapping keys are quoted or written in explicit key syntax only when needed.',
    'Three controls shape the YAML for your target parser or house style. Indentation switches each nesting level between two and four spaces. Sort keys A–Z reorders mappings recursively while arrays keep their original sequence; keys compare as text, so “10” appears before “2”. Quote all strings forces double quotes around every string value. A summary strip reports JSON bytes in, YAML bytes out, line count, top-level type, key count and depth, and the result can be copied or downloaded as data.yaml.',
  ],
  features: [
    'Convert JSON objects, arrays, strings, numbers, booleans and null into clean YAML',
    'Switch indentation between two and four spaces per nesting level',
    'Sort mapping keys A–Z recursively while keeping arrays in their original order',
    'Optionally wrap every string value in double quotes',
    'Multi-line strings become literal blocks, or escaped quoted lines when quoting all strings',
    'JSON syntax errors with line, column and source snippet; copy or download data.yaml',
  ],
  howTo: [
    'Paste JSON on the left, or press “Load sample” for a nested service configuration.',
    'Choose 2 spaces or 4 spaces for YAML indentation.',
    'Tick “Sort keys A–Z” or “Quote all strings” when your consumer expects them.',
    'Read the YAML on the right; if the JSON is invalid, fix the line and column in the error note.',
    'Copy the YAML to the clipboard or download it as data.yaml.',
  ],
  faq: [
    {
      q: 'What does this JSON to YAML converter do?',
      a: 'It checks that your text is valid JSON, then serialises the parsed value as YAML. Objects, arrays, strings, numbers, booleans and null at any depth are supported, and the output refreshes whenever you edit the input or change an option.',
    },
    {
      q: 'Why are some strings wrapped in double quotes in the YAML?',
      a: 'Bare words such as true, null or 0123 can be read by YAML parsers as booleans, null or numbers. To keep your data typed as strings, the converter adds double quotes around values and keys that would otherwise be misread.',
    },
    {
      q: 'How does Sort keys A–Z order nested objects?',
      a: 'Mappings are sorted recursively by key name while arrays keep their order. Comparison is plain text rather than locale-aware, so digit-leading keys sort before letters and “10” comes before “2”.',
    },
    {
      q: 'What changes when Quote all strings is enabled?',
      a: 'All string values get double quotes, including ordinary words and multi-line text. Multi-line values are written on one line with escaped newlines instead of literal blocks, while keys are quoted only when YAML syntax requires it.',
    },
    {
      q: 'Can I use four-space indentation or change how lists are indented?',
      a: 'Yes. Indentation switches each nesting level between two spaces (the default) and four spaces, and nested lists are indented beneath their parent key. Lines wrap at 80 characters, so long plain strings may become folded scalars.',
    },
    {
      q: 'Which JSON values work at the root of the document?',
      a: 'Any valid JSON value works at the top level: an object, array, string, number, true, false or null. The number 42 stays 42, a list becomes dash-prefixed lines, and a string that looks like a boolean is quoted.',
    },
    {
      q: 'Is my JSON uploaded to a server when it is converted?',
      a: 'No. Parsing and YAML serialisation both run as JavaScript in this browser tab, so nothing is transmitted, stored or logged. You can paste internal configuration or API responses, and the tool keeps working offline after your first visit.',
    },
  ],
  related: ['yaml-to-json', 'json-formatter', 'json-validator', 'json-to-csv', 'json-to-typescript'],
  phase: 5,
  offlineCapable: true,
  lastUpdated: '2026-12-29',
};
