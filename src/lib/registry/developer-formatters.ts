import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * Code formatters (Phase 3, 5 tools, category developer): XML, HTML, CSS, JavaScript and SQL formatters.
 *   - xml-formatter
 *   - html-formatter
 *   - css-formatter
 *   - js-formatter
 *   - sql-formatter
 */
export const developerFormatterTools: ToolEntry[] = [
  {
    slug: 'xml-formatter',
    name: 'XML Formatter',
    category: 'developer',
    title: buildToolTitle('XML Formatter', 'developer'),
    description:
      'Format or minify XML online with this free XML formatter. Validate well-formed markup, spot errors by line and column, and keep comments and CDATA intact.',
    nameHi: 'XML फ़ॉर्मेटर',
    descriptionHi: 'इस मुफ़्त XML फ़ॉर्मेटर से XML ऑनलाइन फ़ॉर्मेट या मिनिफ़ाई करें। वेल-फ़ॉर्म्ड मार्कअप जाँचें, लाइन-कॉलम से त्रुटि पहचानें और कमेंट व CDATA सुरक्षित रखें।',
    keywords: ['xml formatter', 'format xml online', 'xml beautifier', 'minify xml', 'xml validator', 'pretty print xml'],
    primaryKeyword: 'xml formatter',
    intro:
      'This free XML formatter validates your markup, then rewrites it with clean two-space, four-space or tab indentation — or squeezes it onto one line with Minify. Syntax errors are reported with the exact line and column, and attributes, comments, CDATA sections and namespaces survive every round-trip. Everything runs in your browser tab.',
    about: [
      'Formatting happens in two passes. The document is first checked for well-formedness, so mismatched tags, unquoted attributes, duplicate attribute names and stray text are caught before anything is rewritten. Valid input is then parsed into an order-preserving tree, stripped of the whitespace that only existed for source layout, and rebuilt with your chosen indentation. Because the tree keeps every node in sequence, elements, attributes, comments, CDATA blocks, processing instructions and entity references come out in their original order.',
      'Text-only elements such as <name>  Acme  </name> and mixed content such as <p>Hello <b>world</b>!</p> keep their characters exactly, including leading and trailing spaces. Quotes are normalised around attribute values, empty elements are written as self-closing tags like <empty/>, and a DOCTYPE declaration found before the root element is reattached at the top. Namespaces such as xmlns:tax="urn:toolbox:tax" are treated as ordinary attributes, so prefixed tags and their attributes pass through untouched.',
      'Format mode lays out each element on its own line, while Minify removes only the indentation whitespace between nodes, producing a compact single-line file that still parses identically. Three summary cards report element count, line count and output size compared with the input. The validator follows XML rules rather than HTML’s looser syntax, so unclosed tags such as <br> are flagged; the parser also runs entirely on your device and never uploads a document.',
    ],
    features: [
      'Validate XML well-formedness and report the first error with its line and column',
      'Format with two spaces, four spaces or a tab, or compress the document with Minify',
      'Preserve comments, CDATA sections, processing instructions, namespaces and entity references',
      'Re-attach a leading DOCTYPE declaration after rebuilding the document',
      'Keep whitespace inside text-only elements and mixed content such as <p>Hello <b>world</b>!</p>',
      'Element, line and byte-size statistics with copy and .xml download buttons',
    ],
    howTo: [
      'Paste XML into the input box on the left, or press “Load sample” for an invoice example.',
      'Choose Format or Minify, then pick two spaces, four spaces or Tab indentation for formatted output.',
      'Read the rebuilt document on the right; it refreshes shortly after you stop typing or change an option.',
      'If the document is not well-formed, open the error note, jump to the reported line and column, and correct the markup.',
      'Copy the result to the clipboard or download it as formatted.xml or minified.xml.',
    ],
    faq: [
      {
        q: 'What does an XML formatter do?',
        a: 'It rewrites a well-formed XML document with consistent indentation and line breaks, making nests of elements and attributes easier to read. The formatter here also validates the input first and can minify the document instead.',
      },
      {
        q: 'Which XML errors are detected before formatting?',
        a: 'Mismatched or unclosed tags, unquoted or repeated attributes, invalid tag names, unexpected characters and extra text after the root element are all reported. The message includes the line and column where the parser stopped.',
      },
      {
        q: 'Does formatting change my data or attribute values?',
        a: 'No. Attribute values, text inside elements, CDATA bodies and comments are carried across as written. Whitespace that sits purely between tags is treated as layout and replaced by your indentation; text inside mixed content is left alone.',
      },
      {
        q: 'Can I keep the DOCTYPE declaration in XHTML or SVG files?',
        a: 'Yes. The formatter looks for a DOCTYPE before the root element, including one with an internal subset, and places it back at the top of both formatted and minified output. A DOCTYPE written after the root is not valid XML.',
      },
      {
        q: 'Why does the validator reject a tag such as <br>?',
        a: 'XML requires every non-empty element to have a closing tag, so HTML-style void elements like <br> or <img src="a.png"> must be written as <br/> or <img src="a.png"/> instead. Empty elements are rebuilt in that self-closing form.',
      },
      {
        q: 'What is the difference between Format and Minify?',
        a: 'Format adds line breaks and indentation so people can read the hierarchy. Minify strips indentation whitespace between nodes, leaving a compact document on one line for transport or storage; comments and CDATA content are still retained.',
      },
      {
        q: 'Can I format XML without an internet connection?',
        a: 'After your first visit the parsing engine is cached by the service worker, so the XML formatter keeps working offline, including validation and minification. No document is uploaded at any point, and there is no file-size paywall.',
      },
    ],
    related: ['xml-viewer', 'json-formatter', 'html-formatter', 'yaml-to-json', 'csv-viewer'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'html-formatter',
    name: 'HTML Formatter',
    category: 'developer',
    title: buildToolTitle('HTML Formatter', 'developer'),
    description:
      'Tidy markup with this free HTML formatter. Re-indent tags with two spaces, four spaces or tabs, wrap lines at 80 or 120 columns, and keep inline text intact.',
    nameHi: 'HTML फ़ॉर्मेटर',
    descriptionHi: 'इस मुफ़्त HTML फ़ॉर्मेटर से मार्कअप सुव्यवस्थित करें। टैग को दो या चार स्पेस या टैब से फिर से इंडेंट करें, 80 या 120 कॉलम पर लाइन रैप करें और इनलाइन टेक्स्ट बनाए रखें।',
    keywords: ['html formatter', 'format html online', 'html beautifier', 'indent html', 'html pretty printer', 'wrap html lines'],
    primaryKeyword: 'html formatter',
    intro:
      'This HTML formatter re-indents pasted markup so nested elements, attributes and text are easy to scan. Pick two spaces, four spaces or a tab, optionally wrap long lines at 80 or 120 columns, and read the tidied source instantly. The beautifier runs entirely in your browser, with nothing sent to a server.',
    about: [
      'Formatting is handled by js-beautify, a tolerant HTML beautifier that understands how browsers nest elements. It recognises void tags such as <meta>, <link>, <br> and <img> so they never receive a closing tag, keeps inline elements like <a>, <strong>, <em> and <code> inside their surrounding sentence, and leaves the contents of <pre> and <textarea> untouched so spaces that matter are never reflowed. Script and style blocks are left in place rather than being parsed as markup.',
      'Two layout controls cover most house styles. Indentation applies to each nested level, while Wrap line length sets a column limit: Off lets long paragraphs and attribute lists run as written, and 80 or 120 breaks long lines and attribute lists to fit. The checkbox “Indent inside <head> and <body>” adds one level beneath <html>, which suits templates where head and body sit visibly inside the root element. Blank runs in the source collapse to single blank lines so output stays predictable.',
      'The panel reports how many opening tags were found, how many lines the output uses and how its byte size compares with your input. Because js-beautify repairs nothing, malformed markup is laid out as written instead of being silently rewritten into a different DOM; a failing beautifier call, which is rare, surfaces as a readable error note. Formatting happens on your device, so internal templates, email layouts and customer pages can be pasted without uploading them. The HTML Formatter engine is downloaded on first use and cached for offline visits afterward.',
    ],
    features: [
      'Re-indent HTML with two spaces, four spaces or tabs',
      'Wrap long lines and attribute lists at 80 or 120 columns, or switch wrapping off',
      'Optionally indent the contents of <head> and <body> under <html>',
      'Keep <pre> and <textarea> content, inline elements and void tags intact',
      'Preserve blank lines between blocks as single breaks',
      'Tag, line and output-size statistics with copy and .html download',
    ],
    howTo: [
      'Paste your markup into the HTML input area, or click “Load sample” to try a demo page.',
      'Select an indentation of 2 spaces, 4 spaces or Tab.',
      'Set Wrap line length to Off, 80 or 120 to control where long lines break.',
      'Tick “Indent inside <head> and <body>” if you want head and body content nested under <html>.',
      'Check the formatted result, then copy it or download formatted.html.',
    ],
    faq: [
      {
        q: 'What does an HTML formatter change in my markup?',
        a: 'It mostly adjusts whitespace: indentation, line breaks between block elements and spacing around attributes. Tags, text, attributes and inline structure are kept, so the page renders the same in a browser after formatting.',
      },
      {
        q: 'Will formatting break the layout of my page?',
        a: 'Significant whitespace is protected. Content inside <pre> and <textarea> is left alone, and inline elements such as links, emphasis and code stay attached to their text, so the browser sees the same words and spacing after beautifying.',
      },
      {
        q: 'Should I enable “Indent inside <head> and <body>”?',
        a: 'That option moves <head> and <body> one level to the right under <html>, with their children indented further. Many teams prefer it for readability; leave it unchecked for the classic flat layout with head and body at the left margin.',
      },
      {
        q: 'How does line wrapping work in the HTML formatter?',
        a: 'With Off, lines run as long as the source requires. Choosing 80 or 120 asks the beautifier to break long text and attribute lists near that column count, which is handy when comparing files in narrow side-by-side diffs.',
      },
      {
        q: 'Does the formatter repair broken or unclosed tags?',
        a: 'No, it is a layout tool rather than an error corrector. Unclosed or misplaced tags are laid out as written, which may look odd at first. Fix structural mistakes in your editor, then paste the corrected markup here.',
      },
      {
        q: 'Can I format HTML while offline?',
        a: 'Once the beautifier has been fetched during your first formatting run, the browser caches it. On later visits the HTML Formatter loads from that cache and keeps working with no network connection, including the samples and download button.',
      },
      {
        q: 'What happens to comments, scripts and inline styles inside the page?',
        a: 'Comments, <script> and <style> blocks are kept in place. The beautifier lays out JavaScript inside <script> and CSS inside <style> using the same indentation, while text inside <pre> and <textarea> is left exactly as written. Strings containing angle brackets are not treated as tags.',
      },
    ],
    related: ['html-entity-encoder-decoder', 'css-formatter', 'js-formatter', 'xml-formatter', 'markdown-to-html'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'css-formatter',
    name: 'CSS Formatter',
    category: 'developer',
    title: buildToolTitle('CSS Formatter', 'developer'),
    description:
      'Beautify or minify stylesheets with this free CSS formatter. Format rules with two, four or tab indentation, or compress CSS safely and keep strings intact.',
    nameHi: 'CSS फ़ॉर्मेटर',
    descriptionHi: 'इस मुफ़्त CSS फ़ॉर्मेटर से स्टाइलशीट सुंदर बनाएँ या मिनिफ़ाई करें। नियमों को दो, चार स्पेस या टैब इंडेंटेशन से फ़ॉर्मेट करें, या स्ट्रिंग सुरक्षित रखते हुए CSS संपीड़ित करें।',
    keywords: ['css formatter', 'format css online', 'css beautifier', 'minify css', 'css pretty printer', 'css compressor'],
    primaryKeyword: 'css formatter',
    intro:
      'Use this CSS formatter to turn compact or messy stylesheets into neatly indented rules, or to shrink them with a single click. Format mode supports two spaces, four spaces or tabs, while Minify strips comments and redundant whitespace without breaking strings, url() values or calc() expressions. Both modes run locally in your browser.',
    about: [
      'In Format mode the stylesheet is passed to js-beautify’s CSS printer, which puts every rule on its own line, splits declarations with semicolons and indents nested blocks inside at-rules such as @media, @supports and @keyframes. A comma-separated selector list gets one selector per line, and comments stay in place so section headers and toggles remain readable for the next person who edits the file.',
      'Minify mode uses a small tokenizer built into this page rather than the beautifier. It walks the stylesheet once, copying quoted strings and unquoted url(data:…) values verbatim, dropping comments and collapsing runs of whitespace. Spaces disappear around braces, semicolons, commas, colons in declarations and the combinators >, + and ~, and the last semicolon before a closing brace is removed. Inside parentheses, spaces around + are kept so calc(100% + 1rem) remains valid, and a space before : in a selector such as .card :hover is preserved because it is a descendant combinator.',
      'A summary strip lists rule blocks, output lines and the byte-size difference between input and output, which makes the saving from minification easy to judge before shipping. CSS is permissive, so the tool will not reject unusual syntax; nested style rules and keyframe steps are both handled by the minifier’s block tracking. Processing uses only local JavaScript, and the formatting engine is fetched once and cached so the CSS Formatter keeps working offline afterward.',
    ],
    features: [
      'Format CSS with two spaces, four spaces or tabs and a blank line between rules',
      'Minify stylesheets with a built-in tokenizer that removes comments and redundant whitespace',
      'Strings, unquoted data URIs and url() values are copied verbatim during minification',
      'calc() expressions keep spaces around + and - so math stays valid',
      'Declarations lose spaces before colons while descendant selectors like .card :hover stay intact',
      'Rule, line and size statistics; copy or download styles.css or styles.min.css',
    ],
    howTo: [
      'Paste your stylesheet into the CSS input box, or click “Load sample” to load a component sheet.',
      'Choose Format to pretty-print the rules or Minify to compress them.',
      'In Format mode, pick 2 spaces, 4 spaces or Tab indentation.',
      'Watch the output panel update as you type; switch modes to compare the readable and compact versions.',
      'Copy the processed CSS or download it as styles.css or styles.min.css.',
    ],
    faq: [
      {
        q: 'How is the CSS formatted in Format mode?',
        a: 'Format mode runs js-beautify over your stylesheet. Each rule block gets its own lines, declarations are aligned with the chosen indentation, at-rule bodies are nested one level deeper and a blank line separates neighbouring rules for readability.',
      },
      {
        q: 'What does the CSS minifier remove?',
        a: 'It strips /* comments */, collapses whitespace, drops spaces around braces, semicolons, commas, selectors and declaration colons, and removes the final semicolon in each block. Strings, url() contents and calc() operators are left untouched so the stylesheet behaves the same.',
      },
      {
        q: 'Why does minified calc() still contain spaces?',
        a: 'The CSS specification requires whitespace on both sides of + and - inside calc(), so calc(100% + 1rem) becomes invalid if those spaces are removed. The minifier only tightens + outside parentheses, which keeps the expression working in every browser.',
      },
      {
        q: 'Will minification break a selector like .card :hover?',
        a: 'No. The minifier tracks whether it is inside a rule or a declaration block, so the space before the colon in .card :hover survives as a descendant combinator. In declarations such as color : red, the spaces around the colon are removed safely.',
      },
      {
        q: 'Are data URIs and quoted strings safe when minifying CSS?',
        a: 'Yes. Quoted strings are read as a single unit, and anything inside url(...) is copied character for character until the closing parenthesis. Comment markers, braces and semicolons that appear inside those values are not treated as CSS syntax.',
      },
      {
        q: 'Does the CSS formatter work offline?',
        a: 'The first time you format CSS, js-beautify is downloaded and stored in the browser cache. After that the tool opens and formats stylesheets without a network connection, and Minify mode needs no external library at all because its tokenizer ships with the page.',
      },
      {
        q: 'Can it handle @media rules and nested CSS?',
        a: 'Both are supported. At-rules that contain other rules, including @media, @supports, @layer and @keyframes, are recognised in Format and Minify modes, and modern nested selectors such as &:hover inside a rule are tracked like any other block.',
      },
    ],
    related: ['html-formatter', 'border-radius-generator', 'box-shadow-generator', 'gradient-generator', 'js-formatter'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'js-formatter',
    name: 'JavaScript Formatter',
    category: 'developer',
    title: buildToolTitle('JavaScript Formatter', 'developer'),
    description:
      'Beautify messy scripts with this free JavaScript formatter. Pick two, four or tab indentation, choose a brace style, and add a trailing newline. Works offline.',
    nameHi: 'JavaScript फ़ॉर्मेटर',
    descriptionHi: 'इस मुफ़्त JavaScript फ़ॉर्मेटर से अव्यवस्थित स्क्रिप्ट सुंदर बनाएँ। दो, चार या टैब इंडेंटेशन चुनें, ब्रेस स्टाइल तय करें और अंत में न्यूलाइन जोड़ें। ऑफ़लाइन भी काम करता है।',
    keywords: [
      'javascript formatter',
      'format javascript online',
      'js beautifier',
      'javascript pretty printer',
      'beautify js',
      'js formatter online',
    ],
    primaryKeyword: 'javascript formatter',
    intro:
      'This JavaScript formatter turns minified or cramped code into readable, consistently indented source. Choose your indentation, a brace style and whether the file ends with a newline, and see the result as you type. Beautifying happens in your browser, so proprietary scripts never leave your machine.',
    about: [
      'Beautification is powered by js-beautify’s JavaScript printer, which re-flows braces, operators, parameter lists and chained calls without executing a single line of your code. Collapse style keeps opening braces at the end of a line and writes else directly after the closing brace. Expand moves every opening brace to its own line, and End-expand keeps opening braces inline while starting else on a fresh line. Strings, template literals, regular expressions and comments pass through untouched, apart from surrounding indentation.',
      'Indentation can be two spaces, four spaces or a tab, and the Newline at end checkbox appends a single trailing line break, which mirrors what Prettier and most linters expect. Existing line breaks are preserved, collapsing longer runs to a single blank line, so deliberate grouping of statements survives, while statements crammed onto one line are expanded into indented blocks. Because beautifiers reformat tokens rather than parse a full syntax tree, unusual or newer syntax usually passes through as text, and only a thrown error from the engine stops the run and appears in a red note.',
      'Beneath the editor, summary cards show how many functions and arrow callbacks appear in the output, the line count and the byte size compared with the input. The panel is handy before a code review, when reading a bundled snippet, or when matching a project’s brace conventions in a quick one-off file; for long-term style, configure your editor’s formatter. The JavaScript Formatter downloads its engine on first use and keeps it cached, so later sessions work offline. Your source is never logged or transmitted.',
    ],
    features: [
      'Beautify JavaScript with two spaces, four spaces or Tab indentation',
      'Three brace styles: Collapse, Expand and End-expand',
      'Optional trailing newline for editors and linters that expect one',
      'Keeps strings, template literals, regular expressions and comments intact',
      'Preserves a single blank line between groups of statements',
      'Function, line and output-size statistics; copy or download .js',
    ],
    howTo: [
      'Paste unformatted or minified JavaScript into the editor on the left, or press “Load sample”.',
      'Pick an indentation and a brace style: Collapse, Expand or End-expand.',
      'Tick or untick “Newline at end” depending on your project convention.',
      'Read the beautified code on the right; it updates a moment after you stop typing.',
      'Copy the code or download it as formatted.js.',
    ],
    faq: [
      {
        q: 'What does a JavaScript formatter do?',
        a: 'A JavaScript formatter rewrites whitespace between tokens so the code is easier to read: consistent indentation, spacing around operators and braces placed according to a style. It does not change behaviour or evaluate the script.',
      },
      {
        q: 'Which brace style should I pick?',
        a: 'Collapse is the common choice: opening braces end the line and else follows the closing brace directly. Expand gives every brace its own line, while End-expand keeps opening braces inline but starts else on a new line. Pick what your team uses.',
      },
      {
        q: 'Does beautifying run my code or load dependencies?',
        a: 'No. js-beautify works on text only, so the script is never executed, imported or bundled. Handling is purely lexical, which means syntax errors do not crash the page; the rare failure from the beautifier itself is shown as an error note.',
      },
      {
        q: 'Why did the formatter not move a brace the way I expected?',
        a: 'Beautifiers follow token patterns rather than a full language grammar, so very new syntax or unusual formatting can keep its original shape. Try switching between Collapse, Expand and End-expand, and fix structural issues in your editor first.',
      },
      {
        q: 'Will a trailing newline be added to the output?',
        a: 'Only when the Newline at end checkbox is ticked, which it is by default. The status line under the output mentions when the file ends with a newline, so you can confirm before copying it into a repository.',
      },
      {
        q: 'Can I use this JavaScript formatter offline?',
        a: 'Yes. Once js-beautify has been loaded on your first run, the service worker keeps it cached. Reopening the page later without internet still gives you the full panel, including samples, brace styles and file download.',
      },
      {
        q: 'Is it safe to paste confidential JavaScript here?',
        a: 'Pasting a private script is fine because formatting is performed by JavaScript running inside the tab. There is no upload endpoint, no server-side logging and no account, so the text stays on your device from input to download.',
      },
    ],
    related: ['json-formatter', 'html-formatter', 'css-formatter', 'json-to-typescript', 'regex-tester'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'sql-formatter',
    name: 'SQL Formatter',
    category: 'developer',
    title: buildToolTitle('SQL Formatter', 'developer'),
    description:
      'Format SQL queries with this free SQL formatter. Supports Standard SQL, PostgreSQL, MySQL, SQLite, T-SQL, BigQuery and PL/SQL, with casing and indent options.',
    nameHi: 'SQL फ़ॉर्मेटर',
    descriptionHi: 'इस मुफ़्त SQL फ़ॉर्मेटर से SQL क्वेरी फ़ॉर्मेट करें। Standard SQL, PostgreSQL, MySQL, SQLite, T-SQL, BigQuery और PL/SQL के साथ केसिंग और इंडेंट विकल्प।',
    keywords: ['sql formatter', 'format sql online', 'sql beautifier', 'sql pretty printer', 'format postgresql query', 'tsql formatter'],
    primaryKeyword: 'sql formatter',
    intro:
      'Paste a cramped or single-line query into this SQL formatter and read it again with each clause on its own line. Pick one of seven dialects, choose uppercase, lowercase or preserved keywords, and set a two- or four-space indent. All parsing happens inside your browser tab, so schema details stay private.',
    about: [
      'The query is tokenised and parsed by sql-formatter, which understands statement structure rather than simply adding line breaks at keywords. SELECT lists, JOIN conditions, WHERE predicates, GROUP BY and ORDER BY items are laid out one per line under their clause, and multiple statements are separated by a blank line. Two-space or four-space indentation applies to nested expressions as well as top-level clauses.',
      'Dialect selection matters for quoting and special syntax. Standard SQL handles common statements, PostgreSQL understands dollar-quoted strings and :: casts, MySQL and SQLite deal with backtick identifiers, SQL Server (T-SQL) accepts square brackets such as [orders], BigQuery supports backtick paths and # comments, and PL/SQL copes with Oracle block syntax. Keyword case changes only SQL keywords: identifiers, table names and string literals keep the capitalisation you typed. If a query cannot be parsed, for example because of an unterminated string or a missing closing parenthesis, the engine’s long error is reduced to one sentence with the line and column.',
      'Above the summary cards, three figures tell you how many statements were detected, how many lines the result occupies and how its size compares with the input. The counter ignores semicolons inside quoted strings and comments, so a query like select \';\' counts as a single statement. Formatting never connects to a database and never sends text anywhere; sql-formatter is cached by the browser after the first run, so the SQL Formatter keeps working offline on later visits.',
    ],
    features: [
      'Format SELECT, INSERT, UPDATE, DELETE, JOIN and CTE queries clause by clause',
      'Seven dialects: Standard SQL, PostgreSQL, MySQL, SQLite, SQL Server (T-SQL), BigQuery and PL/SQL',
      'Keyword case options: UPPERCASE, lowercase or Preserve',
      'Two-space or four-space indentation with blank lines between statements',
      'Readable error notes with line and column for queries that fail to parse',
      'Statement, line and size statistics; copy or download formatted.sql',
    ],
    howTo: [
      'Paste one or more SQL statements into the input panel, or press “Load sample” for a multi-clause query.',
      'Choose the SQL dialect that matches your database.',
      'Select keyword casing and a two-space or four-space indent.',
      'Review the clause-by-clause output on the right; if parsing fails, read the line and column in the error note.',
      'Copy the formatted query or download it as formatted.sql.',
    ],
    faq: [
      {
        q: 'What does a SQL formatter do?',
        a: 'It rearranges whitespace in a query so clauses, joins and column lists are easy to read, without changing what the query asks for. Keywords, identifiers and literals keep their meaning; only layout and optionally keyword casing change.',
      },
      {
        q: 'Which SQL dialects are supported?',
        a: 'Seven are available: Standard SQL for generic queries, PostgreSQL, MySQL, SQLite, SQL Server (T-SQL), BigQuery and PL/SQL for Oracle. Pick the one your database uses so bracketed identifiers, dollar quotes or dialect-specific clauses are parsed correctly.',
      },
      {
        q: 'Why does the dialect selection matter?',
        a: 'Dialects disagree about identifier quoting, parameters and comments. Square brackets work in T-SQL, backticks in MySQL and BigQuery, and dollar-quoted strings in PostgreSQL. Choosing the right dialect prevents valid queries from being rejected or misread.',
      },
      {
        q: 'Does keyword case affect table and column names?',
        a: 'No. UPPERCASE and lowercase apply to SQL keywords such as SELECT, FROM and WHERE. Column names, table aliases, function names and string literals keep exactly the casing you entered, and Preserve leaves keywords alone too.',
      },
      {
        q: 'Why do I get a parse error on a query my database accepts?',
        a: 'sql-formatter covers mainstream statement syntax but not every vendor extension, stored procedure construct or exotic operator. Truncated error messages show the line and column; try another dialect, or simplify the unusual fragment before formatting.',
      },
      {
        q: 'Can I format multiple statements at once?',
        a: 'Yes. Statements separated by semicolons are each formatted and placed in their own blocks with a blank line between them. The Statements card counts top-level semicolons only, so semicolons inside strings or comments do not inflate the total.',
      },
      {
        q: 'Does the SQL formatter work offline?',
        a: 'After the first successful format, sql-formatter is stored in the browser cache and the SQL Formatter opens without a connection. Queries are parsed locally in the page, so nothing is sent to a server for formatting or analytics.',
      },
    ],
    related: ['json-formatter', 'csv-to-json', 'json-to-csv', 'yaml-to-json', 'diff-checker'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
