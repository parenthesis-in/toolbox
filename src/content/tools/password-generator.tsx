'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CheckboxField,
  ErrorNote,
  OutputBox,
  RangeField,
  StatCard,
  useToolUsed,
} from '@/components/tool-ui';
import { cn } from '@/lib/utils';
import {
  DEFAULT_PASSWORD_OPTIONS,
  PASSWORD_CHARSETS,
  crackTimeLabel,
  estimateEntropyBits,
  generatePassword,
  passwordStrength,
  poolSize,
  strengthPercent,
  validatePasswordOptions,
  type PasswordOptions,
  type PasswordStrengthLevel,
} from '@/tools/generators/password-generator';

const LENGTH_PRESETS = [12, 16, 20, 24, 32];

const STRENGTH_STYLES: Record<PasswordStrengthLevel, { bar: string; text: string; badge: string }> = {
  weak: { bar: 'bg-red-500', text: 'text-red-700', badge: 'bg-red-50 text-red-700 ring-red-200' },
  fair: { bar: 'bg-amber-500', text: 'text-amber-700', badge: 'bg-amber-50 text-amber-800 ring-amber-200' },
  strong: { bar: 'bg-emerald-500', text: 'text-emerald-700', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  'very-strong': {
    bar: 'bg-emerald-600',
    text: 'text-emerald-800',
    badge: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  },
};

export default function PasswordGeneratorTool() {
  const [length, setLength] = useState(DEFAULT_PASSWORD_OPTIONS.length);
  const [uppercase, setUppercase] = useState(DEFAULT_PASSWORD_OPTIONS.uppercase);
  const [lowercase, setLowercase] = useState(DEFAULT_PASSWORD_OPTIONS.lowercase);
  const [numbers, setNumbers] = useState(DEFAULT_PASSWORD_OPTIONS.numbers);
  const [symbols, setSymbols] = useState(DEFAULT_PASSWORD_OPTIONS.symbols);
  const [excludeAmbiguous, setExcludeAmbiguous] = useState(DEFAULT_PASSWORD_OPTIONS.excludeAmbiguous);

  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const options = useMemo<PasswordOptions>(
    () => ({ length, uppercase, lowercase, numbers, symbols, excludeAmbiguous }),
    [length, uppercase, lowercase, numbers, symbols, excludeAmbiguous],
  );

  // Generate on mount and whenever any option changes.
  useEffect(() => {
    const problem = validatePasswordOptions(options);
    if (problem) {
      setError(problem);
      setPassword('');
      return;
    }
    setError(null);
    setPassword(generatePassword(options));
  }, [options]);

  function regenerate() {
    const problem = validatePasswordOptions(options);
    if (problem) return;
    setError(null);
    setPassword(generatePassword(options));
  }

  const pool = poolSize(options);
  const bits = password ? estimateEntropyBits(password.length, pool) : 0;
  const strength = passwordStrength(bits);
  const percent = strengthPercent(bits);
  const styles = STRENGTH_STYLES[strength.level];
  const crackTime = password ? crackTimeLabel(bits) : '—';
  useToolUsed('password-generator', Boolean(password));

  return (
    <div className="tool-panel">
      <OutputBox
        className="[&>pre]:text-lg [&>pre]:font-semibold [&>pre]:tracking-wide sm:[&>pre]:text-xl"
        label="Generated password"
        value={password}
        placeholder="Your password will appear here."
        minHeight="min-h-[84px]"
        copyLabel="Copy password"
      />

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <button type="button" className="btn btn-primary" onClick={regenerate} disabled={Boolean(error)}>
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 12a9 9 0 1 1-2.64-6.36" />
            <path d="M21 3v6h-6" />
          </svg>
          Generate new
        </button>
        <span className="text-xs leading-relaxed text-slate-500">
          Built in this tab with crypto.getRandomValues — never sent anywhere or saved.
        </span>
      </div>

      <ErrorNote>{error}</ErrorNote>

      {password ? (
        <>
          <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-slate-600">Strength</span>
                <span className={cn('badge ring-1', styles.badge)}>{strength.label}</span>
              </div>
              <span className="text-sm tabular-nums text-slate-600">
                <span className="font-semibold text-slate-900">{bits.toFixed(1)}</span> bits of entropy
              </span>
            </div>
            <div
              className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
              role="presentation"
              aria-hidden="true"
            >
              <div
                className={cn('h-full rounded-full transition-all duration-300', styles.bar)}
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Weak under 45 bits · Fair 45–64 · Strong 65–85 · Very strong above 85. Entropy = length × log₂(pool
              size).
            </p>
            <p className="sr-only" role="status" aria-live="polite">
              Password strength: {strength.label}, {bits.toFixed(1)} bits of entropy.
            </p>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard label="Entropy" value={`${bits.toFixed(1)} bits`} hint={`${length} characters × log₂(${pool})`} />
            <StatCard
              label="Character pool"
              value={pool}
              hint={excludeAmbiguous ? 'Ambiguous characters removed' : 'Unique characters available'}
            />
            <StatCard
              label="Offline crack time"
              value={<span className="block text-sm font-semibold leading-snug sm:text-base">{crackTime}</span>}
              hint="Assuming 10 billion guesses per second"
            />
          </div>
        </>
      ) : null}

      <div className="mt-6 grid gap-6 border-t border-slate-100 pt-5 lg:grid-cols-2">
        <div>
          <RangeField
            label="Password length"
            value={length}
            min={8}
            max={64}
            onChange={setLength}
            display={`${length} characters`}
          />
          <div className="mt-3 flex flex-wrap gap-1.5">
            {LENGTH_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                aria-pressed={length === preset}
                onClick={() => setLength(preset)}
                className={cn('btn btn-sm tabular-nums', length === preset ? 'btn-primary' : 'btn-secondary')}
              >
                {preset}
              </button>
            ))}
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-slate-500">
            Each extra character multiplies the number of possible passwords, so length adds more strength than
            piling on symbols.
          </p>
        </div>

        <fieldset>
          <legend className="label">Character types</legend>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <CheckboxField label="Uppercase" hint="A–Z" checked={uppercase} onChange={setUppercase} />
            <CheckboxField label="Lowercase" hint="a–z" checked={lowercase} onChange={setLowercase} />
            <CheckboxField label="Numbers" hint="0–9" checked={numbers} onChange={setNumbers} />
            <CheckboxField label="Symbols" hint={PASSWORD_CHARSETS.symbols} checked={symbols} onChange={setSymbols} />
          </div>
          <CheckboxField
            className="mt-3.5"
            label="Exclude ambiguous characters"
            hint="Removes 0, O, o, 1, l, I and | so the password is easier to read aloud or type by hand."
            checked={excludeAmbiguous}
            onChange={setExcludeAmbiguous}
          />
        </fieldset>
      </div>
    </div>
  );
}
