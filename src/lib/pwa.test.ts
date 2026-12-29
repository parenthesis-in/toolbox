import { afterEach, describe, expect, it, vi } from 'vitest';
import { serviceWorkerUrl } from './pwa';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('service worker URL versioning', () => {
  it('returns the plain path when no build id is configured', () => {
    expect(serviceWorkerUrl('/sw.js', undefined)).toBe('/sw.js');
    expect(serviceWorkerUrl('/sw.js', '')).toBe('/sw.js');
    expect(serviceWorkerUrl('/sw.js', '   ')).toBe('/sw.js');
  });

  it('appends a sanitised build id as a query string', () => {
    expect(serviceWorkerUrl('/sw.js', '2455f8a-52568646609-1')).toBe('/sw.js?v=2455f8a-52568646609-1');
    // Only URL/cache-key safe characters survive; length is capped.
    expect(serviceWorkerUrl('/sw.js', ' abc/def?x=1&y=2 ')).toBe('/sw.js?v=abcdefx1y2');
    expect(serviceWorkerUrl('/sw.js', 'a'.repeat(200))).toBe(`/sw.js?v=${'a'.repeat(80)}`);
    // A different script path is still prefixed/versioned the same way.
    expect(serviceWorkerUrl('/custom-sw.js', 'run-1')).toBe('/custom-sw.js?v=run-1');
  });

  it('bakes NEXT_PUBLIC_BUILD_ID into SW_URL at module load', async () => {
    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_BUILD_ID', '');
    const plain = await import('./pwa');
    expect(plain.SW_URL).toBe('/sw.js');

    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_BUILD_ID', 'abc1234-999-1');
    const versioned = await import('./pwa');
    expect(versioned.SW_URL).toBe('/sw.js?v=abc1234-999-1');
    expect(versioned.SW_SCOPE).toBe('/');
  });
});
