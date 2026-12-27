'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  PRO_CHANGE_EVENT,
  PRO_STORAGE_KEY,
  getProPublicKey,
  normalizeProKey,
  verifyProKey,
  type ProLicensePayload,
  type ProVerifyError,
  type ProVerifyResult,
} from './pro';

export interface ProState {
  /** 'checking' until the stored key has been verified (or immediately 'inactive' when none). */
  status: 'checking' | 'active' | 'inactive';
  payload: ProLicensePayload | null;
}

const INACTIVE: ProState = { status: 'inactive', payload: null };

function readStoredKey(): string | null {
  try {
    const value = window.localStorage.getItem(PRO_STORAGE_KEY);
    return value ? normalizeProKey(value) : null;
  } catch {
    return null;
  }
}

function notifyProChange(): void {
  window.dispatchEvent(new Event(PRO_CHANGE_EVENT));
}

/** Verify and store a key in this browser. Returns the verification result. */
export async function activateProKey(input: string): Promise<ProVerifyResult> {
  const result = await verifyProKey(input);
  if (result.ok) {
    try {
      window.localStorage.setItem(PRO_STORAGE_KEY, normalizeProKey(input));
    } catch {
      /* storage unavailable — Pro still applies for this page load only via the event */
    }
    notifyProChange();
  }
  return result;
}

/** Remove the stored licence from this browser. */
export function deactivateProKey(): void {
  try {
    window.localStorage.removeItem(PRO_STORAGE_KEY);
  } catch {
    /* ignore */
  }
  notifyProChange();
}

/**
 * React state for the Pro licence on this device. Starts as 'inactive' in server HTML
 * (so the house banner is present in the static markup) and resolves after mount:
 * 'checking' while a stored key is verified, 'active' when the signature is valid.
 */
export function useProState(): ProState {
  const [state, setState] = useState<ProState>(INACTIVE);

  const refresh = useCallback(() => {
    const key = readStoredKey();
    if (!key || !getProPublicKey()) {
      setState(INACTIVE);
      return;
    }
    setState((prev) => (prev.status === 'active' ? prev : { status: 'checking', payload: null }));
    let cancelled = false;
    verifyProKey(key).then((result) => {
      if (cancelled) return;
      setState(result.ok ? { status: 'active', payload: result.payload } : INACTIVE);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const cleanup = refresh();
    const onChange = () => {
      // A change event may come from activate/deactivate on the same tab; re-run verification.
      refresh();
    };
    window.addEventListener(PRO_CHANGE_EVENT, onChange);
    window.addEventListener('storage', onChange);
    return () => {
      cleanup?.();
      window.removeEventListener(PRO_CHANGE_EVENT, onChange);
      window.removeEventListener('storage', onChange);
    };
  }, [refresh]);

  return state;
}

export function proErrorMessage(error: ProVerifyError): string {
  switch (error) {
    case 'format':
      return 'That does not look like a Toolbox Pro key. Keys start with TBX1. and contain two dots.';
    case 'payload':
      return 'This key is incomplete or corrupted. Paste the full key from your purchase receipt.';
    case 'signature':
      return 'This key could not be verified. Check that you pasted all of it, or use the key from this device’s purchase.';
    case 'not-configured':
      return 'Pro activation is not configured for this build of Toolbox.';
    case 'crypto':
      return 'This browser could not verify the key (Web Crypto is unavailable in insecure contexts).';
  }
}
