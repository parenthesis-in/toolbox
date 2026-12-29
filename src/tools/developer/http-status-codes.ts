/**
 * Pure HTTP status code reference data and search — no React, no DOM.
 *
 * HTTP_STATUS_CODES mirrors the IANA HTTP Status Code Registry for the five
 * standard classes (1xx–5xx). Names follow current RFCs such as RFC 9110;
 * older names that still appear in tutorials are stored in `aka` so they stay
 * searchable. Each row carries a plain-English note on what the code means
 * and what usually triggers it.
 */

export const STATUS_CATEGORIES = [
  { id: 'informational', label: '1xx Informational', short: '1xx' },
  { id: 'success', label: '2xx Success', short: '2xx' },
  { id: 'redirect', label: '3xx Redirection', short: '3xx' },
  { id: 'client-error', label: '4xx Client Error', short: '4xx' },
  { id: 'server-error', label: '5xx Server Error', short: '5xx' },
] as const;

export type StatusCategory = (typeof STATUS_CATEGORIES)[number]['id'];

export interface HttpStatusCodeEntry {
  /** Three-digit status code, e.g. 404. */
  code: number;
  /** Current registered reason phrase, e.g. "Not Found". */
  name: string;
  /** Class derived from the first digit of the code. */
  category: StatusCategory;
  /** Plain-English meaning plus the usual cause, in one or two sentences. */
  description: string;
  /** Primary RFC that defines or registers the code. */
  rfc?: string;
  /** Older or informal names that are still widely used. */
  aka?: string[];
}

export const HTTP_STATUS_CODES: ReadonlyArray<HttpStatusCodeEntry> = [
  /* ---------------------------- 1xx Informational --------------------------- */
  {
    code: 100,
    name: 'Continue',
    category: 'informational',
    rfc: 'RFC 9110',
    description:
      'The server has received the request headers and tells the client to go ahead with the request body. It appears as an interim reply when a client sends an Expect: 100-continue header before a large upload.',
  },
  {
    code: 101,
    name: 'Switching Protocols',
    category: 'informational',
    rfc: 'RFC 9110',
    description:
      'The server accepts the client’s request to switch protocols, most often upgrading an HTTP connection to WebSocket. It is the handshake reply behind a successful Upgrade request.',
  },
  {
    code: 102,
    name: 'Processing',
    category: 'informational',
    rfc: 'RFC 2518',
    description:
      'The server has accepted the whole request but is still working on it, so the client should wait for the final status without timing out. WebDAV clients may see it during long-running operations; it is rarely sent today.',
  },
  {
    code: 103,
    name: 'Early Hints',
    category: 'informational',
    rfc: 'RFC 8297',
    description:
      'The server sends an early interim response with hints, such as Link headers for stylesheets or preloads, while it prepares the final response. Browsers use it to start fetching critical resources sooner.',
  },

  /* -------------------------------- 2xx Success ----------------------------- */
  {
    code: 200,
    name: 'OK',
    category: 'success',
    rfc: 'RFC 9110',
    description:
      'The request succeeded and the response body holds the expected representation. It is the default success status for GET, PUT and most API calls.',
  },
  {
    code: 201,
    name: 'Created',
    category: 'success',
    rfc: 'RFC 9110',
    description:
      'The request succeeded and a new resource was created, with its location usually given in the Location header. APIs return it after a POST that inserts a record.',
  },
  {
    code: 202,
    name: 'Accepted',
    category: 'success',
    rfc: 'RFC 9110',
    description:
      'The request has been accepted for processing, but the work is not finished yet. It suits asynchronous jobs such as queued emails, exports or background renders.',
  },
  {
    code: 203,
    name: 'Non-Authoritative Information',
    category: 'success',
    rfc: 'RFC 9110',
    description:
      'The response came from a transforming proxy rather than the origin server, so the payload may have been altered. It rarely appears outside caching or content-filtering setups.',
  },
  {
    code: 204,
    name: 'No Content',
    category: 'success',
    rfc: 'RFC 9110',
    description:
      'The request succeeded and there is nothing to send back in the body. It is common for successful DELETE or PUT calls and form saves where the client already knows the outcome.',
  },
  {
    code: 205,
    name: 'Reset Content',
    category: 'success',
    rfc: 'RFC 9110',
    description:
      'The request succeeded and the client should reset the document view, for example clearing a form after submission. The response carries no body.',
  },
  {
    code: 206,
    name: 'Partial Content',
    category: 'success',
    rfc: 'RFC 9110',
    description:
      'Only the byte range the client asked for is included in the response. Media players and download managers use Range requests to stream or resume files.',
  },
  {
    code: 207,
    name: 'Multi-Status',
    category: 'success',
    rfc: 'RFC 4918',
    description:
      'The response body is a document carrying a separate status for several operations, usually inside WebDAV. Batch APIs also borrow the code to report mixed results.',
  },
  {
    code: 208,
    name: 'Already Reported',
    category: 'success',
    rfc: 'RFC 5842',
    description:
      'Inside a WebDAV multistatus response, this marks a resource that was already listed earlier in the same report so it is not repeated. It avoids duplicate bindings for the same URI.',
  },
  {
    code: 226,
    name: 'IM Used',
    category: 'success',
    rfc: 'RFC 3229',
    description:
      'The server fulfilled the request by applying one or more delta encodings to the stored representation. It appears when using HTTP delta encoding to send only what changed.',
  },

  /* ------------------------------ 3xx Redirection --------------------------- */
  {
    code: 300,
    name: 'Multiple Choices',
    category: 'redirect',
    rfc: 'RFC 9110',
    description:
      'Several representations of the resource are available and the server is listing alternatives for the client to pick. It may include a Location header pointing to the preferred choice.',
  },
  {
    code: 301,
    name: 'Moved Permanently',
    category: 'redirect',
    rfc: 'RFC 9110',
    description:
      'The resource has a new permanent URL and this and future requests should use it. Search engines and browsers update bookmarks and links when they see it.',
  },
  {
    code: 302,
    name: 'Found',
    category: 'redirect',
    rfc: 'RFC 9110',
    aka: ['Moved Temporarily'],
    description:
      'The resource temporarily lives at another URL given in the Location header. Clients should keep requesting the original address next time; older documentation called it Moved Temporarily.',
  },
  {
    code: 303,
    name: 'See Other',
    category: 'redirect',
    rfc: 'RFC 9110',
    description:
      'The result of a request can be found at another URL, which the client should fetch with a GET. It is the classic reply after a form POST to avoid resubmission on refresh.',
  },
  {
    code: 304,
    name: 'Not Modified',
    category: 'redirect',
    rfc: 'RFC 9110',
    description:
      'The cached copy is still fresh, so the server sends no body. Browsers receive it after conditional requests with If-None-Match or If-Modified-Since.',
  },
  {
    code: 305,
    name: 'Use Proxy',
    category: 'redirect',
    rfc: 'RFC 9110',
    description:
      'Older specifications required the client to reach the resource through a proxy named in the Location header. It is deprecated and registered as unused because of security risks, so modern servers do not send it.',
  },
  {
    code: 307,
    name: 'Temporary Redirect',
    category: 'redirect',
    rfc: 'RFC 9110',
    description:
      'The resource is temporarily at another URL and the client must repeat the same request method when following the Location header. Unlike 302, a POST stays a POST.',
  },
  {
    code: 308,
    name: 'Permanent Redirect',
    category: 'redirect',
    rfc: 'RFC 7538',
    description:
      'The resource has moved permanently and the client must repeat the same method at the new URL. It combines the permanence of 301 with the method-preserving rule of 307.',
  },

  /* ------------------------------ 4xx Client Error -------------------------- */
  {
    code: 400,
    name: 'Bad Request',
    category: 'client-error',
    rfc: 'RFC 9110',
    description:
      'The server cannot process the request because its syntax, framing or parameters are malformed. Typical causes are invalid JSON, broken headers or a garbled URL.',
  },
  {
    code: 401,
    name: 'Unauthorized',
    category: 'client-error',
    rfc: 'RFC 9110',
    description:
      'The request lacks valid authentication credentials for this resource. The response normally includes a WWW-Authenticate header explaining how to log in.',
  },
  {
    code: 402,
    name: 'Payment Required',
    category: 'client-error',
    rfc: 'RFC 9110',
    description:
      'Reserved for future use where payment or billing access is required. Some APIs use it for paid plans, exhausted quotas or demo gateways even though the standard leaves it optional.',
  },
  {
    code: 403,
    name: 'Forbidden',
    category: 'client-error',
    rfc: 'RFC 9110',
    description:
      'The server understood the request but refuses to authorise it, and logging in again will not help. Causes include file permissions, account bans, IP blocks or missing roles.',
  },
  {
    code: 404,
    name: 'Not Found',
    category: 'client-error',
    rfc: 'RFC 9110',
    description:
      'The server found no resource matching the requested URL. A mistyped path, deleted page or moved file usually produces it, and some servers hide restricted resources behind it.',
  },
  {
    code: 405,
    name: 'Method Not Allowed',
    category: 'client-error',
    rfc: 'RFC 9110',
    description:
      'The URL exists but does not support the HTTP method used, such as DELETE on a read-only endpoint. The allowed methods appear in the Allow response header.',
  },
  {
    code: 406,
    name: 'Not Acceptable',
    category: 'client-error',
    rfc: 'RFC 9110',
    description:
      'The server cannot produce a representation matching the Accept, Accept-Language or Accept-Encoding headers sent by the client. It often arises when a client asks for a format or language the endpoint does not offer.',
  },
  {
    code: 407,
    name: 'Proxy Authentication Required',
    category: 'client-error',
    rfc: 'RFC 9110',
    description:
      'The client must first authenticate with a proxy before its request can pass through. It works like 401, except the Proxy-Authenticate header names the proxy’s challenge.',
  },
  {
    code: 408,
    name: 'Request Timeout',
    category: 'client-error',
    rfc: 'RFC 9110',
    description:
      'The server gave up waiting for the client to finish sending its request. Slow networks, or a client that opened a connection and stalled, trigger it.',
  },
  {
    code: 409,
    name: 'Conflict',
    category: 'client-error',
    rfc: 'RFC 9110',
    description:
      'The request clashes with the current state of the target resource. Duplicate records, conflicting edits or version mismatches in APIs and WebDAV commonly cause it.',
  },
  {
    code: 410,
    name: 'Gone',
    category: 'client-error',
    rfc: 'RFC 9110',
    description:
      'The resource is permanently unavailable and the server likely has no forwarding address. It resembles 404 but signals that the removal is intentional, so crawlers may drop the URL faster.',
  },
  {
    code: 411,
    name: 'Length Required',
    category: 'client-error',
    rfc: 'RFC 9110',
    description:
      'The server refuses the request because it has a body but no Content-Length header. It is rare today, mostly seen with servers that do not accept chunked transfer encoding.',
  },
  {
    code: 412,
    name: 'Precondition Failed',
    category: 'client-error',
    rfc: 'RFC 9110',
    description:
      'One or more conditions in the request headers, such as If-Match or If-Unmodified-Since, evaluated to false. It protects optimistic updates from overwriting newer changes.',
  },
  {
    code: 413,
    name: 'Content Too Large',
    category: 'client-error',
    rfc: 'RFC 9110',
    aka: ['Payload Too Large'],
    description:
      'The request body is larger than the server or proxy is willing or able to process. Upload limits or missing body-size configuration are the usual explanation; earlier RFCs called it Payload Too Large.',
  },
  {
    code: 414,
    name: 'URI Too Long',
    category: 'client-error',
    rfc: 'RFC 9110',
    aka: ['Request-URI Too Long'],
    description:
      'The requested URL is longer than the server can handle. Huge query strings, excessive tracking parameters or redirect loops are common triggers; earlier specs named it Request-URI Too Long.',
  },
  {
    code: 415,
    name: 'Unsupported Media Type',
    category: 'client-error',
    rfc: 'RFC 9110',
    description:
      'The request body is in a format the endpoint does not accept, as declared by its Content-Type header. Sending form data where JSON is expected, or omitting a charset, often causes it.',
  },
  {
    code: 416,
    name: 'Range Not Satisfiable',
    category: 'client-error',
    rfc: 'RFC 9110',
    aka: ['Requested Range Not Satisfiable'],
    description:
      'The byte range in the Range header cannot be served because it falls outside the resource or is malformed. Media players and download-resume tools hit it when a file changed size; it was once called Requested Range Not Satisfiable.',
  },
  {
    code: 417,
    name: 'Expectation Failed',
    category: 'client-error',
    rfc: 'RFC 9110',
    description:
      'The server cannot meet the expectation named in the Expect request header, usually Expect: 100-continue. Proxies or older servers that do not support the handshake send it.',
  },
  {
    code: 418,
    name: "I'm a teapot",
    category: 'client-error',
    rfc: 'RFC 2324',
    aka: ['I am a teapot'],
    description:
      'The server refuses to brew coffee because it is, in fact, a teapot. The joke status from the 1998 April Fools’ HTCPCP specification is kept alive for fun by many frameworks and APIs.',
  },
  {
    code: 421,
    name: 'Misdirected Request',
    category: 'client-error',
    rfc: 'RFC 9110',
    description:
      'The request reached a server that cannot produce a response for the requested scheme and authority, often because a TLS connection was reused. HTTP/2 connection coalescing and misconfigured virtual hosts commonly trigger it.',
  },
  {
    code: 422,
    name: 'Unprocessable Content',
    category: 'client-error',
    rfc: 'RFC 9110',
    aka: ['Unprocessable Entity'],
    description:
      'The request is well-formed but contains semantic errors the server cannot process. Validation failures in APIs and WebDAV operations are typical; older RFCs called it Unprocessable Entity.',
  },
  {
    code: 423,
    name: 'Locked',
    category: 'client-error',
    rfc: 'RFC 4918',
    description:
      'The target resource is locked, so the request cannot be applied right now. It comes from WebDAV locking, where another user holds a write lock on the file.',
  },
  {
    code: 424,
    name: 'Failed Dependency',
    category: 'client-error',
    rfc: 'RFC 4918',
    description:
      'The request could not be performed because an earlier request it depended on failed. It appears in WebDAV transaction-style operations alongside a 207 response.',
  },
  {
    code: 425,
    name: 'Too Early',
    category: 'client-error',
    rfc: 'RFC 8470',
    description:
      'The server is unwilling to risk processing a request that might be replayed, usually a TLS early-data request. Clients can retry after the TLS handshake completes.',
  },
  {
    code: 426,
    name: 'Upgrade Required',
    category: 'client-error',
    rfc: 'RFC 9110',
    description:
      'The client must switch to a different protocol, such as TLS or HTTP/2, before the server will process the request. The Upgrade and Connection headers show what is required.',
  },
  {
    code: 428,
    name: 'Precondition Required',
    category: 'client-error',
    rfc: 'RFC 6585',
    description:
      'The origin server requires the request to be conditional, so clients must send If-Match or a similar header. It guards against lost updates when two people edit the same record.',
  },
  {
    code: 429,
    name: 'Too Many Requests',
    category: 'client-error',
    rfc: 'RFC 6585',
    description:
      'The client has sent too many requests in a given time window and is being rate limited. A Retry-After header often says how long to wait before trying again.',
  },
  {
    code: 431,
    name: 'Request Header Fields Too Large',
    category: 'client-error',
    rfc: 'RFC 6585',
    description:
      'The server cannot process the request because its header block or a single header field is too large. Oversized cookies or tokens are the usual cause.',
  },
  {
    code: 451,
    name: 'Unavailable For Legal Reasons',
    category: 'client-error',
    rfc: 'RFC 7725',
    description:
      'The server is refusing to provide the resource for legal reasons, such as a court order or a censorship block. The response may include a Link header explaining the demand.',
  },

  /* ------------------------------ 5xx Server Error -------------------------- */
  {
    code: 500,
    name: 'Internal Server Error',
    category: 'server-error',
    rfc: 'RFC 9110',
    description:
      'The server hit an unexpected condition and could not complete the request. Unhandled exceptions, coding bugs or misconfiguration usually cause it, and the detail sits in server logs rather than the response.',
  },
  {
    code: 501,
    name: 'Not Implemented',
    category: 'server-error',
    rfc: 'RFC 9110',
    description:
      'The server does not support the functionality required to fulfil the request, such as an unknown HTTP method. It differs from 405 because the method itself is not recognised at all.',
  },
  {
    code: 502,
    name: 'Bad Gateway',
    category: 'server-error',
    rfc: 'RFC 9110',
    description:
      'A gateway or proxy received an invalid response from an upstream server. The backend may have crashed, timed out or restarted while the proxy was forwarding the request.',
  },
  {
    code: 503,
    name: 'Service Unavailable',
    category: 'server-error',
    rfc: 'RFC 9110',
    description:
      'The server is temporarily unable to handle the request, often because of overload or scheduled maintenance. A Retry-After header may indicate when it will be back.',
  },
  {
    code: 504,
    name: 'Gateway Timeout',
    category: 'server-error',
    rfc: 'RFC 9110',
    description:
      'A gateway or proxy waited too long for a response from an upstream server. Slow database queries, overloaded backends or network trouble usually produce it.',
  },
  {
    code: 505,
    name: 'HTTP Version Not Supported',
    category: 'server-error',
    rfc: 'RFC 9110',
    description:
      'The server does not support the HTTP protocol version used in the request. It is uncommon today and typically means a client sent an old or malformed version string.',
  },
  {
    code: 506,
    name: 'Variant Also Negotiates',
    category: 'server-error',
    rfc: 'RFC 2295',
    description:
      'The chosen resource variant is itself configured for content negotiation, creating a circular reference. It originates from the experimental Transparent Content Negotiation protocol and is rarely seen.',
  },
  {
    code: 507,
    name: 'Insufficient Storage',
    category: 'server-error',
    rfc: 'RFC 4918',
    description:
      'The server cannot store the representation needed to complete the request because it is out of space or quota. WebDAV uses it when a file upload would exceed available storage.',
  },
  {
    code: 508,
    name: 'Loop Detected',
    category: 'server-error',
    rfc: 'RFC 5842',
    description:
      'The server stopped processing a WebDAV request because it entered an infinite loop while walking resource bindings. It signals a configuration error in the collection hierarchy.',
  },
  {
    code: 510,
    name: 'Not Extended',
    category: 'server-error',
    rfc: 'RFC 2774',
    description:
      'The request needs further extensions before the server can act on it. It belongs to the abandoned HTTP Extension Framework and is almost never sent in practice.',
  },
  {
    code: 511,
    name: 'Network Authentication Required',
    category: 'server-error',
    rfc: 'RFC 6585',
    description:
      'The client must authenticate to gain network access, typically through a Wi-Fi captive portal. The response may carry an HTML login page or a link to one.',
  },
];

/** Map a three-digit HTTP status code to its class. Throws outside 100–599. */
export function statusClass(code: number): StatusCategory {
  if (!Number.isInteger(code) || code < 100 || code > 599) {
    throw new RangeError(`HTTP status code must be an integer from 100 to 599 (got ${code})`);
  }
  if (code < 200) return 'informational';
  if (code < 300) return 'success';
  if (code < 400) return 'redirect';
  if (code < 500) return 'client-error';
  return 'server-error';
}

/** Human-readable label for a category, e.g. "4xx Client Error". */
export function statusCategoryLabel(category: StatusCategory): string {
  const match = STATUS_CATEGORIES.find((item) => item.id === category);
  return match ? match.label : category;
}

/** Count how many entries belong to each of the five classes. */
export function countStatusCodesByCategory(
  entries: ReadonlyArray<HttpStatusCodeEntry> = HTTP_STATUS_CODES,
): Record<StatusCategory, number> {
  const counts: Record<StatusCategory, number> = {
    informational: 0,
    success: 0,
    redirect: 0,
    'client-error': 0,
    'server-error': 0,
  };
  for (const entry of entries) {
    counts[entry.category] += 1;
  }
  return counts;
}

/** Alias kept for readability at call sites. */
export const statusCategoryCounts = countStatusCodesByCategory;

/** Lowercase, strip apostrophes and collapse whitespace for forgiving matching. */
function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u2018\u2019']/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Rank how well an entry matches a normalised needle. Lower is better; null
 * means no match. Exact code first, then code prefix, name, alias, a code
 * substring, the plain-English description and finally the RFC reference.
 */
function rankStatusCodeMatch(entry: HttpStatusCodeEntry, needle: string): number | null {
  const code = String(entry.code);
  if (code === needle) return 0;
  if (code.startsWith(needle)) return 1;

  const name = normalizeText(entry.name);
  if (name === needle) return 2;
  if (name.startsWith(needle)) return 3;
  if (name.includes(needle)) return 4;

  let aliasRank: number | null = null;
  for (const alias of entry.aka ?? []) {
    const normalizedAlias = normalizeText(alias);
    if (normalizedAlias === needle) {
      aliasRank = 5;
      break;
    }
    if (normalizedAlias.includes(needle)) aliasRank = 6;
  }
  if (aliasRank !== null) return aliasRank;

  if (code.includes(needle)) return 7;
  if (normalizeText(entry.description).includes(needle)) return 8;
  if (entry.rfc && normalizeText(entry.rfc).includes(needle)) return 9;
  return null;
}

/**
 * Filter and rank the HTTP status code reference.
 *
 * Matching is case-insensitive and covers the code, name, description, aka
 * aliases and RFC string. An empty query returns every code in the chosen
 * category in ascending numeric order. Otherwise exact code hits come first,
 * followed by the remaining matches sorted by rank and then code number.
 */
export function filterHttpStatusCodes(
  query: string,
  category: StatusCategory | 'all' = 'all',
): HttpStatusCodeEntry[] {
  const needle = normalizeText(query);
  const pool =
    category === 'all' ? HTTP_STATUS_CODES : HTTP_STATUS_CODES.filter((entry) => entry.category === category);

  if (needle === '') {
    return [...pool].sort((a, b) => a.code - b.code);
  }

  const ranked: Array<{ entry: HttpStatusCodeEntry; rank: number }> = [];
  for (const entry of pool) {
    const rank = rankStatusCodeMatch(entry, needle);
    if (rank !== null) ranked.push({ entry, rank });
  }
  ranked.sort((a, b) => a.rank - b.rank || a.entry.code - b.entry.code);
  return ranked.map((item) => item.entry);
}
