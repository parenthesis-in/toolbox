import { describe, expect, it } from 'vitest';
import {
  HASH_ALGORITHM_INFO,
  HASH_ALGORITHM_VALUES,
  bufferToHex,
  formatDigest,
  hashText,
  isHashAlgorithm,
  utf8ByteLength,
  type HashAlgorithm,
} from './hash-generator';

describe('hashText — FIPS 180-4 test vectors', () => {
  it('hashes "abc" with SHA-256', async () => {
    expect(await hashText('abc', 'SHA-256')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('hashes "abc" with SHA-1', async () => {
    expect(await hashText('abc', 'SHA-1')).toBe('a9993e364706816aba3e25717850c26c9cd0d89d');
  });

  it('hashes "abc" with SHA-384', async () => {
    expect(await hashText('abc', 'SHA-384')).toBe(
      'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7',
    );
  });

  it('hashes "abc" with SHA-512', async () => {
    expect(await hashText('abc', 'SHA-512')).toBe(
      'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f',
    );
  });

  it('hashes the empty string with SHA-256', async () => {
    expect(await hashText('', 'SHA-256')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  });

  it('matches the one-million-"a" vector for SHA-256', async () => {
    expect(await hashText('a'.repeat(1_000_000), 'SHA-256')).toBe(
      'cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0',
    );
  });
});

describe('hashText — defaults, unicode and output shape', () => {
  it('defaults to SHA-256 and returns lowercase hex', async () => {
    const digest = await hashText('abc');
    expect(digest).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(digest).toMatch(/^[0-9a-f]+$/);
  });

  it('encodes unicode input as UTF-8', async () => {
    expect(await hashText('héllo 世界 🚀', 'SHA-256')).toBe('f8f7614aca7d882238f2793ab44db4adffa5d901e3231a7b9e3723e817f3921f');
  });

  it('is sensitive to whitespace and case', async () => {
    const lower = await hashText('toolbox');
    const upper = await hashText('Toolbox');
    const padded = await hashText('toolbox ');
    expect(lower).not.toBe(upper);
    expect(lower).not.toBe(padded);
  });

  it('produces digests of the documented length for every algorithm', async () => {
    for (const algorithm of HASH_ALGORITHM_VALUES) {
      const digest = await hashText('abc', algorithm);
      expect(digest).toHaveLength(HASH_ALGORITHM_INFO[algorithm].hexLength);
    }
  });

  it('rejects unsupported algorithms with a clear error', async () => {
    await expect(hashText('abc', 'MD5' as HashAlgorithm)).rejects.toThrow(/Unsupported hash algorithm: MD5/);
  });
});

describe('helpers', () => {
  it('formats digests in upper or lower case', () => {
    expect(formatDigest('ab12cd', true)).toBe('AB12CD');
    expect(formatDigest('AB12CD', false)).toBe('ab12cd');
  });

  it('converts buffers to zero-padded hex', () => {
    const buffer = new Uint8Array([0, 1, 15, 16, 255]).buffer;
    expect(bufferToHex(buffer)).toBe('00010f10ff');
  });

  it('counts UTF-8 bytes, not UTF-16 code units', () => {
    expect(utf8ByteLength('abc')).toBe(3);
    expect(utf8ByteLength('é')).toBe(2);
    expect(utf8ByteLength('🚀')).toBe(4);
    expect(utf8ByteLength('')).toBe(0);
  });

  it('narrows algorithm names', () => {
    expect(isHashAlgorithm('SHA-256')).toBe(true);
    expect(isHashAlgorithm('sha256')).toBe(false);
    expect(isHashAlgorithm('MD5')).toBe(false);
  });
});
