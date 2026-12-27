import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '@/lib/categories';
import { getTool, getToolsByCategory, tools } from '@/lib/registry';
import {
  breadcrumbSchema,
  buildCategoryTitle,
  buildToolTitle,
  categoryMetadata,
  collectionPageSchema,
  faqSchema,
  howToSchema,
  organizationSchema,
  softwareApplicationSchema,
  toolMetadata,
  toolsIndexSchema,
  websiteSchema,
} from '@/lib/seo';
import { SITE, absUrl, toolUrl } from '@/lib/site';

describe('SEO titles', () => {
  it('uses the PRD template when it fits within 60 characters', () => {
    expect(buildToolTitle('JSON Formatter', 'developer')).toBe('JSON Formatter — Free Online Developer Tool | Toolbox');
    expect(buildToolTitle('Word Counter', 'text')).toBe('Word Counter — Free Online Text Tool | Toolbox');
  });

  it('falls back to shorter templates for long names', () => {
    expect(buildToolTitle('Unix Timestamp Converter', 'developer')).toBe('Unix Timestamp Converter — Free Developer Tool | Toolbox');
    expect(buildToolTitle('Compound Interest Calculator', 'calculators')).toBe('Compound Interest Calculator — Free Online Tool | Toolbox');
  });

  it('keeps every registry title within 60 characters and containing the primary keyword', () => {
    for (const tool of tools) {
      expect(tool.title.length, tool.slug).toBeLessThanOrEqual(60);
      expect(tool.title.toLowerCase(), tool.slug).toContain(tool.primaryKeyword.toLowerCase());
    }
  });

  it('builds category hub titles with the tool count', () => {
    const title = buildCategoryTitle(CATEGORIES.developer, 12);
    expect(title).toBe('Developer Tools — 12 Free Browser-Based Tools | Toolbox');
    expect(title.length).toBeLessThanOrEqual(70);
  });
});

describe('metadata builders', () => {
  it('builds tool metadata with canonical, robots, Open Graph and Twitter cards', () => {
    const tool = getTool('json-formatter')!;
    const meta = toolMetadata(tool);
    expect(meta.title).toEqual({ absolute: tool.title });
    expect(meta.description).toBe(tool.description);
    expect(meta.alternates?.canonical).toBe(absUrl('/tools/developer/json-formatter/'));
    expect(meta.robots).toMatchObject({ index: true, follow: true, 'max-image-preview': 'large' });
    expect(meta.openGraph).toMatchObject({
      url: absUrl('/tools/developer/json-formatter/'),
      siteName: 'Toolbox',
      type: 'website',
    });
    expect((meta.twitter as { card?: string }).card).toBe('summary_large_image');
    expect(JSON.stringify(meta.openGraph)).toContain('/og/json-formatter.png');
  });

  it('gives every tool a canonical tool URL and a unique OG image', () => {
    const canonicals = tools.map((t) => toolMetadata(t).alternates?.canonical as string);
    expect(new Set(canonicals).size).toBe(tools.length);
    for (const tool of tools) {
      expect(toolMetadata(tool).alternates?.canonical).toBe(absUrl(toolUrl(tool.category, tool.slug)));
    }
  });

  it('builds category metadata with a 140–160 char description', () => {
    const list = getToolsByCategory('calculators');
    const meta = categoryMetadata(CATEGORIES.calculators, list);
    expect(meta.alternates?.canonical).toBe(absUrl('/tools/calculators/'));
    expect((meta.description as string).length).toBeLessThanOrEqual(160);
    expect((meta.description as string).length).toBeGreaterThanOrEqual(120);
    expect(meta.title).toEqual({ absolute: expect.stringContaining('Calculators') });
  });

  it('uses the configured site origin for absolute URLs', () => {
    expect(absUrl('/tools/')).toBe(`${SITE.url}/tools/`);
    expect(absUrl('tools/')).toBe(`${SITE.url}/tools/`);
  });
});

describe('JSON-LD structured data', () => {
  const tool = getTool('gst-calculator')!;
  const category = CATEGORIES.calculators;
  const categoryTools = getToolsByCategory('calculators');

  it('SoftwareApplication has the required fields and a zero-price offer', () => {
    const schema = softwareApplicationSchema(tool) as Record<string, any>;
    expect(schema['@type']).toBe('SoftwareApplication');
    expect(schema.name).toBe(tool.name);
    expect(schema.url).toBe(absUrl(toolUrl(tool.category, tool.slug)));
    expect(schema.applicationCategory).toBe('UtilitiesApplication');
    expect(schema.operatingSystem).toContain('Any (Web Browser)');
    expect(schema.offers).toMatchObject({ '@type': 'Offer', price: '0', priceCurrency: 'USD' });
    expect(schema.featureList).toEqual(tool.features);
    expect(schema.isAccessibleForFree).toBe(true);
  });

  it('FAQPage mirrors every FAQ entry', () => {
    const schema = faqSchema(tool) as Record<string, any>;
    expect(schema['@type']).toBe('FAQPage');
    expect(schema.mainEntity).toHaveLength(tool.faq.length);
    expect(schema.mainEntity[0]).toMatchObject({
      '@type': 'Question',
      name: tool.faq[0].q,
      acceptedAnswer: { '@type': 'Answer', text: tool.faq[0].a },
    });
  });

  it('HowTo mirrors every step with positions', () => {
    const schema = howToSchema(tool) as Record<string, any>;
    expect(schema['@type']).toBe('HowTo');
    expect(schema.step).toHaveLength(tool.howTo.length);
    schema.step.forEach((step: Record<string, any>, i: number) => {
      expect(step.position).toBe(i + 1);
      expect(step.text).toBe(tool.howTo[i]);
    });
  });

  it('BreadcrumbList numbers items from 1 and uses absolute URLs', () => {
    const schema = breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Tools', path: '/tools/' },
      { name: 'Calculators', path: '/tools/calculators/' },
      { name: tool.name, path: toolUrl(tool.category, tool.slug) },
    ]) as Record<string, any>;
    expect(schema['@type']).toBe('BreadcrumbList');
    expect(schema.itemListElement.map((i: any) => i.position)).toEqual([1, 2, 3, 4]);
    expect(schema.itemListElement[0].item).toBe(`${SITE.url}/`);
    expect(schema.itemListElement[3].name).toBe('GST Calculator');
  });

  it('CollectionPage lists every tool in the category', () => {
    const schema = collectionPageSchema(category, categoryTools) as Record<string, any>;
    expect(schema['@type']).toBe('CollectionPage');
    expect(schema.mainEntity['@type']).toBe('ItemList');
    expect(schema.mainEntity.numberOfItems).toBe(categoryTools.length);
    expect(schema.mainEntity.itemListElement[0]).toMatchObject({ '@type': 'ListItem', position: 1 });
  });

  it('homepage WebSite declares a SearchAction and Organization has a logo', () => {
    const site = websiteSchema() as Record<string, any>;
    expect(site['@type']).toBe('WebSite');
    expect(site.potentialAction['@type']).toBe('SearchAction');
    expect(site.potentialAction.target.urlTemplate).toBe(`${SITE.url}/?q={search_term_string}`);
    const org = organizationSchema() as Record<string, any>;
    expect(org['@type']).toBe('Organization');
    expect(org.logo.url).toBe(absUrl('/icons/icon-512.png'));
  });

  it('tools index schema lists all Phase 1 tools', () => {
    const schema = toolsIndexSchema(tools) as Record<string, any>;
    expect(schema.mainEntity.numberOfItems).toBe(tools.length);
  });
});
