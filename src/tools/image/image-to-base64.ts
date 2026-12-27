/** Pure helpers for the Image to Base64 Converter (no DOM, no React). */

export type SnippetFormat = 'data-uri' | 'img' | 'css';

export interface DataUriStats {
  /** True when the string starts with "data:" and contains a comma. */
  isDataUri: boolean;
  /** Declared MIME type, or "text/plain" when omitted. */
  mime: string;
  /** Base64 payload (empty when the data URI is not base64-encoded). */
  base64: string;
  /** Number of characters in the Base64 payload. */
  base64Length: number;
  /** Size in bytes of the decoded image data. */
  decodedBytes: number;
  /** Size in bytes of the complete data URI string. */
  dataUriBytes: number;
  /** True when the payload uses valid Base64 characters and padding. */
  isValidBase64: boolean;
}

const DATA_URI_RE = /^data:([^,]*?),(.*)$/s;

function base64ByteLength(base64: string): number {
  const clean = base64.replace(/\s+/g, '');
  if (!clean) return 0;
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
}

/** Measure a data URI: MIME type, Base64 length, decoded size and total string size. */
export function dataUriStats(dataUri: string): DataUriStats {
  const empty: DataUriStats = {
    isDataUri: false,
    mime: '',
    base64: '',
    base64Length: 0,
    decodedBytes: 0,
    dataUriBytes: 0,
    isValidBase64: false,
  };
  const match = DATA_URI_RE.exec(dataUri);
  if (!match) return empty;

  const headerParts = match[1].split(';').map((part) => part.trim());
  const payload = match[2];
  const isBase64 = headerParts.some((part) => part.toLowerCase() === 'base64');
  const declaredMime = (headerParts[0] ?? '').toLowerCase();
  const mime = declaredMime.includes('/') ? declaredMime : 'text/plain';
  const base64 = isBase64 ? payload : '';
  const cleanBase64 = base64.replace(/\s+/g, '');
  const isValidBase64 = isBase64
    ? /^[A-Za-z0-9+/]*={0,2}$/.test(cleanBase64) && cleanBase64.length % 4 !== 1
    : true;

  return {
    isDataUri: true,
    mime,
    base64,
    base64Length: base64.length,
    decodedBytes: isBase64 ? base64ByteLength(base64) : new TextEncoder().encode(payload).length,
    dataUriBytes: new TextEncoder().encode(dataUri).length,
    isValidBase64,
  };
}

function escapeHtmlAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Build an `<img>` tag with the data URI as its source and an escaped alt attribute. */
export function buildImgTag(dataUri: string, alt: string): string {
  const altText = alt.trim() || 'Image';
  return `<img src="${escapeHtmlAttribute(dataUri)}" alt="${escapeHtmlAttribute(altText)}" />`;
}

/** Build a CSS declaration that uses the data URI as a background image. */
export function buildCssBackground(dataUri: string): string {
  const safe = dataUri.replace(/"/g, '%22').replace(/[\r\n]+/g, '');
  return `background-image: url("${safe}");`;
}

/** Pick the copy-ready output for the chosen snippet style. */
export function buildSnippet(format: SnippetFormat, dataUri: string, alt = 'Image'): string {
  switch (format) {
    case 'img':
      return buildImgTag(dataUri, alt);
    case 'css':
      return buildCssBackground(dataUri);
    case 'data-uri':
    default:
      return dataUri;
  }
}

/** "sunset-over-lake.png" → "sunset over lake"; falls back to "Image". */
export function altFromFilename(name: string): string {
  const trimmed = name.trim();
  const dot = trimmed.lastIndexOf('.');
  const base = dot > 0 ? trimmed.slice(0, dot) : dot === 0 ? '' : trimmed;
  const text = base.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  return text || 'Image';
}

/** Name for the downloaded .txt file, e.g. "photo.png" → "photo-base64.txt". */
export function snippetFilename(originalName: string): string {
  const trimmed = originalName.trim();
  const dot = trimmed.lastIndexOf('.');
  const base = dot > 0 ? trimmed.slice(0, dot) : dot === 0 ? '' : trimmed;
  const stem = base.trim() || 'image';
  return `${stem}-base64.txt`;
}
