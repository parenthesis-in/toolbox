'use client';

import { useState, type FormEvent } from 'react';
import { ErrorNote } from '@/components/tool-ui';
import { maskProSubject, type ProLicensePayload } from '@/lib/pro';
import { activateProKey, deactivateProKey, proErrorMessage, useProState } from '@/lib/use-pro';

function formatIssued(iat: number): string {
  try {
    return new Date(iat * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return String(iat);
  }
}

/**
 * Licence activation panel for /pro/ (Phase 4). Everything runs locally: the pasted key
 * is verified with Web Crypto against the build's public key, then stored in
 * localStorage. An active licence hides the house banner on every page on this device.
 */
export default function ProClient({ checkoutUrl, configured }: { checkoutUrl: string; configured: boolean }) {
  const pro = useProState();
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!value.trim()) {
      setError('Paste your Toolbox Pro licence key first.');
      return;
    }
    setBusy(true);
    try {
      const result = await activateProKey(value);
      if (result.ok) {
        setValue('');
      } else {
        setError(proErrorMessage(result.error));
      }
    } catch {
      setError('The key could not be checked in this browser. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const active: ProLicensePayload | null = pro.status === 'active' ? pro.payload : null;

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_1fr]">
      {/* What Pro is / how to buy */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <h2 className="text-lg font-bold tracking-tight text-slate-900">One-time licence, no account</h2>
        <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
          <li className="flex gap-2.5">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
            <span>
              <strong className="font-semibold text-slate-800">Removes the house advertisement</strong> — the “quieter corner”
              banner disappears from every page on the browser where you activate Pro.
            </span>
          </li>
          <li className="flex gap-2.5">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
            <span>
              <strong className="font-semibold text-slate-800">Every tool stays free</strong> — Pro is optional; all 112 tools and the
              offline app remain free without it.
            </span>
          </li>
          <li className="flex gap-2.5">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
            <span>
              <strong className="font-semibold text-slate-800">Works offline</strong> — your key is a signed token checked in your
              browser with Web Crypto. There is no login, no server call and no tracking.
            </span>
          </li>
        </ul>

        <h3 className="mt-6 text-sm font-semibold text-slate-900">How it works</h3>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm leading-6 text-slate-600">
          <li>Buy the one-time licence and receive your key (starting with <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs">TBX1.</code>) in your receipt.</li>
          <li>Paste the key in the activation box on this page and select <strong className="font-semibold text-slate-800">Activate Pro</strong>.</li>
          <li>The key is stored in this browser only. Remove it at any time from this page.</li>
        </ol>

        <div className="mt-6">
          {checkoutUrl ? (
            <a href={checkoutUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-lg">
              Buy Toolbox Pro
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M7 17 17 7M9 7h8v8" />
              </svg>
            </a>
          ) : (
            <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-600">
              <strong className="font-semibold text-slate-800">Checkout is not connected in this build.</strong> Set{' '}
              <code className="rounded bg-white px-1 py-0.5 font-mono text-xs text-slate-700">NEXT_PUBLIC_PRO_CHECKOUT_URL</code> to your
              payment link (Gumroad, Lemon Squeezy, Polar, Paddle…) when deploying to start selling Pro.
            </p>
          )}
        </div>
      </section>

      {/* Activation panel */}
      <section aria-labelledby="pro-activation-heading" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <h2 id="pro-activation-heading" className="text-lg font-bold tracking-tight text-slate-900">
          Activate your licence
        </h2>

        {pro.status === 'active' && active ? (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4" role="status">
            <p className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 6 9 17l-5-5" />
              </svg>
              Toolbox Pro is active on this browser
            </p>
            <dl className="mt-3 space-y-1 text-sm text-emerald-900/90">
              <div className="flex gap-2">
                <dt className="font-medium">Licensed to</dt>
                <dd className="break-all">{active.name ? `${active.name} · ${maskProSubject(active.sub)}` : maskProSubject(active.sub)}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="font-medium">Plan</dt>
                <dd>Lifetime · issued {formatIssued(active.iat)}</dd>
              </div>
            </dl>
            <p className="mt-3 text-xs leading-5 text-emerald-900/80">
              The house banner is now hidden on every page in this browser. Clear site data to remove it, or use the button below.
            </p>
            <button type="button" onClick={() => deactivateProKey()} className="btn btn-secondary btn-sm mt-4">
              Remove licence
            </button>
          </div>
        ) : null}

        {!configured ? (
          <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900" role="status">
            Pro activation is not configured for this build of Toolbox. The site owner needs to set{' '}
            <code className="rounded bg-white/70 px-1 py-0.5 font-mono text-xs">NEXT_PUBLIC_PRO_PUBLIC_KEY</code> when building.
          </p>
        ) : null}

        <form onSubmit={(event) => void handleSubmit(event)} className="mt-4" noValidate>
          <label htmlFor="pro-license-key" className="label">
            Licence key
          </label>
          <textarea
            id="pro-license-key"
            name="pro-license-key"
            rows={4}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            spellCheck={false}
            autoComplete="off"
            placeholder="TBX1.…"
            aria-describedby="pro-license-hint"
            className="input mt-1.5 resize-y font-mono text-xs leading-5"
          />
          <p id="pro-license-hint" className="mt-1.5 text-xs leading-5 text-slate-500">
            Paste the full key from your purchase receipt. Line breaks and spaces are ignored.
          </p>

          {error ? <ErrorNote className="mt-3">{error}</ErrorNote> : null}

          <button type="submit" className="btn btn-primary mt-4" disabled={busy || pro.status === 'checking'}>
            {busy ? 'Checking key…' : pro.status === 'active' ? 'Replace licence key' : 'Activate Pro'}
          </button>
        </form>

        <p className="mt-4 text-xs leading-5 text-slate-500">
          Keys are verified entirely on this device. Nothing you paste is sent anywhere, logged or stored on a server.
        </p>
      </section>
    </div>
  );
}
