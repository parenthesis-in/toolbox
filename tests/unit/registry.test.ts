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

const PHASE_3_SLUGS = [
  // advanced PDF (3)
  'pdf-to-images', 'pdf-page-counter', 'pdf-metadata-viewer',
  // remaining converters (4)
  'pressure-converter', 'energy-converter', 'power-converter', 'frequency-converter',
  // CSS generators (3, developer)
  'box-shadow-generator', 'border-radius-generator', 'gradient-generator',
  // formatters (5, developer)
  'xml-formatter', 'html-formatter', 'css-formatter', 'js-formatter', 'sql-formatter',
  // barcode (1, generators)
  'barcode-generator',
  // file utilities (7, files)
  'file-size-converter', 'file-extension-lookup', 'mime-type-lookup', 'json-viewer', 'xml-viewer', 'csv-viewer', 'markdown-to-html',
  // date & time (9, date-time)
  'timezone-converter', 'date-calculator', 'date-format-converter', 'week-number-calculator', 'day-of-week-calculator',
  'time-duration-calculator', 'countdown-timer', 'stopwatch', 'pomodoro-timer',
];

const PHASE_5_SLUGS = [
  'cron-expression-generator', 'json-to-yaml', 'json-schema-generator', 'json-diff',
  'jsonpath-tester', 'number-base-converter', 'http-status-codes', 'color-contrast-checker',
];

describe('registry — Phase 1 + 2 + 3 + 5 inventory (112 tools)', () => {
  it('contains exactly 112 published tools: 40 + 32 + 32 + 8 from Phase 5', () => {
    expect(tools).toHaveLength(112);
    expect(getPublishedTools()).toHaveLength(112);
    expect(getPhase1Tools()).toHaveLength(112);
    expect(tools.filter((t) => t.phase === 1)).toHaveLength(40);
    expect(tools.filter((t) => t.phase === 2)).toHaveLength(32);
    expect(tools.filter((t) => t.phase === 3)).toHaveLength(32);
    expect(tools.filter((t) => t.phase === 5)).toHaveLength(8);
  });

  it('spreads the 112 tools across all 9 categories', () => {
    expect(countByCategory(tools)).toEqual({
      text: 14,
      developer: 33,
      image: 10,
      pdf: 8,
      calculators: 14,
      converters: 12,
      generators: 5,
      files: 7,
      'date-time': 9,
    });
    expect(getActiveCategories(tools).map((c) => c.slug)).toEqual([
      'text',
      'developer',
      'image',
      'pdf',
      'calculators',
      'converters',
      'generators',
      'files',
      'date-time',
    ]);
  });

  it('includes every planned Phase 1, 2, 3 and 5 slug, with the right phase', () => {
    expect(PHASE_1_SLUGS).toHaveLength(40);
    expect(PHASE_2_SLUGS).toHaveLength(32);
    expect(PHASE_3_SLUGS).toHaveLength(32);
    expect(PHASE_5_SLUGS).toHaveLength(8);
    for (const slug of PHASE_1_SLUGS) expect(toolBySlug.get(slug)?.phase, slug).toBe(1);
    for (const slug of PHASE_2_SLUGS) expect(toolBySlug.get(slug)?.phase, slug).toBe(2);
    for (const slug of PHASE_3_SLUGS) expect(toolBySlug.get(slug)?.phase, slug).toBe(3);
    for (const slug of PHASE_5_SLUGS) {
      expect(toolBySlug.get(slug)?.phase, slug).toBe(5);
      expect(toolBySlug.get(slug)?.category, slug).toBe('developer');
    }
    expect(new Set(tools.map((t) => t.slug)).size).toBe(112);
  });

  it('marks every published tool as offline-capable', () => {
    expect(getOfflineTools()).toHaveLength(112);
    for (const tool of tools) expect(tool.offlineCapable, tool.slug).toBe(true);
  });
});

describe('registry — Phase 4 Hindi localization metadata', () => {
  const devanagari = /[\u0900-\u097F]/;

  it('provides a Devanagari Hindi name and description for every tool', () => {
    for (const tool of tools) {
      expect(tool.nameHi, `${tool.slug} nameHi`).toBeTruthy();
      expect(tool.descriptionHi, `${tool.slug} descriptionHi`).toBeTruthy();
      expect(devanagari.test(tool.nameHi!), `${tool.slug} nameHi in Devanagari`).toBe(true);
      expect(devanagari.test(tool.descriptionHi!), `${tool.slug} descriptionHi in Devanagari`).toBe(true);
      expect(tool.nameHi!.length, `${tool.slug} nameHi length`).toBeLessThanOrEqual(60);
      expect(tool.descriptionHi!.length, `${tool.slug} descriptionHi min`).toBeGreaterThanOrEqual(40);
      expect(tool.descriptionHi!.length, `${tool.slug} descriptionHi max`).toBeLessThanOrEqual(220);
    }
  });

  it('keeps Hindi tool names unique', () => {
    expect(new Set(tools.map((t) => t.nameHi)).size).toBe(tools.length);
  });

  it('translates every category hub name, label, tagline, blurb and intro', () => {
    for (const category of getActiveCategories(tools)) {
      expect(category.labelHi, `${category.slug} labelHi`).toBeTruthy();
      // "PDF" is written in Latin script in Hindi too, so the short label is only required to be non-empty.
      for (const field of [category.nameHi, category.taglineHi, category.blurbHi, category.introHi]) {
        expect(field, `${category.slug} Hindi metadata`).toBeTruthy();
        expect(devanagari.test(field!), `${category.slug} Hindi metadata in Devanagari`).toBe(true);
      }
      const words = category.introHi!.trim().split(/\s+/).length;
      expect(words, `${category.slug} introHi words`).toBeGreaterThanOrEqual(90);
      expect(words, `${category.slug} introHi words`).toBeLessThanOrEqual(170);
    }
  });

  it('flags missing Hindi fields and non-Devanagari text in the validator', () => {
    const broken = { ...tools[0], nameHi: undefined, descriptionHi: 'no devanagari here' };
    const result = validateTools([broken], { knownSlugs: new Set(tools.map((t) => t.slug)), checkDuplicates: false });
    expect(result.errors.some((e) => e.includes('nameHi'))).toBe(true);
    expect(result.errors.some((e) => e.includes('descriptionHi'))).toBe(true);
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
