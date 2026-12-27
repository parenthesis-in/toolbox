import type { Metadata } from 'next';
import { CATEGORIES } from './categories';
import { getDictionary, hindiPathFor, languageAlternates, type Locale } from './i18n';
import { SITE, absUrl, toolUrl } from './site';
import type { CategoryMeta } from './categories';
import type { Category, ToolEntry } from './types';

/* ------------------------------------------------------------------ */
/* Titles                                                              */
/* ------------------------------------------------------------------ */

const MAX_TITLE = 60;

/**
 * SEO title for a tool page. Uses the PRD template and falls back to shorter
 * variants when the full template would exceed 60 characters.
 */
export function buildToolTitle(name: string, category: Category): string {
  const label = CATEGORIES[category].label;
  const candidates = [
    `${name} — Free Online ${label} Tool | Toolbox`,
    `${name} — Free ${label} Tool | Toolbox`,
    `${name} — Free Online Tool | Toolbox`,
  ];
  return candidates.find((t) => t.length <= MAX_TITLE) ?? `${name} | Toolbox`.slice(0, MAX_TITLE);
}

export function buildCategoryTitle(meta: CategoryMeta, count: number): string {
  const full = `${meta.name} — ${count} Free Browser-Based Tools | Toolbox`;
  if (full.length <= 70) return full;
  return `${meta.name} — ${count} Free Tools | Toolbox`;
}

export const HOME_TITLE = 'Toolbox — Free Privacy-First Online Tools (Installable, No Upload)';

/* ------------------------------------------------------------------ */
/* Metadata                                                            */
/* ------------------------------------------------------------------ */

const ROBOTS = {
  index: true,
  follow: true,
  'max-image-preview': 'large' as const,
  'max-snippet': -1,
  'max-video-preview': -1,
};

function ogImage(imagePath: string, alt: string) {
  const url = absUrl(imagePath);
  return { url, images: [{ url, width: 1200, height: 630, alt }] };
}

export function toolMetadata(tool: ToolEntry): Metadata {
  const path = toolUrl(tool.category, tool.slug);
  const og = ogImage(`/og/${tool.slug}.png`, `${tool.name} — free browser-based tool by Toolbox`);
  return {
    title: { absolute: tool.title },
    description: tool.description,
    keywords: tool.keywords,
    alternates: { canonical: absUrl(path) },
    robots: ROBOTS,
    openGraph: {
      title: tool.title,
      description: tool.description,
      url: absUrl(path),
      type: 'website',
      siteName: SITE.name,
      locale: 'en',
      images: og.images,
    },
    twitter: {
      card: 'summary_large_image',
      title: tool.title,
      description: tool.description,
      images: [og.url],
    },
  };
}

function languageLinks(path: string): { canonical: string; languages?: Record<string, string> } {
  const alternates = languageAlternates(path);
  const canonical = absUrl(path);
  if (!alternates) return { canonical };
  return {
    canonical,
    languages: {
      en: absUrl(alternates.en),
      hi: absUrl(alternates.hi),
      'x-default': absUrl(alternates['x-default']),
    },
  };
}

/** Canonical + hreflang alternates for a core page (hi link only when a Hindi page exists). */
export function pageAlternates(path: string): { canonical: string; languages?: Record<string, string> } {
  return languageLinks(path);
}

export function categoryMetadata(meta: CategoryMeta, tools: ToolEntry[]): Metadata {
  const path = `/tools/${meta.slug}/`;
  const title = buildCategoryTitle(meta, tools.length);
  const description = `${tools.length} free ${meta.name.toLowerCase()} that run entirely in your browser — no uploads, no sign-up, works offline. ${meta.tagline}`.slice(0, 160);
  const og = ogImage(`/og/category-${meta.slug}.png`, `${meta.name} — Toolbox`);
  return {
    title: { absolute: title },
    description,
    keywords: [meta.name.toLowerCase(), `free ${meta.slug} tools`, 'browser tools', 'no upload', 'offline tools'],
    alternates: languageLinks(path),
    robots: ROBOTS,
    openGraph: {
      title,
      description,
      url: absUrl(path),
      type: 'website',
      siteName: SITE.name,
      locale: 'en_US',
      images: og.images,
    },
    twitter: { card: 'summary_large_image', title, description, images: [og.url] },
  };
}

/** Metadata for the Hindi hub page (/hi/tools/<category>/). Phase 4. */
export function hindiCategoryMetadata(meta: CategoryMeta, tools: ToolEntry[]): Metadata {
  const path = hindiPathFor(`/tools/${meta.slug}/`) ?? `/hi/tools/${meta.slug}/`;
  const hi = getDictionary('hi');
  const name = meta.nameHi ?? meta.name;
  const tagline = meta.taglineHi ?? meta.tagline;
  const title = hi.hub.metaTitle(name, tools.length);
  const description = hi.hub.metaDescription(tools.length, name, tagline);
  const og = ogImage(`/og/category-${meta.slug}.png`, `${name} — Toolbox`);
  const alternates = languageLinks(`/tools/${meta.slug}/`);
  return {
    title: { absolute: title },
    description,
    keywords: [name, `${meta.slug} tools hindi`, 'मुफ़्त ऑनलाइन टूल्स', 'बिना अपलोड', 'ऑफ़लाइन टूल्स'],
    alternates: { canonical: absUrl(path), ...(alternates.languages ? { languages: alternates.languages } : {}) },
    robots: ROBOTS,
    openGraph: {
      title,
      description,
      url: absUrl(path),
      type: 'website',
      siteName: SITE.name,
      locale: 'hi_IN',
      images: og.images,
    },
    twitter: { card: 'summary_large_image', title, description, images: [og.url] },
  };
}

/* ------------------------------------------------------------------ */
/* JSON-LD builders                                                    */
/* ------------------------------------------------------------------ */

type JsonLd = Record<string, unknown>;

const ORG_REF = {
  '@type': 'Organization',
  name: SITE.name,
  url: SITE.url + '/',
  logo: { '@type': 'ImageObject', url: absUrl('/icons/icon-512.png'), width: 512, height: 512 },
};

export interface Crumb {
  name: string;
  path: string;
}

export function breadcrumbSchema(crumbs: Crumb[]): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: absUrl(c.path),
    })),
  };
}

export function softwareApplicationSchema(tool: ToolEntry): JsonLd {
  const meta = CATEGORIES[tool.category];
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: tool.name,
    url: absUrl(toolUrl(tool.category, tool.slug)),
    description: tool.description,
    applicationCategory: 'UtilitiesApplication',
    applicationSubCategory: meta.name,
    operatingSystem: 'Any (Web Browser)',
    browserRequirements:
      'Requires JavaScript. Works in current versions of Chrome, Edge, Firefox and Safari, and as an installed offline app.',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    featureList: tool.features,
    dateModified: tool.lastUpdated,
    inLanguage: 'en',
    publisher: ORG_REF,
  };
}

export function faqSchema(tool: ToolEntry): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: tool.faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };
}

export function howToSchema(tool: ToolEntry): JsonLd {
  const url = absUrl(toolUrl(tool.category, tool.slug));
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: `How to use ${tool.name}`,
    description: tool.intro,
    totalTime: 'PT1M',
    tool: [{ '@type': 'HowToTool', name: 'Any modern web browser' }],
    step: tool.howTo.map((step, i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name: `Step ${i + 1}`,
      text: step,
      url: `${url}#how-to`,
    })),
  };
}

export function collectionPageSchema(meta: CategoryMeta, tools: ToolEntry[], locale: Locale = 'en'): JsonLd {
  const hi = locale === 'hi';
  const path = hi ? `/hi/tools/${meta.slug}/` : `/tools/${meta.slug}/`;
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: hi ? meta.nameHi ?? meta.name : meta.name,
    description: hi ? meta.taglineHi ?? meta.tagline : meta.tagline,
    url: absUrl(path),
    inLanguage: hi ? 'hi' : 'en',
    isPartOf: { '@type': 'WebSite', name: SITE.name, url: SITE.url + (hi ? '/hi/' : '/') },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: tools.length,
      itemListOrder: 'https://schema.org/ItemListUnordered',
      itemListElement: tools.map((t, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: hi ? t.nameHi ?? t.name : t.name,
        url: absUrl(toolUrl(t.category, t.slug)),
      })),
    },
  };
}

export function toolsIndexSchema(tools: ToolEntry[]): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'All Tools',
    description: `${tools.length} free browser-based tools that never upload your files and work offline after install.`,
    url: absUrl('/tools/'),
    isPartOf: { '@type': 'WebSite', name: SITE.name, url: SITE.url + '/' },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: tools.length,
      itemListOrder: 'https://schema.org/ItemListUnordered',
      itemListElement: tools.map((t, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: t.name,
        url: absUrl(toolUrl(t.category, t.slug)),
      })),
    },
  };
}

export function websiteSchema(locale: Locale = 'en'): JsonLd {
  const hi = locale === 'hi';
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE.name,
    alternateName: hi ? 'टूलबॉक्स — मुफ़्त ऑनलाइन टूल्स' : 'Toolbox — Free Online Tools',
    url: SITE.url + '/',
    description: hi ? getDictionary('hi').home.metaDescription : SITE.description,
    inLanguage: hi ? 'hi' : 'en',
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE.url}/?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function organizationSchema(): JsonLd {
  return {
    '@context': 'https://schema.org',
    ...ORG_REF,
    description: SITE.description,
    sameAs: [] as string[],
  };
}
