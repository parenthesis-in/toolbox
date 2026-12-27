'use client';

import { useMemo, useState } from 'react';
import {
  CopyButton,
  ErrorNote,
  OutputBox,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { cn } from '@/lib/utils';
import {
  decodeJwt,
  getTimeClaims,
  truncateMiddle,
  type TimeClaim,
  type TimeClaimName,
  type TimeClaimStatus,
} from '@/tools/developer/jwt-decoder';

const SAMPLE_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ0b29sYm94LWRlbW8iLCJuYW1lIjoiVG9vbGJveCBVc2VyIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzY3MjI1NjAwLCJuYmYiOjE3NjcyMjU2MDAsImV4cCI6MjA4Mjc1ODQwMH0.c2FtcGxlLXNpZ25hdHVyZS1ub3QtdmVyaWZpZWQ';

const CLAIM_META: Record<TimeClaimName, { title: string; description: string }> = {
  exp: { title: 'Expiration time', description: 'The token must not be accepted after this moment.' },
  iat: { title: 'Issued at', description: 'When the token was issued.' },
  nbf: { title: 'Not before', description: 'The token must not be accepted before this moment.' },
};

const STATUS_STYLES: Record<TimeClaimStatus, string> = {
  valid: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  expired: 'bg-red-50 text-red-700 ring-1 ring-red-200',
  'not-yet-valid': 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
};

function claimStatusLabel(claim: TimeClaim): string {
  if (claim.status === 'expired') return 'Expired';
  if (claim.status === 'valid') return 'Valid';
  return claim.name === 'iat' ? 'Issued in the future' : 'Not yet valid';
}

export default function JwtDecoderTool() {
  const [token, setToken] = useState('');
  const decoded = useMemo(() => (token.trim() ? decodeJwt(token) : null), [token]);
  const ok = decoded?.ok === true;
  useToolUsed('jwt-decoder', ok);

  const { claims, nowLabel } = useMemo(() => {
    if (!decoded?.ok) return { claims: [] as TimeClaim[], nowLabel: '' };
    const now = Date.now();
    return {
      claims: getTimeClaims(decoded.payload, now),
      nowLabel: new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(now)),
    };
  }, [decoded]);

  const liveMessage = useDebouncedValue(
    ok ? `Token decoded into header, payload and ${claims.length} time claim${claims.length === 1 ? '' : 's'}. Signature not verified.` : '',
    700,
  );

  const failure = decoded && !decoded.ok ? decoded : null;
  const headerJson = decoded?.ok ? JSON.stringify(decoded.header, null, 2) : '';
  const payloadJson = decoded?.ok ? JSON.stringify(decoded.payload, null, 2) : '';

  return (
    <div className="tool-panel">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="jwt-input" className="label mb-0">
          JWT token
        </label>
        <div className="flex gap-1.5">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setToken(SAMPLE_TOKEN)}>
            Load sample
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setToken('')} disabled={!token}>
            Clear
          </button>
        </div>
      </div>

      <textarea
        id="jwt-input"
        value={token}
        onChange={(event) => setToken(event.target.value)}
        spellCheck={false}
        placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.signature"
        aria-describedby="jwt-hint"
        aria-invalid={failure ? true : undefined}
        className="textarea min-h-[150px]"
      />
      <p id="jwt-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
        Decoding runs entirely on this device. A leading “Bearer ” prefix and line breaks are ignored.
      </p>

      {failure ? <ErrorNote>{failure.error}</ErrorNote> : null}

      <p className="sr-only" role="status" aria-live="polite">
        {liveMessage}
      </p>

      {decoded?.ok ? (
        <div className="mt-4 space-y-4">
          <div
            role="note"
            className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm leading-relaxed text-amber-900"
          >
            <svg
              viewBox="0 0 24 24"
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3 2.5 19.5h19L12 3Z" />
              <path d="M12 10v4M12 17h.01" />
            </svg>
            <p>
              <span className="font-semibold">The signature is not verified.</span> This tool only decodes the header
              and payload so you can inspect a token&rsquo;s contents; it does not prove the token is authentic or
              that your server should accept it. Decoding happens entirely on this device — the token never leaves
              your browser.
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <OutputBox
              label="Header (decoded JSON)"
              value={headerJson}
              minHeight="min-h-[160px]"
              filename="jwt-header.json"
              downloadMime="application/json"
              live={false}
            />
            <OutputBox
              label="Payload (decoded JSON)"
              value={payloadJson}
              minHeight="min-h-[160px]"
              filename="jwt-payload.json"
              downloadMime="application/json"
              live={false}
            />
          </div>

          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <h3 className="text-sm font-semibold text-slate-900">Time claims</h3>
              <p className="text-xs text-slate-500">Checked against your device clock ({nowLabel})</p>
            </div>

            {claims.length > 0 ? (
              <ul className="mt-2 space-y-2">
                {claims.map((claim) => (
                  <li
                    key={claim.name}
                    className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        <code className="font-mono text-brand-700">{claim.name}</code> · {CLAIM_META[claim.name].title}
                      </p>
                      <p className="mt-0.5 break-words text-sm text-slate-700">{claim.date}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                        {CLAIM_META[claim.name].description} Raw value: {claim.seconds}.
                      </p>
                    </div>
                    <span className={cn('badge shrink-0', STATUS_STYLES[claim.status])}>{claimStatusLabel(claim)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 rounded-xl border border-dashed border-slate-200 px-3.5 py-3 text-sm text-slate-500">
                This payload has no numeric exp, iat or nbf claims to check.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="label mb-0">
                Signature segment <span className="font-normal text-slate-500">(shown truncated, not verified)</span>
              </span>
              <CopyButton text={decoded.signature} label="Copy signature" disabled={!decoded.signature} />
            </div>
            <code
              title={decoded.signature || undefined}
              className="mt-1 block whitespace-pre-wrap break-all font-mono text-xs leading-relaxed text-slate-700"
            >
              {decoded.signature ? truncateMiddle(decoded.signature, 48) : '(empty — unsigned token)'}
            </code>
            {!decoded.signature ? (
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                This token carries no signature at all (an unsecured JWT). Treat its claims as unverified.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
