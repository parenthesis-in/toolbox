import { describe, expect, it } from 'vitest';
import {
  DEFAULT_BACKGROUND_COLOR,
  DEFAULT_THEME_COLOR,
  FAVICON_ZIP_NAME,
  buildFaviconHtml,
  buildWebManifest,
  containRect,
  crc32,
  createZip,
  faviconFileList,
  normalizeBasePath,
  normalizeHexColor,
} from './favicon-generator';

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const bytes = (text: string) => encoder.encode(text);

describe('crc32', () => {
  it('matches the standard IEEE test vectors', () => {
    expect(crc32(bytes('123456789'))).toBe(0xcbf43926);
    expect(crc32(bytes('hello'))).toBe(0x3610a686);
    expect(crc32(bytes('The quick brown fox jumps over the lazy dog'))).toBe(0x414fa339);
  });

  it('returns 0 for empty input and an unsigned 32-bit value', () => {
    expect(crc32(new Uint8Array([]))).toBe(0);
    const value = crc32(new Uint8Array([0, 255, 128, 1, 2, 3]));
    expect(Number.isInteger(value)).toBe(true);
    expect(value).toBeGreaterThanOrEqual(0);
    expect(value).toBeLessThanOrEqual(0xffffffff);
  });
});

interface ParsedCentralEntry {
  name: string;
  crc: number;
  compressedSize: number;
  uncompressedSize: number;
  method: number;
  flags: number;
  localOffset: number;
}

function readZip(zip: Uint8Array) {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  const u16 = (offset: number) => view.getUint16(offset, true);
  const u32 = (offset: number) => view.getUint32(offset, true);
  const eocdOffset = zip.byteLength - 22;
  expect(u32(eocdOffset)).toBe(0x06054b50);
  const entriesOnDisk = u16(eocdOffset + 8);
  const totalEntries = u16(eocdOffset + 10);
  const centralSize = u32(eocdOffset + 12);
  const centralOffset = u32(eocdOffset + 16);
  const commentLength = u16(eocdOffset + 20);

  const entries: ParsedCentralEntry[] = [];
  let pos = centralOffset;
  for (let i = 0; i < totalEntries; i += 1) {
    expect(u32(pos)).toBe(0x02014b50);
    const nameLength = u16(pos + 28);
    const extraLength = u16(pos + 30);
    const commentLen = u16(pos + 32);
    entries.push({
      name: decoder.decode(zip.subarray(pos + 46, pos + 46 + nameLength)),
      flags: u16(pos + 8),
      method: u16(pos + 10),
      crc: u32(pos + 16),
      compressedSize: u32(pos + 20),
      uncompressedSize: u32(pos + 24),
      localOffset: u32(pos + 42),
    });
    pos += 46 + nameLength + extraLength + commentLen;
  }
  expect(pos).toBe(centralOffset + centralSize);

  const local = entries.map((entry) => {
    const at = entry.localOffset;
    expect(u32(at)).toBe(0x04034b50);
    const nameLength = u16(at + 26);
    const extraLength = u16(at + 28);
    const name = decoder.decode(zip.subarray(at + 30, at + 30 + nameLength));
    const dataStart = at + 30 + nameLength + extraLength;
    return {
      name,
      flags: u16(at + 6),
      method: u16(at + 8),
      crc: u32(at + 14),
      compressedSize: u32(at + 18),
      uncompressedSize: u32(at + 22),
      data: zip.subarray(dataStart, dataStart + entry.compressedSize),
    };
  });

  return { entries, local, entriesOnDisk, totalEntries, centralSize, centralOffset, eocdOffset, commentLength };
}

describe('createZip', () => {
  const files = [
    { name: 'favicon-16x16.png', data: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]) },
    { name: 'apple-touch-icon.png', data: new Uint8Array(300).fill(7) },
    { name: 'empty.txt', data: new Uint8Array(0) },
  ];

  it('writes the local, central-directory and end-of-directory signatures', () => {
    const zip = createZip(files);
    expect(Array.from(zip.subarray(0, 4))).toEqual([0x50, 0x4b, 0x03, 0x04]);
    const parsed = readZip(zip);
    expect(Array.from(zip.subarray(parsed.centralOffset, parsed.centralOffset + 4))).toEqual([0x50, 0x4b, 0x01, 0x02]);
    expect(Array.from(zip.subarray(parsed.eocdOffset, parsed.eocdOffset + 4))).toEqual([0x50, 0x4b, 0x05, 0x06]);
  });

  it('builds an empty archive with only an end-of-central-directory record', () => {
    const zip = createZip([]);
    expect(zip.byteLength).toBe(22);
    expect(Array.from(zip.subarray(0, 4))).toEqual([0x50, 0x4b, 0x05, 0x06]);
    const parsed = readZip(zip);
    expect(parsed.totalEntries).toBe(0);
    expect(parsed.entriesOnDisk).toBe(0);
    expect(parsed.centralOffset).toBe(0);
    expect(parsed.centralSize).toBe(0);
    expect(parsed.commentLength).toBe(0);
  });

  it('stores every file uncompressed with matching CRCs, sizes and UTF-8 names', () => {
    const zip = createZip(files);
    const parsed = readZip(zip);
    expect(parsed.totalEntries).toBe(3);
    expect(parsed.entriesOnDisk).toBe(3);
    expect(parsed.commentLength).toBe(0);
    expect(parsed.entries.map((entry) => entry.name)).toEqual(files.map((file) => file.name));

    parsed.entries.forEach((entry, index) => {
      const source = files[index];
      expect(entry.method).toBe(0);
      expect(entry.flags).toBe(0x0800);
      expect(entry.crc).toBe(crc32(source.data));
      expect(entry.compressedSize).toBe(source.data.byteLength);
      expect(entry.uncompressedSize).toBe(source.data.byteLength);
    });

    parsed.local.forEach((entry, index) => {
      const source = files[index];
      expect(entry.name).toBe(source.name);
      expect(entry.method).toBe(0);
      expect(entry.flags).toBe(0x0800);
      expect(entry.crc).toBe(crc32(source.data));
      expect(entry.compressedSize).toBe(source.data.byteLength);
      expect(entry.uncompressedSize).toBe(source.data.byteLength);
      expect(Array.from(entry.data)).toEqual(Array.from(source.data));
    });
  });

  it('points central-directory entries at consecutive local headers', () => {
    const zip = createZip(files);
    const parsed = readZip(zip);
    let expectedOffset = 0;
    parsed.entries.forEach((entry, index) => {
      expect(entry.localOffset).toBe(expectedOffset);
      expectedOffset += 30 + bytes(files[index].name).length + files[index].data.byteLength;
    });
    expect(expectedOffset).toBe(parsed.centralOffset);
    expect(parsed.centralOffset + parsed.centralSize).toBe(parsed.eocdOffset);
  });

  it('encodes non-ASCII names as UTF-8', () => {
    const name = 'café-图标.png';
    const zip = createZip([{ name, data: new Uint8Array([9, 8, 7]) }]);
    const parsed = readZip(zip);
    expect(parsed.entries[0].name).toBe(name);
    expect(parsed.local[0].name).toBe(name);
    expect(Array.from(parsed.local[0].data)).toEqual([9, 8, 7]);
    // 30-byte local header + UTF-8 name bytes (é = 2 bytes, each CJK glyph = 3 bytes) + 3 data bytes.
    expect(parsed.entries[0].localOffset).toBe(0);
    expect(parsed.centralOffset).toBe(30 + encoder.encode(name).length + 3);
  });

  it('produces identical bytes for identical input', () => {
    const first = createZip(files);
    const second = createZip(files);
    expect(Array.from(first)).toEqual(Array.from(second));
  });

  it('rejects blank names and archives with too many entries', () => {
    expect(() => createZip([{ name: '   ', data: new Uint8Array([1]) }])).toThrow(/needs a file name/);
    const tooMany = Array.from({ length: 65536 }, (_, index) => ({
      name: `f${index}.png`,
      data: new Uint8Array(0),
    }));
    expect(() => createZip(tooMany)).toThrow(/at most 65535 files/);
  });
});

describe('faviconFileList', () => {
  it('lists the six standard favicon outputs in ascending size order', () => {
    expect(faviconFileList.map((item) => item.name)).toEqual([
      'favicon-16x16.png',
      'favicon-32x32.png',
      'favicon-48x48.png',
      'apple-touch-icon.png',
      'android-chrome-192x192.png',
      'android-chrome-512x512.png',
    ]);
    expect(faviconFileList.map((item) => item.size)).toEqual([16, 32, 48, 180, 192, 512]);
  });

  it('has unique names, unique sizes and non-empty labels and hints', () => {
    expect(new Set(faviconFileList.map((item) => item.name)).size).toBe(faviconFileList.length);
    expect(new Set(faviconFileList.map((item) => item.size)).size).toBe(faviconFileList.length);
    for (const item of faviconFileList) {
      expect(item.label).toContain('×');
      expect(item.hint.length).toBeGreaterThan(5);
    }
    expect(FAVICON_ZIP_NAME).toBe('favicons.zip');
  });
});

describe('containRect', () => {
  it('fits a landscape image by width and centres it vertically', () => {
    expect(containRect(100, 50, 100, 0)).toEqual({ x: 0, y: 25, width: 100, height: 50 });
    expect(containRect(200, 100, 32, 0)).toEqual({ x: 0, y: 8, width: 32, height: 16 });
  });

  it('fits a portrait image by height and centres it horizontally', () => {
    expect(containRect(50, 100, 100, 0)).toEqual({ x: 25, y: 0, width: 50, height: 100 });
    expect(containRect(100, 200, 48, 0)).toEqual({ x: 12, y: 0, width: 24, height: 48 });
  });

  it('keeps square images flush with the canvas', () => {
    expect(containRect(300, 300, 512, 0)).toEqual({ x: 0, y: 0, width: 512, height: 512 });
  });

  it('applies padding on every side', () => {
    expect(containRect(100, 50, 100, 10)).toEqual({ x: 10, y: 30, width: 80, height: 40 });
    expect(containRect(100, 100, 512, 12.5)).toEqual({ x: 64, y: 64, width: 384, height: 384 });
    expect(containRect(100, 50, 100, 25)).toEqual({ x: 25, y: 37.5, width: 50, height: 25 });
  });

  it('clamps padding and falls back for invalid input', () => {
    expect(containRect(100, 100, 100, -20)).toEqual({ x: 0, y: 0, width: 100, height: 100 });
    const clampedPadding = containRect(100, 100, 100, 80);
    expect(clampedPadding.x).toBeCloseTo(45, 6);
    expect(clampedPadding.y).toBeCloseTo(45, 6);
    expect(clampedPadding.width).toBeCloseTo(10, 6);
    expect(clampedPadding.height).toBeCloseTo(10, 6);
    const zero = containRect(0, 0, 16, 0);
    expect(zero).toEqual({ x: 0, y: 0, width: 16, height: 16 });
    expect(containRect(Number.NaN, 0, 10, Number.NaN)).toEqual({ x: 0, y: 0, width: 10, height: 10 });
    expect(containRect(-20, 50, 10, 0)).toEqual({ x: 4.9, y: 0, width: 0.2, height: 10 });
  });
});

describe('colour and base-path normalisers', () => {
  it('uppercases valid hex colours and falls back otherwise', () => {
    expect(normalizeHexColor('#4f46e5')).toBe('#4F46E5');
    expect(normalizeHexColor('  #abc ')).toBe('#ABC');
    expect(normalizeHexColor('#11223344')).toBe('#11223344');
    expect(normalizeHexColor('red')).toBe(DEFAULT_THEME_COLOR);
    expect(normalizeHexColor('#12345')).toBe(DEFAULT_THEME_COLOR);
    expect(normalizeHexColor(undefined, '#0ea5e9')).toBe('#0EA5E9');
    expect(normalizeHexColor('nope', 'also-nope')).toBe(DEFAULT_THEME_COLOR);
    expect(DEFAULT_THEME_COLOR).toBe('#4F46E5');
    expect(DEFAULT_BACKGROUND_COLOR).toBe('#FFFFFF');
  });

  it('normalises base paths to a leading and trailing slash', () => {
    expect(normalizeBasePath()).toBe('/');
    expect(normalizeBasePath('')).toBe('/');
    expect(normalizeBasePath('/')).toBe('/');
    expect(normalizeBasePath('//')).toBe('/');
    expect(normalizeBasePath('assets')).toBe('/assets/');
    expect(normalizeBasePath('/assets')).toBe('/assets/');
    expect(normalizeBasePath('/assets/')).toBe('/assets/');
    expect(normalizeBasePath('/nested/icons/')).toBe('/nested/icons/');
  });
});

describe('buildFaviconHtml', () => {
  it('links all six icons and the manifest at the site root by default', () => {
    const lines = buildFaviconHtml().split('\n');
    expect(lines).toEqual([
      '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">',
      '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">',
      '<link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png">',
      '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">',
      '<link rel="icon" type="image/png" sizes="192x192" href="/android-chrome-192x192.png">',
      '<link rel="icon" type="image/png" sizes="512x512" href="/android-chrome-512x512.png">',
      '<link rel="manifest" href="/site.webmanifest">',
    ]);
  });

  it('rewrites every path when a base path is supplied', () => {
    const html = buildFaviconHtml({ basePath: 'assets' });
    expect(html).toContain('href="/assets/favicon-16x16.png"');
    expect(html).toContain('href="/assets/apple-touch-icon.png"');
    expect(html).toContain('href="/assets/android-chrome-512x512.png"');
    expect(html).toContain('<link rel="manifest" href="/assets/site.webmanifest">');
    expect(buildFaviconHtml({ basePath: '/icons/' })).toBe(buildFaviconHtml({ basePath: 'icons' }));
  });

  it('adds an optional theme-color meta tag with a normalised colour', () => {
    const lines = buildFaviconHtml({ themeColor: '#0ea5e9' }).split('\n');
    expect(lines).toHaveLength(8);
    expect(lines[7]).toBe('<meta name="theme-color" content="#0EA5E9">');
    expect(buildFaviconHtml({ themeColor: 'not-a-colour' })).toContain(
      `<meta name="theme-color" content="${DEFAULT_THEME_COLOR}">`,
    );
  });
});

describe('buildWebManifest', () => {
  it('builds a valid standalone manifest with 192 and 512 icons by default', () => {
    const raw = buildWebManifest();
    expect(raw).toContain('\n  "name": "My Site"');
    expect(JSON.parse(raw)).toEqual({
      name: 'My Site',
      short_name: 'My Site',
      icons: [
        { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
      theme_color: '#4F46E5',
      background_color: '#FFFFFF',
      display: 'standalone',
      start_url: '/',
    });
  });

  it('honours custom names, colours, display mode and base path', () => {
    const manifest = JSON.parse(
      buildWebManifest({
        name: ' Acme Docs ',
        shortName: 'Acme',
        basePath: '/icons',
        themeColor: '#0f172a',
        backgroundColor: '#f8fafc',
        display: 'browser',
      }),
    ) as {
      name: string;
      short_name: string;
      icons: Array<{ src: string; sizes: string; type: string; purpose: string }>;
      theme_color: string;
      background_color: string;
      display: string;
      start_url: string;
    };
    expect(manifest.name).toBe('Acme Docs');
    expect(manifest.short_name).toBe('Acme');
    expect(manifest.icons.map((icon) => icon.src)).toEqual([
      '/icons/android-chrome-192x192.png',
      '/icons/android-chrome-512x512.png',
      '/icons/android-chrome-512x512.png',
    ]);
    expect(manifest.icons.map((icon) => icon.purpose)).toEqual(['any', 'any', 'maskable']);
    expect(manifest.theme_color).toBe('#0F172A');
    expect(manifest.background_color).toBe('#F8FAFC');
    expect(manifest.display).toBe('browser');
    expect(manifest.start_url).toBe('/');
  });

  it('falls back to the site name for a blank short name and to default colours', () => {
    const manifest = JSON.parse(
      buildWebManifest({ name: 'Toolbox', shortName: '   ', themeColor: 'blue', backgroundColor: '#12' }),
    ) as { name: string; short_name: string; theme_color: string; background_color: string };
    expect(manifest.name).toBe('Toolbox');
    expect(manifest.short_name).toBe('Toolbox');
    expect(manifest.theme_color).toBe(DEFAULT_THEME_COLOR);
    expect(manifest.background_color).toBe(DEFAULT_BACKGROUND_COLOR);
  });
});
