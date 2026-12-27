/**
 * Toolbox Pro — offline licence keys (Phase 4).
 *
 * A Pro licence is a signed token the buyer receives after a one-time purchase:
 *
 *     TBX1.<base64url(payload JSON)>.<base64url(ECDSA P-256 SHA-256 signature)>
 *
 * The signature covers the ASCII bytes of "TBX1.<payload>" and is verified in the
 * browser with the public key baked into the build (NEXT_PUBLIC_PRO_PUBLIC_KEY) using
 * the Web Crypto API. No server, account or network request is involved: the token is
 * stored in localStorage and checked on every page load.
 *
 * Mint keys locally with `npm run pro:keygen` / `npm run pro:mint` (scripts/pro-*.ts);
 * the private key never leaves the owner's machine.
 *
 * Everything here is free of React/DOM dependencies apart from the standard Web Crypto
 * and atob/btoa globals, so it runs in browsers, Node (tests/scripts) and Vitest alike.
 */

export const PRO_KEY_PREFIX = 'TBX1';
export const PRO_STORAGE_KEY = 'toolbox:pro-license';
export const PRO_CHANGE_EVENT = 'toolbox:pro-changed';
export const PRO_PLAN = 'lifetime';

export interface ProLicensePayload {
  /** Token version (always 1). */
  v: 1;
  plan: typeof PRO_PLAN;
  /** Buyer email or order reference — shown in the Pro panel. */
  sub: string;
  /** Optional display name. */
  name?: string;
  /** Issued-at, Unix seconds. */
  iat: number;
}

export type ProVerifyError = 'format' | 'payload' | 'signature' | 'not-configured' | 'crypto';

export type ProVerifyResult = { ok: true; payload: ProLicensePayload } | { ok: false; error: ProVerifyError };

/* ------------------------------------------------------------------ */
/* base64url helpers                                                   */
/* ------------------------------------------------------------------ */

export function base64UrlEncode(bytes: Uint8Array<ArrayBuffer>): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64UrlDecode(value: string): Uint8Array<ArrayBuffer> | null {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]+$/.test(value)) return null;
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
  try {
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

export function base64Encode(bytes: Uint8Array<ArrayBuffer>): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export function base64Decode(value: string): Uint8Array<ArrayBuffer> | null {
  const cleaned = value.replace(/\s+/g, '');
  if (!cleaned || !/^[A-Za-z0-9+/]+={0,2}$/.test(cleaned)) return null;
  try {
    const binary = atob(cleaned);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

const utf8Encoder = new TextEncoder();

/* ------------------------------------------------------------------ */
/* Build / parse / verify / sign                                       */
/* ------------------------------------------------------------------ */

export function isValidProPayload(value: unknown): value is ProLicensePayload {
  if (!value || typeof value !== 'object') return false;
  const p = value as Record<string, unknown>;
  if (p.v !== 1) return false;
  if (p.plan !== PRO_PLAN) return false;
  if (typeof p.sub !== 'string' || p.sub.trim().length === 0 || p.sub.length > 200) return false;
  if (p.name !== undefined && (typeof p.name !== 'string' || p.name.length > 120)) return false;
  if (typeof p.iat !== 'number' || !Number.isFinite(p.iat) || p.iat <= 0) return false;
  return true;
}

/** Normalise a user-pasted key: trim and drop all whitespace (line wraps, spaces). */
export function normalizeProKey(input: string): string {
  return (input || '').replace(/\s+/g, '');
}

export function parseProKey(input: string):
  | {
      ok: true;
      payload: ProLicensePayload;
      payloadPart: string;
      signature: Uint8Array<ArrayBuffer>;
      signingInput: Uint8Array<ArrayBuffer>;
    }
  | { ok: false; error: 'format' | 'payload' } {
  const key = normalizeProKey(input);
  const parts = key.split('.');
  if (parts.length !== 3 || parts[0] !== PRO_KEY_PREFIX) return { ok: false, error: 'format' };
  const [, payloadPart, signaturePart] = parts;
  const payloadBytes = base64UrlDecode(payloadPart);
  const signature = base64UrlDecode(signaturePart);
  if (!payloadBytes || !signature || signature.length !== 64) return { ok: false, error: 'format' };
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(payloadBytes));
  } catch {
    return { ok: false, error: 'payload' };
  }
  if (!isValidProPayload(parsed)) return { ok: false, error: 'payload' };
  return {
    ok: true,
    payload: parsed,
    payloadPart,
    signature,
    signingInput: utf8Encoder.encode(`${PRO_KEY_PREFIX}.${payloadPart}`),
  };
}

/** Public key configured for this build (SPKI, standard base64), or "" when not configured. */
export function getProPublicKey(): string {
  return (process.env.NEXT_PUBLIC_PRO_PUBLIC_KEY || '').trim();
}

/** Checkout link configured for this build, or "" when no payment link is connected yet. */
export function getProCheckoutUrl(): string {
  return (process.env.NEXT_PUBLIC_PRO_CHECKOUT_URL || '').trim();
}

export function isProConfigured(): boolean {
  return getProPublicKey().length > 0;
}

async function importVerifyKey(publicKeySpkiBase64: string): Promise<CryptoKey> {
  const spki = base64Decode(publicKeySpkiBase64);
  if (!spki) throw new Error('Invalid public key encoding');
  return crypto.subtle.importKey('spki', spki, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
}

/**
 * Verify a licence key against a public key. Pass `publicKeySpkiBase64` explicitly in
 * tests/scripts; in the app it defaults to the build's NEXT_PUBLIC_PRO_PUBLIC_KEY.
 */
export async function verifyProKey(input: string, publicKeySpkiBase64?: string): Promise<ProVerifyResult> {
  const parsed = parseProKey(input);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const publicKey = (publicKeySpkiBase64 ?? getProPublicKey()).trim();
  if (!publicKey) return { ok: false, error: 'not-configured' };
  try {
    const key = await importVerifyKey(publicKey);
    const valid = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      key,
      parsed.signature,
      parsed.signingInput,
    );
    return valid ? { ok: true, payload: parsed.payload } : { ok: false, error: 'signature' };
  } catch {
    return { ok: false, error: 'crypto' };
  }
}

/** Generate a fresh P-256 key pair (standard base64 SPKI / PKCS#8). Used by `npm run pro:keygen`. */
export async function generateProKeyPair(): Promise<{ publicKey: string; privateKey: string }> {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const spki = new Uint8Array(await crypto.subtle.exportKey('spki', pair.publicKey));
  const pkcs8 = new Uint8Array(await crypto.subtle.exportKey('pkcs8', pair.privateKey));
  return { publicKey: base64Encode(spki), privateKey: base64Encode(pkcs8) };
}

/** Sign a licence payload with the owner's private key (PKCS#8, standard base64). */
export async function signProKey(
  payload: Omit<ProLicensePayload, 'v' | 'plan'> & { v?: 1; plan?: typeof PRO_PLAN },
  privateKeyPkcs8Base64: string,
): Promise<string> {
  const pkcs8 = base64Decode(privateKeyPkcs8Base64);
  if (!pkcs8) throw new Error('Invalid private key encoding');
  const full: ProLicensePayload = { v: 1, plan: PRO_PLAN, sub: payload.sub, ...(payload.name ? { name: payload.name } : {}), iat: payload.iat };
  if (!isValidProPayload(full)) throw new Error('Invalid licence payload');
  const key = await crypto.subtle.importKey('pkcs8', pkcs8, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const payloadPart = base64UrlEncode(utf8Encoder.encode(JSON.stringify(full)));
  const signature = new Uint8Array(
    await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, utf8Encoder.encode(`${PRO_KEY_PREFIX}.${payloadPart}`)),
  );
  return `${PRO_KEY_PREFIX}.${payloadPart}.${base64UrlEncode(signature)}`;
}

/** Masked buyer reference for display (keeps the domain, hides most of the local part). */
export function maskProSubject(sub: string): string {
  const trimmed = sub.trim();
  const at = trimmed.indexOf('@');
  if (at <= 0) return trimmed.length <= 4 ? '••••' : `${trimmed.slice(0, 2)}••••`;
  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at);
  const shown = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);
  return `${shown}•••${domain}`;
}
