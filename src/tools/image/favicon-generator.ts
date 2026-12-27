/**
 * Pure helpers for the Favicon Generator (no DOM, no React):
 * CRC-32, a dependency-free store-method ZIP writer, the favicon size list,
 * contain-fit geometry, colour/base-path normalisers and snippet builders.
 */

/* ------------------------------------------------------------------ */
/* Favicon sizes                                                       */
/* ------------------------------------------------------------------ */

export interface FaviconSize {
  /** File name inside the downloaded ZIP. */
  name: string;
  /** Square side length in pixels. */
  size: number;
  /** Short human label, e.g. "180 × 180". */
  label: string;
  /** Where the icon is typically used. */
  hint: string;
}

export const faviconFileList: ReadonlyArray<FaviconSize> = [
  { name: 'favicon-16x16.png', size: 16, label: '16 × 16', hint: 'Browser tab icon' },
  { name: 'favicon-32x32.png', size: 32, label: '32 × 32', hint: 'Tabs, bookmarks and taskbar shortcuts' },
  { name: 'favicon-48x48.png', size: 48, label: '48 × 48', hint: 'Legacy desktop shortcuts and Windows tiles' },
  { name: 'apple-touch-icon.png', size: 180, label: '180 × 180', hint: 'iPhone and iPad home screen' },
  { name: 'android-chrome-192x192.png', size: 192, label: '192 × 192', hint: 'Android home screen and manifest icon' },
  { name: 'android-chrome-512x512.png', size: 512, label: '512 × 512', hint: 'PWA splash screen and install prompt' },
];

export const FAVICON_ZIP_NAME = 'favicons.zip';
export const DEFAULT_THEME_COLOR = '#4F46E5';
export const DEFAULT_BACKGROUND_COLOR = '#FFFFFF';

/* ------------------------------------------------------------------ */
/* Contain-fit geometry                                                */
/* ------------------------------------------------------------------ */

export interface ContainRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Fit a source rectangle inside a square canvas without cropping or stretching,
 * leaving `paddingPercent` of the canvas empty on every side. Returns the draw
 * rectangle centred in the canvas. Invalid source dimensions fall back to 1×1.
 */
export function containRect(
  sourceWidth: number,
  sourceHeight: number,
  canvasSize: number,
  paddingPercent = 0,
): ContainRect {
  const size = Number.isFinite(canvasSize) && canvasSize > 0 ? canvasSize : 1;
  const rawPad = Number.isFinite(paddingPercent) ? paddingPercent : 0;
  const pad = Math.min(45, Math.max(0, rawPad)) / 100;
  const inner = size * (1 - 2 * pad);
  const sourceW = Number.isFinite(sourceWidth) && sourceWidth > 0 ? sourceWidth : 1;
  const sourceH = Number.isFinite(sourceHeight) && sourceHeight > 0 ? sourceHeight : 1;
  const scale = Math.min(inner / sourceW, inner / sourceH);
  const width = sourceW * scale;
  const height = sourceH * scale;
  return {
    x: (size - width) / 2,
    y: (size - height) / 2,
    width,
    height,
  };
}

/* ------------------------------------------------------------------ */
/* CRC-32                                                              */
/* ------------------------------------------------------------------ */

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = (value & 1) !== 0 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[index] = value >>> 0;
  }
  return table;
})();

/** Standard IEEE 802.3 CRC-32 (polynomial 0xEDB88320), returned as an unsigned 32-bit integer. */
export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let index = 0; index < bytes.length; index += 1) {
    crc = CRC32_TABLE[(crc ^ bytes[index]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/* ------------------------------------------------------------------ */
/* Store-method ZIP writer                                             */
/* ------------------------------------------------------------------ */

export interface ZipFile {
  name: string;
  data: Uint8Array;
}

const LOCAL_SIG = 0x04034b50;
const CENTRAL_SIG = 0x02014b50;
const EOCD_SIG = 0x06054b50;
const VERSION = 20;
const VERSION_MADE_BY = 20;
const UTF8_FLAG = 0x0800;
const METHOD_STORE = 0;
const LOCAL_HEADER_SIZE = 30;
const CENTRAL_HEADER_SIZE = 46;
const EOCD_SIZE = 22;
/** Fixed timestamp (1 January 2026, 00:00) so identical inputs always produce identical bytes. */
const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;
const DOS_TIME = 0;
const MAX_ZIP_ENTRIES = 0xffff;
const MAX_ZIP_BYTES = 0xffffffff;
const MAX_NAME_BYTES = 0xffff;

/**
 * Build a valid ZIP archive in memory using the "store" method (no compression,
 * which suits PNG icons that are already compressed). Writes a local file header
 * per entry, a central directory and an end-of-central-directory record, with
 * UTF-8 file names and CRC-32 checksums.
 */
export function createZip(files: ReadonlyArray<ZipFile>): Uint8Array {
  const encoder = new TextEncoder();
  if (files.length > MAX_ZIP_ENTRIES) {
    throw new Error(`A ZIP archive written here can hold at most ${MAX_ZIP_ENTRIES} files`);
  }

  const entries = files.map((file, index) => {
    const name = file.name.trim();
    if (!name) throw new Error(`ZIP entry ${index + 1} needs a file name`);
    const nameBytes = encoder.encode(name);
    if (nameBytes.length > MAX_NAME_BYTES) {
      throw new Error(`ZIP entry name is too long: ${name.slice(0, 40)}…`);
    }
    const data = file.data;
    if (data.byteLength > MAX_ZIP_BYTES) {
      throw new Error(`ZIP entry "${name}" is too large for a store-only archive`);
    }
    return { nameBytes, data, crc: crc32(data), offset: 0 };
  });

  let localSize = 0;
  let centralSize = 0;
  for (const entry of entries) {
    entry.offset = localSize;
    localSize += LOCAL_HEADER_SIZE + entry.nameBytes.length + entry.data.byteLength;
    centralSize += CENTRAL_HEADER_SIZE + entry.nameBytes.length;
  }
  const totalSize = localSize + centralSize + EOCD_SIZE;
  if (totalSize > MAX_ZIP_BYTES) {
    throw new Error('The ZIP archive would be larger than 4 GB');
  }

  const out = new Uint8Array(totalSize);
  const view = new DataView(out.buffer);
  let offset = 0;

  // Local file headers + stored file data.
  for (const entry of entries) {
    view.setUint32(offset, LOCAL_SIG, true);
    view.setUint16(offset + 4, VERSION, true);
    view.setUint16(offset + 6, UTF8_FLAG, true);
    view.setUint16(offset + 8, METHOD_STORE, true);
    view.setUint16(offset + 10, DOS_TIME, true);
    view.setUint16(offset + 12, DOS_DATE, true);
    view.setUint32(offset + 14, entry.crc, true);
    view.setUint32(offset + 18, entry.data.byteLength, true);
    view.setUint32(offset + 22, entry.data.byteLength, true);
    view.setUint16(offset + 26, entry.nameBytes.length, true);
    view.setUint16(offset + 28, 0, true);
    offset += LOCAL_HEADER_SIZE;
    out.set(entry.nameBytes, offset);
    offset += entry.nameBytes.length;
    out.set(entry.data, offset);
    offset += entry.data.byteLength;
  }

  // Central directory.
  const centralOffset = offset;
  for (const entry of entries) {
    view.setUint32(offset, CENTRAL_SIG, true);
    view.setUint16(offset + 4, VERSION_MADE_BY, true);
    view.setUint16(offset + 6, VERSION, true);
    view.setUint16(offset + 8, UTF8_FLAG, true);
    view.setUint16(offset + 10, METHOD_STORE, true);
    view.setUint16(offset + 12, DOS_TIME, true);
    view.setUint16(offset + 14, DOS_DATE, true);
    view.setUint32(offset + 16, entry.crc, true);
    view.setUint32(offset + 20, entry.data.byteLength, true);
    view.setUint32(offset + 24, entry.data.byteLength, true);
    view.setUint16(offset + 28, entry.nameBytes.length, true);
    view.setUint16(offset + 30, 0, true);
    view.setUint16(offset + 32, 0, true);
    view.setUint16(offset + 34, 0, true);
    view.setUint16(offset + 36, 0, true);
    view.setUint32(offset + 38, 0, true);
    view.setUint32(offset + 42, entry.offset, true);
    offset += CENTRAL_HEADER_SIZE;
    out.set(entry.nameBytes, offset);
    offset += entry.nameBytes.length;
  }
  const centralSizeWritten = offset - centralOffset;

  // End of central directory record.
  view.setUint32(offset, EOCD_SIG, true);
  view.setUint16(offset + 4, 0, true);
  view.setUint16(offset + 6, 0, true);
  view.setUint16(offset + 8, entries.length, true);
  view.setUint16(offset + 10, entries.length, true);
  view.setUint32(offset + 12, centralSizeWritten, true);
  view.setUint32(offset + 16, centralOffset, true);
  view.setUint16(offset + 20, 0, true);
  offset += EOCD_SIZE;

  return out.subarray(0, offset);
}

/* ------------------------------------------------------------------ */
/* Snippets                                                            */
/* ------------------------------------------------------------------ */

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

/** Accepts 3-, 4-, 6- or 8-digit hex colours (with #) and uppercases them; anything else falls back. */
export function normalizeHexColor(value: string | undefined, fallback: string = DEFAULT_THEME_COLOR): string {
  const trimmed = (value ?? '').trim();
  if (HEX_COLOR_RE.test(trimmed)) return trimmed.toUpperCase();
  return HEX_COLOR_RE.test(fallback) ? fallback.toUpperCase() : DEFAULT_THEME_COLOR;
}

/** "" and "/" → "/"; "assets" → "/assets/"; "/icons/" → "/icons/". */
export function normalizeBasePath(basePath?: string): string {
  const raw = (basePath ?? '').trim();
  if (!raw || raw === '/') return '/';
  const trimmed = raw.replace(/^\/+|\/+$/g, '');
  return trimmed ? `/${trimmed}/` : '/';
}

export interface FaviconHtmlOptions {
  /** Folder where the icons and manifest live, e.g. "/" (default) or "/icons/". */
  basePath?: string;
  /** When provided, a <meta name="theme-color"> line is added with this hex colour. */
  themeColor?: string;
}

/**
 * HTML <head> snippet linking all six PNG icons and the web manifest.
 * Paths are root-relative by default, so the icons should sit in the site root.
 */
export function buildFaviconHtml(options: FaviconHtmlOptions = {}): string {
  const base = normalizeBasePath(options.basePath);
  const lines: string[] = [];
  for (const file of faviconFileList) {
    const href = `${base}${file.name}`;
    if (file.name === 'apple-touch-icon.png') {
      lines.push(`<link rel="apple-touch-icon" sizes="${file.size}x${file.size}" href="${href}">`);
    } else {
      lines.push(`<link rel="icon" type="image/png" sizes="${file.size}x${file.size}" href="${href}">`);
    }
  }
  lines.push(`<link rel="manifest" href="${base}site.webmanifest">`);
  if (options.themeColor !== undefined) {
    lines.push(`<meta name="theme-color" content="${normalizeHexColor(options.themeColor)}">`);
  }
  return lines.join('\n');
}

export interface WebManifestOptions {
  name?: string;
  shortName?: string;
  themeColor?: string;
  backgroundColor?: string;
  basePath?: string;
  display?: 'standalone' | 'browser' | 'minimal-ui' | 'fullscreen';
}

/** Pretty-printed `site.webmanifest` JSON with 192/512 icons (including a maskable 512 entry). */
export function buildWebManifest(options: WebManifestOptions = {}): string {
  const base = normalizeBasePath(options.basePath);
  const name = (options.name ?? '').trim() || 'My Site';
  const shortName = (options.shortName ?? '').trim() || name;
  const manifest = {
    name,
    short_name: shortName,
    icons: [
      { src: `${base}android-chrome-192x192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: `${base}android-chrome-512x512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: `${base}android-chrome-512x512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    theme_color: normalizeHexColor(options.themeColor, DEFAULT_THEME_COLOR),
    background_color: normalizeHexColor(options.backgroundColor, DEFAULT_BACKGROUND_COLOR),
    display: options.display ?? 'standalone',
    start_url: '/',
  };
  return JSON.stringify(manifest, null, 2);
}
