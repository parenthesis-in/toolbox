import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  HMAC_ALGORITHM_INFO,
  HMAC_ALGORITHM_VALUES,
  bytesToBase64,
  bytesToHex,
  computeHmac,
  isHmacAlgorithm,
  isHmacEncoding,
  type HmacAlgorithm,
  type HmacEncoding,
} from './hmac-generator';

const NODE_ALGORITHM: Record<HmacAlgorithm, string> = {
  'SHA-256': 'sha256',
  'SHA-384': 'sha384',
  'SHA-512': 'sha512',
  'SHA-1': 'sha1',
};

function nodeHmac(algorithm: HmacAlgorithm, key: string, message: string, encoding: 'hex' | 'base64'): string {
  return createHmac(NODE_ALGORITHM[algorithm], Buffer.from(key, 'utf8'))
    .update(Buffer.from(message, 'utf8'))
    .digest(encoding);
}

describe('computeHmac – cross-checked against Node createHmac', () => {
  const algorithms: HmacAlgorithm[] = ['SHA-256', 'SHA-384', 'SHA-512', 'SHA-1'];

  for (const algorithm of algorithms) {
    for (const encoding of ['hex', 'base64'] as HmacEncoding[]) {
      it(`matches createHmac for ${algorithm} / ${encoding}`, async () => {
        const message = 'The quick brown fox jumps over the lazy dog';
        const key = 'toolbox-demo-secret';
        const result = await computeHmac({ message, key, algorithm, encoding });
        expect(result.digest).toBe(nodeHmac(algorithm, key, message, encoding));
        expect(result.algorithm).toBe(algorithm);
        expect(result.encoding).toBe(encoding);
        expect(result.bits).toBe(HMAC_ALGORITHM_INFO[algorithm].bits);
      });
    }
  }

  it('matches the RFC 4231 test case 2 vector for HMAC-SHA-256', async () => {
    const result = await computeHmac({
      message: 'what do ya want for nothing?',
      key: 'Jefe',
      algorithm: 'SHA-256',
      encoding: 'hex',
    });
    expect(result.digest).toBe('5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843');
  });

  it('handles unicode messages and keys as UTF-8', async () => {
    const message = 'héllo 世界 🚀 — café';
    const key = 'clé-secrète-🔑';
    for (const algorithm of algorithms) {
      for (const encoding of ['hex', 'base64'] as HmacEncoding[]) {
        const result = await computeHmac({ message, key, algorithm, encoding });
        expect(result.digest).toBe(nodeHmac(algorithm, key, message, encoding));
      }
    }
    const sample = await computeHmac({ message, key, algorithm: 'SHA-256', encoding: 'hex' });
    expect(sample.keyBytes).toBe(new TextEncoder().encode(key).length);
    expect(sample.messageBytes).toBe(new TextEncoder().encode(message).length);
    expect(sample.messageBytes).toBeGreaterThan(message.length);
  });

  it('allows an empty message and matches createHmac of zero bytes', async () => {
    const key = 'only-a-key';
    for (const algorithm of algorithms) {
      const hex = await computeHmac({ message: '', key, algorithm, encoding: 'hex' });
      expect(hex.digest).toBe(nodeHmac(algorithm, key, '', 'hex'));
      expect(hex.messageBytes).toBe(0);
      const base64 = await computeHmac({ message: '', key, algorithm, encoding: 'base64' });
      expect(base64.digest).toBe(nodeHmac(algorithm, key, '', 'base64'));
    }
  });

  it('handles messages containing newlines, null characters and JSON', async () => {
    const message = 'line 1\nline 2\r\n{"a":1}\u0000end';
    const key = 'k';
    const result = await computeHmac({ message, key, algorithm: 'SHA-512', encoding: 'hex' });
    expect(result.digest).toBe(nodeHmac('SHA-512', key, message, 'hex'));
  });

  it('defaults to SHA-256 with hex output', async () => {
    const message = 'defaults';
    const key = 'secret';
    const result = await computeHmac({ message, key });
    expect(result.algorithm).toBe('SHA-256');
    expect(result.encoding).toBe('hex');
    expect(result.digest).toBe(nodeHmac('SHA-256', key, message, 'hex'));
  });

  it('produces the expected digest lengths for each algorithm', async () => {
    const expectedHexLength: Record<HmacAlgorithm, number> = { 'SHA-1': 40, 'SHA-256': 64, 'SHA-384': 96, 'SHA-512': 128 };
    for (const algorithm of algorithms) {
      const hex = await computeHmac({ message: 'm', key: 'k', algorithm, encoding: 'hex' });
      expect(hex.digest).toHaveLength(expectedHexLength[algorithm]);
      const base64 = await computeHmac({ message: 'm', key: 'k', algorithm, encoding: 'base64' });
      expect(base64.digest).toHaveLength(Math.ceil(HMAC_ALGORITHM_INFO[algorithm].bits / 8 / 3) * 4);
    }
  });

  it('treats a whitespace-only key as a real key (only the empty string is rejected)', async () => {
    const result = await computeHmac({ message: 'm', key: ' ', algorithm: 'SHA-256', encoding: 'hex' });
    expect(result.digest).toBe(nodeHmac('SHA-256', ' ', 'm', 'hex'));
    expect(result.keyBytes).toBe(1);
  });
});

describe('computeHmac – errors and validation', () => {
  it('rejects an empty key with "Enter a secret key"', async () => {
    await expect(computeHmac({ message: 'hello', key: '', algorithm: 'SHA-256', encoding: 'hex' })).rejects.toThrow(
      'Enter a secret key',
    );
    await expect(computeHmac({ message: '', key: '', algorithm: 'SHA-512', encoding: 'base64' })).rejects.toThrow(
      /Enter a secret key/,
    );
  });

  it('rejects unknown algorithms and encodings at runtime', async () => {
    await expect(
      computeHmac({ message: 'm', key: 'k', algorithm: 'MD5' as HmacAlgorithm, encoding: 'hex' }),
    ).rejects.toThrow(/Unsupported HMAC algorithm/);
    await expect(
      computeHmac({ message: 'm', key: 'k', algorithm: 'SHA-256', encoding: 'base32' as HmacEncoding }),
    ).rejects.toThrow(/Unsupported output encoding/);
  });

  it('exposes type guards and algorithm metadata', () => {
    for (const value of HMAC_ALGORITHM_VALUES) expect(isHmacAlgorithm(value)).toBe(true);
    expect(isHmacAlgorithm('MD5')).toBe(false);
    expect(isHmacEncoding('hex')).toBe(true);
    expect(isHmacEncoding('base64')).toBe(true);
    expect(isHmacEncoding('utf8')).toBe(false);
    expect(HMAC_ALGORITHM_VALUES).toEqual(['SHA-256', 'SHA-384', 'SHA-512', 'SHA-1']);
    expect(HMAC_ALGORITHM_INFO['SHA-1'].legacy).toBe(true);
    expect(HMAC_ALGORITHM_INFO['SHA-256'].legacy).toBe(false);
    expect(HMAC_ALGORITHM_INFO['SHA-256'].bits).toBe(256);
    expect(HMAC_ALGORITHM_INFO['SHA-512'].bits).toBe(512);
  });
});

describe('byte encoding helpers', () => {
  it('bytesToHex renders lowercase two-digit bytes', () => {
    expect(bytesToHex(new Uint8Array([]))).toBe('');
    expect(bytesToHex(new Uint8Array([0, 1, 15, 16, 127, 128, 255]))).toBe('00010f107f80ff');
  });

  it('bytesToBase64 matches Buffer for short and multi-chunk inputs', () => {
    const cases = [
      new Uint8Array([]),
      new Uint8Array([0]),
      new Uint8Array([0, 255, 128, 1]),
      new TextEncoder().encode('hello world'),
      new Uint8Array(Array.from({ length: 1000 }, (_, i) => (i * 37) % 256)),
    ];
    for (const bytes of cases) {
      expect(bytesToBase64(bytes)).toBe(Buffer.from(bytes).toString('base64'));
    }
    expect(bytesToBase64(new Uint8Array([0, 255, 128, 1]))).toBe('AP+AAQ==');
  });
});
