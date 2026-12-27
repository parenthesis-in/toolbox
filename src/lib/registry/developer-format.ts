import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * Developer tools, part A — data formats (Phase 1, 6 tools):
 * JSON Formatter, JSON Validator, Base64 Encoder & Decoder, URL Encoder & Decoder,
 * JWT Decoder, UUID Generator.
 */
export const developerFormatTools: ToolEntry[] = [
  {
    slug: 'json-formatter',
    name: 'JSON Formatter',
    category: 'developer',
    title: buildToolTitle('JSON Formatter', 'developer'),
    description:
      'Free online JSON formatter and beautifier. Pretty-print, minify, sort keys and validate JSON with exact error positions — all in your browser, no uploads.',
    nameHi: 'JSON फ़ॉर्मेटर',
    descriptionHi: 'मुफ़्त ऑनलाइन JSON फ़ॉर्मेटर और ब्यूटीफ़ायर। JSON को सुंदर छापें, मिनिफ़ाई करें, कीज़ क्रमबद्ध करें और सटीक त्रुटि स्थान के साथ जाँचें — सब ब्राउज़र में।',
    keywords: ['json formatter', 'json beautifier', 'json pretty print', 'format json online', 'json minify', 'validate json'],
    primaryKeyword: 'json formatter',
    intro:
      'Paste raw JSON into this free JSON formatter to pretty-print it with your preferred indentation, minify it for production, sort keys alphabetically or check it for syntax errors. Parsing and formatting happen entirely inside your browser, so API payloads, configuration files and customer data never leave your device. Errors are reported with the exact line and column so you can fix broken JSON in seconds.',
    about: [
      'JSON is easy for machines to read and increasingly hard for people to scan once it is minified into a single line. This formatter parses your input with the browser’s native JSON engine, then rebuilds it with consistent indentation — two spaces, four spaces or a tab — and optional alphabetical key sorting. Sorting is applied recursively to nested objects while arrays keep their original order, which makes it easy to diff configuration files or compare two API responses by eye. Switch to minify mode to strip every unnecessary space before shipping a payload.',
      'When the input is not valid JSON, the formatter tells you what went wrong and where. Instead of a vague failure, you get the parser’s message plus the line and column number and the trimmed text of the offending line. Common culprits include trailing commas, single quotes around keys, unquoted keys, comments and unescaped newlines inside strings — all things that are valid in JavaScript objects but not in strict JSON. A summary of key, object, array and depth counts helps you confirm the structure at a glance.',
      'Because the tool uses JSON.parse and JSON.stringify from the browser itself, there is no server round trip and no size limit beyond your device’s memory. Nothing is uploaded or logged, and the formatter keeps working offline after the page has been cached by the service worker.',
    ],
    features: [
      'Pretty-print JSON with 2-space, 4-space or tab indentation',
      'Minify JSON to the smallest valid representation in one click',
      'Sort object keys alphabetically at every nesting level while preserving array order',
      'Precise syntax errors with line, column and the offending source line',
      'Structure summary showing key count, objects, arrays, values and nesting depth',
      'Copy or download the formatted result; runs offline with zero uploads',
    ],
    howTo: [
      'Paste your JSON into the input box, or click “Load sample” to try a ready-made example.',
      'Choose an indentation — 2 spaces, 4 spaces or a tab — and optionally turn on key sorting.',
      'Click “Format JSON” to beautify, or “Minify” to compress the payload onto one line.',
      'If the JSON is invalid, read the line and column in the error message, fix the input and format again.',
      'Copy the result or download it as a .json file.',
    ],
    faq: [
      {
        q: 'What is a JSON formatter?',
        a: 'A JSON formatter (or beautifier) rewrites compact or messy JSON with consistent indentation and line breaks so people can read it. It does not change the data itself — only the whitespace, and optionally the order of object keys.',
      },
      {
        q: 'Is this JSON formatter safe for sensitive data?',
        a: 'Yes. The formatter runs entirely in your browser using the built-in JSON engine. Nothing you paste is uploaded, stored on a server or shared with third parties, which makes it suitable for API responses, tokens and internal configuration files.',
      },
      {
        q: 'Why does my JSON fail to validate?',
        a: 'The most common reasons are trailing commas, single quotes instead of double quotes, unquoted property names, comments and unescaped line breaks inside strings. The error message points to the exact line and column so you can correct it quickly.',
      },
      {
        q: 'Does sorting keys change my data?',
        a: 'No. Object key order carries no meaning in JSON, so alphabetical sorting produces an equivalent document. Array order is never changed because arrays are ordered lists.',
      },
      {
        q: 'Can I minify JSON here as well?',
        a: 'Yes. Click the Minify button to remove all insignificant whitespace and produce the smallest valid JSON string, ready to paste into code or send over the wire.',
      },
      {
        q: 'Is there a file size limit?',
        a: 'No hard limit is imposed by the tool; the practical limit is your device’s available memory. Very large files of tens of megabytes may briefly freeze the tab while the browser parses them.',
      },
      {
        q: 'Does it work offline?',
        a: 'Yes. JSON Formatter is part of the installable Toolbox PWA and is cached for offline use after your first visit.',
      },
    ],
    related: ['json-validator', 'json-to-csv', 'csv-to-json', 'base64-encoder-decoder', 'url-encoder-decoder', 'sql-formatter'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'json-validator',
    name: 'JSON Validator',
    category: 'developer',
    title: buildToolTitle('JSON Validator', 'developer'),
    description:
      'Use this free JSON validator to check JSON syntax as you type. See the exact error line and column, plus keys, arrays, depth and size stats — locally.',
    nameHi: 'JSON वैलिडेटर',
    descriptionHi: 'इस मुफ़्त JSON वैलिडेटर से टाइप करते ही JSON सिंटैक्स जाँचें। सटीक त्रुटि लाइन और कॉलम, साथ ही कीज़, ऐरे, गहराई और आकार के आँकड़े स्थानीय रूप से देखें।',
    keywords: ['json validator', 'validate json online', 'json syntax checker', 'check json', 'json error checker', 'json linter'],
    primaryKeyword: 'json validator',
    intro:
      'Paste a document into this free JSON validator to find out immediately whether it is well-formed. When something is wrong you get the parser’s explanation, the exact line and column, and the offending source line; when it is valid you get a compact summary of its structure. Everything runs locally in your browser.',
    about: [
      'Validation happens on every keystroke, with no button to press. The document is handed to the browser’s own JSON.parse, so the rules applied are exactly the ones your code will meet at runtime: double-quoted keys, no trailing commas, no comments and no single-quoted strings. When parsing fails, a small scanner walks the text to pinpoint where the first mistake begins, because browser engines disagree about how much detail their error messages include.',
      'That scanner explains typical mistakes in plain language: a trailing comma before a closing brace, a property name without quotes, a comment, an unescaped line break inside a string, or a truncated object that ends too early. Alongside the line and column you see the trimmed text of the offending line, so you can spot the stray character without counting across the editor. Leading blank lines are preserved in the reported position, matching what you pasted.',
      'When the document passes, the tool reports its top-level type, how many keys, objects and arrays it contains, the maximum container nesting depth, and the size of the minified form in bytes. Nested structures are counted at every level, not just the first, which makes it easy to confirm the shape of an API response or config file before shipping it. Validated text stays on your device and is never transmitted.',
    ],
    features: [
      'Live validation as you type, paste or edit — no submit button needed',
      'Precise error messages with line, column and the trimmed offending line',
      'Plain-language explanations for trailing commas, single quotes, comments and truncated input',
      'Top-level type detection for objects, arrays, strings, numbers, booleans and null',
      'Structure statistics: key count, objects, arrays, total values, maximum depth and minified size',
      'Load a sample document, clear the editor in one click and keep working offline',
    ],
    howTo: [
      'Paste or type your JSON document into the editor, or select Load sample for a ready-made example.',
      'Watch the status banner update beneath the editor as you type; no button press is required.',
      'If the document is invalid, read the parser message and note the line and column shown next to it.',
      'Compare the quoted offending line with your input, correct the syntax and let validation run again.',
      'Once the banner turns green, review the top-level type and structure statistics below it.',
    ],
    faq: [
      {
        q: 'What does a JSON validator check?',
        a: 'It checks that a document follows the strict JSON grammar — quoted keys, double-quoted strings, no trailing commas, no comments, and properly formed numbers, arrays and objects. This tool also reports structural statistics so you can inspect what the document contains.',
      },
      {
        q: 'Is this JSON validator free to use?',
        a: 'Yes, it is completely free with no account, trial or usage cap. The validator is part of Toolbox, an installable web app that keeps working offline once your browser has cached it, so you can rely on it on planes or locked-down networks.',
      },
      {
        q: 'Why does my JSON show an error at a line that looks fine?',
        a: 'JSON parsers stop at the first problem they meet, and the reported position is often one character past the real mistake. A missing comma on the previous line is usually flagged where the next key begins, so check the line above too.',
      },
      {
        q: 'What is different from the JSON Formatter?',
        a: 'The validator answers one question — is this document valid, and if not, why? It leaves your formatting untouched. When you also want to pretty-print, minify or sort keys, open the JSON Formatter, which shares the same parser and error locator.',
      },
      {
        q: 'Does it handle large JSON files?',
        a: 'Documents of several megabytes validate almost instantly because the browser’s native parser does the work. Memory rather than a fixed limit decides the practical maximum. While very large files are processed, the tab may pause for a moment.',
      },
      {
        q: 'Is my data sent anywhere when I validate?',
        a: 'No. The document is parsed by JavaScript already running on the page, with no network request involved. Your JSON never reaches a server, so pasting production payloads, webhook bodies or configuration files carries no privacy risk.',
      },
      {
        q: 'Can I validate JSON on a phone?',
        a: 'Yes. The layout is mobile-first, the editor accepts pasted clipboard content, and you can add Toolbox to your home screen so the validator opens like a native app and works without a connection.',
      },
    ],
    related: ['json-formatter', 'base64-encoder-decoder', 'url-encoder-decoder', 'json-to-csv'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'base64-encoder-decoder',
    name: 'Base64 Encoder & Decoder',
    category: 'developer',
    title: buildToolTitle('Base64 Encoder & Decoder', 'developer'),
    description:
      'Encode and decode Base64 text with this free Base64 encoder and decoder. Switch between standard and URL-safe alphabets with full UTF-8 emoji support.',
    nameHi: 'बेस64 एन्कोडर और डिकोडर',
    descriptionHi: 'इस मुफ़्त बेस64 एन्कोडर और डिकोडर से Base64 टेक्स्ट एन्कोड व डिकोड करें। स्टैंडर्ड और URL-सेफ़ अक्षर-समूह में स्विच करें, पूर्ण UTF-8 इमोजी समर्थन के साथ।',
    keywords: ['base64 encoder', 'base64 decoder', 'encode base64', 'decode base64', 'base64url encode', 'utf8 base64 converter'],
    primaryKeyword: 'base64 encoder',
    intro:
      'This free Base64 encoder converts readable text into the ASCII-safe Base64 alphabet and turns Base64 strings back into text. Choose the standard alphabet or the URL-safe variant, and let the decoder accept either form, padded or unpadded. Accents, emoji and non-Latin scripts are preserved through UTF-8 encoding and decoding in your browser.',
    about: [
      'Text is first encoded to UTF-8 bytes with the browser’s TextEncoder, then each group of three bytes is rewritten as four Base64 characters. Because the conversion works on bytes rather than UTF-16 code units, strings such as “café”, “こんにちは” or “🚀” produce the same output as a command-line encoder, while a naive btoa(text) call would throw or garble them. Decoding reverses the pipeline: bytes are recovered from the alphabet and read through a strict UTF-8 decoder.',
      'The URL-safe option, often called Base64URL, replaces the plus and slash characters with hyphen and underscore and strips the trailing equals padding. It is the variant used inside JSON Web Tokens and in query parameters, where + and / would otherwise need escaping. Decoding is deliberately forgiving: standard and URL-safe characters may be mixed, padding is optional, and spaces or line breaks from wrapped files are ignored. Output that is not valid UTF-8, such as raw binary, is reported instead of silently garbled.',
      'Typical uses include embedding small images as data URIs, inspecting Authorization: Basic headers, moving binary-ish payloads through JSON, and checking why a token segment looks truncated. Everything happens inside the tab, so encoded credentials and private notes are never uploaded or logged. The output box offers one-click copy and a text download for either direction.',
    ],
    features: [
      'Encode text to standard Base64 or decode existing Base64 strings',
      'URL-safe Base64URL mode using - and _ with padding trimmed',
      'Decoder accepts standard, URL-safe, padded and unpadded input alike',
      'Correct UTF-8 handling for emoji, accents, CJK and other scripts',
      'Clear error messages for illegal characters, bad padding and non-UTF-8 bytes',
      'Copy or download the output, and send the result back to the input with one click',
    ],
    howTo: [
      'Choose Encode to convert text to Base64, or Decode to turn Base64 back into readable text.',
      'Type or paste your content into the input box, or select Load sample to see a unicode example.',
      'For encoding, tick URL-safe if you need the Base64URL alphabet without = padding.',
      'Read the result in the output box; invalid Base64 shows an error explaining what to fix.',
      'Use copy, download, or Use output as input to feed the result straight back for a round trip.',
    ],
    faq: [
      {
        q: 'What is Base64 encoding?',
        a: 'Base64 represents arbitrary bytes using 64 safe ASCII characters, so data can travel through systems that only expect text. It is an encoding, not encryption — anyone can reverse it, so never use it to hide passwords or secrets.',
      },
      {
        q: 'What is the difference between Base64 and Base64URL?',
        a: 'Standard Base64 uses + and / and ends with = padding. Base64URL swaps those symbols for - and _ and usually omits padding so the result can sit inside URLs, filenames and JSON Web Tokens without extra escaping. The decoder here reads both forms.',
      },
      {
        q: 'Why do emoji or accented letters sometimes break Base64 tools?',
        a: 'The old btoa() function only understands Latin-1 characters, so it throws on anything above code point 255. This tool first converts text to UTF-8 bytes with TextEncoder, which handles emoji and every writing system correctly.',
      },
      {
        q: 'Does this Base64 encoder work offline?',
        a: 'Yes. The encoder and decoder are bundled with the Toolbox app and cached by the service worker, so after one visit you can encode or decode with no internet connection at all.',
      },
      {
        q: 'Is it safe to decode a token or password here?',
        a: 'The conversion is performed by JavaScript on your own device and no input is transmitted. Even so, decode credentials only on a device you trust, and remember that anyone holding a Base64 string can read it just as easily.',
      },
      {
        q: 'Why am I getting an invalid Base64 error?',
        a: 'The most frequent causes are a copied fragment that is missing characters, a URL-encoded string containing % signs, or stray punctuation from chat apps. Padding that is present must complete the final group to a multiple of four characters.',
      },
      {
        q: 'Can I decode Base64 that contains binary data?',
        a: 'This tool is designed for text, so bytes that do not form valid UTF-8 are flagged with an error rather than shown as replacement symbols. Use a dedicated hex or file viewer when you need to inspect arbitrary binary content.',
      },
    ],
    related: ['url-encoder-decoder', 'jwt-decoder', 'json-validator', 'hash-generator'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'url-encoder-decoder',
    name: 'URL Encoder & Decoder',
    category: 'developer',
    title: buildToolTitle('URL Encoder & Decoder', 'developer'),
    description:
      'Encode or decode URLs and query strings with this free URL encoder. Switch between component and full-URL modes, fix malformed % escapes and copy the result.',
    nameHi: 'URL एन्कोडर और डिकोडर',
    descriptionHi: 'इस मुफ़्त URL एन्कोडर से URL और क्वेरी स्ट्रिंग एन्कोड या डिकोड करें। कंपोनेंट और फ़ुल-URL मोड में स्विच करें, ख़राब % एस्केप ठीक करें और परिणाम कॉपी करें।',
    keywords: ['url encoder', 'url decoder', 'urlencode online', 'percent encoding', 'encode uri component', 'decode url'],
    primaryKeyword: 'url encoder',
    intro:
      'Use this URL encoder to turn spaces, ampersands, question marks and other reserved characters into percent-encoded escapes, or to decode an escaped link back into readable text. Component mode matches encodeURIComponent for query values and path segments, while Full URL mode matches encodeURI for complete addresses. Encoding and decoding take place directly in the browser.',
    about: [
      'URLs may only contain a limited set of ASCII characters, and a handful of them — &, =, ?, #, /, +, % — carry structural meaning. Percent-encoding replaces everything else with a % sign followed by two hexadecimal digits of its UTF-8 bytes: a space becomes %20, an ampersand %26 and a rupee sign %E2%82%B9. Choosing the wrong scope breaks links: escaping a whole address with component rules turns https:// into https%3A%2F%2F, which no browser can follow.',
      'Switch between the two scopes to match your context. Component mode suits a single query parameter value, a path segment or a redirect target nested inside another URL. Full URL mode leaves :, /, ?, &, =, # and similar delimiters untouched and only escapes characters that are never valid in a URL, such as spaces, quotes, angle brackets and non-ASCII letters. The decode direction mirrors this: component decoding expands every escape, while full-URL decoding keeps escaped delimiters intact.',
      'Decoding is strict about syntax. A lone % at the end, an escape like %A, or a %XX sequence that is not valid UTF-8 raises an error pointing to the character where the problem was found, and a decoded plus sign stays a plus rather than becoming a space — the tool is not an application/x-www-form-urlencoded decoder. A “Use output as input” button moves the result back into the editor and flips the direction, which makes round-trip checks quick.',
    ],
    features: [
      'Encode and decode in one switch, with results updated as you type',
      'Component mode using encodeURIComponent rules for query values and path segments',
      'Full URL mode using encodeURI rules that preserve :, /, ?, &, = and #',
      'Malformed percent-encoding errors with the position of the broken %XX escape',
      'Use output as input to reverse direction and verify a round trip',
      'Character counts and UTF-8 output size, plus copy and download',
    ],
    howTo: [
      'Select Encode or Decode under Direction, depending on what you want to do.',
      'Pick Component for a single value or Full URL for a complete address.',
      'Paste your text or link into the editor, or choose Load sample to see a query string with spaces and accents.',
      'Copy or download the result from the output box; errors for broken % escapes appear below the input.',
      'Press Use output as input to move the result back up and flip the direction for a round-trip check.',
    ],
    faq: [
      {
        q: 'What does a URL encoder do?',
        a: 'It converts characters that are unsafe or ambiguous inside a web address into percent-encoded triplets, such as %20 for a space. This keeps links valid in browsers, HTTP requests, HTML attributes and QR codes.',
      },
      {
        q: 'Should I use encodeURIComponent or encodeURI?',
        a: 'Use encodeURIComponent (Component mode) for individual query values, path segments or anything nested inside another URL. Use encodeURI (Full URL mode) only when escaping an entire address, because it preserves delimiters such as slashes, question marks and ampersands.',
      },
      {
        q: 'Why does a plus sign stay a plus when decoding?',
        a: 'Percent-decoding and HTML form decoding are different algorithms. This decoder implements decodeURIComponent and decodeURI, where + is a literal character; it does not turn + into a space the way application/x-www-form-urlencoded parsing would.',
      },
      {
        q: 'What causes a malformed percent-encoding error?',
        a: 'The input contains a % that is not followed by two hexadecimal digits, such as %A at the end of a string, or a triplet that decodes to invalid UTF-8 bytes. The error message names the character position so you can repair the link.',
      },
      {
        q: 'Is this URL encoder private?',
        a: 'Every conversion runs in page JavaScript without contacting a server. That matters when you are decoding links containing access tokens, email addresses or signed query strings: none of that text is transmitted or stored by Toolbox.',
      },
      {
        q: 'Can it encode non-English characters?',
        a: 'Yes. Letters outside ASCII are first converted to UTF-8 bytes and then percent-encoded, so “café” becomes caf%C3%A9 and Japanese or Hindi text is handled the same way. Decoding turns those bytes back into the original characters.',
      },
      {
        q: 'When would I need to decode a URL?',
        a: 'Decoding helps when reading redirect parameters, analytics utm values or nested links that arrive fully escaped. It also reveals what a shortened or obfuscated link really points to before you open it.',
      },
    ],
    related: ['base64-encoder-decoder', 'jwt-decoder', 'uuid-generator', 'slug-generator', 'url-parser'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'jwt-decoder',
    name: 'JWT Decoder',
    category: 'developer',
    title: buildToolTitle('JWT Decoder', 'developer'),
    description:
      'Inspect JSON Web Tokens with this free JWT decoder. Read the header, payload and exp, iat and nbf claims in your browser — no signature checks, no uploads.',
    nameHi: 'JWT डिकोडर',
    descriptionHi: 'इस मुफ़्त JWT डिकोडर से JSON Web टोकन देखें। हेडर, पेलोड और exp, iat व nbf दावों को ब्राउज़र में पढ़ें — सिग्नेचर जाँच नहीं, कोई अपलोड नहीं।',
    keywords: ['jwt decoder', 'decode jwt', 'jwt token decoder', 'json web token decoder', 'inspect jwt', 'jwt payload viewer'],
    primaryKeyword: 'jwt decoder',
    intro:
      'A JSON Web Token packs three base64url segments — header, payload and signature — into one compact string. This free JWT decoder turns those segments back into readable JSON and explains the exp, iat and nbf timestamps in your local time zone. Decoding happens entirely on your device; the signature is never verified.',
    about: [
      'A JWT is not encrypted — it is simply serialized. The first segment is the header, which normally names the signing algorithm (alg) and token type (typ). The second is the payload, a JSON object of claims such as sub, iss, aud, exp, iat and nbf. The third is the cryptographic signature. Each segment uses Base64URL without padding, so this decoder restores the missing padding, maps - and _ back to + and /, decodes UTF-8 bytes and parses the JSON.',
      'Once decoded, three registered time claims deserve attention. exp is the moment the token stops being valid; nbf is the earliest moment it may be used; iat records when it was issued. The tool compares each NumericDate (seconds since the Unix epoch) with your device clock and labels it Valid, Expired, Not yet valid, or Issued in the future. If a payload stores a timestamp as a string, or omits these claims, the section says so rather than guessing.',
      'Treat a decoded token like a postcard, not a sealed letter. Anyone holding it can read the claims you see here, and this tool deliberately skips signature verification: validating an HMAC, RSA or ECDSA signature needs the issuer’s key and library-specific rules. Use the output to debug an authorization flow, check whether an access token has expired, or confirm which scopes a server issued — but never paste production tokens into untrusted sites or screenshots.',
    ],
    features: [
      'Decodes header and payload from Base64URL into pretty-printed, copyable JSON',
      'Explains exp, iat and nbf claims in local time with valid, expired or not-yet-valid status',
      'Shows the signature segment truncated, with a one-click copy button for the full value',
      'Accepts tokens with a Bearer prefix, line breaks or surrounding whitespace',
      'Specific errors for wrong segment counts, invalid Base64URL, bad JSON and non-object segments',
      'Prominent reminder that signatures are not verified and tokens never leave the page',
    ],
    howTo: [
      'Paste the compact token into the JWT token box, or press Load sample to inspect a demo token.',
      'Read the Header and Payload boxes, which show the decoded JSON with copy and download buttons.',
      'Check the Time claims section to see each timestamp in local time and whether it is valid, expired or not yet valid.',
      'Inspect the truncated signature segment, or copy it in full if you need it for a separate verification step.',
      'If decoding fails, read the error message and confirm the token has exactly three dot-separated segments.',
    ],
    faq: [
      {
        q: 'What is a JWT decoder?',
        a: 'A JWT decoder converts the Base64URL-encoded header, payload and signature segments of a JSON Web Token back into readable form. It lets you see which algorithm signed the token and which claims it carries without opening a developer console.',
      },
      {
        q: 'Does this tool verify the JWT signature?',
        a: 'No. It decodes the header and payload and checks whether the exp, iat and nbf timestamps have passed according to your device clock. Verifying a signature requires the issuer’s secret or public key and must happen on your server.',
      },
      {
        q: 'Is it safe to paste a JWT here?',
        a: 'The token is decoded by JavaScript inside your browser and never sent over the network. That said, real access tokens are bearer credentials, so avoid pasting production tokens anywhere you do not fully trust, and prefer a sample token during demos.',
      },
      {
        q: 'Why does my token show as expired?',
        a: 'The exp claim is a Unix timestamp in seconds. If it is earlier than the current time on your device, the token is no longer valid. Check for clock drift or time zone confusion, since the comparison is always in UTC.',
      },
      {
        q: 'What does “not yet valid” mean for nbf?',
        a: 'A token with an nbf (not before) claim in the future must be rejected until that moment arrives. The label appears when nbf is later than your current time, which usually points to a clock mismatch between the issuer and your machine.',
      },
      {
        q: 'What is the difference between a JWT header and payload?',
        a: 'The header is metadata about the token, typically the signing algorithm and type. The payload is the set of claims — such as subject, issuer, audience, scopes and expiry — that the issuer wants the recipient to know.',
      },
      {
        q: 'Why do I get an error about three segments?',
        a: 'A compact JWT must contain exactly two dots separating three segments. Errors usually come from copying only the payload segment, pasting a five-part JWE instead, or truncating the token so that a segment or dot is missing.',
      },
    ],
    related: ['base64-encoder-decoder', 'url-encoder-decoder', 'json-formatter', 'hash-generator'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'uuid-generator',
    name: 'UUID Generator',
    category: 'developer',
    title: buildToolTitle('UUID Generator', 'developer'),
    description:
      'Generate up to 100 random version 4 UUIDs with this free UUID generator. Pick uppercase or hyphen-free output, then copy or download the list as a text file.',
    nameHi: 'UUID जनरेटर',
    descriptionHi: 'इस मुफ़्त UUID जनरेटर से 100 तक रैंडम वर्ज़न 4 UUID बनाएँ। अपरकेस या बिना हाइफ़न आउटपुट चुनें, फिर सूची कॉपी करें या टेक्स्ट फ़ाइल में डाउनलोड करें।',
    keywords: ['uuid generator', 'guid generator', 'generate uuid', 'uuid v4', 'random uuid', 'uuid4 generator'],
    primaryKeyword: 'uuid generator',
    intro:
      'This UUID generator creates random version 4 identifiers in your browser, from a single value up to a batch of one hundred. Toggle uppercase or hyphen-free formatting and copy or download the list as a plain text file. Each identifier is produced with cryptographically secure randomness, so collisions are practically impossible.',
    about: [
      'A version 4 UUID is 128 bits long, but only 122 of those bits are random. Six bits are fixed to advertise the version (0100) and the RFC 4122 variant (10xx), which you can see in the 13th and 17th hexadecimal digits of every value here: the 13th is always 4 and the 17th is one of 8, 9, a or b. The remaining characters come from the browser’s crypto.randomUUID() when available, falling back to crypto.getRandomValues() with the same bit layout.',
      'That leaves around 5.3 × 10^36 possible identifiers per call, so the chance of two independently generated UUIDs colliding is negligible even across billions of records. These are random identifiers, not time-ordered ones, so they reveal nothing about when or where they were created. The formatting switches are purely cosmetic: uppercase is handy for databases that compare text case-sensitively, and removing hyphens produces a compact 32-character string for URLs, filenames or legacy columns.',
      'Common uses include primary keys for new rows, idempotency keys for background jobs, correlation IDs in logs, filenames for uploaded assets and placeholder IDs in test fixtures. Because every value is computed inside the page, nothing is requested from a server and generated identifiers are not recorded. Batch generation handles up to 100 values at a time, and the output updates on the spot when you change formatting options.',
    ],
    features: [
      'Generate 1 to 100 version 4 UUIDs per batch, five by default',
      'Uses crypto.randomUUID() with a getRandomValues() fallback for older browsers',
      'Uppercase and hyphen-free formatting options applied instantly',
      'One UUID per line, ready to copy or download as uuids.txt',
      'Regenerate button creates a fresh batch without reloading the page',
      'Runs fully offline after install; identifiers are never sent anywhere',
    ],
    howTo: [
      'Open the tool — five random UUIDs are generated automatically on first load.',
      'Enter how many identifiers you need, from 1 to 100.',
      'Tick Uppercase or Remove hyphens to reformat the current list without generating new values.',
      'Press Regenerate to create a fresh batch using the count in the box.',
      'Copy the list or download it as uuids.txt for use in code, spreadsheets or fixtures.',
    ],
    faq: [
      {
        q: 'What version of UUID does this generator produce?',
        a: 'Every value is a version 4 UUID as defined by RFC 4122 and RFC 9562: 122 random bits plus 6 fixed version and variant bits. The 13th hexadecimal digit is always 4 and the 17th is always 8, 9, a or b.',
      },
      {
        q: 'Are UUIDs generated here cryptographically secure?',
        a: 'Yes. Generation relies on the browser’s Web Crypto API — crypto.randomUUID(), or crypto.getRandomValues() where that function is unavailable — which draws from the operating system’s secure random source rather than Math.random().',
      },
      {
        q: 'Can two generated UUIDs be identical?',
        a: 'Theoretically yes, practically no. With 122 random bits there are about 5.3 undecillion possible values, so the probability of a duplicate in a modest batch is far smaller than a hardware error. Still treat UUID columns as unique constraints.',
      },
      {
        q: 'Is a UUID the same as a GUID?',
        a: 'Effectively yes. GUID is Microsoft’s name for the same 128-bit identifier format, written with the same 8-4-4-4-12 hyphen pattern. A version 4 GUID from Windows tools and a version 4 UUID from this generator follow identical rules.',
      },
      {
        q: 'Should I remove hyphens from a UUID?',
        a: 'Only if the system that stores it expects 32 hexadecimal characters. Hyphens are part of the standard text form and several databases and APIs validate that form strictly, so keeping them avoids conversion bugs later.',
      },
      {
        q: 'Does this UUID generator work without internet?',
        a: 'Once Toolbox has been loaded or installed as a PWA, the generator runs from the local cache and needs no connection. Randomness comes from your device, so no server call is made at any point.',
      },
      {
        q: 'When should I use a UUID instead of an auto-incrementing number?',
        a: 'UUIDs are useful when identifiers must be created on the client before a record reaches the database, when you do not want to expose record counts, or when several systems merge data. Auto-increment integers remain smaller and easier to read for simple single-database apps.',
      },
    ],
    related: ['jwt-decoder', 'base64-encoder-decoder', 'json-validator', 'password-generator'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
