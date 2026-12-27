import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * File viewers and converters (Phase 3, 4 tools, category files): JSON Viewer, XML Viewer, CSV Viewer, Markdown to HTML Converter.
 *   - json-viewer
 *   - xml-viewer
 *   - csv-viewer
 *   - markdown-to-html
 */
export const fileViewerTools: ToolEntry[] = [
  {
    slug: 'json-viewer',
    name: 'JSON Viewer',
    category: 'files',
    title: buildToolTitle('JSON Viewer', 'files'),
    description:
      'Inspect API responses and configs with a free online JSON viewer. Collapsible tree, key filter, stat cards and line-accurate error messages in your browser.',
    nameHi: 'JSON व्यूअर',
    descriptionHi: 'मुफ़्त ऑनलाइन JSON व्यूअर से API रिस्पॉन्स और कॉन्फ़िग जाँचें। कोलैप्सिबल ट्री, की फ़िल्टर, स्टैट कार्ड और लाइन-सटीक एरर संदेश आपके ब्राउज़र में।',
    keywords: [
      'json viewer',
      'json tree viewer',
      'view json online',
      'collapsible json viewer',
      'json explorer',
      'json formatter viewer',
    ],
    primaryKeyword: 'json viewer',
    intro:
      'Paste any JSON document into this free JSON viewer and explore it as a collapsible tree instead of a wall of braces. Objects and arrays open branch by branch, keys can be filtered and highlighted, and primitive values are colour-coded by type. Everything is parsed inside your browser tab, so private payloads never leave your device.',
    about: [
      'The viewer reads your text with the browser’s native JSON.parse and walks the resulting value to build a React tree of keys, array indexes and primitives. Strings, numbers, booleans and null each receive their own colour, while every object and array shows a child count such as “{…} 5 keys” or “[…] 12 items”. The filter box matches key names case-insensitively, opens only the branches that lead to a hit and highlights the matching letters on the way down. Expand all and Collapse all give you a quick overview without clicking through dozens of nodes.',
      'If the document is not valid JSON, the same recursive-descent scanner used by the JSON Formatter pinpoints the first syntax error and reports its line, column and source line, including common mistakes like trailing commas, single quotes and comments. Number values are shown as JavaScript doubles, so integers larger than 2^53 appear in the rounded form JSON.parse produces; keep big IDs as strings if their exact digits matter. Expand all is disabled above 3,000 nodes, and very deep structures stay responsive because collapsed branches are not rendered until you open them.',
      'Because the tree is drawn from plain React elements rather than injected HTML, keys and values can never be interpreted as markup — a string containing a <script> tag is displayed literally. Developers use the viewer to check nested API responses, inspect configuration exports, confirm the shape of webhook payloads or find a field in a large fixture before formatting it. Once the page is loaded or installed as an app, the whole viewer keeps working offline; nothing you paste is logged, stored or uploaded.',
    ],
    features: [
      'Collapsible tree with per-branch expand and collapse controls',
      'Filter box that auto-expands matching branches and highlights key names',
      'Colour-coded strings, numbers, booleans and null values',
      'Child counts for every object and array, plus Expand all and Collapse all',
      'Stat cards for keys, objects, arrays, maximum depth and input size',
      'Line and column error messages for invalid JSON',
      'One-click copy of the pretty-printed JSON',
    ],
    howTo: [
      'Paste JSON into the input box or press Load sample to try a nested example.',
      'Open and close branches with the arrow buttons, or use Expand all and Collapse all.',
      'Type part of a key into the filter box to jump straight to matching branches.',
      'Fix any syntax error shown below the input, using the reported line and column.',
      'Copy the pretty-printed JSON with one click, or check the stat cards for a quick summary.',
    ],
    faq: [
      {
        q: 'What is a JSON viewer?',
        a: 'A JSON viewer turns raw JSON text into a readable, navigable tree. Instead of scrolling through nested braces, you open and close branches, see counts for each object or array and spot values by colour.',
      },
      {
        q: 'Is this JSON viewer free and private?',
        a: 'Yes. The tool is free to use and parses everything locally with your browser’s built-in JSON engine. Your text is never sent to a server, stored in a database or written to a log.',
      },
      {
        q: 'Does the viewer show arrays and nested objects?',
        a: 'Both are shown as expandable branches. Arrays list each item under its numeric index, objects list key and value pairs, and every container displays how many children it holds, including empty ones.',
      },
      {
        q: 'How does the key filter work?',
        a: 'Type any part of a key name into the filter box. Matching is case-insensitive, unrelated branches disappear, every branch leading to a match opens automatically and matching letters are highlighted in amber.',
      },
      {
        q: 'Why does a large number look rounded?',
        a: 'JSON numbers become JavaScript doubles when parsed, and doubles hold about 15 to 17 significant digits. Integers beyond 2^53 therefore lose precision, so store very long IDs as strings if exact digits matter.',
      },
      {
        q: 'Can I open really large JSON files?',
        a: 'Moderately large files open without trouble because collapsed branches are skipped during rendering. Expand all is switched off beyond 3,000 nodes to protect responsiveness, but you can still open branches individually or filter by key.',
      },
      {
        q: 'Does the JSON viewer work offline?',
        a: 'Yes. The page has no server dependency and caches itself after the first visit or install. That makes it handy for inspecting payloads on a plane, in a lab or behind a strict corporate firewall.',
      },
    ],
    related: ['json-formatter', 'json-validator', 'json-to-typescript', 'yaml-to-json', 'xml-viewer'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'xml-viewer',
    name: 'XML Viewer',
    category: 'files',
    title: buildToolTitle('XML Viewer', 'files'),
    description:
      'Read XML feeds, sitemaps and config files with a free online XML viewer. Collapsible element tree, attribute chips, stats and line-accurate validation errors.',
    nameHi: 'XML व्यूअर',
    descriptionHi: 'XML फ़ीड, साइटमैप और कॉन्फ़िग फ़ाइलें पढ़ें। कोलैप्सिबल एलिमेंट ट्री, एट्रिब्यूट चिप्स, आँकड़े और लाइन-सटीक वैलिडेशन एरर देखें।',
    keywords: [
      'xml viewer',
      'xml tree viewer',
      'view xml online',
      'xml validator viewer',
      'xml explorer',
      'pretty xml tree',
    ],
    primaryKeyword: 'xml viewer',
    intro:
      'Turn raw XML into a readable hierarchy with this free XML viewer. Open and close elements, spot attributes at a glance and check that every tag is properly closed before you ship a feed or config file. Validation and parsing run entirely inside your browser tab, so confidential sitemaps and SOAP responses never travel to a server.',
    about: [
      'When you paste markup, the tool first asks fast-xml-parser’s validator whether the document is well formed. If a tag is unclosed, an attribute lacks quotes or a stray ampersand appears, the exact line and column are reported right away. Valid documents are then parsed in preserve-order mode, which keeps elements, mixed text and processing instructions in the order you wrote them while leaving every attribute value and text node as a plain string. Numbers such as 007 or dates such as 2026-12-27 are never coerced into other types.',
      'The ordered tree is converted into a compact view model: indentation whitespace is discarded, comments are omitted, CDATA sections are displayed as ordinary text and attributes appear as amber chips beside their element. Elements that contain only text render inline, so <title>Hello</title> stays on one line, while deeper branches expand and collapse. Stat cards count elements, attributes, non-empty text nodes, maximum nesting depth and input size; Expand all is disabled beyond 3,000 elements so a huge export cannot freeze the tab.',
      'Because the tree is rendered as React text nodes instead of injected markup, nothing inside your XML — including <script> tags or event-handler attributes — is ever executed or interpreted as HTML. That makes the viewer safe for untrusted feeds, third-party API captures and bug reports from customers. Use it to inspect RSS feeds, sitemaps, Maven or Android manifests, SOAP envelopes and application configs. All parsing happens locally, the page keeps working offline after the first load, and your documents are never uploaded or logged.',
    ],
    features: [
      'Well-formedness validation with the exact error line and column',
      'Collapsible element tree that keeps mixed content in document order',
      'Attributes shown as chips beside each element, including the XML declaration',
      'Inline text preview for leaf elements and self-closing tags for empty ones',
      'Stat cards for elements, attributes, text nodes, nesting depth and size',
      'Expand all and Collapse all controls for quick navigation',
      'CDATA shown as plain text; indentation whitespace and comments hidden',
    ],
    howTo: [
      'Paste XML into the input box or click Load sample to explore a small catalogue.',
      'Open and close elements with the arrow buttons, or use Expand all and Collapse all.',
      'Check the stat cards to see how many elements, attributes and text nodes were found.',
      'If validation fails, read the line and column in the error note and correct the markup.',
      'Paste the corrected XML again; the tree refreshes automatically.',
    ],
    faq: [
      {
        q: 'What does an XML viewer do?',
        a: 'An XML viewer parses markup and presents it as a structured tree. You can expand elements, read attributes next to their tags and confirm the document is well formed without scanning raw angle brackets by eye.',
      },
      {
        q: 'Is my XML uploaded anywhere?',
        a: 'No. Validation and parsing happen in your browser using fast-xml-parser, which is downloaded once and then served from the cache. The markup you paste stays in the current tab and is discarded when you close it.',
      },
      {
        q: 'Which XML problems are reported as errors?',
        a: 'The validator flags unclosed or mismatched tags, missing attribute quotes, unexpected characters outside the root element and stray ampersands. Each message includes the line and usually the column where parsing stopped.',
      },
      {
        q: 'Are numbers and dates converted automatically?',
        a: 'No. Every text node and attribute value stays exactly as written, so leading zeros in IDs, decimal precision and date formats are preserved. That is intentional: a viewer should show what the file contains rather than guess types.',
      },
      {
        q: 'How are comments and CDATA handled?',
        a: 'Comments are left out of the tree to keep it tidy, while CDATA sections are shown as normal text content without the wrapper. The XML declaration, such as <?xml version="1.0"?>, appears as a muted header line.',
      },
      {
        q: 'Can the XML viewer handle large files?',
        a: 'It comfortably handles typical feeds, sitemaps and configuration files. For very large documents, Expand all is disabled above 3,000 elements, so you open branches as needed and the page stays responsive while scrolling.',
      },
      {
        q: 'Does the XML viewer work offline?',
        a: 'After your first visit the page and the parser library are cached on your device. You can open it from the home screen or app menu with no connection and inspect XML files on a plane, in a lab or inside a restricted network.',
      },
    ],
    related: ['xml-formatter', 'json-viewer', 'html-formatter', 'json-formatter', 'mime-type-lookup'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'csv-viewer',
    name: 'CSV Viewer',
    category: 'files',
    title: buildToolTitle('CSV Viewer', 'files'),
    description:
      'Preview comma, semicolon or tab separated files in your browser with a free CSV viewer. Sticky header, numbered rows, header toggle and clear parser warnings.',
    nameHi: 'CSV व्यूअर',
    descriptionHi: 'कॉमा, सेमीकोलन या टैब से अलग की गई फ़ाइलों को ब्राउज़र में देखें। स्टिकी हेडर, क्रमांकित पंक्तियाँ, हेडर टॉगल और स्पष्ट पार्सर चेतावनियाँ।',
    keywords: [
      'csv viewer',
      'view csv online',
      'csv table viewer',
      'csv file preview',
      'open csv in browser',
      'tsv viewer',
    ],
    primaryKeyword: 'csv viewer',
    intro:
      'Inspect exported data without opening a spreadsheet with this free CSV viewer. Paste comma, semicolon or tab separated text and read it as a clean table with a pinned header, numbered rows and quoted multiline cells kept intact. PapaParse runs locally in your tab, so customer lists and financial exports are never uploaded.',
    about: [
      'PapaParse reads your text in the browser and splits it into rows and cells. Delimiter detection is automatic by default, and you can force a comma, semicolon or tab when a file confuses the guesser. Quoted fields may contain the delimiter, doubled quotes and line breaks, and completely blank lines are skipped. Cells are shown exactly as parsed — no numbers, dates or leading zeros are rewritten — so what you see matches what the file really contains.',
      'The table pins its header while you scroll and keeps the row-number column visible as you pan sideways through wide exports. Toggle “First row is a header” to decide whether row 1 names the columns or counts as data, and watch the column count rise to the widest row when records are ragged. Only the first 500 data rows are rendered to keep the page smooth, yet the row, column, empty-cell and size statistics always describe the entire file. Parsing is debounced briefly while you type, and benign single-column notices are filtered out.',
      'Parser warnings such as an unterminated quote are listed with a row number so you can fix the source quickly; whatever rows could be read are still shown below. Nothing is executed or rendered as HTML, since every cell is placed into the table as plain text, which makes the viewer safe for untrusted exports. It is handy for checking a download before importing it into a database, spotting delimiter mistakes or copying a single value. The parser loads on first use, is cached for offline visits, and no cell ever leaves your device.',
    ],
    features: [
      'Auto-detects commas, semicolons and tabs, with manual override',
      'Sticky table header and pinned row-number column for wide files',
      'First-row-as-header toggle so any row can be treated as data',
      'Handles quoted delimiters, doubled quotes and multiline cells',
      'Renders up to 500 data rows with a clear truncation notice',
      'Lists parser warnings with row numbers',
      'Stat cards for rows, columns, delimiter, size and empty cells',
    ],
    howTo: [
      'Paste CSV text into the input box or click Load sample to see a small product list.',
      'Choose a delimiter manually if auto-detection picks the wrong character.',
      'Untick First row is a header when row 1 holds data rather than column names.',
      'Scroll the table horizontally and vertically; the header and row numbers stay in view.',
      'Fix any parser warning listed under the input, then review the stats above the table.',
    ],
    faq: [
      {
        q: 'How do I view a CSV file in my browser?',
        a: 'Open this page, paste or type the CSV text into the input box and the table appears instantly. You do not need a spreadsheet program, an account or any file upload.',
      },
      {
        q: 'Which delimiters can the CSV viewer detect?',
        a: 'Detection covers the usual suspects: commas, semicolons, tabs and pipes. If a file mixes formats or has only one column, choose Comma, Semicolon or Tab yourself from the delimiter control above the table.',
      },
      {
        q: 'Why are only 500 rows shown?',
        a: 'Rendering tens of thousands of table cells makes a page sluggish. The preview draws the first 500 data rows so scrolling stays smooth, while the statistics above still count every row and column in the file.',
      },
      {
        q: 'What happens to empty cells and uneven rows?',
        a: 'Empty cells appear as a faint dash, and rows shorter than the widest row simply leave trailing cells blank. The columns stat reports the widest row, and its hint tells you how many rows differ in width.',
      },
      {
        q: 'Does the CSV viewer handle quotes and line breaks?',
        a: 'Yes. Any field wrapped in double quotes can contain the delimiter, doubled quotes that become one literal quote, and line breaks. Cells keep their original spacing and line breaks, shown in a monospace font that wraps inside the column.',
      },
      {
        q: 'What are CSV parser warnings?',
        a: 'Warnings point at things like an unterminated quote or a delimiter that could not be detected. Each is shown with its row number so you can repair the export, and readable rows remain visible beneath the warning.',
      },
      {
        q: 'Is my CSV data private?',
        a: 'Completely. Parsing uses PapaParse inside your browser tab, so no row, header or value is transmitted or stored. After the first load the library is cached and the viewer continues to work without a connection.',
      },
    ],
    related: ['csv-to-json', 'json-to-csv', 'json-viewer', 'xml-viewer', 'file-size-converter'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'markdown-to-html',
    name: 'Markdown to HTML Converter',
    category: 'files',
    title: buildToolTitle('Markdown to HTML Converter', 'files'),
    description:
      'Convert Markdown to HTML with DOMPurify sanitisation and a live preview, or switch to HTML to Markdown with GFM tables, task lists and strikethrough. Free.',
    nameHi: 'Markdown से HTML कन्वर्टर',
    descriptionHi: 'DOMPurify सैनिटाइज़ेशन और लाइव प्रीव्यू के साथ Markdown को HTML में बदलें, या GFM टेबल, टास्क लिस्ट और स्ट्राइकथ्रू सहित HTML को Markdown में बदलें।',
    keywords: [
      'markdown to html',
      'html to markdown',
      'markdown converter',
      'markdown to html converter',
      'html to md',
      'convert markdown online',
    ],
    primaryKeyword: 'markdown to html',
    intro:
      'Translate between the two most common writing formats with this free Markdown to HTML converter. One tab renders Markdown into clean, sanitized HTML with a live preview and optional full-page wrapper; the other turns HTML back into tidy GitHub-flavored Markdown. Both directions run inside your browser, so drafts and internal documentation stay on your device.',
    about: [
      'In Markdown → HTML mode, marked parses headings, lists, links, tables, blockquotes, code fences and task lists with GitHub-flavored Markdown enabled. The raw result then passes through DOMPurify, which strips scripts, event-handler attributes, iframes and other unsafe markup while keeping harmless inline tags such as <sub> or <abbr>. Only that cleaned HTML is shown in the preview, copied to the clipboard or downloaded. Tick “Full HTML document” to wrap the fragment in an HTML5 page with a charset, viewport meta tag and a title taken from your first heading.',
      'HTML → Markdown mode uses Turndown with its GitHub-flavored plugin: tables, strikethrough, task list checkboxes and fenced code blocks survive the trip, headings use ATX style and you can pick a dash or asterisk for bullet lists. Script, style, template, iframe and similar elements are discarded, and HTML comments are removed unless you untick that option. Very large output is capped for the live preview at roughly 80,000 characters so typing stays responsive, while the copied and downloaded files are always complete.',
      'Both converters are useful for preparing blog posts, README files, release notes or knowledge-base articles without installing a command-line toolchain. Because the libraries load on first conversion and are then cached by the browser, the page keeps converting offline after one online visit. Nothing you type is sent anywhere, files are generated locally as downloads, and the helper libraries are only fetched once.',
    ],
    features: [
      'Two-way conversion with Markdown → HTML and HTML → Markdown tabs',
      'Live sanitized preview rendered only from DOMPurify-cleaned HTML',
      'Full HTML5 document option with viewport meta tag and auto-detected title',
      'Copy or download the sanitized HTML as a .html file',
      'GitHub-flavored Markdown output: tables, strikethrough, task lists and fenced code',
      'Choose a dash or asterisk bullet marker and keep or drop HTML comments',
      'Preview cap keeps huge documents smooth while downloads stay complete',
    ],
    howTo: [
      'Pick Markdown → HTML or HTML → Markdown with the direction tabs at the top.',
      'Type or paste your text into the input box, or press Load sample for a worked example.',
      'For Markdown → HTML, tick Full HTML document if you need a complete page ready to open in a browser.',
      'For HTML → Markdown, choose a bullet marker and decide whether comments should be removed.',
      'Copy the output or download it as a .html or .md file using the buttons above the output box.',
    ],
    faq: [
      {
        q: 'How do I convert Markdown to HTML?',
        a: 'Paste your Markdown into the input box. The converter renders it with marked, sanitizes the result with DOMPurify and shows the HTML source plus a live preview. Copy the HTML or download it as a .html file.',
      },
      {
        q: 'Is the HTML output safe to publish?',
        a: 'The output is filtered by DOMPurify, which removes scripts, event handlers and other dangerous markup while preserving normal formatting tags. It is safe for most publishing workflows, though your own CMS may apply additional rules.',
      },
      {
        q: 'Can I convert HTML back to Markdown?',
        a: 'Yes. Switch to the HTML → Markdown tab and paste any HTML fragment or blog post. Turndown with the GFM plugin keeps tables, strikethrough, task lists and fenced code, and strips scripts, styles and comments by default.',
      },
      {
        q: 'What does Full HTML document do?',
        a: 'It wraps the sanitized fragment in a complete HTML5 page with a doctype, lang attribute, charset, viewport meta tag and a title. The title is taken from your first Markdown heading, or falls back to Converted document.',
      },
      {
        q: 'Why is the live preview shortened sometimes?',
        a: 'For very large documents the preview stops after about 80,000 characters of HTML so the page stays responsive. The output box, copy button and downloaded file always contain the complete converted document.',
      },
      {
        q: 'Which Markdown features are supported?',
        a: 'The converter follows GitHub-flavored Markdown: headings, bold and italics, links, images, ordered and unordered lists, task lists, tables, blockquotes, inline code and fenced code blocks are all supported, along with safe inline HTML.',
      },
      {
        q: 'Does the converter work offline?',
        a: 'After the first conversion the library bundles are cached on your device, so the tool keeps working without a network connection. Until that first use, an internet connection is needed to download marked, DOMPurify and Turndown.',
      },
    ],
    related: ['markdown-previewer', 'html-formatter', 'html-entity-encoder-decoder', 'json-viewer', 'csv-viewer'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
