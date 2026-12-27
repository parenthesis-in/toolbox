import { describe, expect, it } from 'vitest';
import { tools } from '@/lib/registry';
import { normalizeText, scoreTool, searchTools } from '@/lib/search';
import { toSummary, type ToolSummary } from '@/lib/types';

const index: ToolSummary[] = tools.map(toSummary);

describe('normalizeText', () => {
  it('lowercases, strips accents and punctuation', () => {
    expect(normalizeText('  Base64 Encode/Decode! ')).toBe('base64 encode decode');
    expect(normalizeText('Café Crème')).toBe('cafe creme');
  });
});

describe('searchTools', () => {
  it('finds a tool by its name and ranks it first', () => {
    const results = searchTools(index, 'json formatter', 5);
    expect(results[0].slug).toBe('json-formatter');
  });

  it('finds tools by keyword and prefix', () => {
    expect(searchTools(index, 'compress image').map((t) => t.slug)).toContain('image-compressor');
    expect(searchTools(index, 'sha256').map((t) => t.slug)).toContain('hash-generator');
    expect(searchTools(index, 'gst').map((t) => t.slug)).toContain('gst-calculator');
    expect(searchTools(index, 'uuid').map((t) => t.slug)).toContain('uuid-generator');
  });

  it('requires every token to match (AND semantics)', () => {
    const results = searchTools(index, 'json csv', 10);
    const slugs = results.map((t) => t.slug);
    expect(slugs).toContain('json-to-csv');
    expect(slugs).toContain('csv-to-json');
    expect(slugs).not.toContain('word-counter');
  });

  it('returns an empty list for gibberish', () => {
    expect(searchTools(index, 'zzzzqqqq')).toEqual([]);
  });

  it('returns default suggestions for an empty query and honours the limit', () => {
    expect(searchTools(index, '   ', 4)).toHaveLength(4);
    expect(searchTools(index, '', 0)).toEqual([]);
    expect(searchTools(index, 'calculator', 3)).toHaveLength(3);
  });

  it('scores exact name matches above description-only matches', () => {
    const byName = index.find((t) => t.slug === 'word-counter')!;
    const byDescription = index.find((t) => t.slug === 'case-converter')!;
    expect(scoreTool(byName, 'word counter')).toBeGreaterThan(scoreTool(byDescription, 'word counter') || 1);
    expect(scoreTool(byName, '')).toBe(0);
  });

  it('is case and punctuation insensitive', () => {
    expect(searchTools(index, 'BASE-64', 5).map((t) => t.slug)).toContain('base64-encoder-decoder');
    expect(searchTools(index, '  GST   Calculator ', 5)[0].slug).toBe('gst-calculator');
  });
});
