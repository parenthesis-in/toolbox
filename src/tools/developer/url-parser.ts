/**
 * Pure URL parsing built on the native `URL` constructor.
 *
 * Inputs without a recognisable scheme are retried with `https://` prepended
 * and flagged with `assumedScheme: true`, so `example.com/blog` and
 * `localhost:3000` parse the way people expect while `mailto:` or
 * `postgres://` URLs are kept as written.
 */

export interface UrlQueryParam {
  key: string;
  /** Decoded value (`+` becomes a space, percent-escapes are resolved). */
  value: string;
}

export interface ParsedUrl {
  /** e.g. `https:` */
  protocol: string;
  /** Decoded username, or an empty string. */
  username: string;
  /** Decoded password, or an empty string. */
  password: string;
  hostname: string;
  /** Explicit non-default port, or an empty string when the default applies. */
  port: string;
  origin: string;
  pathname: string;
  /** Query string including the leading `?`, or an empty string. */
  search: string;
  /** Fragment including the leading `#`, or an empty string. */
  hash: string;
  /** Path split on `/`, empty parts removed, each segment percent-decoded. */
  segments: string[];
  /** Decoded query parameters in source order, duplicates preserved. */
  params: UrlQueryParam[];
}

export interface ParseUrlSuccess {
  ok: true;
  url: ParsedUrl;
  assumedScheme: boolean;
}

export interface ParseUrlFailure {
  ok: false;
  error: string;
}

export type ParseUrlResult = ParseUrlSuccess | ParseUrlFailure;

const SCHEME_WITH_SLASHES = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//;
const ANY_SCHEME = /^([a-zA-Z][a-zA-Z0-9+.-]*):/;

/** Schemes that browsers treat as hierarchical even when written without `//`. */
const SPECIAL_SCHEMES = new Set(['http', 'https', 'ftp', 'ftps', 'ws', 'wss', 'file']);
/** Well-known opaque schemes whose `scheme:rest` form is already complete. */
const OPAQUE_SCHEMES = new Set(['mailto', 'tel', 'sms', 'urn', 'data', 'javascript', 'about', 'blob', 'magnet', 'geo']);

const DEFAULT_PORTS: Readonly<Record<string, number>> = {
  'http:': 80,
  'https:': 443,
  'ws:': 80,
  'wss:': 443,
  'ftp:': 21,
  'ftps:': 990,
};

/** Default port for a scheme (`'https:'` or `'https'`), or `null` when there is none. */
export function defaultPortFor(protocol: string): number | null {
  const normalised = protocol.toLowerCase();
  const key = normalised.endsWith(':') ? normalised : `${normalised}:`;
  return DEFAULT_PORTS[key] ?? null;
}

function hasRecognisableScheme(input: string): boolean {
  if (SCHEME_WITH_SLASHES.test(input)) return true;
  const match = ANY_SCHEME.exec(input);
  if (!match) return false;
  const scheme = match[1].toLowerCase();
  if (SPECIAL_SCHEMES.has(scheme) || OPAQUE_SCHEMES.has(scheme)) return true;
  // Anything else before ":" (user:pass@host, example.com:8080, localhost:3000)
  // is far more likely to be userinfo or host:port than a custom scheme.
  return false;
}

function safeDecode(value: string): string {
  if (!value.includes('%')) return value;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function toParsedUrl(url: URL): ParsedUrl {
  return {
    protocol: url.protocol,
    username: safeDecode(url.username),
    password: safeDecode(url.password),
    hostname: url.hostname,
    port: url.port,
    origin: url.origin,
    pathname: url.pathname,
    search: url.search,
    hash: url.hash,
    segments: url.pathname
      .split('/')
      .filter((segment) => segment.length > 0)
      .map(safeDecode),
    params: Array.from(url.searchParams.entries()).map(([key, value]) => ({ key, value })),
  };
}

/**
 * Parse a URL string into its components and decoded query parameters.
 *
 * Returns `{ ok: false, error }` for empty input or strings the URL parser
 * rejects (for example text containing spaces). Protocol-relative URLs such as
 * `//example.com/path` and bare hosts/paths are parsed as `https://`.
 */
export function parseUrl(input: string): ParseUrlResult {
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: 'Enter a URL to parse.' };
  }

  const assumedScheme = !hasRecognisableScheme(trimmed);
  const candidate = assumedScheme ? `https://${trimmed.replace(/^\/+/, '')}` : trimmed;

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return {
      ok: false,
      error: 'That does not look like a valid URL. Check for spaces, typos or a missing host name.',
    };
  }

  return { ok: true, url: toParsedUrl(url), assumedScheme };
}
