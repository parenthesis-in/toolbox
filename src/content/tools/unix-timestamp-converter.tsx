'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CopyButton,
  ErrorNote,
  Field,
  OutputBox,
  SegmentedControl,
  useToolUsed,
} from '@/components/tool-ui';
import {
  convertUnixTimestamp,
  dateToTimestamp,
  getZonedParts,
  parseDateTimeLocal,
  toDateTimeLocalValue,
  type TimestampUnit,
} from '@/tools/developer/unix-timestamp-converter';

const SAMPLE_TIMESTAMP = '1700000000';
const SAMPLE_DATE = '2024-01-01T09:30:00';

function CopyRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
      <div className="min-w-0">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</div>
        <div className="mt-0.5 break-all font-mono text-sm font-semibold text-slate-900">{value}</div>
      </div>
      <CopyButton text={value} label={`Copy ${label.toLowerCase()}`} />
    </div>
  );
}

export default function UnixTimestampConverterTool() {
  const [input, setInput] = useState('');
  const [unit, setUnit] = useState<TimestampUnit>('auto');
  const [dateInput, setDateInput] = useState('');
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const nowSeconds = now === null ? null : Math.floor(now / 1000);
  const nowParts = useMemo(() => (now === null ? null : getZonedParts(now, 'UTC')), [now]);

  const conversion = useMemo(
    () => (input.trim() ? convertUnixTimestamp(input, unit, now ?? Date.now()) : null),
    [input, unit, now],
  );
  const dateResult = useMemo(() => {
    if (!dateInput) return null;
    const parsed = parseDateTimeLocal(dateInput);
    return parsed ? dateToTimestamp(parsed) : null;
  }, [dateInput]);

  const failure = conversion && !conversion.ok ? conversion : null;
  const dateInvalid = dateInput.length > 0 && dateResult === null;
  const localParts = conversion?.ok ? getZonedParts(conversion.milliseconds) : null;

  useToolUsed('unix-timestamp-converter', Boolean(conversion?.ok || dateResult?.ok));

  function goToNow() {
    const current = now ?? Date.now();
    setInput(String(Math.floor(current / 1000)));
    setUnit('auto');
  }

  function useCurrentDateTime() {
    setDateInput(toDateTimeLocalValue(new Date(now ?? Date.now())));
  }

  function loadSample() {
    setInput(SAMPLE_TIMESTAMP);
    setUnit('auto');
    setDateInput(SAMPLE_DATE);
  }

  return (
    <div className="tool-panel">
      <section aria-label="Current Unix time" className="rounded-xl border border-brand-100 bg-brand-50/50 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h3 className="text-sm font-semibold text-slate-900">Right now</h3>
          <p className="font-mono text-xs text-slate-500">
            {nowParts ? `${nowParts.weekday}, ${nowParts.date} · ${nowParts.time} UTC` : 'Reading the clock…'}
          </p>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200">
            <div className="min-w-0">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">Seconds</span>
              <span className="block break-all font-mono text-base font-semibold tabular-nums text-slate-900">
                {nowSeconds !== null ? nowSeconds : '—'}
              </span>
            </div>
            <CopyButton text={nowSeconds !== null ? String(nowSeconds) : ''} label="Copy seconds" />
          </div>
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200">
            <div className="min-w-0">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Milliseconds
              </span>
              <span className="block break-all font-mono text-base font-semibold tabular-nums text-slate-900">
                {now !== null ? now : '—'}
              </span>
            </div>
            <CopyButton text={now !== null ? String(now) : ''} label="Copy milliseconds" />
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2 lg:gap-8">
        <section aria-labelledby="ts-to-date-heading" className="min-w-0">
          <h3 id="ts-to-date-heading" className="text-base font-semibold text-slate-900">
            Timestamp to date
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
            Enter epoch seconds or milliseconds to see the matching date in UTC and in your local time zone.
          </p>

          <div className="mt-3">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="ts-input" className="label mb-0">
                Unix timestamp
              </label>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={goToNow}
                  disabled={now === null}
                >
                  Now
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={loadSample}>
                  Load sample
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setInput('')} disabled={!input}>
                  Clear
                </button>
              </div>
            </div>
            <input
              id="ts-input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              spellCheck={false}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="1700000000"
              aria-invalid={failure ? true : undefined}
              aria-describedby="ts-input-hint"
              className="input font-mono tabular-nums"
            />
            <p id="ts-input-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Auto reads absolute values of 100,000,000,000 or more as milliseconds and smaller values as seconds.
              Negative numbers count backwards from 1 January 1970.
            </p>
          </div>

          <div className="mt-3">
            <span className="label" aria-hidden="true">
              Unit
            </span>
            <SegmentedControl
              ariaLabel="Timestamp unit"
              value={unit}
              onChange={setUnit}
              options={[
                { value: 'auto', label: 'Auto' },
                { value: 'seconds', label: 'Seconds' },
                { value: 'milliseconds', label: 'Milliseconds' },
              ]}
            />
          </div>

          {failure ? <ErrorNote>{failure.error}</ErrorNote> : null}

          {conversion?.ok && localParts ? (
            <div className="mt-4 space-y-3">
              <OutputBox
                label="ISO 8601 (UTC)"
                value={conversion.iso}
                placeholder="ISO date will appear here."
                copyLabel="Copy ISO date"
                minHeight="min-h-[52px]"
              />
              <dl className="grid gap-x-4 gap-y-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">UTC date &amp; time</dt>
                  <dd className="mt-0.5 break-words font-medium text-slate-900">{conversion.utc}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">Day of week (UTC)</dt>
                  <dd className="mt-0.5 break-words font-medium text-slate-900">{conversion.weekday}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">Your local time</dt>
                  <dd className="mt-0.5 break-words font-medium text-slate-900">
                    {localParts.weekday}, {localParts.date} · {localParts.time} {localParts.timeZoneName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">Relative to now</dt>
                  <dd className="mt-0.5 break-words font-medium text-slate-900">{conversion.relative}</dd>
                </div>
              </dl>
              <div className="grid gap-2 sm:grid-cols-2">
                <CopyRow label="Epoch seconds" value={String(conversion.seconds)} />
                <CopyRow label="Epoch milliseconds" value={String(conversion.milliseconds)} />
              </div>
              <p className="text-xs leading-relaxed text-slate-500">
                Read as {conversion.resolvedUnit}. The relative time refreshes every second using this device&apos;s
                clock.
              </p>
            </div>
          ) : null}

          {!conversion ? (
            <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-3.5 py-5 text-center text-sm text-slate-500">
              Enter a timestamp, press <span className="font-semibold text-slate-700">Now</span>, or click Load sample.
            </p>
          ) : null}
        </section>

        <section
          aria-labelledby="date-to-ts-heading"
          className="min-w-0 border-t border-slate-100 pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0"
        >
          <h3 id="date-to-ts-heading" className="text-base font-semibold text-slate-900">
            Date &amp; time to timestamp
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
            Pick a local date and time to get its Unix timestamp in seconds and milliseconds.
          </p>

          <Field
            label="Local date & time"
            htmlFor="ts-date"
            hint="The time is read in your device’s time zone; UTC and epoch values are shown below."
            className="mt-3"
          >
            <input
              id="ts-date"
              type="datetime-local"
              step="1"
              value={dateInput}
              onChange={(event) => setDateInput(event.target.value)}
              aria-invalid={dateInvalid ? true : undefined}
              className="input font-mono tabular-nums"
            />
          </Field>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={useCurrentDateTime}
              disabled={now === null}
            >
              Use current time
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setDateInput('')}
              disabled={!dateInput}
            >
              Clear date
            </button>
          </div>

          {dateInvalid ? (
            <ErrorNote>That date and time could not be read. Pick a valid date above, or press Use current time.</ErrorNote>
          ) : null}

          {dateResult?.ok ? (
            <div className="mt-4 space-y-3">
              <OutputBox
                label="Unix timestamp (seconds)"
                value={String(dateResult.seconds)}
                placeholder="Timestamp will appear here."
                copyLabel="Copy seconds"
                minHeight="min-h-[52px]"
              />
              <CopyRow label="Milliseconds" value={String(dateResult.milliseconds)} />
              <dl className="grid gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">ISO 8601 (UTC)</dt>
                  <dd className="mt-0.5 break-all font-mono font-medium text-slate-900">{dateResult.iso}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">UTC date &amp; time</dt>
                  <dd className="mt-0.5 break-words font-medium text-slate-900">
                    {dateResult.weekday}, {dateResult.utc}
                  </dd>
                </div>
              </dl>
            </div>
          ) : null}

          {!dateInput ? (
            <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-3.5 py-5 text-center text-sm text-slate-500">
              Choose a date and time to see its Unix timestamp.
            </p>
          ) : null}
        </section>
      </div>

      <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">
        Both directions run entirely in your browser using your device&apos;s clock and time zone. Nothing you type is
        transmitted or stored.
      </p>
    </div>
  );
}
