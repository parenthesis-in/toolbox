import { describe, expect, it } from 'vitest';
import {
  DICTIONARIES,
  LOCALES,
  englishPathFor,
  getDictionary,
  hindiPathFor,
  languageAlternates,
  localeFromPath,
  splitLocalePath,
  switchLocaleHref,
} from './i18n';

describe('locale path helpers', () => {
  it('detects the locale from an app-relative pathname', () => {
    expect(localeFromPath('/')).toBe('en');
    expect(localeFromPath('/tools/text/word-counter/')).toBe('en');
    expect(localeFromPath('/hi')).toBe('hi');
    expect(localeFromPath('/hi/')).toBe('hi');
    expect(localeFromPath('/hi/tools/text/')).toBe('hi');
    expect(localeFromPath('/hindi/')).toBe('en');
    expect(localeFromPath(null)).toBe('en');
    expect(localeFromPath('')).toBe('en');
  });

  it('splits a pathname into locale and English-space path', () => {
    expect(splitLocalePath('/hi/')).toEqual({ locale: 'hi', path: '/' });
    expect(splitLocalePath('/hi/about/')).toEqual({ locale: 'hi', path: '/about/' });
    expect(splitLocalePath('/hi/tools/pdf/')).toEqual({ locale: 'hi', path: '/tools/pdf/' });
    expect(splitLocalePath('/about/')).toEqual({ locale: 'en', path: '/about/' });
    expect(splitLocalePath('/hi')).toEqual({ locale: 'hi', path: '/' });
  });

  it('maps English core paths to Hindi and back', () => {
    expect(hindiPathFor('/')).toBe('/hi/');
    expect(hindiPathFor('/about')).toBe('/hi/about/');
    expect(hindiPathFor('/privacy/')).toBe('/hi/privacy/');
    expect(hindiPathFor('/terms/')).toBe('/hi/terms/');
    expect(hindiPathFor('/offline/')).toBe('/hi/offline/');
    for (const slug of ['text', 'developer', 'image', 'pdf', 'calculators', 'converters', 'generators', 'files', 'date-time']) {
      expect(hindiPathFor(`/tools/${slug}/`)).toBe(`/hi/tools/${slug}/`);
    }
    // No Hindi counterpart for tools, the explorer, Pro or the share-target page.
    expect(hindiPathFor('/tools/text/word-counter/')).toBeNull();
    expect(hindiPathFor('/tools/')).toBeNull();
    expect(hindiPathFor('/pro/')).toBeNull();
    expect(hindiPathFor('/share-target/')).toBeNull();
    expect(hindiPathFor('/tools/unknown/')).toBeNull();

    expect(englishPathFor('/hi/')).toBe('/');
    expect(englishPathFor('/hi/tools/text/')).toBe('/tools/text/');
    expect(englishPathFor('/hi/about/')).toBe('/about/');
    expect(englishPathFor('/tools/text/')).toBe('/tools/text/');
  });

  it('builds a sensible language-switcher href from any page', () => {
    expect(switchLocaleHref('/', 'hi')).toBe('/hi/');
    expect(switchLocaleHref('/about/', 'hi')).toBe('/hi/about/');
    expect(switchLocaleHref('/tools/text/', 'hi')).toBe('/hi/tools/text/');
    // Tool pages have no Hindi version: switch to the Hindi category hub.
    expect(switchLocaleHref('/tools/pdf/pdf-merge/', 'hi')).toBe('/hi/tools/pdf/');
    // Pages without a Hindi counterpart fall back to the Hindi homepage.
    expect(switchLocaleHref('/pro/', 'hi')).toBe('/hi/');
    expect(switchLocaleHref('/tools/', 'hi')).toBe('/hi/');
    expect(switchLocaleHref('/share-target/', 'hi')).toBe('/hi/');
    // From Hindi pages back to English.
    expect(switchLocaleHref('/hi/', 'en')).toBe('/');
    expect(switchLocaleHref('/hi/tools/text/', 'en')).toBe('/tools/text/');
    expect(switchLocaleHref('/hi/offline/', 'en')).toBe('/offline/');
    // Same locale keeps the current page.
    expect(switchLocaleHref('/about/', 'en')).toBe('/about/');
    expect(switchLocaleHref('/hi/about/', 'hi')).toBe('/hi/about/');
  });

  it('returns hreflang alternates only for localized core pages', () => {
    expect(languageAlternates('/')).toEqual({ en: '/', hi: '/hi/', 'x-default': '/' });
    expect(languageAlternates('/tools/pdf/')).toEqual({ en: '/tools/pdf/', hi: '/hi/tools/pdf/', 'x-default': '/tools/pdf/' });
    expect(languageAlternates('/about')).toEqual({ en: '/about/', hi: '/hi/about/', 'x-default': '/about/' });
    expect(languageAlternates('/tools/text/word-counter/')).toBeNull();
    expect(languageAlternates('/pro/')).toBeNull();
    expect(languageAlternates('/share-target/')).toBeNull();
  });
});

describe('dictionaries', () => {
  it('provides every key in both locales', () => {
    const shape = (value: unknown): unknown => {
      if (Array.isArray(value)) return value.map(shape);
      if (value && typeof value === 'object') {
        return Object.fromEntries(
          Object.entries(value as Record<string, unknown>)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([k, v]) => [k, typeof v === 'function' ? 'fn' : shape(v)]),
        );
      }
      return typeof value;
    };
    expect(shape(DICTIONARIES.hi)).toEqual(shape(DICTIONARIES.en));
    expect(LOCALES).toEqual(['en', 'hi']);
  });

  it('writes the Hindi shell in Devanagari (technical labels may stay Latin)', () => {
    const hi = getDictionary('hi');
    const devanagari = /[\u0900-\u097F]/;
    expect(devanagari.test(hi.skipToContent)).toBe(true);
    expect(devanagari.test(hi.search.label)).toBe(true);
    expect(devanagari.test(hi.footer.privacyHeading)).toBe(true);
    expect(devanagari.test(hi.home.heroTitleBefore)).toBe(true);
    expect(devanagari.test(hi.banner.advertisement)).toBe(true);
    expect(devanagari.test(hi.sw.offlineReady)).toBe(true);
    expect(devanagari.test(hi.hub.toolCountLine(7))).toBe(true);
    expect(hi.search.placeholder(104)).toContain('104');
    expect(hi.home.metaDescription).toContain('104');
    // English stays English.
    expect(getDictionary('en').home.heroTitleBefore).toBe('Free Online Tools That ');
    expect(getDictionary('en').search.placeholder(104)).toBe('Search 104 tools…');
  });

  it('falls back to English for unknown locales', () => {
    // @ts-expect-error exercising the runtime fallback
    expect(getDictionary('fr').home.browseAll).toBe('Browse all tools');
  });
});
