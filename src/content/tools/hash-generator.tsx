'use client';

import { useEffect, useState } from 'react';
import {
  CheckboxField,
  ErrorNote,
  Field,
  OutputBox,
  StatCard,
  useToolUsed,
} from '@/components/tool-ui';
import { formatNumber } from '@/lib/utils';
import {
  HASH_ALGORITHM_INFO,
  HASH_ALGORITHM_VALUES,
  formatDigest,
  hashText,
  isHashAlgorithm,
  utf8ByteLength,
  type HashAlgorithm,
} from '@/tools/developer/hash-generator';

const SAMPLE = 'The quick brown fox jumps over the lazy dog';

export default function HashGeneratorTool() {
  const [text, setText] = useState('');
  const [algorithm, setAlgorithm] = useState<HashAlgorithm>('SHA-256');
  const [uppercase, setUppercase] = useState(false);
  const [digest, setDigest] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (text.length === 0) {
      setDigest(null);
      setError(null);
      setBusy(false);
      return;
    }

    let cancelled = false;
    setBusy(true);
    setDigest(null);
    hashText(text, algorithm)
      .then((hex) => {
        if (cancelled) return;
        setDigest(hex);
        setError(null);
        setBusy(false);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setDigest(null);
        setError(cause instanceof Error ? cause.message : 'The hash could not be computed in this browser.');
        setBusy(false);
      });

    return () => {
      cancelled = true;
    };
  }, [text, algorithm]);

  const info = HASH_ALGORITHM_INFO[algorithm];
  const output = digest ? formatDigest(digest, uppercase) : '';
  const hasDigest = Boolean(digest) && !busy;
  useToolUsed('hash-generator', hasDigest);

  const characterCount = Array.from(text).length;
  const byteCount = utf8ByteLength(text);
  const placeholder = busy
    ? 'Hashing…'
    : text.length === 0
      ? `Your ${algorithm} digest will appear here as you type.`
      : 'Fix the error above to see the digest.';

  return (
    <div className="tool-panel">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="hg-input" className="label mb-0">
          Text to hash
        </label>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setText(SAMPLE)}>
            Load sample
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setText('')} disabled={!text}>
            Clear
          </button>
        </div>
      </div>
      <textarea
        id="hg-input"
        value={text}
        onChange={(event) => setText(event.target.value)}
        spellCheck={false}
        placeholder="Type or paste the text you want to hash…"
        aria-describedby="hg-input-hint"
        className="textarea min-h-[150px] font-sans text-base"
      />
      <p id="hg-input-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
        Each character is encoded as UTF-8 and hashed inside this tab with the Web Crypto API — no network request is made.
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,260px)_1fr] sm:items-start">
        <Field label="Algorithm" htmlFor="hg-algorithm" hint={info.note}>
          <select
            id="hg-algorithm"
            value={algorithm}
            onChange={(event) => {
              const next = event.target.value;
              if (isHashAlgorithm(next)) setAlgorithm(next);
            }}
            className="select font-medium"
          >
            {HASH_ALGORITHM_VALUES.map((value) => (
              <option key={value} value={value}>
                {value}
                {value === 'SHA-256' ? ' — recommended' : HASH_ALGORITHM_INFO[value].legacy ? ' — legacy' : ''}
              </option>
            ))}
          </select>
        </Field>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:pt-7">
          <CheckboxField
            label="Uppercase hex"
            checked={uppercase}
            onChange={setUppercase}
            hint="Show the digest in capital letters instead of lowercase."
          />
          {info.legacy ? (
            <span className="badge bg-amber-100 text-amber-800 ring-1 ring-amber-200">Weak for security</span>
          ) : null}
        </div>
      </div>

      {error ? (
        <ErrorNote>
          <span className="font-semibold">Hash failed: </span>
          {error}
        </ErrorNote>
      ) : null}

      <OutputBox
        label={`${algorithm} digest`}
        value={output}
        placeholder={placeholder}
        copyLabel="Copy hash"
        minHeight="min-h-[84px]"
        className="mt-4"
      />

      {hasDigest ? (
        <>
          <p className="sr-only" role="status" aria-live="polite">
            {algorithm} digest ready, {info.bits} bits.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard label="Algorithm" value={info.label} hint={`${info.bits}-bit digest`} />
            <StatCard label="Digest length" value={`${info.hexLength} hex chars`} hint={`${info.bits} bits`} />
            <StatCard
              label="Input size"
              value={`${formatNumber(byteCount)} ${byteCount === 1 ? 'byte' : 'bytes'}`}
              hint={`${formatNumber(characterCount)} ${characterCount === 1 ? 'character' : 'characters'} in UTF-8`}
            />
          </div>
        </>
      ) : null}

      <p className="mt-4 rounded-xl bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
        <strong className="font-semibold text-slate-800">Good to know:</strong> a hash is a one-way fingerprint, not
        encryption — you cannot turn a digest back into the original text, but anyone who guesses the input can verify
        the guess. SHA-1 is included for legacy checksums only and should not be used for signatures, certificates or
        password storage.
      </p>
    </div>
  );
}
