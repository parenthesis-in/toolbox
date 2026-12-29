import { buildToolTitle } from '../../seo';
import type { ToolEntry } from '../../types';

export const tool: ToolEntry = {
  slug: 'jsonpath-tester',
  name: 'JSONPath Tester',
  category: 'developer',
  title: buildToolTitle('JSONPath Tester', 'developer'),
  description:
    'Test JSONPath expressions on any JSON in your browser. This free JSONPath Tester handles filters, slices, wildcards and recursive descent safely offline.',
  nameHi: 'JSONPath टेस्टर',
  descriptionHi:
    'मुफ़्त JSONPath टेस्टर से किसी भी JSON डॉक्यूमेंट पर JSONPath क्वेरी चलाएँ। फ़िल्टर, स्लाइस, वाइल्डकार्ड और रिकर्सिव डिसेंट को बिना eval के, ब्राउज़र में ऑफ़लाइन टेस्ट करें।',
  keywords: [
    'jsonpath tester',
    'jsonpath online',
    'json path evaluator',
    'test jsonpath',
    'jsonpath query',
    'jsonpath filter',
  ],
  primaryKeyword: 'jsonpath tester',
  intro:
    'Paste a JSON document, type a JSONPath expression and see every matching value with its exact path. This free JSONPath Tester runs entirely in your browser using a small hand-written parser and evaluator, so there is no eval, no script execution and no upload. A bookstore sample and ready-made query chips help you start experimenting immediately.',
  about: [
    'The evaluator is written from scratch in TypeScript: a recursive-descent parser turns your expression into a small syntax tree, and a tree walker applies each segment to the document. Nothing is passed to eval, new Function or a third-party library, so it behaves predictably under a strict Content Security Policy and works offline once loaded. Syntax errors include a plain-language reason and the character index where parsing stopped, so a missing bracket or quote is quick to find.',
    'Supported selectors include the root $, dot and bracket child access, quoted keys with escapes, array indexes and negative indexes, wildcards .*, [*], slices [start:end:step], unions like [0,2] and [\'a\',\'b\'], and recursive descent with ..name, ..* or $..[0]. Filters accept comparisons (==, !=, <, <=, >, >=), existence checks like @.isbn and !@.isbn, unary !, &&, || and parentheses. Comparisons apply only to primitive values of the same type; objects, arrays and mismatched types evaluate to false. Script expressions, custom functions such as length(), regular-expression operators and parent or ancestor selectors are not supported.',
    'Every match is shown with a readable canonical path such as $.store.book[0].author; keys that are not plain identifiers are bracket-quoted automatically, so unusual keys stay unambiguous. Results keep document order, including recursive descent, and can be copied as a JSON array of values or as a list of paths. Use it to debug API payloads, check which records match a filter, explore config files or verify an expression before shipping it in code, tests or automation.',
  ],
  features: [
    'Hand-written, CSP-safe JSONPath evaluator with no eval or new Function',
    'Dot and bracket child access, quoted keys, array indexes and negative indexes',
    'Wildcards, slices with negative bounds and step, unions and recursive descent',
    'Filters with comparisons, existence, !, &&, || and parentheses',
    'Readable canonical paths such as $.store.book[0].author with automatic bracket quoting',
    'Pretty-printed values, copy values as a JSON array or copy paths',
    'Bookstore sample, example chips and positioned syntax errors',
  ],
  howTo: [
    'Paste JSON into the document box, or press “Load sample” to try the bookstore example.',
    'Type a JSONPath expression, such as $.store.book[*].author, or click an example chip.',
    'Read the match count and inspect each result’s canonical path and pretty-printed value.',
    'If the expression is invalid, fix the syntax using the character index in the error note.',
    'Copy values as a JSON array or copy paths for use in code or tests.',
  ],
  faq: [
    {
      q: 'What is a JSONPath tester?',
      a: 'A JSONPath tester evaluates a JSONPath expression against a JSON document and lists every matching node with its path. It helps you prototype queries, inspect API responses and confirm that filters select the records you expect.',
    },
    {
      q: 'Does this JSONPath tester use eval or upload data?',
      a: 'No. The parser and evaluator are hand-written TypeScript running in your browser tab. It never calls eval or new Function, loads a query library or uploads JSON, so it works offline under a strict Content Security Policy.',
    },
    {
      q: 'Which JSONPath features are supported?',
      a: 'The tool supports $, dot and bracket access, quoted keys, array indexes (including negative), wildcards, slices, unions, recursive descent with ..name, ..* and $..[0], and filters with comparisons, existence checks, !, &&, || and parentheses.',
    },
    {
      q: 'Which JSONPath features are not supported?',
      a: 'Script expressions that run JavaScript, custom filter functions such as length() or match(), regular-expression operators and parent or ancestor selectors are not supported. Keeping to a documented subset keeps the evaluator predictable and safe without eval.',
    },
    {
      q: 'How do filters compare values of different types?',
      a: 'Comparisons work only when both sides are primitives of the same type: numbers, strings, booleans or null. Objects, arrays, missing properties and mismatched types always evaluate to false, including for != and ordering operators.',
    },
    {
      q: 'What is the difference between @.isbn and @.isbn == null?',
      a: 'A bare @.isbn is an existence check: it is true whenever the property is present, even if its value is null, false, zero or an empty string. By contrast, @.isbn == null is true only when the property exists and is null.',
    },
    {
      q: 'In what order are matches returned?',
      a: 'Matches return in document order using a pre-order traversal of objects and arrays. Recursive descent visits a node before its children, and unions keep the order you list, with duplicate paths removed.',
    },
    {
      q: 'Can I use negative indexes and slices?',
      a: 'Yes. Indexes such as $..book[-1] count from the end of an array, and slices like [1:4], [-2:] or [::-1] use Python-style bounds with an optional step. A step of zero is rejected as a syntax error.',
    },
  ],
  related: ['json-formatter', 'json-validator', 'json-viewer', 'json-schema-generator', 'json-diff'],
  phase: 5,
  offlineCapable: true,
  lastUpdated: '2026-12-29',
};
