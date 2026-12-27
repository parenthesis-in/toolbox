'use client';

import { useEffect, useState } from 'react';
import {
  ErrorNote,
  Field,
  OutputBox,
  SegmentedControl,
  StatCard,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { formatNumber } from '@/lib/utils';
import {
  HMAC_ALGORITHM_INFO,
  HMAC_ALGORITHM_VALUES,
  computeHmac,
  isHmacAlgorithm,
  type HmacAlgorithm,
  type HmacEncoding,
  type HmacResult,
} from '@/tools/developer/hmac-generator';

const SAMPLE_MESSAGE = 'The quick brown fox jumps over the lazy dog';
const SAMPLE_KEY = 'toolbox-demo-secret';
const DEBOUNCE_MS = 180;

interface Snapshot {
  message: string;
  key: string;
  algorithm: HmacAlgorithm;
  encoding: HmacEncoding;
}

interface Outcome {
  snapshot: Snapshot;
  result: HmacResult | null;
  error: string | null;
}

export default function HmacGeneratorTool() {
  const [message, setMessage] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [algorithm, setAlgorithm] = useState<HmacAlgorithm>('SHA-256');
  const [encoding, setEncoding] = useState<HmacEncoding>('hex');
  const [showKey, setShowKey] = useState(false);
  const [keyTouched, setKeyTouched] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const debouncedMessage = useDebouncedValue(message, DEBOUNCE_MS);
  const debouncedKey = useDebouncedValue(secretKey, DEBOUNCE_MS);

  useEffect(() => {
    if (debouncedKey.length === 0) {
      setOutcome(null);
      return;
    }

    // Stale-result guard: a newer edit (or unmount) cancels this computation.
    let cancelled = false;
    const snapshot: Snapshot = {
      message: debouncedMessage,
      key: debouncedKey,
      algorithm,
      encoding,
    };

    computeHmac(snapshot)
      .then((next) => {
        if (cancelled) return;
        setOutcome({ snapshot, result: next, error: null });
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setOutcome({
          snapshot,
          result: null,
          error: cause instanceof Error ? cause.message : 'The HMAC could not be computed in this browser.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedMessage, debouncedKey, algorithm, encoding]);

  // Only trust an outcome computed from the exact inputs currently on screen.
  const currentOutcome =
    outcome &&
    outcome.snapshot.message === message &&
    outcome.snapshot.key === secretKey &&
    outcome.snapshot.algorithm === algorithm &&
    outcome.snapshot.encoding === encoding
      ? outcome
      : null;

  const result = currentOutcome?.result ?? null;
  const error = currentOutcome?.error ?? null;
  const keyMissing = secretKey.length === 0;
  const showKeyError = keyMissing && (keyTouched || message.length > 0);
  const computing = !keyMissing && !currentOutcome;
  const output = computing ? '' : (result?.digest ?? '');
  const hasResult = Boolean(result) && !keyMissing;
  useToolUsed('hmac-generator', hasResult);

  const info = HMAC_ALGORITHM_INFO[algorithm];
  const encodingLabel = encoding === 'hex' ? 'hex' : 'Base64';
  const placeholder = keyMissing
    ? showKeyError
      ? 'Enter a secret key to see the HMAC.'
      : 'Type a message and a secret key above to generate an HMAC.'
    : computing
      ? `Computing ${algorithm} HMAC…`
      : error
        ? 'Fix the error above to see the HMAC.'
        : 'Your HMAC will appear here.';

  function loadSample() {
    setMessage(SAMPLE_MESSAGE);
    setSecretKey(SAMPLE_KEY);
    setAlgorithm('SHA-256');
    setEncoding('hex');
    setKeyTouched(true);
    setShowKey(false);
  }

  function clearAll() {
    setMessage('');
    setSecretKey('');
    setKeyTouched(false);
    setShowKey(false);
    setOutcome(null);
  }

  return (
    <div className="tool-panel">
      <div>
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="hm-message" className="label mb-0">
            Message
          </label>
          <div className="flex gap-1.5">
            <button type="button" className="btn btn-ghost btn-sm" onClick={loadSample}>
              Load sample
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={clearAll}
              disabled={!message && !secretKey}
            >
              Clear
            </button>
          </div>
        </div>
        <textarea
          id="hm-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          spellCheck={false}
          placeholder="Type or paste the message to authenticate…"
          aria-describedby="hm-message-hint"
          className="textarea min-h-[130px] font-sans text-base"
        />
        <p id="hm-message-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
          The message is encoded as UTF-8, so accented letters, emoji and newlines are signed exactly as written. An
          empty message is allowed.
        </p>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field
          label="Secret key"
          htmlFor="hm-key"
          hint="Encoded as UTF-8. A key of spaces is valid; only a completely empty key is rejected."
        >
          <div className="flex items-stretch gap-2">
            <input
              id="hm-key"
              type={showKey ? 'text' : 'password'}
              value={secretKey}
              onChange={(event) => {
                setSecretKey(event.target.value);
                setKeyTouched(true);
              }}
              onBlur={() => setKeyTouched(true)}
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              placeholder="Enter the shared secret…"
              aria-invalid={showKeyError ? true : undefined}
              className="input min-w-0 flex-1 font-mono"
            />
            <button
              type="button"
              className="btn btn-secondary shrink-0 px-3"
              onClick={() => setShowKey((visible) => !visible)}
              aria-pressed={showKey}
              aria-controls="hm-key"
              aria-label={showKey ? 'Hide secret key' : 'Show secret key'}
            >
              {showKey ? (
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20C5 20 1 12 1 12a18.45 18.45 0 0 1 5.06-5.94" />
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                  <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                  <path d="m1 1 22 22" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
              <span>{showKey ? 'Hide' : 'Show'}</span>
            </button>
          </div>
        </Field>

        <Field label="Hash algorithm" htmlFor="hm-algorithm" hint={info.note}>
          <select
            id="hm-algorithm"
            value={algorithm}
            onChange={(event) => {
              const next = event.target.value;
              if (isHmacAlgorithm(next)) setAlgorithm(next);
            }}
            className="select font-medium"
          >
            {HMAC_ALGORITHM_VALUES.map((value) => (
              <option key={value} value={value}>
                {value}
                {value === 'SHA-256' ? ' — recommended' : HMAC_ALGORITHM_INFO[value].legacy ? ' — legacy' : ''}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <span className="label">Output encoding</span>
          <SegmentedControl<HmacEncoding>
            ariaLabel="Output encoding"
            value={encoding}
            onChange={setEncoding}
            options={[
              { value: 'hex', label: 'Hex' },
              { value: 'base64', label: 'Base64' },
            ]}
          />
        </div>
        {info.legacy ? (
          <span className="badge mb-1.5 bg-amber-100 text-amber-800 ring-1 ring-amber-200">Weak for security</span>
        ) : null}
      </div>

      {info.legacy ? (
        <div
          role="note"
          className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm leading-relaxed text-amber-900"
        >
          <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3 2.5 19.5h19L12 3Z" />
            <path d="M12 10v4M12 17h.01" />
          </svg>
          <p>
            <span className="font-semibold">SHA-1 is a legacy choice.</span> Collision attacks against SHA-1 are
            practical, so keep HMAC-SHA-1 only for verifying signatures from older systems (some OAuth 1.0 and TOTP
            setups). For anything new, switch to SHA-256 or stronger.
          </p>
        </div>
      ) : null}

      {showKeyError ? <ErrorNote>Enter a secret key to generate an HMAC.</ErrorNote> : null}
      {error ? (
        <ErrorNote>
          <span className="font-semibold">HMAC failed: </span>
          {error}
        </ErrorNote>
      ) : null}

      <OutputBox
        label={`${algorithm} HMAC (${encodingLabel})`}
        value={output}
        placeholder={placeholder}
        copyLabel="Copy HMAC"
        minHeight="min-h-[88px]"
        className="mt-4"
      />

      {hasResult && result ? (
        <>
          <p className="sr-only" role="status" aria-live="polite">
            {algorithm} HMAC ready, {result.bits} bits, {encodingLabel} encoded.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Algorithm" value={info.label} hint={`${result.bits}-bit digest`} />
            <StatCard label="Output length" value={`${formatNumber(result.digest.length)} chars`} hint={encodingLabel} />
            <StatCard
              label="Message size"
              value={`${formatNumber(result.messageBytes)} ${result.messageBytes === 1 ? 'byte' : 'bytes'}`}
              hint="UTF-8"
            />
            <StatCard
              label="Key size"
              value={`${formatNumber(result.keyBytes)} ${result.keyBytes === 1 ? 'byte' : 'bytes'}`}
              hint="UTF-8"
            />
          </div>
        </>
      ) : null}

      <p className="mt-4 rounded-xl bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
        <strong className="font-semibold text-slate-800">Privacy note:</strong> the message and secret key never leave
        this tab. Web Crypto signs them inside your browser and no network request carries either value. Even so,
        don&rsquo;t paste production secrets into any website unless you trust it — here nothing is transmitted, and the
        tool keeps working offline once installed.
      </p>
    </div>
  );
}
