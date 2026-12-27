import { describe, expect, it } from 'vitest';
import { MIME_CLASSES, MIME_TYPES, lookupMimeTypes, mimeClass, mimeParts } from './mime-type-lookup';

describe('MIME_TYPES dataset', () => {
  it('contains at least 80 curated MIME types', () => {
    expect(MIME_TYPES.length).toBeGreaterThanOrEqual(80);
  });

  it('uses unique, lowercase, well-formed MIME strings', () => {
    const seen = new Set<string>();
    for (const entry of MIME_TYPES) {
      expect(entry.type).toBe(entry.type.toLowerCase());
      expect(entry.type).toMatch(/^[a-z0-9.+-]+\/[a-z0-9.+-]+$/);
      expect(seen.has(entry.type)).toBe(false);
      seen.add(entry.type);
    }
  });

  it('gives every entry an extensions array and a description', () => {
    for (const entry of MIME_TYPES) {
      expect(Array.isArray(entry.extensions)).toBe(true);
      expect(entry.description.trim().length).toBeGreaterThan(20);
      for (const ext of entry.extensions) {
        expect(ext).toBe(ext.toLowerCase());
        expect(ext.startsWith('.')).toBe(false);
        expect(ext.length).toBeGreaterThan(0);
      }
      expect(new Set(entry.extensions).size).toBe(entry.extensions.length);
    }
  });

  it('only uses the eight supported classes for top-level types', () => {
    for (const entry of MIME_TYPES) {
      const prefix = entry.type.split('/')[0];
      expect(MIME_CLASSES).toContain(prefix);
      expect(mimeClass(entry.type)).toBe(prefix);
    }
  });

  it('covers all eight classes', () => {
    const used = new Set(MIME_TYPES.map((entry) => mimeClass(entry.type)));
    for (const cls of MIME_CLASSES) expect(used.has(cls)).toBe(true);
  });

  it('covers the required common web, office, media, font and archive types', () => {
    const types = new Set(MIME_TYPES.map((entry) => entry.type));
    const required = [
      'text/html',
      'text/css',
      'text/plain',
      'text/csv',
      'text/javascript',
      'application/json',
      'application/xml',
      'application/pdf',
      'application/zip',
      'application/gzip',
      'application/wasm',
      'application/ld+json',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'image/png',
      'image/jpeg',
      'image/gif',
      'image/webp',
      'image/svg+xml',
      'image/avif',
      'audio/mpeg',
      'audio/ogg',
      'audio/wav',
      'audio/webm',
      'audio/aac',
      'audio/flac',
      'video/mp4',
      'video/webm',
      'video/ogg',
      'video/quicktime',
      'font/woff',
      'font/woff2',
      'font/ttf',
      'font/otf',
      'multipart/form-data',
      'application/x-www-form-urlencoded',
      'message/rfc822',
      'application/octet-stream',
    ];
    for (const type of required) expect(types.has(type)).toBe(true);
  });

  it('lists no duplicate extension inside a single entry', () => {
    for (const entry of MIME_TYPES) {
      expect(entry.extensions).toEqual([...new Set(entry.extensions)]);
    }
  });
});

describe('mimeClass', () => {
  it('reads the top-level class before the slash', () => {
    expect(mimeClass('image/png')).toBe('image');
    expect(mimeClass('text/html')).toBe('text');
    expect(mimeClass('audio/mpeg')).toBe('audio');
    expect(mimeClass('video/mp4')).toBe('video');
    expect(mimeClass('application/json')).toBe('application');
    expect(mimeClass('font/woff2')).toBe('font');
    expect(mimeClass('multipart/form-data')).toBe('multipart');
    expect(mimeClass('message/rfc822')).toBe('message');
  });

  it('normalises case and surrounding whitespace', () => {
    expect(mimeClass('IMAGE/PNG')).toBe('image');
    expect(mimeClass('  Font/WOFF2  ')).toBe('font');
    expect(mimeClass('Text/CSV; charset=utf-8')).toBe('text');
  });

  it('falls back to application for malformed or unregistered top-level types', () => {
    expect(mimeClass('')).toBe('application');
    expect(mimeClass('png')).toBe('application');
    expect(mimeClass('/png')).toBe('application');
    expect(mimeClass('model/gltf+json')).toBe('application');
    expect(mimeClass('x-custom/thing')).toBe('application');
  });
});

describe('mimeParts', () => {
  it('splits type and subtype', () => {
    expect(mimeParts('image/svg+xml')).toEqual({ type: 'image', subtype: 'svg+xml' });
    expect(mimeParts('application/vnd.openxmlformats-officedocument.wordprocessingml.document')).toEqual({
      type: 'application',
      subtype: 'vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    expect(mimeParts(' TEXT/HTML ')).toEqual({ type: 'text', subtype: 'html' });
  });

  it('returns null for strings without a usable slash', () => {
    expect(mimeParts('')).toBeNull();
    expect(mimeParts('png')).toBeNull();
    expect(mimeParts('/png')).toBeNull();
    expect(mimeParts('image/')).toBeNull();
  });
});

describe('lookupMimeTypes', () => {
  it('returns every entry alphabetically for an empty or blank query', () => {
    const all = lookupMimeTypes('');
    expect(all).toHaveLength(MIME_TYPES.length);
    const types = all.map((entry) => entry.type);
    expect(types).toEqual([...types].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)));
    expect(lookupMimeTypes('   ')).toHaveLength(MIME_TYPES.length);
  });

  it('finds an exact MIME type first for "image/png"', () => {
    const results = lookupMimeTypes('image/png');
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].type).toBe('image/png');
    expect(results[0].extensions).toContain('png');
  });

  it('is case-insensitive for full MIME types', () => {
    expect(lookupMimeTypes('IMAGE/PNG')[0].type).toBe('image/png');
    expect(lookupMimeTypes('  Application/JSON ')[0].type).toBe('application/json');
  });

  it('returns a whole class for a type prefix such as "text/"', () => {
    const results = lookupMimeTypes('text/');
    const types = results.map((entry) => entry.type);
    const expected = MIME_TYPES.filter((entry) => entry.type.startsWith('text/'))
      .map((entry) => entry.type)
      .sort();
    // Prefix matches come first; application/yaml follows because its description mentions text/yaml.
    expect(types.slice(0, expected.length)).toEqual(expected);
    expect(expected.every((type) => mimeClass(type) === 'text')).toBe(true);
    expect(types.slice(expected.length)).toEqual(['application/yaml']);
  });

  it('ranks MIME substring matches for "json" with application/json first', () => {
    const types = lookupMimeTypes('json').map((entry) => entry.type);
    expect(types[0]).toBe('application/json');
    expect(types).toContain('application/ld+json');
    expect(types).toContain('application/manifest+json');
    expect(types).toContain('application/geo+json');
    expect(types).toContain('application/x-ndjson');
  });

  it('finds a type by extension with or without a leading dot', () => {
    expect(lookupMimeTypes('.woff2')[0].type).toBe('font/woff2');
    expect(lookupMimeTypes('woff2').map((entry) => entry.type)).toEqual(['font/woff2']);
    expect(lookupMimeTypes('.svg')[0].type).toBe('image/svg+xml');
    expect(lookupMimeTypes('SVG').map((entry) => entry.type)).toContain('image/svg+xml');
    expect(lookupMimeTypes('.png')[0].type).toBe('image/png');
    expect(lookupMimeTypes('xlsx')[0].type).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    expect(lookupMimeTypes('docx')[0].type).toBe('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    expect(lookupMimeTypes('csv')[0].type).toBe('text/csv');
  });

  it('lists all video types for the keyword "video"', () => {
    const results = lookupMimeTypes('video');
    const types = results.map((entry) => entry.type);
    const videos = MIME_TYPES.filter((entry) => entry.type.startsWith('video/')).map((entry) => entry.type);
    expect(types.slice(0, videos.length)).toEqual([...videos].sort());
    expect(results.every((entry) => entry.description.toLowerCase().includes('video') || entry.type.startsWith('video/'))).toBe(true);
  });

  it('matches keyword descriptions such as "spreadsheet"', () => {
    const types = lookupMimeTypes('spreadsheet').map((entry) => entry.type);
    expect(types).toContain('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    expect(types).toContain('application/vnd.oasis.opendocument.spreadsheet');
    expect(types).toContain('application/vnd.ms-excel');
    expect(types).not.toContain('image/png');
  });

  it('matches "font" across font and font-wrapper entries', () => {
    const types = lookupMimeTypes('font').map((entry) => entry.type);
    expect(types).toEqual(
      expect.arrayContaining(['font/woff', 'font/woff2', 'font/ttf', 'font/otf', 'application/vnd.ms-fontobject']),
    );
  });

  it('returns an empty array when nothing matches', () => {
    expect(lookupMimeTypes('nonsense')).toEqual([]);
    expect(lookupMimeTypes('image/zzzz')).toEqual([]);
    expect(lookupMimeTypes('.notreal')).toEqual([]);
  });

  it('is deterministic and does not mutate the dataset', () => {
    const snapshot = MIME_TYPES.map((entry) => entry.type);
    const first = lookupMimeTypes('xml').map((entry) => entry.type);
    const second = lookupMimeTypes('xml').map((entry) => entry.type);
    expect(first).toEqual(second);
    expect(first[0]).toBe('application/xml');
    expect(MIME_TYPES.map((entry) => entry.type)).toEqual(snapshot);
  });

  it('returns a fresh array for the empty query', () => {
    const all = lookupMimeTypes('');
    all.length = 0;
    expect(lookupMimeTypes('')).toHaveLength(MIME_TYPES.length);
  });
});
