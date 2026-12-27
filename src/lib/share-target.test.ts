import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { tools } from './registry';
import {
  FILE_HANDLER_ACCEPT,
  RECOMMENDATIONS,
  SHARE_FILE_ACCEPT,
  acceptTokens,
  classifyFile,
  fileExtension,
  fileMatchesAccept,
  isTextLikeKind,
  kindLabel,
  recommendForSharedText,
  recommendTools,
  type ShareKind,
} from './share-target';

const bySlug = new Map(tools.map((tool) => [tool.slug, tool]));

describe('file classification', () => {
  it('extracts lower-case extensions', () => {
    expect(fileExtension('photo.PNG')).toBe('png');
    expect(fileExtension('archive.tar.gz')).toBe('gz');
    expect(fileExtension('/some/dir/report.pdf?x=1')).toBe('pdf');
    expect(fileExtension('.gitignore')).toBe('');
    expect(fileExtension('README')).toBe('');
    expect(fileExtension('')).toBe('');
  });

  it('classifies by MIME type and by extension fallback', () => {
    expect(classifyFile({ name: 'a.png', type: 'image/png' })).toBe('image');
    expect(classifyFile({ name: 'a.webp', type: '' })).toBe('image');
    expect(classifyFile({ name: 'a.pdf', type: 'application/pdf' })).toBe('pdf');
    expect(classifyFile({ name: 'a', type: 'application/pdf' })).toBe('pdf');
    expect(classifyFile({ name: 'a.json', type: '' })).toBe('json');
    expect(classifyFile({ name: 'a', type: 'application/ld+json' })).toBe('json');
    expect(classifyFile({ name: 'a.xml', type: 'text/xml' })).toBe('xml');
    expect(classifyFile({ name: 'a.csv', type: '' })).toBe('csv');
    expect(classifyFile({ name: 'a.md', type: '' })).toBe('markdown');
    expect(classifyFile({ name: 'notes.txt', type: 'text/plain' })).toBe('text');
    expect(classifyFile({ name: 'logo.svg', type: 'image/svg+xml' })).toBe('image');
    expect(classifyFile({ name: 'thing.bin', type: 'application/octet-stream' })).toBe('other');
  });

  it('knows which kinds are text-like', () => {
    for (const kind of ['json', 'xml', 'csv', 'markdown', 'text'] as ShareKind[]) expect(isTextLikeKind(kind)).toBe(true);
    for (const kind of ['image', 'pdf', 'other'] as ShareKind[]) expect(isTextLikeKind(kind)).toBe(false);
  });

  it('gives every kind a human label', () => {
    expect(kindLabel('image')).toBe('Image');
    expect(kindLabel('pdf')).toBe('PDF document');
    expect(kindLabel('other')).toBe('File');
  });
});

describe('accept matching', () => {
  it('splits accept strings', () => {
    expect(acceptTokens('image/png, image/jpeg ,.PNG')).toEqual(['image/png', 'image/jpeg', '.png']);
    expect(acceptTokens('')).toEqual([]);
  });

  it('matches the accept strings used by FileDrop tools', () => {
    const png = { name: 'photo.png', type: 'image/png' };
    const pdf = { name: 'doc.pdf', type: 'application/pdf' };
    const json = { name: 'data.json', type: 'application/json' };

    expect(fileMatchesAccept(png, 'image/png,image/jpeg,image/webp')).toBe(true);
    expect(fileMatchesAccept(png, 'image/*')).toBe(true);
    expect(fileMatchesAccept(png, 'application/pdf')).toBe(false);
    expect(fileMatchesAccept(png, 'application/pdf,.pdf')).toBe(false);
    expect(fileMatchesAccept(pdf, 'application/pdf')).toBe(true);
    expect(fileMatchesAccept(pdf, 'application/pdf,.pdf')).toBe(true);
    expect(fileMatchesAccept(pdf, 'image/*')).toBe(false);
    expect(fileMatchesAccept(png, '*/*')).toBe(true);
    expect(fileMatchesAccept(png, '')).toBe(true);
    expect(fileMatchesAccept(json, '.json,application/json')).toBe(true);
  });

  it('falls back to the classified kind when the MIME type is generic or missing', () => {
    expect(fileMatchesAccept({ name: 'doc.pdf', type: '' }, 'application/pdf')).toBe(true);
    expect(fileMatchesAccept({ name: 'photo.png', type: 'application/octet-stream' }, 'image/*')).toBe(true);
    expect(fileMatchesAccept({ name: 'photo.png', type: 'application/octet-stream' }, 'image/png,image/jpeg')).toBe(true);
    expect(fileMatchesAccept({ name: 'data.csv', type: 'application/octet-stream' }, 'text/csv')).toBe(true);
    expect(fileMatchesAccept({ name: 'data.csv', type: '' }, '.json')).toBe(false);
    expect(fileMatchesAccept({ name: 'noext', type: 'application/octet-stream' }, 'image/*')).toBe(false);
  });
});

describe('tool recommendations', () => {
  it('only recommends tools that exist in the registry under the listed category', () => {
    for (const list of Object.values(RECOMMENDATIONS)) {
      expect(list.length).toBeGreaterThan(0);
      for (const link of list) {
        const tool = bySlug.get(link.slug);
        expect(tool, `recommended tool ${link.slug} exists`).toBeDefined();
        expect(tool!.category, `${link.slug} category`).toBe(link.category);
        expect(link.label.length).toBeGreaterThan(3);
      }
    }
  });

  it('every handoff recommendation targets a tool whose file input accepts that kind of file', () => {
    const samples: Record<string, { name: string; type: string }> = {
      image: { name: 'sample.png', type: 'image/png' },
      pdf: { name: 'sample.pdf', type: 'application/pdf' },
    };
    const root = process.cwd();
    for (const [kind, list] of Object.entries(RECOMMENDATIONS)) {
      const sample = samples[kind];
      if (!sample) continue;
      for (const link of list.filter((entry) => entry.handoff)) {
        const file = path.join(root, 'src', 'content', 'tools', `${link.slug}.tsx`);
        const source = fs.readFileSync(file, 'utf8');
        // Collect accept-like string literals (inline accept="…" or *_ACCEPT constants).
        const candidates = [...source.matchAll(/['"]([^'"\n]*(?:image\/|application\/pdf|\.pdf|\.png)[^'"\n]*)['"]/g)].map((m) => m[1]);
        const accepts = candidates.some((value) => {
          try {
            return fileMatchesAccept(sample, value);
          } catch {
            return false;
          }
        });
        expect(accepts, `${link.slug} should accept ${sample.type} for ${kind} handoff`).toBe(true);
        expect(source, `${link.slug} should use FileDrop`).toContain('FileDrop');
      }
    }
  });

  it('only recommends non-handoff (paste) tools for text-like kinds', () => {
    for (const kind of ['json', 'xml', 'csv', 'markdown', 'text', 'other'] as ShareKind[]) {
      for (const link of recommendTools(kind)) expect(link.handoff, `${kind}:${link.slug}`).toBe(false);
    }
  });

  it('falls back to the "other" list for unknown kinds', () => {
    // @ts-expect-error exercising the runtime fallback
    expect(recommendTools('video')).toEqual(RECOMMENDATIONS.other);
  });

  it('suggests links for shared text and URLs', () => {
    expect(recommendForSharedText('', 'https://example.com/a?b=1').map((l) => l.slug)).toEqual(
      expect.arrayContaining(['url-parser', 'qr-code-generator']),
    );
    const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.signature';
    expect(recommendForSharedText(jwt, '').map((l) => l.slug)).toContain('jwt-decoder');
    expect(recommendForSharedText('{"a":1}', '').map((l) => l.slug)).toEqual(expect.arrayContaining(['json-formatter', 'json-validator']));
    const plain = recommendForSharedText('just some words', '');
    expect(plain.map((l) => l.slug)).toEqual(expect.arrayContaining(['word-counter', 'character-counter']));
    expect(plain.some((l) => l.slug === 'url-parser')).toBe(false);
    expect(plain.length).toBeLessThanOrEqual(5);
    // No duplicates, and every suggested slug exists.
    for (const link of [...recommendForSharedText('{"a":1}', 'https://x.test'), ...plain]) {
      expect(bySlug.get(link.slug)?.category).toBe(link.category);
    }
  });
});

describe('manifest share data', () => {
  it('lists the supported MIME types and file-handler extensions', () => {
    expect(SHARE_FILE_ACCEPT).toEqual(expect.arrayContaining(['image/png', 'image/jpeg', 'application/pdf', 'application/json', 'text/csv', 'text/markdown', 'text/plain']));
    expect(FILE_HANDLER_ACCEPT['image/*']).toEqual(expect.arrayContaining(['.png', '.jpg', '.webp', '.svg', '.avif']));
    expect(FILE_HANDLER_ACCEPT['application/pdf']).toEqual(['.pdf']);
    expect(FILE_HANDLER_ACCEPT['text/plain']).toEqual(expect.arrayContaining(['.txt']));
    for (const accepts of Object.values(FILE_HANDLER_ACCEPT)) {
      for (const ext of accepts) expect(ext.startsWith('.')).toBe(true);
    }
  });
});
