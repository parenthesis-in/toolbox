import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { countByCategory, getActiveCategories } from '@/lib/categories';
import { getOfflineTools, getPhase1Tools, getPublishedTools, getToolsByCategory, toolBySlug, tools } from '@/lib/registry';
import { copyWordCount, findDuplicateSentences, proseWordCount, validateTools } from '@/lib/validate-registry';

const ROOT = process.cwd();

const PHASE_1_SLUGS = [
  'word-counter', 'character-counter', 'case-converter', 'text-reverser', 'remove-duplicate-lines', 'text-sorter',
  'find-and-replace', 'slug-generator', 'line-counter', 'lorem-ipsum-generator',
  'json-formatter', 'json-validator', 'base64-encoder-decoder', 'url-encoder-decoder', 'jwt-decoder', 'uuid-generator',
  'hash-generator', 'regex-tester', 'unix-timestamp-converter', 'markdown-previewer', 'json-to-csv', 'csv-to-json',
  'image-compressor', 'image-resizer', 'image-format-converter', 'image-to-base64', 'color-picker', 'hex-to-rgb',
  'percentage-calculator', 'discount-calculator', 'gst-calculator', 'emi-calculator', 'compound-interest-calculator',
  'age-calculator', 'bmi-calculator', 'salary-calculator',
  'qr-code-generator', 'password-generator', 'random-number-generator', 'color-palette-generator',
];

const PHASE_2_SLUGS = [
  // converters (8)
  'length-converter', 'weight-converter', 'temperature-converter', 'area-converter',
  'volume-converter', 'speed-converter', 'time-converter', 'data-storage-converter',
  // calculators (6)
  'simple-interest-calculator', 'profit-loss-calculator', 'ratio-calculator', 'average-calculator', 'tip-calculator', 'date-difference-calculator',
  // image (4)
  'image-blur', 'image-rotate', 'image-metadata-viewer', 'favicon-generator',
  // pdf (5)
  'pdf-merge', 'pdf-split', 'pdf-rotate', 'pdf-page-extractor', 'images-to-pdf',
  // text (4)
  'diff-checker', 'word-frequency-counter', 'remove-line-breaks', 'morse-code-translator',
  // developer (5)
  'html-entity-encoder-decoder', 'yaml-to-json', 'json-to-typescript', 'hmac-generator', 'url-parser',
];

describe('registry — Phase 1 + Phase 2 inventory', () => {
  it('contains exactly 72 published tools: 40 from Phase 1 and 32 from Phase 2', () => {
    expect(tools).toHaveLength(72);
    expect(getPublishedTools()).toHaveLength(72);
    expect(getPhase1Tools()).toHaveLength(72);
    expect(tools.filter((t) => t.phase === 1)).toHaveLength(40);
    expect(tools.filter((t) => t.phase === 2)).toHaveLength(32);
    expect(tools.every((t) => t.phase === 1 || t.phase === 2)).toBe(true);
  });

  it('spreads the 72 tools across 7 live categories', () => {
    expect(countByCategory(tools)).toEqual({
      text: 14,
      developer: 17,
      image: 10,
      pdf: 5,
      calculators: 14,
      converters: 8,
      generators: 4,
      files: 0,
      'date-time': 0,
    });
    expect(getActiveCategories(tools).map((c) => c.slug)).toEqual([
      'text',
      'developer',
      'image',
      'pdf',
      'calculators',
      'converters',
      'generators',
    ]);
  });

  it('includes every planned Phase 1 and Phase 2 slug, with the right phase', () => {
    expect(PHASE_1_SLUGS).toHaveLength(40);
    expect(PHASE_2_SLUGS).toHaveLength(32);
    for (const slug of PHASE_1_SLUGS) expect(toolBySlug.get(slug)?.phase, slug).toBe(1);
    for (const slug of PHASE_2_SLUGS) expect(toolBySlug.get(slug)?.phase, slug).toBe(2);
    expect(new Set(tools.map((t) => t.slug)).size).toBe(72);
  });

  it('marks every published tool as offline-capable', () => {
    expect(getOfflineTools()).toHaveLength(72);
    for (const tool of tools) expect(tool.offlineCapable, tool.slug).toBe(true);
  });
});

describe('registry — build-time SEO/content gate (PRD §7 & §18.1)', () => {
  it('passes every validation rule with zero errors', () => {
    const result = validateTools(tools);
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
  });

  it('meets the word-count floors on every tool', () => {
    for (const tool of tools) {
      expect(proseWordCount(tool), `${tool.slug} prose words`).toBeGreaterThanOrEqual(180);
      expect(copyWordCount(tool), `${tool.slug} total copy words`).toBeGreaterThanOrEqual(420);
    }
  });

  it('never reuses a 9+ word sentence across more than 3 tool pages', () => {
    expect(findDuplicateSentences(tools)).toEqual([]);
  });

  it('has unique slugs, names, titles and descriptions', () => {
    const uniq = (values: string[]) => new Set(values).size === values.length;
    expect(uniq(tools.map((t) => t.slug))).toBe(true);
    expect(uniq(tools.map((t) => t.name))).toBe(true);
    expect(uniq(tools.map((t) => t.title))).toBe(true);
    expect(uniq(tools.map((t) => t.description))).toBe(true);
  });

  it('keeps every related link valid and gives every tool inbound internal links (no orphans)', () => {
    for (const tool of tools) {
      for (const related of tool.related) {
        expect(toolBySlug.has(related), `${tool.slug} → ${related}`).toBe(true);
        expect(related).not.toBe(tool.slug);
      }
      // Every tool is listed on its category hub and on /tools/ …
      expect(getToolsByCategory(tool.category)).toContainEqual(tool);
      // … and linked from at least one other tool's related list.
      const inbound = tools.filter((other) => other.slug !== tool.slug && other.related.includes(tool.slug));
      expect(inbound.length, `${tool.slug} has no inbound related link`).toBeGreaterThan(0);
    }
  });

  it('has registry, pure-logic tests and a content UI file for every tool', () => {
    for (const tool of tools) {
      expect(fs.existsSync(path.join(ROOT, 'src/content/tools', `${tool.slug}.tsx`)), `content for ${tool.slug}`).toBe(true);
      const dir = path.join(ROOT, 'src/tools', tool.category);
      expect(fs.existsSync(dir), `tools dir for ${tool.category}`).toBe(true);
      const tests = fs.readdirSync(dir).filter((f) => f.endsWith('.test.ts'));
      expect(tests.length, `tests in ${tool.category}`).toBeGreaterThan(0);
    }
  });

  it('flags placeholder or thin entries (self-check of the validator)', () => {
    const broken = {
      ...tools[0],
      title: 'Too short',
      description: 'Too short.',
      faq: tools[0].faq.slice(0, 2),
      howTo: ['one'],
      features: ['one'],
      related: ['does-not-exist', tools[0].slug],
      offlineCapable: false,
      primaryKeyword: 'zzz',
    };
    const result = validateTools([broken, ...tools.slice(1, 2)], { knownSlugs: new Set(tools.map((t) => t.slug)) });
    expect(result.errors.length).toBeGreaterThanOrEqual(8);
    expect(result.errors.some((e) => e.includes('must set offlineCapable: true'))).toBe(true);
  });
});
