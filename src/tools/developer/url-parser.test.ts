import { describe, expect, it } from 'vitest';
import { defaultPortFor, parseUrl } from './url-parser';

const SAMPLE =
  'https://user:pass@example.com:8080/blog/post?utm_source=newsletter&tag=js&tag=css#comments';

describe('parseUrl – full URLs', () => {
  it('parses every component of a full URL', () => {
    const result = parseUrl(SAMPLE);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.assumedScheme).toBe(false);
    expect(result.url).toEqual({
      protocol: 'https:',
      username: 'user',
      password: 'pass',
      hostname: 'example.com',
      port: '8080',
      origin: 'https://example.com:8080',
      pathname: '/blog/post',
      search: '?utm_source=newsletter&tag=js&tag=css',
      hash: '#comments',
      segments: ['blog', 'post'],
      params: [
        { key: 'utm_source', value: 'newsletter' },
        { key: 'tag', value: 'js' },
        { key: 'tag', value: 'css' },
      ],
    });
  });

  it('keeps duplicate query keys in their original order', () => {
    const result = parseUrl('https://shop.example/search?tag=js&sort=asc&tag=css&tag=html');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const tagValues = result.url.params.filter((p) => p.key === 'tag').map((p) => p.value);
    expect(tagValues).toEqual(['js', 'css', 'html']);
    expect(result.url.params).toHaveLength(4);
  });

  it('decodes percent-encoded and plus-encoded query values and path segments', () => {
    const result = parseUrl('https://example.com/caf%C3%A9/a%20b?q=hello+world&price=%E2%82%B9499&sym=%26%3D#top');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.url.pathname).toBe('/caf%C3%A9/a%20b');
    expect(result.url.segments).toEqual(['café', 'a b']);
    expect(result.url.params).toEqual([
      { key: 'q', value: 'hello world' },
      { key: 'price', value: '₹499' },
      { key: 'sym', value: '&=' },
    ]);
    expect(result.url.origin).toBe('https://example.com');
    expect(result.url.hash).toBe('#top');
  });

  it('decodes percent-encoded usernames and passwords', () => {
    const result = parseUrl('https://user%40name:p%40ss%20word@example.com/');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.url.username).toBe('user@name');
    expect(result.url.password).toBe('p@ss word');
  });

  it('keeps flag parameters and empty values', () => {
    const result = parseUrl('https://example.com/?flag&empty=&x=1');
    expect(result.ok && result.url.params).toEqual([
      { key: 'flag', value: '' },
      { key: 'empty', value: '' },
      { key: 'x', value: '1' },
    ]);
    expect(result.ok && result.url.search).toBe('?flag&empty=&x=1');
  });

  it('normalises default ports to an empty port and keeps custom ports', () => {
    const http = parseUrl('http://example.com:80/path');
    expect(http.ok && http.url.port).toBe('');
    expect(http.ok && http.url.origin).toBe('http://example.com');

    const https = parseUrl('https://example.com:443/a');
    expect(https.ok && https.url.port).toBe('');
    expect(https.ok && https.url.origin).toBe('https://example.com');

    const custom = parseUrl('https://example.com:8443/a');
    expect(custom.ok && custom.url.port).toBe('8443');
    expect(custom.ok && custom.url.origin).toBe('https://example.com:8443');
  });

  it('handles the hash/fragment with and without a query string', () => {
    const hashOnly = parseUrl('https://example.com/#comments');
    expect(hashOnly.ok).toBe(true);
    if (!hashOnly.ok) return;
    expect(hashOnly.url.hash).toBe('#comments');
    expect(hashOnly.url.search).toBe('');
    expect(hashOnly.url.pathname).toBe('/');
    expect(hashOnly.url.segments).toEqual([]);
    expect(hashOnly.url.params).toEqual([]);

    const encoded = parseUrl('https://example.com/docs?lang=en#section%201');
    expect(encoded.ok && encoded.url.hash).toBe('#section%201');
  });

  it('splits path segments and ignores empty ones', () => {
    const trailing = parseUrl('https://example.com/blog/post/');
    expect(trailing.ok && trailing.url.segments).toEqual(['blog', 'post']);

    const doubled = parseUrl('https://example.com//a//b/');
    expect(doubled.ok && doubled.url.segments).toEqual(['a', 'b']);

    const root = parseUrl('https://example.com');
    expect(root.ok && root.url.pathname).toBe('/');
    expect(root.ok && root.url.segments).toEqual([]);
  });

  it('lowercases protocol and hostname and keeps path case', () => {
    const result = parseUrl('HTTPS://Example.COM/Blog/Post');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.assumedScheme).toBe(false);
    expect(result.url.protocol).toBe('https:');
    expect(result.url.hostname).toBe('example.com');
    expect(result.url.pathname).toBe('/Blog/Post');
  });

  it('supports IPv6 hosts and userinfo without a password', () => {
    const ipv6 = parseUrl('http://[::1]:3000/x');
    expect(ipv6.ok).toBe(true);
    if (!ipv6.ok) return;
    expect(ipv6.url.hostname).toBe('[::1]');
    expect(ipv6.url.port).toBe('3000');
    expect(ipv6.url.origin).toBe('http://[::1]:3000');

    const userOnly = parseUrl('ftp://anonymous@files.example.com/pub');
    expect(userOnly.ok).toBe(true);
    if (!userOnly.ok) return;
    expect(userOnly.url.username).toBe('anonymous');
    expect(userOnly.url.password).toBe('');
    expect(userOnly.url.protocol).toBe('ftp:');
    expect(userOnly.url.port).toBe('');
  });

  it('keeps non-HTTP schemes with an explicit // as written', () => {
    const pg = parseUrl('postgres://admin:s3cret@db.local:5432/app?sslmode=require');
    expect(pg.ok).toBe(true);
    if (!pg.ok) return;
    expect(pg.assumedScheme).toBe(false);
    expect(pg.url.protocol).toBe('postgres:');
    expect(pg.url.username).toBe('admin');
    expect(pg.url.password).toBe('s3cret');
    expect(pg.url.hostname).toBe('db.local');
    expect(pg.url.port).toBe('5432');
    expect(pg.url.pathname).toBe('/app');
    expect(pg.url.params).toEqual([{ key: 'sslmode', value: 'require' }]);
  });

  it('keeps opaque schemes such as mailto intact', () => {
    const mail = parseUrl('mailto:hello@example.com');
    expect(mail.ok).toBe(true);
    if (!mail.ok) return;
    expect(mail.assumedScheme).toBe(false);
    expect(mail.url.protocol).toBe('mailto:');
    expect(mail.url.pathname).toBe('hello@example.com');
    expect(mail.url.hostname).toBe('');
    expect(mail.url.origin).toBe('null');
    expect(mail.url.segments).toEqual(['hello@example.com']);
  });
});

describe('parseUrl – missing scheme', () => {
  it('retries a bare host and path with https://', () => {
    const result = parseUrl('example.com/blog?x=1');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.assumedScheme).toBe(true);
    expect(result.url.protocol).toBe('https:');
    expect(result.url.hostname).toBe('example.com');
    expect(result.url.port).toBe('');
    expect(result.url.origin).toBe('https://example.com');
    expect(result.url.pathname).toBe('/blog');
    expect(result.url.params).toEqual([{ key: 'x', value: '1' }]);
  });

  it('treats localhost:port as a host and port rather than a scheme', () => {
    const result = parseUrl('localhost:3000/api');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.assumedScheme).toBe(true);
    expect(result.url.hostname).toBe('localhost');
    expect(result.url.port).toBe('3000');
    expect(result.url.origin).toBe('https://localhost:3000');
    expect(result.url.pathname).toBe('/api');
  });

  it('treats user:pass@host:port as userinfo without a scheme', () => {
    const result = parseUrl('user:pass@example.com:8080/path');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.assumedScheme).toBe(true);
    expect(result.url.username).toBe('user');
    expect(result.url.password).toBe('pass');
    expect(result.url.hostname).toBe('example.com');
    expect(result.url.port).toBe('8080');
    expect(result.url.pathname).toBe('/path');
  });

  it('handles protocol-relative URLs', () => {
    const result = parseUrl('//example.com/path?x=1');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.assumedScheme).toBe(true);
    expect(result.url.hostname).toBe('example.com');
    expect(result.url.pathname).toBe('/path');
    expect(result.url.params).toEqual([{ key: 'x', value: '1' }]);
  });

  it('trims surrounding whitespace before parsing', () => {
    const result = parseUrl('  https://example.com/a  ');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.assumedScheme).toBe(false);
    expect(result.url.pathname).toBe('/a');
  });
});

describe('parseUrl – invalid input', () => {
  it('rejects empty and whitespace-only input', () => {
    for (const input of ['', '   ', '\n\t']) {
      const result = parseUrl(input);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toBe('Enter a URL to parse.');
    }
  });

  it('rejects strings that are not valid URLs', () => {
    for (const input of ['not a url', 'https://exa mple.com', 'http://', 'https://', '://missing', 'http://[::1']) {
      const result = parseUrl(input);
      expect(result.ok, input).toBe(false);
      if (!result.ok) {
        expect(result.error).toMatch(/valid URL/i);
        expect(result.error.length).toBeGreaterThan(20);
      }
    }
  });
});

describe('defaultPortFor', () => {
  it('returns the default port for well-known schemes', () => {
    expect(defaultPortFor('https:')).toBe(443);
    expect(defaultPortFor('https')).toBe(443);
    expect(defaultPortFor('HTTPS:')).toBe(443);
    expect(defaultPortFor('http:')).toBe(80);
    expect(defaultPortFor('http')).toBe(80);
    expect(defaultPortFor('ftp:')).toBe(21);
    expect(defaultPortFor('ws:')).toBe(80);
    expect(defaultPortFor('wss:')).toBe(443);
  });

  it('returns null for schemes without a default port', () => {
    expect(defaultPortFor('postgres:')).toBeNull();
    expect(defaultPortFor('mailto:')).toBeNull();
    expect(defaultPortFor('')).toBeNull();
  });
});
