import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  UUID_DEFAULT_COUNT,
  UUID_MAX_COUNT,
  UUID_MIN_COUNT,
  formatUuid,
  generateUuidV4,
  generateUuids,
  isUuidV4,
  normalizeUuidCount,
  uuidFromBytes,
} from './uuid-generator';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('formatUuid', () => {
  const uuid = '123e4567-e89b-42d3-a456-426614174000';

  it('applies uppercase and hyphen options', () => {
    expect(formatUuid(uuid)).toBe(uuid);
    expect(formatUuid(uuid, { uppercase: true })).toBe('123E4567-E89B-42D3-A456-426614174000');
    expect(formatUuid(uuid, { removeHyphens: true })).toBe('123e4567e89b42d3a456426614174000');
    expect(formatUuid(uuid, { uppercase: true, removeHyphens: true })).toBe('123E4567E89B42D3A456426614174000');
    expect(formatUuid(`  ${uuid}  `)).toBe(uuid);
  });
});

describe('isUuidV4', () => {
  it('accepts canonical v4 UUIDs in either case', () => {
    expect(isUuidV4('123e4567-e89b-42d3-a456-426614174000')).toBe(true);
    expect(isUuidV4('123E4567-E89B-42D3-A456-426614174000')).toBe(true);
  });

  it('rejects other versions, variant bits, shapes and non-hex characters', () => {
    expect(isUuidV4('123e4567-e89b-12d3-a456-426614174000')).toBe(false); // version 1
    expect(isUuidV4('123e4567-e89b-42d3-c456-426614174000')).toBe(false); // variant c
    expect(isUuidV4('123e4567e89b42d3a456426614174000')).toBe(false); // no hyphens
    expect(isUuidV4('zzze4567-e89b-42d3-a456-426614174000')).toBe(false);
    expect(isUuidV4('')).toBe(false);
  });
});

describe('uuidFromBytes', () => {
  it('stamps the version nibble and variant bits without mutating the input', () => {
    const zeros = new Uint8Array(16);
    const uuid = uuidFromBytes(zeros);
    expect(uuid).toBe('00000000-0000-4000-8000-000000000000');
    expect(Array.from(zeros).every((byte) => byte === 0)).toBe(true);

    const ones = new Uint8Array(16).fill(0xff);
    expect(uuidFromBytes(ones)).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff');

    const pattern = Uint8Array.from({ length: 16 }, (_, index) => index * 17);
    const built = uuidFromBytes(pattern);
    expect(isUuidV4(built)).toBe(true);
    expect(built[14]).toBe('4');
    expect('89ab').toContain(built[19]);
  });

  it('requires exactly 16 bytes', () => {
    expect(() => uuidFromBytes(new Uint8Array(15))).toThrow(RangeError);
    expect(() => uuidFromBytes(new Uint8Array(17))).toThrow(RangeError);
  });
});

describe('generateUuidV4', () => {
  it('returns a valid version-4 UUID', () => {
    for (let i = 0; i < 50; i += 1) {
      const uuid = generateUuidV4();
      expect(uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    }
  });

  it('produces distinct values', () => {
    const set = new Set(generateUuids(100));
    expect(set.size).toBe(100);
  });

  it('prefers crypto.randomUUID when it exists', () => {
    const spy = vi.spyOn(globalThis.crypto, 'randomUUID').mockReturnValue('11111111-2222-4333-8444-555555555555');
    expect(generateUuidV4()).toBe('11111111-2222-4333-8444-555555555555');
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('falls back to crypto.getRandomValues when randomUUID is missing', () => {
    const getRandomValues = vi.fn((array: Uint8Array) => {
      array.fill(0xab);
      return array;
    });
    vi.stubGlobal('crypto', { getRandomValues });

    const uuid = generateUuidV4();
    expect(getRandomValues).toHaveBeenCalledTimes(1);
    expect(uuid).toBe('abababab-abab-4bab-abab-abababababab');
    expect(isUuidV4(uuid)).toBe(true);
  });
});

describe('generateUuids and count limits', () => {
  it('generates the requested number of valid UUIDs', () => {
    const list = generateUuids(7);
    expect(list).toHaveLength(7);
    for (const uuid of list) expect(isUuidV4(uuid)).toBe(true);
  });

  it('applies formatting options to every UUID', () => {
    const list = generateUuids(4, { uppercase: true, removeHyphens: true });
    expect(list).toHaveLength(4);
    for (const uuid of list) {
      expect(uuid).toMatch(/^[0-9A-F]{32}$/);
      const canonical = `${uuid.slice(0, 8)}-${uuid.slice(8, 12)}-${uuid.slice(12, 16)}-${uuid.slice(16, 20)}-${uuid.slice(20)}`;
      expect(isUuidV4(canonical)).toBe(true);
    }
  });

  it('clamps counts to the 1–100 range and truncates fractions', () => {
    expect(UUID_MIN_COUNT).toBe(1);
    expect(UUID_MAX_COUNT).toBe(100);
    expect(UUID_DEFAULT_COUNT).toBe(5);
    expect(generateUuids(0)).toHaveLength(1);
    expect(generateUuids(-12)).toHaveLength(1);
    expect(generateUuids(250)).toHaveLength(100);
    expect(generateUuids(2.9)).toHaveLength(2);
    expect(generateUuids(Number.NaN)).toHaveLength(5);
  });

  it('normalizes counts consistently', () => {
    expect(normalizeUuidCount(0)).toBe(1);
    expect(normalizeUuidCount(101)).toBe(100);
    expect(normalizeUuidCount(42)).toBe(42);
    expect(normalizeUuidCount(Number.POSITIVE_INFINITY)).toBe(5);
  });
});
