import { beforeAll, describe, expect, it } from 'vitest';
import {
  PRO_KEY_PREFIX,
  PRO_STORAGE_KEY,
  base64Decode,
  base64Encode,
  base64UrlDecode,
  base64UrlEncode,
  generateProKeyPair,
  isValidProPayload,
  maskProSubject,
  normalizeProKey,
  parseProKey,
  signProKey,
  verifyProKey,
  type ProLicensePayload,
} from './pro';

let keys: { publicKey: string; privateKey: string };
let otherKeys: { publicKey: string; privateKey: string };

beforeAll(async () => {
  keys = await generateProKeyPair();
  otherKeys = await generateProKeyPair();
});

async function mint(overrides: Partial<{ sub: string; name: string; iat: number }> = {}): Promise<string> {
  return signProKey(
    { sub: overrides.sub ?? 'buyer@example.com', ...(overrides.name ? { name: overrides.name } : {}), iat: overrides.iat ?? 1_800_000_000 },
    keys.privateKey,
  );
}

describe('base64 helpers', () => {
  it('round-trips bytes through base64url and standard base64', () => {
    const bytes = new Uint8Array([0, 1, 2, 250, 251, 252, 253, 254, 255, 62, 63]);
    expect(base64UrlDecode(base64UrlEncode(bytes))).toEqual(bytes);
    expect(base64Decode(base64Encode(bytes))).toEqual(bytes);
    expect(base64UrlEncode(bytes)).not.toMatch(/[+/=]/);
  });

  it('rejects malformed encodings', () => {
    expect(base64UrlDecode('not base64!')).toBeNull();
    expect(base64UrlDecode('')).toBeNull();
    expect(base64Decode('***')).toBeNull();
    expect(base64Decode('')).toBeNull();
  });
});

describe('licence keys', () => {
  it('signs and verifies a lifetime key', async () => {
    const key = await mint({ name: 'Asha Verma' });
    expect(key.startsWith(`${PRO_KEY_PREFIX}.`)).toBe(true);
    const result = await verifyProKey(key, keys.publicKey);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.payload).toEqual({
        v: 1,
        plan: 'lifetime',
        sub: 'buyer@example.com',
        name: 'Asha Verma',
        iat: 1_800_000_000,
      });
    }
  });

  it('tolerates pasted whitespace and line breaks', async () => {
    const key = await mint();
    const wrapped = `  ${key.slice(0, 20)}\n${key.slice(20, 60)}\r\n${key.slice(60)}  `;
    expect(normalizeProKey(wrapped)).toBe(key);
    expect((await verifyProKey(wrapped, keys.publicKey)).ok).toBe(true);
  });

  it('rejects a key signed by a different private key', async () => {
    const foreign = await signProKey({ sub: 'attacker@example.com', iat: 1_800_000_000 }, otherKeys.privateKey);
    expect(await verifyProKey(foreign, keys.publicKey)).toEqual({ ok: false, error: 'signature' });
  });

  it('rejects a tampered payload', async () => {
    const key = await mint({ sub: 'buyer@example.com' });
    const [, , signature] = key.split('.');
    const forgedPayload: ProLicensePayload = { v: 1, plan: 'lifetime', sub: 'someone-else@example.com', iat: 1_800_000_000 };
    const forgedPayloadPart = base64UrlEncode(new TextEncoder().encode(JSON.stringify(forgedPayload)));
    const forged = `${PRO_KEY_PREFIX}.${forgedPayloadPart}.${signature}`;
    expect(await verifyProKey(forged, keys.publicKey)).toEqual({ ok: false, error: 'signature' });
  });

  it('rejects a tampered signature', async () => {
    const key = await mint();
    const [prefix, payload, signature] = key.split('.');
    const bytes = base64UrlDecode(signature)!;
    bytes[bytes.length - 1] ^= 0xff;
    const tampered = `${prefix}.${payload}.${base64UrlEncode(bytes)}`;
    expect(await verifyProKey(tampered, keys.publicKey)).toEqual({ ok: false, error: 'signature' });
  });

  it('reports malformed keys as format or payload errors', async () => {
    expect(parseProKey('')).toEqual({ ok: false, error: 'format' });
    expect(parseProKey('hello')).toEqual({ ok: false, error: 'format' });
    expect(parseProKey('TBX2.abc.def')).toEqual({ ok: false, error: 'format' });
    expect(parseProKey('TBX1.abc')).toEqual({ ok: false, error: 'format' });
    expect(parseProKey(`TBX1.${base64UrlEncode(new TextEncoder().encode('{}'))}.${base64UrlEncode(new Uint8Array(64))}`)).toEqual({
      ok: false,
      error: 'payload',
    });
    expect(await verifyProKey('TBX1.bad', keys.publicKey)).toEqual({ ok: false, error: 'format' });
    // 64-byte signature required
    const shortSig = `TBX1.${base64UrlEncode(new TextEncoder().encode(JSON.stringify({ v: 1, plan: 'lifetime', sub: 'a', iat: 1 })))}.${base64UrlEncode(new Uint8Array(10))}`;
    expect(parseProKey(shortSig)).toEqual({ ok: false, error: 'format' });
  });

  it('refuses to verify when no public key is configured', async () => {
    const key = await mint();
    expect(await verifyProKey(key, '')).toEqual({ ok: false, error: 'not-configured' });
  });

  it('reports crypto errors for a malformed public key', async () => {
    const key = await mint();
    expect(await verifyProKey(key, 'bm90LWEta2V5')).toEqual({ ok: false, error: 'crypto' });
  });

  it('validates payload shapes', () => {
    expect(isValidProPayload({ v: 1, plan: 'lifetime', sub: 'a', iat: 1 })).toBe(true);
    expect(isValidProPayload({ v: 2, plan: 'lifetime', sub: 'a', iat: 1 })).toBe(false);
    expect(isValidProPayload({ v: 1, plan: 'monthly', sub: 'a', iat: 1 })).toBe(false);
    expect(isValidProPayload({ v: 1, plan: 'lifetime', sub: '', iat: 1 })).toBe(false);
    expect(isValidProPayload({ v: 1, plan: 'lifetime', sub: 'a', iat: 0 })).toBe(false);
    expect(isValidProPayload({ v: 1, plan: 'lifetime', sub: 'a', iat: 'now' })).toBe(false);
    expect(isValidProPayload({ v: 1, plan: 'lifetime', sub: 'a', iat: 1, name: 42 })).toBe(false);
    expect(isValidProPayload(null)).toBe(false);
  });

  it('signing rejects invalid payloads and keys', async () => {
    await expect(signProKey({ sub: '', iat: 1 }, keys.privateKey)).rejects.toThrow(/Invalid licence payload/);
    await expect(signProKey({ sub: 'a@b.c', iat: 1 }, 'not-a-key')).rejects.toThrow(/Invalid private key encoding/);
  });

  it('masks buyer references for display', () => {
    expect(maskProSubject('buyer@example.com')).toBe('bu•••@example.com');
    expect(maskProSubject('a@b.co')).toBe('a•••@b.co');
    expect(maskProSubject('order-123456')).toBe('or••••');
    expect(maskProSubject('1234')).toBe('••••');
    expect(maskProSubject('')).toBe('••••');
  });

  it('exports the storage key used by the client helpers', () => {
    expect(PRO_STORAGE_KEY).toBe('toolbox:pro-license');
  });
});
