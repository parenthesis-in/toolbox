import { describe, expect, it } from 'vitest';
import {
  HTTP_STATUS_CODES,
  STATUS_CATEGORIES,
  countStatusCodesByCategory,
  filterHttpStatusCodes,
  statusCategoryCounts,
  statusCategoryLabel,
  statusClass,
  type StatusCategory,
} from './http-status-codes';

const CATEGORY_IDS = STATUS_CATEGORIES.map((category) => category.id) as StatusCategory[];

describe('HTTP_STATUS_CODES dataset', () => {
  it('contains at least 60 standard status codes', () => {
    expect(HTTP_STATUS_CODES.length).toBeGreaterThanOrEqual(60);
  });

  it('uses unique valid three-digit codes sorted in ascending order', () => {
    const seen = new Set<number>();
    let previous = 0;
    for (const entry of HTTP_STATUS_CODES) {
      expect(Number.isInteger(entry.code)).toBe(true);
      expect(entry.code).toBeGreaterThanOrEqual(100);
      expect(entry.code).toBeLessThanOrEqual(599);
      expect(seen.has(entry.code)).toBe(false);
      seen.add(entry.code);
      expect(entry.code).toBeGreaterThan(previous);
      previous = entry.code;
    }
  });

  it('assigns each code to the class implied by its first digit', () => {
    for (const entry of HTTP_STATUS_CODES) {
      expect(entry.category).toBe(statusClass(entry.code));
      expect(CATEGORY_IDS).toContain(entry.category);
    }
  });

  it('gives every entry a name, non-empty description and RFC reference', () => {
    for (const entry of HTTP_STATUS_CODES) {
      expect(entry.name.trim().length).toBeGreaterThan(0);
      expect(entry.description.trim().length).toBeGreaterThan(20);
      expect(entry.rfc?.trim().length ?? 0).toBeGreaterThan(0);
      expect(entry.rfc).toMatch(/^RFC \d+$/);
      if (entry.aka !== undefined) {
        expect(Array.isArray(entry.aka)).toBe(true);
        for (const alias of entry.aka) {
          expect(alias.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('populates all five status classes', () => {
    for (const category of CATEGORY_IDS) {
      expect(HTTP_STATUS_CODES.some((entry) => entry.category === category)).toBe(true);
    }
    const total = CATEGORY_IDS.reduce(
      (sum, category) => sum + HTTP_STATUS_CODES.filter((entry) => entry.category === category).length,
      0,
    );
    expect(total).toBe(HTTP_STATUS_CODES.length);
  });

  it('includes the expected IANA and RFC names for common codes', () => {
    const byCode = new Map(HTTP_STATUS_CODES.map((entry) => [entry.code, entry]));
    const expected: Array<[number, string]> = [
      [100, 'Continue'],
      [101, 'Switching Protocols'],
      [102, 'Processing'],
      [103, 'Early Hints'],
      [200, 'OK'],
      [201, 'Created'],
      [202, 'Accepted'],
      [203, 'Non-Authoritative Information'],
      [204, 'No Content'],
      [205, 'Reset Content'],
      [206, 'Partial Content'],
      [207, 'Multi-Status'],
      [208, 'Already Reported'],
      [226, 'IM Used'],
      [300, 'Multiple Choices'],
      [301, 'Moved Permanently'],
      [302, 'Found'],
      [303, 'See Other'],
      [304, 'Not Modified'],
      [305, 'Use Proxy'],
      [307, 'Temporary Redirect'],
      [308, 'Permanent Redirect'],
      [400, 'Bad Request'],
      [401, 'Unauthorized'],
      [402, 'Payment Required'],
      [403, 'Forbidden'],
      [404, 'Not Found'],
      [405, 'Method Not Allowed'],
      [406, 'Not Acceptable'],
      [407, 'Proxy Authentication Required'],
      [408, 'Request Timeout'],
      [409, 'Conflict'],
      [410, 'Gone'],
      [411, 'Length Required'],
      [412, 'Precondition Failed'],
      [413, 'Content Too Large'],
      [414, 'URI Too Long'],
      [415, 'Unsupported Media Type'],
      [416, 'Range Not Satisfiable'],
      [417, 'Expectation Failed'],
      [418, "I'm a teapot"],
      [421, 'Misdirected Request'],
      [422, 'Unprocessable Content'],
      [423, 'Locked'],
      [424, 'Failed Dependency'],
      [425, 'Too Early'],
      [426, 'Upgrade Required'],
      [428, 'Precondition Required'],
      [429, 'Too Many Requests'],
      [431, 'Request Header Fields Too Large'],
      [451, 'Unavailable For Legal Reasons'],
      [500, 'Internal Server Error'],
      [501, 'Not Implemented'],
      [502, 'Bad Gateway'],
      [503, 'Service Unavailable'],
      [504, 'Gateway Timeout'],
      [505, 'HTTP Version Not Supported'],
      [506, 'Variant Also Negotiates'],
      [507, 'Insufficient Storage'],
      [508, 'Loop Detected'],
      [510, 'Not Extended'],
      [511, 'Network Authentication Required'],
    ];
    for (const [code, name] of expected) {
      expect(byCode.get(code)?.name).toBe(name);
    }
  });

  it('records older names as aliases for renamed codes', () => {
    const byCode = new Map(HTTP_STATUS_CODES.map((entry) => [entry.code, entry]));
    expect(byCode.get(413)?.aka).toContain('Payload Too Large');
    expect(byCode.get(414)?.aka).toContain('Request-URI Too Long');
    expect(byCode.get(416)?.aka).toContain('Requested Range Not Satisfiable');
    expect(byCode.get(422)?.aka).toContain('Unprocessable Entity');
    expect(byCode.get(302)?.aka).toContain('Moved Temporarily');
  });
});

describe('STATUS_CATEGORIES and counts', () => {
  it('exposes five labelled classes in numeric order', () => {
    expect(STATUS_CATEGORIES.map((category) => category.label)).toEqual([
      '1xx Informational',
      '2xx Success',
      '3xx Redirection',
      '4xx Client Error',
      '5xx Server Error',
    ]);
    expect(STATUS_CATEGORIES.map((category) => category.short)).toEqual(['1xx', '2xx', '3xx', '4xx', '5xx']);
    expect(statusCategoryLabel('client-error')).toBe('4xx Client Error');
    expect(statusCategoryLabel('server-error')).toBe('5xx Server Error');
  });

  it('counts codes per category and matches the dataset', () => {
    const counts = countStatusCodesByCategory();
    expect(counts).toEqual(statusCategoryCounts());
    expect(Object.keys(counts).sort()).toEqual([...CATEGORY_IDS].sort());
    let total = 0;
    for (const category of CATEGORY_IDS) {
      const actual = HTTP_STATUS_CODES.filter((entry) => entry.category === category).length;
      expect(counts[category]).toBe(actual);
      expect(counts[category]).toBeGreaterThan(0);
      total += counts[category];
    }
    expect(total).toBe(HTTP_STATUS_CODES.length);
    expect(counts.informational).toBe(4);
    expect(counts.success).toBe(10);
    expect(counts.redirect).toBe(8);
    expect(counts['client-error']).toBe(29);
    expect(counts['server-error']).toBe(11);
  });

  it('counts a custom subset without mutating the dataset', () => {
    const subset = HTTP_STATUS_CODES.filter((entry) => entry.code < 300);
    const counts = countStatusCodesByCategory(subset);
    expect(counts).toEqual({
      informational: 4,
      success: 10,
      redirect: 0,
      'client-error': 0,
      'server-error': 0,
    });
  });
});

describe('statusClass', () => {
  it('maps codes by first digit', () => {
    expect(statusClass(100)).toBe('informational');
    expect(statusClass(199)).toBe('informational');
    expect(statusClass(200)).toBe('success');
    expect(statusClass(226)).toBe('success');
    expect(statusClass(302)).toBe('redirect');
    expect(statusClass(404)).toBe('client-error');
    expect(statusClass(451)).toBe('client-error');
    expect(statusClass(500)).toBe('server-error');
    expect(statusClass(599)).toBe('server-error');
  });

  it('throws for values outside the HTTP range or non-integers', () => {
    expect(() => statusClass(99)).toThrow(RangeError);
    expect(() => statusClass(600)).toThrow(RangeError);
    expect(() => statusClass(404.5)).toThrow(RangeError);
    expect(() => statusClass(Number.NaN)).toThrow(RangeError);
  });
});

describe('filterHttpStatusCodes', () => {
  it('returns every code in ascending order for an empty or blank query', () => {
    const all = filterHttpStatusCodes('');
    expect(all).toHaveLength(HTTP_STATUS_CODES.length);
    const codes = all.map((entry) => entry.code);
    expect(codes).toEqual([...codes].sort((a, b) => a - b));
    expect(codes[0]).toBe(100);
    expect(codes[codes.length - 1]).toBe(511);
    expect(filterHttpStatusCodes('   ')).toHaveLength(HTTP_STATUS_CODES.length);
    expect(filterHttpStatusCodes('\t\n')).toHaveLength(HTTP_STATUS_CODES.length);
  });

  it('returns the exact code first when searching "404"', () => {
    const results = filterHttpStatusCodes('404');
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].code).toBe(404);
    expect(results[0].name).toBe('Not Found');
    // 410 mentions 404 in its description, so it can follow as a weaker hit.
    expect(results.map((entry) => entry.code)).toEqual(expect.arrayContaining([404]));
    expect(results.slice(1).every((entry) => entry.code !== 404)).toBe(true);
  });

  it('returns all 4xx codes first when searching the prefix "4"', () => {
    const results = filterHttpStatusCodes('4');
    expect(results.length).toBeGreaterThanOrEqual(29);
    const firstCode = results[0].code;
    expect(firstCode).toBe(400);
    const leading4xx = results.filter((entry) => entry.category === 'client-error');
    expect(leading4xx.length).toBeGreaterThanOrEqual(29);
    const firstNonPrefixIndex = results.findIndex((entry) => !String(entry.code).startsWith('4'));
    if (firstNonPrefixIndex !== -1) {
      expect(results.slice(0, firstNonPrefixIndex).every((entry) => String(entry.code).startsWith('4'))).toBe(true);
    }
  });

  it('matches names case-insensitively and ranks exact names first', () => {
    const notFound = filterHttpStatusCodes('not found');
    expect(notFound[0].code).toBe(404);
    expect(filterHttpStatusCodes('NOT FOUND').map((entry) => entry.code)).toEqual(notFound.map((entry) => entry.code));
    expect(filterHttpStatusCodes('  Not   Found  ')[0].code).toBe(404);

    const found = filterHttpStatusCodes('found');
    expect(found[0].code).toBe(302);
    expect(found[1].code).toBe(404);

    const teapot = filterHttpStatusCodes('TeApOt');
    expect(teapot[0].code).toBe(418);
    expect(filterHttpStatusCodes('teapot').map((entry) => entry.code)).toEqual(teapot.map((entry) => entry.code));
    expect(filterHttpStatusCodes("I'm a teapot")[0].code).toBe(418);
    expect(filterHttpStatusCodes('im a teapot')[0].code).toBe(418);
  });

  it('matches plain-English meanings and keywords', () => {
    const limited = filterHttpStatusCodes('rate limit');
    expect(limited.map((entry) => entry.code)).toContain(429);
    expect(limited[0].code).toBe(429);

    const timeout = filterHttpStatusCodes('timeout');
    expect(timeout.map((entry) => entry.code)).toEqual(expect.arrayContaining([408, 504]));
    expect(timeout[0].code).toBe(408);
    // Both name matches share a rank, so results stay in numeric order.
    const timeoutIndex504 = timeout.findIndex((entry) => entry.code === 504);
    expect(timeoutIndex504).toBeGreaterThan(0);

    expect(filterHttpStatusCodes('cookie').map((entry) => entry.code)).toContain(431);
    expect(filterHttpStatusCodes('captive portal').map((entry) => entry.code)).toContain(511);
    expect(filterHttpStatusCodes('websocket').map((entry) => entry.code)).toContain(101);
  });

  it('matches older aliases in the aka field', () => {
    expect(filterHttpStatusCodes('Payload Too Large')[0].code).toBe(413);
    expect(filterHttpStatusCodes('payload too large')[0].code).toBe(413);
    expect(filterHttpStatusCodes('Unprocessable Entity')[0].code).toBe(422);
    expect(filterHttpStatusCodes('unprocessable entity')[0].code).toBe(422);
    expect(filterHttpStatusCodes('Moved Temporarily')[0].code).toBe(302);
    expect(filterHttpStatusCodes('Request-URI Too Long')[0].code).toBe(414);
    expect(filterHttpStatusCodes('Requested Range Not Satisfiable')[0].code).toBe(416);
  });

  it('matches RFC references without case sensitivity', () => {
    const legal = filterHttpStatusCodes('RFC 7725');
    expect(legal.map((entry) => entry.code)).toEqual([451]);
    expect(filterHttpStatusCodes('rfc 7725').map((entry) => entry.code)).toEqual([451]);
    expect(filterHttpStatusCodes('7725').map((entry) => entry.code)).toEqual([451]);

    const rateLimitRfc = filterHttpStatusCodes('RFC 6585');
    expect(rateLimitRfc.map((entry) => entry.code)).toEqual([428, 429, 431, 511]);
    expect(filterHttpStatusCodes('rfc   6585').map((entry) => entry.code)).toEqual([428, 429, 431, 511]);

    const webdav = filterHttpStatusCodes('RFC 4918');
    expect(webdav.map((entry) => entry.code)).toEqual([207, 423, 424, 507]);
  });

  it('filters by category with an empty query', () => {
    const counts = countStatusCodesByCategory();
    for (const category of CATEGORY_IDS) {
      const results = filterHttpStatusCodes('', category);
      expect(results).toHaveLength(counts[category]);
      expect(results.every((entry) => entry.category === category)).toBe(true);
      const codes = results.map((entry) => entry.code);
      expect(codes).toEqual([...codes].sort((a, b) => a - b));
    }
    expect(filterHttpStatusCodes('', 'all')).toHaveLength(HTTP_STATUS_CODES.length);
  });

  it('combines a query with a category filter', () => {
    const client = filterHttpStatusCodes('404', 'client-error');
    expect(client[0].code).toBe(404);
    expect(client.every((entry) => entry.category === 'client-error')).toBe(true);
    expect(filterHttpStatusCodes('404', 'server-error')).toEqual([]);
    expect(filterHttpStatusCodes('timeout', 'server-error').map((entry) => entry.code)).toContain(504);
    expect(filterHttpStatusCodes('timeout', 'server-error').every((entry) => entry.category === 'server-error')).toBe(
      true,
    );
    expect(filterHttpStatusCodes('redirect', 'redirect').map((entry) => entry.code)).toEqual([307, 308]);
  });

  it('returns an empty array when nothing matches', () => {
    expect(filterHttpStatusCodes('zzzz')).toEqual([]);
    expect(filterHttpStatusCodes('nonexistent-code')).toEqual([]);
    expect(filterHttpStatusCodes('zzzz', 'success')).toEqual([]);
    expect(filterHttpStatusCodes('999')).toEqual([]);
  });

  it('orders matches by rank and then by code number', () => {
    const results = filterHttpStatusCodes('redirect');
    expect(results.map((entry) => entry.code)).toEqual(expect.arrayContaining([307, 308]));
    // "Gateway Timeout" starts with the query, so 504 outranks "Bad Gateway".
    const good = filterHttpStatusCodes('gateway');
    expect(good.map((entry) => entry.code)).toEqual([504, 502, 402]);
    const server = filterHttpStatusCodes('server');
    const serverCodes = server.map((entry) => entry.code);
    expect(serverCodes).toContain(500);
    expect(serverCodes).toContain(503);
  });

  it('is deterministic and never mutates the source dataset', () => {
    const before = HTTP_STATUS_CODES.map((entry) => entry.code);
    const first = filterHttpStatusCodes('server').map((entry) => entry.code);
    const second = filterHttpStatusCodes('server').map((entry) => entry.code);
    expect(first).toEqual(second);
    expect(HTTP_STATUS_CODES.map((entry) => entry.code)).toEqual(before);
  });

  it('returns fresh arrays so callers cannot alter HTTP_STATUS_CODES', () => {
    const all = filterHttpStatusCodes('');
    all.pop();
    expect(filterHttpStatusCodes('')).toHaveLength(HTTP_STATUS_CODES.length);
    const subset = filterHttpStatusCodes('', 'redirect');
    subset.length = 0;
    expect(filterHttpStatusCodes('', 'redirect').length).toBeGreaterThan(0);
  });
});
