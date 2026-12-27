import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  GA_MEASUREMENT_ID_RE,
  gaScriptUrl,
  getGaMeasurementId,
  isValidGaMeasurementId,
  normalizeGaMeasurementId,
  shouldSkipAnalytics,
} from './ga';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('Google Analytics measurement ID helpers', () => {
  it('accepts GA4-style measurement IDs', () => {
    expect(isValidGaMeasurementId('G-ABCDEF1234')).toBe(true);
    expect(isValidGaMeasurementId('G-123456')).toBe(true);
    expect(isValidGaMeasurementId('G-' + 'A'.repeat(20))).toBe(true);
    expect(GA_MEASUREMENT_ID_RE.test('G-ABCDEF1234')).toBe(true);
  });

  it('rejects anything that is not a GA4 measurement ID', () => {
    for (const value of [
      '',
      '   ',
      'UA-123456-1',
      'G-',
      'G-12345',
      'G-' + 'A'.repeat(21),
      'G-ABCDEF-1234',
      'GTM-ABCDE1',
      'G-ABCDE<script>',
      'G-abcdef1234 ', // trailing space is trimmed by normalize, rejected raw
      undefined,
      null,
      42,
      {},
    ]) {
      expect(isValidGaMeasurementId(value as unknown), String(value)).toBe(false);
    }
  });

  it('normalizes case and whitespace, returning "" for unusable values', () => {
    expect(normalizeGaMeasurementId('  g-abcdef1234  ')).toBe('G-ABCDEF1234');
    expect(normalizeGaMeasurementId('G-123456')).toBe('G-123456');
    expect(normalizeGaMeasurementId('')).toBe('');
    expect(normalizeGaMeasurementId(undefined)).toBe('');
    expect(normalizeGaMeasurementId('not-an-id')).toBe('');
    expect(normalizeGaMeasurementId('UA-1')).toBe('');
  });

  it('reads the build-time env var only when valid', () => {
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', 'g-testqa1234');
    expect(getGaMeasurementId()).toBe('G-TESTQA1234');

    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', '');
    expect(getGaMeasurementId()).toBe('');

    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', 'not-a-real-id');
    expect(getGaMeasurementId()).toBe('');
  });

  it('builds the gtag.js loader URL', () => {
    expect(gaScriptUrl('G-ABCDEF1234')).toBe('https://www.googletagmanager.com/gtag/js?id=G-ABCDEF1234');
  });
});

describe('privacy signals', () => {
  it('skips analytics when Global Privacy Control is enabled', () => {
    expect(shouldSkipAnalytics({ globalPrivacyControl: true })).toBe(true);
    expect(shouldSkipAnalytics({ globalPrivacyControl: false })).toBe(false);
  });

  it('skips analytics when Do Not Track is 1 or yes', () => {
    expect(shouldSkipAnalytics({ doNotTrack: '1' })).toBe(true);
    expect(shouldSkipAnalytics({ doNotTrack: 'yes' })).toBe(true);
    expect(shouldSkipAnalytics({ msDoNotTrack: '1' })).toBe(true);
    expect(shouldSkipAnalytics({ doNotTrack: '0' })).toBe(false);
    expect(shouldSkipAnalytics({ doNotTrack: 'unspecified' })).toBe(false);
    expect(shouldSkipAnalytics({})).toBe(false);
    expect(shouldSkipAnalytics(null)).toBe(false);
    expect(shouldSkipAnalytics(undefined)).toBe(false);
  });
});
