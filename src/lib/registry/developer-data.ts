import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * Developer tools, part B — data & web utilities (Phase 1, 6 tools):
 * Hash Generator, Regex Tester, Unix Timestamp Converter, Markdown Previewer,
 * JSON to CSV Converter, CSV to JSON Converter.
 */
export const developerDataTools: ToolEntry[] = [
  {
    slug: 'hash-generator',
    name: 'Hash Generator (SHA-256)',
    category: 'developer',
    title: buildToolTitle('Hash Generator (SHA-256)', 'developer'),
    description:
      'Free hash generator for SHA-256, SHA-1, SHA-384 and SHA-512. Turn any text into a hex digest instantly in your browser — one-way, private and offline-ready.',
    nameHi: 'हैश जनरेटर (SHA-256)',
    descriptionHi: 'SHA-256, SHA-1, SHA-384 और SHA-512 के लिए मुफ़्त हैश जनरेटर। किसी भी टेक्स्ट को ब्राउज़र में तुरंत हेक्स डाइजेस्ट में बदलें — वन-वे, निजी और ऑफ़लाइन।',
    keywords: ['hash generator', 'sha256 generator', 'sha256 hash online', 'sha1 hash', 'sha512 hash', 'text to hash'],
    primaryKeyword: 'hash generator',
    intro:
      'Turn any text into a cryptographic fingerprint with this free hash generator. Choose SHA-256, SHA-1, SHA-384 or SHA-512 and get a lowercase or uppercase hex digest as you type. Hashing uses the Web Crypto API built into your browser, so passwords, API payloads and documents you paste never travel across a network.',
    about: [
      'The tool encodes your text as UTF-8 and hands the bytes to crypto.subtle.digest, the native implementation browsers use for TLS. Because the input is encoded identically on every platform, “café”, Devanagari words and emoji produce the same digest here as they do in OpenSSL, Git or a server-side language. SHA-256 is the default; SHA-384 and SHA-512 produce longer digests from the same family, while SHA-1 returns 160 bits and exists only for checking legacy checksums.',
      'A digest is a one-way fingerprint rather than encryption: there is no key and no way to reverse it, yet anyone holding the digest can hash a guessed input to see whether it matches. That makes plain hashing unsuitable for storing passwords on its own — use a slow, salted algorithm such as Argon2 or bcrypt for that. SHA-1 is a case in point: collisions can now be engineered cheaply, so browsers and certificate authorities stopped accepting it.',
      'Developers reach for a hash generator to verify downloaded files against a published checksum, generate cache keys or confirm that an API response matches a fixture. Whitespace and capitalisation matter: “Toolbox”, “toolbox” and “toolbox ” all hash differently, and trailing newlines are the usual suspect when two digests disagree. The page keeps working offline once installed, and nothing you enter is logged or transmitted.',
    ],
    features: [
      'Switch between SHA-256, SHA-1, SHA-384 and SHA-512 digests',
      'Hash UTF-8 text, including accented letters, CJK scripts and emoji, consistently',
      'Toggle the hex digest between lowercase and uppercase output',
      'See digest length and exact UTF-8 input size alongside the result',
      'Copy the finished hash with one click',
      'SHA-1 is clearly marked as legacy and unsafe for security work',
    ],
    howTo: [
      'Type or paste the text you want to fingerprint into the input box.',
      'Pick an algorithm from the dropdown; SHA-256 is a sensible default for new work.',
      'Turn on Uppercase hex if a system expects capital letters.',
      'Read the digest in the output box, or click Copy hash to put it on your clipboard.',
      'Check the byte counts when two identical-looking strings produce different digests.',
    ],
    faq: [
      {
        q: 'What is a hash generator?',
        a: 'A hash generator runs a one-way mathematical function over your input and returns a fixed-length string called a digest. The same input always yields the same digest, while a tiny change produces a completely different result.',
      },
      {
        q: 'Is hashing the same as encryption?',
        a: 'No. Encryption is reversible with the right key; hashing has no key and cannot be undone. Treat a digest as a fingerprint you can compare, never as a locked box that hides its contents.',
      },
      {
        q: 'Can I use this hash generator for passwords?',
        a: 'Not on its own. Fast hashes such as SHA-256 let attackers test billions of guesses per second, so password storage needs a slow, salted algorithm like Argon2id, scrypt or bcrypt. This tool is intended for checksums, cache keys and integrity checks.',
      },
      {
        q: 'Why is SHA-1 still included?',
        a: 'Git commits, older archives and some legacy systems still rely on SHA-1 checksums, so the tool supports it for verification. Collisions can be constructed in practice, however, so never use SHA-1 for signatures, certificates or new security designs.',
      },
      {
        q: 'Does the hash generator work offline?',
        a: 'Yes. The interface, algorithms and Web Crypto calls are all cached on your device, so the tool computes digests with no connection — useful when you need to verify a file in an air-gapped environment.',
      },
      {
        q: 'Why do my two hashes not match?',
        a: 'Invisible differences are almost always responsible: a trailing space, a line ending changed by an editor, letter case or an encoded character. Hash both strings here and compare their UTF-8 byte counts to narrow down the mismatch.',
      },
    ],
    related: ['base64-encoder-decoder', 'password-generator', 'uuid-generator', 'jwt-decoder', 'json-formatter', 'hmac-generator'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'regex-tester',
    name: 'Regex Tester',
    category: 'developer',
    title: buildToolTitle('Regex Tester', 'developer'),
    description:
      'Test JavaScript regex patterns with this free regex tester. Live match highlighting, capture groups, flag toggles and clear syntax errors in your browser.',
    nameHi: 'Regex टेस्टर',
    descriptionHi: 'इस मुफ़्त Regex टेस्टर से JavaScript रेगुलर एक्सप्रेशन जाँचें। लाइव मैच हाइलाइटिंग, कैप्चर ग्रुप, फ़्लैग टॉगल और स्पष्ट सिंटैक्स त्रुटियाँ आपके ब्राउज़र में।',
    keywords: ['regex tester', 'regular expression tester', 'regex online', 'test regex', 'regex matcher', 'javascript regex'],
    primaryKeyword: 'regex tester',
    intro:
      'Paste a pattern and some sample text into this regex tester to see every match highlighted as you type. Toggle the g, i, m, s, u and y flags, inspect capture groups in a table and read plain-English errors when a pattern is malformed. Everything runs against your browser’s built-in regex engine, so the strings you test stay in this tab.',
    about: [
      'JavaScript regular expressions power form validation, log parsing and URL routing, and patterns that look right on paper often behave differently on real input. This tester compiles your pattern with new RegExp and executes it step by step, recording each match’s start index, full text and numbered capture groups. The highlighted preview is assembled from individual text spans rather than raw HTML, so crafted test strings cannot inject markup into the page.',
      'Flag behaviour is often where expectations diverge. Without g the engine stops after the first hit; with g or sticky y the tester keeps scanning, advancing one position past any zero-length match such as ^, $ or a* so an empty match never traps the loop. Multiline m changes what ^ and $ anchor to, dotAll s lets . cross line breaks, and unicode u switches to code-point matching with \\p{…} escapes.',
      'Capture groups appear as Group 1, Group 2 and so on, with unmatched optional groups labelled clearly; non-capturing groups (?:…) and lookarounds are evaluated but do not appear as columns. If a pattern has a syntax error, the browser’s message is cleaned up and shown above the preview. Scanning stops at 5,000 matches to protect the tab, and the test string is never sent anywhere or saved.',
    ],
    features: [
      'Live highlighting of every match in the test string using safe text spans',
      'Six flag toggles — g, i, m, s, u and sticky y — each explained in place',
      'Match table with start index, full match text and numbered capture groups',
      'Readable errors for unclosed groups, bad classes and invalid flags',
      'Zero-length match protection so patterns like a* never freeze the page',
    ],
    howTo: [
      'Enter a regular expression without slashes; the field shows active flags.',
      'Tick the flags you need — keep g enabled to find every match rather than just the first.',
      'Paste the text you want to test into the test string box.',
      'Review the amber highlights, then read indexes and groups in the match table.',
      'Fix any error shown under the pattern, or press Load sample to try a working email pattern.',
    ],
    faq: [
      {
        q: 'What is a regex tester?',
        a: 'A regex tester lets you try a regular expression against sample text and see exactly what it matches before you use it in code. This one highlights matches and lists indexes and capture groups as you type.',
      },
      {
        q: 'Do I type the slashes around the pattern?',
        a: 'No. Enter only the expression itself, such as \\d{4}, and toggle flags with the checkboxes. The slashes bordering the input are decorative, mirroring JavaScript literal notation like /\\d{4}/g.',
      },
      {
        q: 'What does the g flag change?',
        a: 'Without g, the tester returns only the first match, just like String.prototype.match without the global modifier. With g enabled it continues through the entire test string and lists every match in order.',
      },
      {
        q: 'Why is a match shown as empty?',
        a: 'The pattern matched zero characters at that position, which happens with anchors such as ^ or $, word boundaries, or quantifiers like a*. The tester advances one step after every empty match so scanning always ends.',
      },
      {
        q: 'Why does my pattern show an invalid pattern error?',
        a: 'The message comes from the browser’s RegExp compiler and usually points to an unclosed group or character class, a stray quantifier or an unsupported escape. Correct that part and the preview updates immediately.',
      },
      {
        q: 'Does the regex tester send my data anywhere?',
        a: 'No. Matching is performed locally by the JavaScript engine, and neither the pattern nor the test string is uploaded, stored or logged. The tool also works offline once Toolbox has been installed.',
      },
    ],
    related: ['json-formatter', 'find-and-replace', 'markdown-previewer', 'url-encoder-decoder'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'unix-timestamp-converter',
    name: 'Unix Timestamp Converter',
    category: 'developer',
    title: buildToolTitle('Unix Timestamp Converter', 'developer'),
    description:
      'Convert epoch time with this unix timestamp converter. Switch seconds and milliseconds, and see ISO 8601 UTC, local time, relative dates and a live clock.',
    nameHi: 'Unix टाइमस्टैम्प कन्वर्टर',
    descriptionHi: 'इस Unix टाइमस्टैम्प कन्वर्टर से एपॉक समय बदलें। सेकंड और मिलीसेकंड के बीच स्विच करें, और ISO 8601 UTC, स्थानीय समय, सापेक्ष तारीख़ें व लाइव घड़ी देखें।',
    keywords: ['unix timestamp converter', 'epoch converter', 'unix time converter', 'timestamp to date', 'date to timestamp', 'epoch to date'],
    primaryKeyword: 'unix timestamp converter',
    intro:
      'Use this Unix timestamp converter to translate epoch seconds or milliseconds into a readable date and back again. It shows ISO 8601 UTC, local time, the day of the week and a relative phrase, alongside a live clock of the current epoch value. Both directions run on your device using your own clock and time zone.',
    about: [
      'Unix time counts the seconds elapsed since 00:00:00 UTC on 1 January 1970, ignoring leap seconds, which makes it a compact way to store instants in databases, token claims, logs and APIs. Some systems emit seconds (10 digits today) and others milliseconds (13 digits), so the converter offers explicit units plus an Auto mode. Auto treats absolute values of 100,000,000,000 or more as milliseconds and smaller values as seconds, and you can override it for unusual values.',
      'The result lists the ISO 8601 UTC string, a compact UTC date and time, the UTC weekday, the same instant in your local zone with its offset, and a relative phrase that refreshes every second. Negative inputs point to dates before 1970, and fractional seconds keep millisecond precision. Inputs that are not plain decimal numbers, or that fall outside the range JavaScript dates can represent (roughly 271,821 BCE to 275,760 CE), produce a specific error instead of an invalid date.',
      'The reverse panel reads a date and time from a picker in your local zone and returns the matching seconds and milliseconds with the UTC equivalent — handy for checking token-expiry values. Converting happens locally; no value you enter is sent to a server or written to storage.',
    ],
    features: [
      'Convert epoch seconds or milliseconds to ISO 8601 UTC, local time and weekday',
      'Auto-detect seconds versus milliseconds, with manual overrides',
      'Relative labels like “in 3 days” and “5 years ago” that update live',
      'Live current Unix timestamp in seconds and milliseconds with copy buttons',
      'Reverse conversion from a local date and time picker',
      'Clear errors for non-numeric or out-of-range timestamps',
    ],
    howTo: [
      'Type an epoch value into the timestamp box, or press Now to load the current time.',
      'Use Auto for 10-digit seconds and 13-digit milliseconds, or pick a unit.',
      'Read the ISO 8601 string, UTC and local dates, weekday and relative time below.',
      'Copy the epoch values or ISO string with the buttons beside them.',
      'For the reverse direction, pick a local date and time on the right.',
    ],
    faq: [
      {
        q: 'What is a Unix timestamp?',
        a: 'A Unix timestamp counts the seconds since 1 January 1970 at 00:00:00 UTC, a moment called the epoch. It is time-zone independent, which is why servers and databases prefer it.',
      },
      {
        q: 'How does the converter tell seconds from milliseconds?',
        a: 'In Auto mode, numbers with an absolute value of 100,000,000,000 or more are read as milliseconds and smaller ones as seconds. That covers 10-digit seconds until the year 5138 and 13-digit milliseconds after 1973.',
      },
      {
        q: 'Why does the date look different from what I expected?',
        a: 'Timestamps are absolute instants, so the same value falls on different calendar days around the world. Check the UTC row for the canonical date and the local row, which uses your device’s time zone, for what your clock shows.',
      },
      {
        q: 'Can I convert dates before 1970?',
        a: 'Yes. Enter a negative number, such as -86400 for 31 December 1969, or pick an older date. Negative seconds and milliseconds work as long as the result stays inside the representable date range.',
      },
      {
        q: 'What is the valid range for a timestamp?',
        a: 'JavaScript dates can represent instants from roughly 271,821 BCE to 275,760 CE, or plus or minus 8.64 trillion milliseconds around the epoch. Values outside that window, and non-numeric text, display an out-of-range or format error.',
      },
      {
        q: 'Does the Unix timestamp converter work offline?',
        a: 'Yes. All conversion, formatting and clock updates happen in the browser with the built-in Date and Intl APIs, so the page keeps working without a connection after it has been cached or installed.',
      },
    ],
    related: ['jwt-decoder', 'uuid-generator', 'age-calculator', 'json-formatter', 'regex-tester'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'markdown-previewer',
    name: 'Markdown Previewer',
    category: 'developer',
    title: buildToolTitle('Markdown Previewer', 'developer'),
    description:
      'Preview Markdown as you type with this free markdown previewer. Split-screen editing, sanitized HTML, document stats and a standalone .html download.',
    nameHi: 'Markdown प्रीव्यूअर',
    descriptionHi: 'टाइप करते ही Markdown का पूर्वावलोकन करें। स्प्लिट-स्क्रीन एडिटिंग, सैनिटाइज़्ड HTML, दस्तावेज़ आँकड़े और स्टैंडअलोन .html डाउनलोड।',
    keywords: ['markdown previewer', 'markdown viewer', 'markdown editor online', 'preview markdown', 'markdown to html', 'gfm preview'],
    primaryKeyword: 'markdown previewer',
    intro:
      'Write or paste Markdown on the left and watch this markdown previewer turn it into formatted HTML on the right. Headings, tables, task lists and fenced code blocks render with GitHub-flavoured rules, while raw HTML is sanitized before it reaches the screen. When the document looks right, download it as a self-contained HTML file.',
    about: [
      'The preview is generated by marked, a widely used CommonMark parser with GitHub-flavoured extensions, and the resulting markup passes through DOMPurify before display. That second step matters: Markdown lets authors embed raw HTML, so a pasted document could carry script tags, event-handler attributes or javascript: links. DOMPurify strips those, keeping ordinary formatting elements, tables, images and task-list checkboxes. Rendering waits about 180 milliseconds after you stop typing so long documents stay smooth.',
      'Both libraries load on demand the first time you preview something, keeping the initial page weight small. After that first use they are cached by the service worker, so the previewer keeps working offline. Statistics beneath the editor count words, ATX headings, links, fenced code blocks and list items while ignoring formatting inside code fences, giving you a quick sense of a README or blog draft.',
      'The download button wraps the sanitized HTML in a minimal document with a responsive measure, system fonts, table borders, code styling and a dark-mode variant via prefers-color-scheme. The title comes from your first heading, and exported pages contain no scripts at all. Whether you are drafting release notes, a README or a help article, nothing you type is uploaded or stored on a server.',
    ],
    features: [
      'Split-screen editor with live, debounced GitHub-flavoured Markdown rendering',
      'Safe preview: marked output is sanitized with DOMPurify before display',
      'Supports headings, lists, task lists, tables, blockquotes, links, images and fenced code',
      'Document statistics for words, headings, links, code blocks and list items',
      'Download the sanitized result as a styled, standalone .html file',
      'Renderer libraries load on first preview, then stay cached for offline use',
    ],
    howTo: [
      'Type or paste Markdown into the left-hand editor, or press Load sample to see the supported syntax.',
      'Watch the preview refresh as you type; a badge shows when rendering is underway.',
      'Check the statistics row for word count, headings, links, code blocks and list items.',
      'Click Download .html to save the sanitized preview as a self-contained web page.',
      'Press Clear to start fresh; the rendering libraries stay cached for next time.',
    ],
    faq: [
      {
        q: 'What is a markdown previewer?',
        a: 'A markdown previewer converts plain-text Markdown syntax into formatted HTML so you can check how headings, lists, links, tables and code blocks will look before publishing. This one updates side by side as you edit.',
      },
      {
        q: 'Is raw HTML in my Markdown safe to preview here?',
        a: 'Raw HTML is parsed, then passed through DOMPurify, which removes scripts, event-handler attributes, embedded frames and dangerous URL schemes. Safe elements such as sub or mark usually survive, but anything that could execute code is stripped.',
      },
      {
        q: 'Which Markdown features are supported?',
        a: 'The parser uses GitHub-flavoured Markdown, covering ATX headings, emphasis, lists, task lists, tables, blockquotes, links, images, horizontal rules and fenced code blocks. Inline HTML mostly works after sanitizing; math and diagrams are not rendered.',
      },
      {
        q: 'Does the Markdown previewer work offline?',
        a: 'After the first preview, yes. The two rendering libraries download the first time you use the tool and are then cached on your device, so later visits work without a connection. Before that, offline visits show a clear message.',
      },
      {
        q: 'Is my draft uploaded when I preview it?',
        a: 'No. Parsing and sanitizing happen inside the browser tab, and the text never leaves your device. Refreshing or closing the page clears the editor, so download the HTML first if you want to keep it.',
      },
      {
        q: 'How is the downloaded HTML file styled?',
        a: 'The export is a complete document with embedded CSS: a readable centred column, system fonts, styled tables, dark code blocks and automatic dark mode. Links and images keep the destinations you wrote, and no JavaScript is included.',
      },
    ],
    related: ['word-counter', 'json-to-csv', 'json-formatter', 'regex-tester'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'json-to-csv',
    name: 'JSON to CSV Converter',
    category: 'developer',
    title: buildToolTitle('JSON to CSV Converter', 'developer'),
    description:
      'Convert JSON to CSV in your browser with this free json to csv tool. Flatten nested objects, pick a delimiter and download a properly quoted CSV file.',
    nameHi: 'JSON से CSV कन्वर्टर',
    descriptionHi: 'इस मुफ़्त JSON से CSV टूल से ब्राउज़र में JSON को CSV में बदलें। नेस्टेड ऑब्जेक्ट फ़्लैटन करें, डिलिमिटर चुनें और ठीक से कोट किया CSV डाउनलोड करें।',
    keywords: ['json to csv', 'convert json to csv', 'json to csv converter', 'json csv', 'flatten json', 'json to excel'],
    primaryKeyword: 'json to csv',
    intro:
      'Turn structured data into a spreadsheet-ready file with this json to csv converter. Paste an array of objects (or a single object), optionally flatten nested fields into dotted columns, and copy or download the result as CSV. Quoting is handled by PapaParse in your browser, so commas, quotes and line breaks inside values survive intact.',
    about: [
      'The converter reads your input with JSON.parse, accepts an array of objects or a single object, and rejects primitives, nulls and arrays as rows with a message naming the row number. Columns are the union of keys across records in first-seen order, and rows lacking a key get an empty cell. With flattening on, nested objects become dotted paths such as contact.address.city, while arrays are written as compact JSON.',
      'Two keys can collide after flattening — a literal “a.b” beside an object “a” containing “b” — so the tool stops and names the duplicate column instead of silently discarding a value; turn flattening off to keep both. Output follows RFC 4180 conventions via PapaParse: cells containing the delimiter, double quotes or newlines are quoted, and inner quotes are doubled. Delimiters can be comma, semicolon or tab, with or without a header row.',
      'Because cells are written exactly as they appear in the JSON, strings beginning with =, +, - or @ are left alone; be cautious opening CSV made from untrusted input in Excel or Google Sheets, where such text may be treated as a formula. PapaParse is cached after first use, so the tool also works offline.',
    ],
    features: [
      'Convert a JSON array of objects, or a single object, into clean CSV',
      'Flatten nested objects into dot-notation columns, or keep JSON text',
      'Column union across rows with empty cells for missing values',
      'Comma, semicolon and tab delimiters, with an optional header row',
      'Proper quoting of commas, quotes and line breaks',
      'Copy or download data.csv, with live row and column counts',
    ],
    howTo: [
      'Paste a JSON array of objects, or click Load sample for a nested example.',
      'Turn Flatten nested objects on or off to choose dotted columns like contact.city.',
      'Choose a delimiter, and clear Include header row if your target expects data only.',
      'Fix any error shown beneath the input, such as a non-object row or invalid JSON.',
      'Copy the CSV or download data.csv, then open it in your spreadsheet.',
    ],
    faq: [
      {
        q: 'How do I convert JSON to CSV?',
        a: 'Paste an array of objects into the box above. Each object becomes a row, each key a column, and the CSV updates as you type; then copy it or download data.csv for Excel, Sheets or a database import.',
      },
      {
        q: 'Which JSON structures are supported?',
        a: 'The top level must be an array of objects or one object, treated as a single row. Nested objects can be flattened with dot notation, arrays become compact JSON, and primitive or null entries are reported as errors.',
      },
      {
        q: 'What happens when rows have different keys?',
        a: 'The converter builds one column list from every key it encounters, in order of first appearance. A row lacking a column gets an empty cell, so sparse or inconsistent records still line up correctly.',
      },
      {
        q: 'Can I open the CSV safely in Excel?',
        a: 'Yes for data you trust. Cells are copied verbatim, so a string such as =SUM(A1) from an untrusted source could be treated as a formula by spreadsheet software. Review unfamiliar JSON before opening its output in a spreadsheet.',
      },
      {
        q: 'Why do I get a collision error when flattening?',
        a: 'Flattening turns nested keys into dotted names, so a literal key like a.b and a nested object a containing b both claim the same column. Rename one of the keys or switch flattening off to keep the object as text.',
      },
      {
        q: 'Does the converter work offline?',
        a: 'After the tool has been opened once, yes. The CSV library is fetched on that first visit and cached by the service worker, and all parsing and generation happen locally without sending data anywhere.',
      },
    ],
    related: ['csv-to-json', 'json-formatter', 'json-validator', 'markdown-previewer'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'csv-to-json',
    name: 'CSV to JSON Converter',
    category: 'developer',
    title: buildToolTitle('CSV to JSON Converter', 'developer'),
    description:
      'Convert CSV to JSON with this free csv to json converter. Handles headers, quoted fields, delimiters and optional number or boolean typing, with pretty output.',
    nameHi: 'CSV से JSON कन्वर्टर',
    descriptionHi: 'इस मुफ़्त CSV से JSON कन्वर्टर से CSV को JSON बनाएँ। हेडर, कोटेड फ़ील्ड, डिलिमिटर और वैकल्पिक संख्या/बूलियन टाइपिंग के साथ सुव्यवस्थित आउटपुट पाएँ।',
    keywords: ['csv to json', 'convert csv to json', 'csv to json converter', 'csv json', 'csv parser online', 'csv to array'],
    primaryKeyword: 'csv to json',
    intro:
      'Transform spreadsheet exports into structured data with this csv to json converter. Paste comma, semicolon or tab-separated text, decide whether the first row holds headers, and optionally convert numeric and boolean cells; the pretty-printed JSON appears instantly. Parsing runs through PapaParse inside your browser, so customer lists and exported reports never leave your machine.',
    about: [
      'With headers enabled, each data row becomes an object keyed by the first row; duplicate names are renamed with numeric suffixes and listed in a notice so you can see what changed. With headers disabled, every row becomes an array, which suits matrices or files that begin directly with data. Fields may be separated by comma, semicolon or tab, or left on Auto so PapaParse infers the separator. Quoted fields may contain delimiters, doubled quotes and line breaks; blank lines between records are skipped.',
      'Dynamic typing is deliberately conservative. Only plain decimal numbers within the safe integer range and true or false (any case) are converted; everything else keeps its original characters. Dates such as 2024-01-15, postal codes like 01234, hexadecimal strings, numbers with thousands separators and 16-digit IDs all remain strings, avoiding the silent corruption aggressive type guessing often causes.',
      'The parser is strict about malformed data: rows with too many or too few fields, or an unterminated quote, stop the conversion with row-numbered messages. Single-column lists parse fine, and a header-only file yields an empty array. Everything runs client-side, and the library is cached after first use, so the converter keeps working offline.',
    ],
    features: [
      'Convert CSV text to pretty-printed JSON with two-space indentation',
      'Header row on or off: objects keyed by column names, or raw arrays',
      'Auto delimiter detection plus explicit comma, semicolon and tab choices',
      'Optional typing for plain numbers and true/false, protecting dates, IDs and leading zeros',
      'Row-numbered parse errors for ragged rows and unterminated quotes',
      'Copy or download data.json, with row, column and size stats',
    ],
    howTo: [
      'Paste CSV text into the input box, or press Load sample to try quoted, multi-line fields.',
      'Keep First row is a header on if the top line names the columns; turn it off for arrays.',
      'Select a delimiter or leave it on Auto to let the parser detect commas, semicolons or tabs.',
      'Turn on Convert numbers & booleans to type numeric and true/false cells.',
      'Fix any row-level parse errors, then copy the JSON or download data.json.',
    ],
    faq: [
      {
        q: 'How do I convert CSV to JSON?',
        a: 'Paste your CSV above, choose whether the first row holds column names, and read the pretty-printed JSON that appears immediately. Copy it or download data.json for use in code, tests or configuration files.',
      },
      {
        q: 'What does dynamic typing convert?',
        a: 'It converts only plain decimal numbers that fit safely in a JavaScript number, plus true and false in any letter case. Values such as 007, 01234, 0x1F, 2024-01-15, 1,234 and 9007199254740993 deliberately stay as text.',
      },
      {
        q: 'Why did I get a “too many fields” error?',
        a: 'A row contained more separators than the header, often because a value with a comma was not wrapped in quotes. The error names the row so you can quote the field or remove the stray delimiter.',
      },
      {
        q: 'How are duplicate column names handled?',
        a: 'PapaParse renames later occurrences by adding _1, _2 and so on, and the converter lists each rename beneath the stats. That keeps every cell reachable; for cleaner output, make headers unique in the CSV.',
      },
      {
        q: 'What happens if I turn the header option off?',
        a: 'Every line is treated as data, so the JSON becomes an array of arrays rather than objects. The first row is kept as ordinary values and no field-count mismatches are reported, which suits numeric grids.',
      },
      {
        q: 'Does the csv to json tool work offline?',
        a: 'Parsing happens entirely in your browser tab using PapaParse, which is cached after the first visit, so the converter works offline and your CSV is never uploaded, stored or logged anywhere.',
      },
    ],
    related: ['json-to-csv', 'json-formatter', 'json-validator', 'line-counter'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
