import { describe, expect, it } from 'vitest';
import { DEFAULT_SLUG_OPTIONS, slugify } from './slug-generator';

describe('slugify — basics', () => {
  it('lowercases and joins words with hyphens by default', () => {
    expect(slugify('Hello World')).toBe('hello-world');
    expect(DEFAULT_SLUG_OPTIONS).toEqual({
      separator: '-',
      stripStopWords: false,
      maxLength: 0,
      transliterate: true,
    });
  });

  it('collapses multiple spaces and strips punctuation', () => {
    expect(slugify('  Hello,   World!!  ')).toBe('hello-world');
    expect(slugify('10 Ways to Save $$$ on Travel')).toBe('10-ways-to-save-on-travel');
    expect(slugify('already-a_slug')).toBe('already-a-slug');
    expect(slugify('---leading and trailing---')).toBe('leading-and-trailing');
  });

  it('removes apostrophes instead of splitting words', () => {
    expect(slugify("Don't Stop Believin'")).toBe('dont-stop-believin');
    expect(slugify('O’Brien’s Guide')).toBe('obriens-guide');
  });

  it('supports underscore separators', () => {
    expect(slugify('Hello World', { separator: '_' })).toBe('hello_world');
  });

  it('returns an empty slug for empty or symbol-only input', () => {
    expect(slugify('')).toBe('');
    expect(slugify('   ')).toBe('');
    expect(slugify('!!! ??? ---')).toBe('');
    expect(slugify('🎉🚀')).toBe('');
  });

  it('treats emojis as word separators', () => {
    expect(slugify('Hello 👋 World 🎉')).toBe('hello-world');
    expect(slugify('🎉 Party Time')).toBe('party-time');
    expect(slugify('Café ☕ Time')).toBe('cafe-time');
  });
});

describe('slugify — accents and transliteration', () => {
  it('strips diacritics by default', () => {
    expect(slugify('Café Crème Brûlée')).toBe('cafe-creme-brulee');
    expect(slugify('Über naïve résumé')).toBe('uber-naive-resume');
    expect(slugify('Ångström & São Paulo')).toBe('angstrom-sao-paulo');
  });

  it('handles special Latin letters that do not decompose with NFD', () => {
    expect(slugify('Straße Æon Øresund')).toBe('strasse-aeon-oresund');
    expect(slugify('Łódź Þing')).toBe('lodz-thing');
  });

  it('keeps unicode letters when transliteration is turned off', () => {
    expect(slugify('Café Crème', { transliterate: false })).toBe('café-crème');
    expect(slugify('नमस्ते दुनिया', { transliterate: false })).toBe('नमस्ते-दुनिया');
    expect(slugify('Café Crème', { transliterate: false, separator: '_' })).toBe('café_crème');
  });
});

describe('slugify — stop words', () => {
  it('keeps stop words by default', () => {
    expect(slugify('The Best Guide to the City')).toBe('the-best-guide-to-the-city');
  });

  it('removes stop words when asked', () => {
    expect(slugify('The Best Guide to the City', { stripStopWords: true })).toBe('best-guide-city');
    expect(slugify('A Tale of Two Cities and a Dream', { stripStopWords: true })).toBe('tale-two-cities-dream');
    expect(slugify('How to Set Up a Router With Wi-Fi', { stripStopWords: true })).toBe('set-up-router-wi-fi');
  });

  it('returns an empty slug when every word is a stop word', () => {
    expect(slugify('The And Of', { stripStopWords: true })).toBe('');
  });
});

describe('slugify — max length', () => {
  it('treats 0 as unlimited', () => {
    expect(slugify('The Quick Brown Fox Jumps Over', { maxLength: 0 })).toBe('the-quick-brown-fox-jumps-over');
  });

  it('trims at a word boundary instead of cutting words', () => {
    expect(slugify('The Quick Brown Fox Jumps', { maxLength: 15 })).toBe('the-quick-brown');
    expect(slugify('The Quick Brown Fox Jumps', { maxLength: 14 })).toBe('the-quick');
    expect(slugify('The Quick Brown Fox Jumps', { maxLength: 11 })).toBe('the-quick');
    expect(slugify('The Quick Brown Fox Jumps', { maxLength: 7 })).toBe('the');
  });

  it('never exceeds the limit for any requested length', () => {
    const text = 'The Quick Brown Fox Jumps Over the Lazy Dog';
    for (let limit = 1; limit <= 45; limit += 1) {
      const slug = slugify(text, { maxLength: limit });
      expect(slug.length).toBeLessThanOrEqual(limit);
      expect(slug.startsWith('-')).toBe(false);
      expect(slug.endsWith('-')).toBe(false);
      expect(slug).not.toContain('--');
    }
  });

  it('hard-cuts a single word that is longer than the limit', () => {
    expect(slugify('Supercalifragilistic', { maxLength: 9 })).toBe('supercali');
    expect(slugify('Hello World', { maxLength: 2 })).toBe('he');
    expect(slugify('Hello World', { maxLength: 1 })).toBe('h');
  });

  it('applies stop-word removal before trimming and works with underscores', () => {
    expect(slugify('The Quick Brown Fox', { stripStopWords: true, maxLength: 10 })).toBe('quick');
    expect(slugify('Hello World Again', { separator: '_', maxLength: 12 })).toBe('hello_world');
    expect(slugify('Hello World Again', { separator: '_', maxLength: 11 })).toBe('hello_world');
    expect(slugify('Hello World Again', { separator: '_', maxLength: 10 })).toBe('hello');
  });

  it('handles invalid length values as unlimited', () => {
    expect(slugify('Hello World', { maxLength: Number.NaN })).toBe('hello-world');
    expect(slugify('Hello World', { maxLength: -5 })).toBe('hello-world');
    expect(slugify('Hello World', { maxLength: 5.9 })).toBe('hello');
  });
});
