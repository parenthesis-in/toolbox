import type { ToolEntry } from '../../types';

export const tool: ToolEntry = {
  slug: 'http-status-codes',
  name: 'HTTP Status Code Lookup',
  category: 'developer',
  title: 'HTTP Status Codes — Lookup & Reference | Toolbox',
  description:
    'Search HTTP status codes from 1xx to 5xx: look up 404, 429, 503 and 60+ codes by number, name or meaning with RFC references and plain-English explanations.',
  nameHi: 'HTTP स्टेटस कोड लुकअप',
  descriptionHi:
    'HTTP स्टेटस कोड 1xx से 5xx तक खोजें: नंबर, नाम या अर्थ से 404, 429, 503 जैसे 60+ कोड देखें, साथ में RFC संदर्भ और आसान भाषा में व्याख्या।',
  keywords: [
    'http status codes',
    'http status code list',
    'status code lookup',
    '404 not found',
    'http error codes',
    'rest api status codes',
  ],
  primaryKeyword: 'http status codes',
  intro:
    'Use this HTTP status code lookup to search 62 standard response codes from 1xx to 5xx by number, name, plain-English meaning, older alias or RFC. Type 404, teapot, rate limit or RFC 7725 to see the official name, what the server is telling you and where the code is defined. Everything runs instantly in your browser and works offline.',
  about: [
    'Every HTTP response starts with a three-digit status code that tells the client how the request went. The first digit sorts the code into one of five classes: 1xx means the request is still in progress, 2xx means it succeeded, 3xx points to another location, 4xx blames the request and 5xx blames the server. Within a class the last two digits carry the specific story, which is why 404 and 410 look similar at a glance yet mean different things to a search engine.',
    'The Internet Assigned Numbers Authority keeps the official HTTP Status Code Registry, and most entries here trace back to RFC 9110, the current HTTP semantics specification, or to extensions such as RFC 4918 for WebDAV, RFC 6585 for rate limiting and RFC 7725 for legal blocks. A handful of codes carry older names from earlier RFCs, so 413 now reads Content Too Large where many tutorials still say Payload Too Large, and 422 is Unprocessable Content rather than Unprocessable Entity. Both sets of names are searchable here.',
    'Debugging is easier when you know which side of the connection should act. A 401 needs credentials named in the WWW-Authenticate challenge, a 407 needs credentials for a proxy, a 429 comes with a Retry-After hint and a 503 usually points at overload or maintenance on the server. Use the class chips to study a whole range, such as every redirect code, or search a phrase like timeout or too large to compare related failures.',
  ],
  features: [
    'Searchable reference of 62 HTTP status codes across 1xx, 2xx, 3xx, 4xx and 5xx',
    'Matches code numbers, official names, meanings, aliases and RFC numbers regardless of case',
    'Exact code hits such as 404 appear first, with the rest sorted in numeric order',
    'Class filter chips with counts for informational, success, redirect, client error and server error',
    'Colour-coded code badges that also name the class, so colour is never the only cue',
    'One-click copy of any "404 Not Found" line and a clear empty state when nothing matches',
  ],
  howTo: [
    'Type a number, name, keyword or RFC number into the search box, such as 503, teapot, timeout or RFC 6585.',
    'Click a class chip labelled 1xx through 5xx to narrow the table, or press All to see every code.',
    'Read each row for the code badge, official name, plain-English meaning and RFC reference.',
    'Check the Also known as note beneath a meaning for older names such as Payload Too Large or Unprocessable Entity.',
    'Use the copy button on a row to copy the code and name together, then press Clear search to reset.',
  ],
  faq: [
    {
      q: 'What do the five HTTP status code classes mean?',
      a: 'The first digit sets the class: 1xx is informational, 2xx is success, 3xx is a redirect, 4xx is a client error and 5xx is a server error. The remaining two digits identify the exact condition.',
    },
    {
      q: 'What is the difference between 401 Unauthorized and 403 Forbidden?',
      a: 'A 401 means the request lacks valid credentials, so the client should authenticate and try again. A 403 means the server knows who you are but still refuses access, and retrying with a login will not change the outcome.',
    },
    {
      q: 'Why is 413 called Content Too Large instead of Payload Too Large?',
      a: 'The HTTP semantics update in RFC 9110 renamed 413 to Content Too Large to describe an oversized request body more precisely. Older RFCs and many frameworks still use Payload Too Large, and this lookup lists that name as an alias.',
    },
    {
      q: 'Is 418 I’m a teapot a real HTTP status code?',
      a: 'Yes, 418 is registered with IANA and comes from an April Fools specification, RFC 2324, for the HTCPCP coffee-pot protocol. Servers rarely need it, but frameworks, APIs and test suites keep it as a recognisable joke.',
    },
    {
      q: 'When should an API return 429 Too Many Requests?',
      a: 'Return 429 when a caller exceeds an agreed rate limit or quota for a time window. Include a Retry-After header with the number of seconds to wait so well-behaved clients can back off and retry safely.',
    },
    {
      q: 'Which status code should I use for a URL that has moved permanently?',
      a: 'Use 301 Moved Permanently for permanent moves that may change the method to GET, or 308 Permanent Redirect when the request method and body must be preserved. Both tell search engines and browsers to update links to the new URL.',
    },
  ],
  related: [
    'mime-type-lookup',
    'file-extension-lookup',
    'url-parser',
    'cron-expression-generator',
    'number-base-converter',
  ],
  phase: 5,
  offlineCapable: true,
  lastUpdated: '2026-12-29',
};
