/**
 * Pure helpers for the PWA share target and file handlers (Phase 4).
 *
 * Web Share Target API: an installed Toolbox appears in the OS share sheet; shared
 * files/text/URLs are POSTed to /share-target/ (handled by the service worker), then
 * shown on the static /share-target/ page with tool recommendations.
 *
 * File Handling API: an installed Toolbox can be registered as an opener for images,
 * PDF, JSON, XML, CSV, Markdown and text files; the files arrive on the same page via
 * window.launchQueue and follow the same recommendation flow.
 *
 * Nothing here touches the DOM — classification, accept matching and the
 * recommendation map are unit-tested in share-target.test.ts.
 */

export type ShareKind = 'image' | 'pdf' | 'json' | 'xml' | 'csv' | 'markdown' | 'text' | 'other';

export interface SharedFileLike {
  name: string;
  type: string;
}

export interface ShareToolLink {
  category: string;
  slug: string;
  /** Short action label shown on the share-target page. */
  label: string;
  /**
   * true when the tool takes files through FileDrop and can load the shared file
   * automatically (?shared=<id>); false when the tool expects pasted text, so the
   * page offers the file's text to copy instead.
   */
  handoff: boolean;
}

/** MIME types accepted by the Web Share Target file list (manifest share_target.params.files). */
export const SHARE_FILE_ACCEPT = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'image/avif',
  'image/bmp',
  'application/pdf',
  'application/json',
  'application/xml',
  'text/xml',
  'text/csv',
  'text/markdown',
  'text/plain',
];

/** `file_handlers` entries for the manifest (installed PWA as a file opener). */
export const FILE_HANDLER_ACCEPT: Record<string, string[]> = {
  'application/pdf': ['.pdf'],
  'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.avif', '.bmp'],
  'application/json': ['.json'],
  'application/xml': ['.xml'],
  'text/xml': ['.xml'],
  'text/csv': ['.csv'],
  'text/markdown': ['.md', '.markdown'],
  'text/plain': ['.txt', '.log'],
};

/** Form field name used by the share_target manifest entry for shared files. */
export const SHARE_FILES_FIELD = 'shared_files';

const IMAGE_EXT = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'avif', 'bmp', 'ico']);
const TEXT_KINDS = new Set<ShareKind>(['json', 'xml', 'csv', 'markdown', 'text']);

/** Lower-case extension without the dot, or "" when the name has none. */
export function fileExtension(name: string): string {
  const clean = (name || '').split(/[?#]/)[0];
  const base = clean.slice(clean.lastIndexOf('/') + 1);
  const dot = base.lastIndexOf('.');
  return dot > 0 ? base.slice(dot + 1).toLowerCase() : '';
}

/** Coarse file kind used to pick recommendations. */
export function classifyFile(file: SharedFileLike): ShareKind {
  const type = (file.type || '').toLowerCase().split(';')[0].trim();
  const ext = fileExtension(file.name || '');
  if (type === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (type.startsWith('image/') || IMAGE_EXT.has(ext)) return 'image';
  if (type === 'application/json' || type.endsWith('+json') || ext === 'json') return 'json';
  if (type === 'application/xml' || type === 'text/xml' || type.endsWith('+xml') || ext === 'xml') return 'xml';
  if (type === 'text/csv' || type === 'application/csv' || ext === 'csv' || ext === 'tsv') return 'csv';
  if (type === 'text/markdown' || ext === 'md' || ext === 'markdown') return 'markdown';
  if (type === 'text/plain' || ext === 'txt' || ext === 'log') return 'text';
  return 'other';
}

/** True for file kinds whose content can be shown as text and pasted into a tool. */
export function isTextLikeKind(kind: ShareKind): boolean {
  return TEXT_KINDS.has(kind);
}

const KIND_MIMES: Record<ShareKind, string[]> = {
  image: ['image/*'],
  pdf: ['application/pdf'],
  json: ['application/json'],
  xml: ['application/xml', 'text/xml'],
  csv: ['text/csv'],
  markdown: ['text/markdown'],
  text: ['text/plain'],
  other: [],
};

/** Split an <input accept> value into lower-case tokens. */
export function acceptTokens(accept: string): string[] {
  return (accept || '')
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Does a file satisfy an <input accept="…"> style string? Handles extensions
 * (".pdf"), wildcards ("image/*"), exact MIME types, and generic MIME types
 * (application/octet-stream) by falling back to the file's classified kind.
 */
export function fileMatchesAccept(file: SharedFileLike, accept: string): boolean {
  const tokens = acceptTokens(accept);
  if (tokens.length === 0) return true;
  const mime = (file.type || '').toLowerCase().split(';')[0].trim();
  const ext = fileExtension(file.name || '');
  const kind = classifyFile(file);
  const kindMimes = KIND_MIMES[kind];
  const genericMime = !mime || mime === 'application/octet-stream';

  for (const token of tokens) {
    if (token === '*/*') return true;
    if (token.startsWith('.')) {
      if (ext && token.slice(1) === ext) return true;
      continue;
    }
    if (token.endsWith('/*')) {
      const prefix = token.slice(0, -1);
      const candidates = genericMime ? kindMimes : [mime];
      if (candidates.some((m) => m.startsWith(prefix))) return true;
      continue;
    }
    if (token.includes('/')) {
      if (!genericMime && mime === token) return true;
      if (genericMime && kindMimes.some((m) => m === token || (m.endsWith('/*') && token.startsWith(m.slice(0, -1))))) return true;
    }
  }
  return false;
}

/**
 * Recommended tools per file kind. `handoff: true` tools accept the file directly via
 * FileDrop (the share page opens them with ?shared=<id> and FileDrop loads the file).
 * `handoff: false` tools are text/paste tools — the page shows the file's text to copy.
 */
export const RECOMMENDATIONS: Record<ShareKind, ShareToolLink[]> = {
  image: [
    { category: 'image', slug: 'image-compressor', label: 'Compress image', handoff: true },
    { category: 'image', slug: 'image-resizer', label: 'Resize image', handoff: true },
    { category: 'image', slug: 'image-format-converter', label: 'Convert image format', handoff: true },
    { category: 'image', slug: 'image-to-base64', label: 'Image to Base64', handoff: true },
    { category: 'image', slug: 'image-metadata-viewer', label: 'View image metadata', handoff: true },
    { category: 'image', slug: 'favicon-generator', label: 'Make favicons', handoff: true },
  ],
  pdf: [
    { category: 'pdf', slug: 'pdf-to-images', label: 'Convert pages to images', handoff: true },
    { category: 'pdf', slug: 'pdf-page-counter', label: 'Count pages', handoff: true },
    { category: 'pdf', slug: 'pdf-metadata-viewer', label: 'View PDF metadata', handoff: true },
    { category: 'pdf', slug: 'pdf-merge', label: 'Merge PDFs', handoff: true },
    { category: 'pdf', slug: 'pdf-split', label: 'Split PDF', handoff: true },
    { category: 'pdf', slug: 'pdf-rotate', label: 'Rotate pages', handoff: true },
    { category: 'pdf', slug: 'pdf-page-extractor', label: 'Extract pages', handoff: true },
  ],
  json: [
    { category: 'files', slug: 'json-viewer', label: 'View JSON tree', handoff: false },
    { category: 'developer', slug: 'json-formatter', label: 'Format JSON', handoff: false },
    { category: 'developer', slug: 'json-validator', label: 'Validate JSON', handoff: false },
    { category: 'developer', slug: 'json-to-csv', label: 'JSON to CSV', handoff: false },
    { category: 'developer', slug: 'json-to-typescript', label: 'JSON to TypeScript', handoff: false },
  ],
  xml: [
    { category: 'files', slug: 'xml-viewer', label: 'View XML tree', handoff: false },
    { category: 'developer', slug: 'xml-formatter', label: 'Format XML', handoff: false },
  ],
  csv: [
    { category: 'files', slug: 'csv-viewer', label: 'View CSV table', handoff: false },
    { category: 'developer', slug: 'csv-to-json', label: 'CSV to JSON', handoff: false },
    { category: 'developer', slug: 'json-to-csv', label: 'JSON to CSV', handoff: false },
  ],
  markdown: [
    { category: 'files', slug: 'markdown-to-html', label: 'Markdown to HTML', handoff: false },
    { category: 'developer', slug: 'markdown-previewer', label: 'Preview Markdown', handoff: false },
  ],
  text: [
    { category: 'text', slug: 'word-counter', label: 'Count words', handoff: false },
    { category: 'text', slug: 'character-counter', label: 'Count characters', handoff: false },
    { category: 'text', slug: 'case-converter', label: 'Convert case', handoff: false },
    { category: 'text', slug: 'remove-duplicate-lines', label: 'Remove duplicate lines', handoff: false },
    { category: 'text', slug: 'line-counter', label: 'Count lines', handoff: false },
    { category: 'text', slug: 'diff-checker', label: 'Compare text', handoff: false },
  ],
  other: [
    { category: 'files', slug: 'file-extension-lookup', label: 'Look up the extension', handoff: false },
    { category: 'files', slug: 'mime-type-lookup', label: 'Look up the MIME type', handoff: false },
  ],
};

/** Recommendations for a file, or for shared text/URL when there are no files. */
export function recommendTools(kind: ShareKind): ShareToolLink[] {
  return RECOMMENDATIONS[kind] ?? RECOMMENDATIONS.other;
}

export interface SharedLink {
  name: string;
  category: string;
  slug: string;
  label: string;
}

/** Tool links for shared text or a shared URL (no file involved — nothing is auto-filled). */
export function recommendForSharedText(text: string, url: string): SharedLink[] {
  const links: SharedLink[] = [];
  const combined = `${url} ${text}`.trim();
  const push = (category: string, slug: string, label: string) => {
    if (!links.some((l) => l.slug === slug)) links.push({ name: slug, category, slug, label });
  };
  if (url || /^https?:\/\//i.test(combined)) {
    push('developer', 'url-parser', 'Parse the URL');
    push('developer', 'url-encoder-decoder', 'Encode or decode the URL');
    push('generators', 'qr-code-generator', 'Make a QR code');
  }
  if (/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/.test(combined)) {
    push('developer', 'jwt-decoder', 'Decode the JWT');
  }
  if (/^\s*[[{]/.test(text)) {
    push('developer', 'json-formatter', 'Format as JSON');
    push('developer', 'json-validator', 'Validate as JSON');
  }
  push('text', 'word-counter', 'Count words');
  push('text', 'character-counter', 'Count characters');
  push('text', 'case-converter', 'Convert case');
  return links.slice(0, 5);
}

/** Human label for a file kind. */
export function kindLabel(kind: ShareKind): string {
  switch (kind) {
    case 'image':
      return 'Image';
    case 'pdf':
      return 'PDF document';
    case 'json':
      return 'JSON data';
    case 'xml':
      return 'XML data';
    case 'csv':
      return 'CSV spreadsheet';
    case 'markdown':
      return 'Markdown document';
    case 'text':
      return 'Text file';
    default:
      return 'File';
  }
}
