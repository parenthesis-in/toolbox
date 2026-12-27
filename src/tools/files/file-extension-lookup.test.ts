import { describe, expect, it } from 'vitest';
import {
  EXTENSION_CATEGORIES,
  FILE_EXTENSIONS,
  extensionsInCategory,
  lookupFileExtensions,
} from './file-extension-lookup';

describe('FILE_EXTENSIONS dataset', () => {
  it('contains at least 110 curated extensions', () => {
    expect(FILE_EXTENSIONS.length).toBeGreaterThanOrEqual(110);
  });

  it('uses unique lowercase extensions without dots', () => {
    const seen = new Set<string>();
    for (const entry of FILE_EXTENSIONS) {
      expect(entry.ext).toBe(entry.ext.toLowerCase());
      expect(entry.ext.startsWith('.')).toBe(false);
      expect(entry.ext).toMatch(/^[a-z0-9][a-z0-9+.-]*$/);
      expect(seen.has(entry.ext)).toBe(false);
      seen.add(entry.ext);
    }
  });

  it('gives every entry a name, MIME type, category and description', () => {
    for (const entry of FILE_EXTENSIONS) {
      expect(entry.name.trim().length).toBeGreaterThan(0);
      expect(entry.mime.trim().length).toBeGreaterThan(0);
      expect(entry.description.trim().length).toBeGreaterThan(0);
      expect(EXTENSION_CATEGORIES).toContain(entry.category);
    }
  });

  it('uses a plausible type/subtype MIME string for every entry', () => {
    for (const entry of FILE_EXTENSIONS) {
      expect(entry.mime).toMatch(/^[a-z0-9.+-]+\/[a-z0-9.+-]+$/);
    }
  });

  it('populates every declared category', () => {
    for (const category of EXTENSION_CATEGORIES) {
      expect(extensionsInCategory(category).length).toBeGreaterThan(0);
    }
    const total = EXTENSION_CATEGORIES.reduce((sum, c) => sum + extensionsInCategory(c).length, 0);
    expect(total).toBe(FILE_EXTENSIONS.length);
  });

  it('includes well-known extensions with the expected MIME types', () => {
    const byExt = new Map(FILE_EXTENSIONS.map((entry) => [entry.ext, entry]));
    expect(byExt.get('pdf')?.mime).toBe('application/pdf');
    expect(byExt.get('png')?.mime).toBe('image/png');
    expect(byExt.get('jpg')?.mime).toBe('image/jpeg');
    expect(byExt.get('mp4')?.mime).toBe('video/mp4');
    expect(byExt.get('woff2')?.mime).toBe('font/woff2');
    expect(byExt.get('json')?.mime).toBe('application/json');
    expect(byExt.get('zip')?.mime).toBe('application/zip');
    expect(byExt.get('html')?.mime).toBe('text/html');
    expect(byExt.get('dwg')?.category).toBe('3D & CAD');
    expect(byExt.get('exe')?.category).toBe('Executables & Disk');
    expect(byExt.get('epub')?.category).toBe('Documents');
  });
});

describe('lookupFileExtensions', () => {
  it('returns every entry alphabetically for an empty or blank query', () => {
    const all = lookupFileExtensions('');
    expect(all).toHaveLength(FILE_EXTENSIONS.length);
    const exts = all.map((entry) => entry.ext);
    expect(exts).toEqual([...exts].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)));
    expect(lookupFileExtensions('   ')).toHaveLength(FILE_EXTENSIONS.length);
    expect(exts[0]).toBe('3gp');
  });

  it('puts an exact extension match first for "pdf"', () => {
    const results = lookupFileExtensions('pdf');
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].ext).toBe('pdf');
    expect(results[0].name).toBe('PDF document');
  });

  it('treats ".pdf", "PDF" and "pdf" identically', () => {
    const plain = lookupFileExtensions('pdf').map((entry) => entry.ext);
    expect(lookupFileExtensions('.pdf').map((entry) => entry.ext)).toEqual(plain);
    expect(lookupFileExtensions('PDF').map((entry) => entry.ext)).toEqual(plain);
    expect(lookupFileExtensions('  .PdF  ').map((entry) => entry.ext)).toEqual(plain);
  });

  it('handles an uppercase leading-dot query like ".PNG"', () => {
    const results = lookupFileExtensions('.PNG');
    expect(results[0].ext).toBe('png');
    expect(results[0].mime).toBe('image/png');
    // Animated PNG matches through its name, so it follows the exact hit.
    expect(results.map((entry) => entry.ext)).toContain('apng');
    expect(results.map((entry) => entry.ext).indexOf('png')).toBe(0);
  });

  it('finds images by keyword "image"', () => {
    const results = lookupFileExtensions('image');
    expect(results.length).toBeGreaterThanOrEqual(25);
    const exts = results.map((entry) => entry.ext);
    expect(exts).toContain('png');
    expect(exts).toContain('jpeg');
    expect(exts).toContain('svg');
    expect(exts).toContain('webp');
    for (const entry of results) {
      const haystack = `${entry.name} ${entry.mime} ${entry.category} ${entry.description}`.toLowerCase();
      expect(haystack).toContain('image');
    }
  });

  it('finds archives by keyword "archive"', () => {
    const results = lookupFileExtensions('archive');
    const exts = results.map((entry) => entry.ext);
    for (const entry of extensionsInCategory('Archives')) {
      expect(exts).toContain(entry.ext);
    }
    expect(exts).toContain('zip');
    expect(exts).toContain('7z');
  });

  it('matches partial words such as "photo" and "zip"', () => {
    const photo = lookupFileExtensions('photo').map((entry) => entry.ext);
    expect(photo).toContain('jpg');
    expect(photo).toContain('dng');
    const zip = lookupFileExtensions('zip');
    expect(zip[0].ext).toBe('zip');
    expect(zip.map((entry) => entry.ext)).toContain('jar');
  });

  it('matches MIME type fragments', () => {
    const results = lookupFileExtensions('image/svg+xml');
    expect(results.map((entry) => entry.ext)).toEqual(['svg']);
    const fonts = lookupFileExtensions('font/').map((entry) => entry.ext);
    expect(fonts).toEqual(['otf', 'ttf', 'woff', 'woff2']);
    const fontKeyword = lookupFileExtensions('font').map((entry) => entry.ext);
    expect(fontKeyword).toEqual(expect.arrayContaining(['otf', 'ttf', 'woff', 'woff2', 'eot']));
  });

  it('matches category names directly', () => {
    const fonts = lookupFileExtensions('fonts').map((entry) => entry.ext);
    expect(fonts).toEqual(expect.arrayContaining(['woff', 'woff2', 'ttf', 'otf', 'eot']));
    const audio = lookupFileExtensions('audio').map((entry) => entry.ext);
    expect(audio).toEqual(expect.arrayContaining(['mp3', 'wav', 'flac']));
  });

  it('returns an empty array when nothing matches', () => {
    expect(lookupFileExtensions('zzzz')).toEqual([]);
    expect(lookupFileExtensions('.zzzz')).toEqual([]);
    expect(lookupFileExtensions('qqq-unknown')).toEqual([]);
  });

  it('is deterministic and never mutates the source dataset', () => {
    const before = FILE_EXTENSIONS.map((entry) => entry.ext);
    const first = lookupFileExtensions('data').map((entry) => entry.ext);
    const second = lookupFileExtensions('data').map((entry) => entry.ext);
    expect(first).toEqual(second);
    expect(FILE_EXTENSIONS.map((entry) => entry.ext)).toEqual(before);
  });

  it('returns new arrays so callers cannot alter FILE_EXTENSIONS', () => {
    const all = lookupFileExtensions('');
    all.pop();
    expect(lookupFileExtensions('')).toHaveLength(FILE_EXTENSIONS.length);
  });
});
