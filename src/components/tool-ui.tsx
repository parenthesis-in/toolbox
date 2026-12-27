'use client';

/**
 * Shared tool UI primitives. Every tool UI in src/content/tools/*.tsx is built
 * from these pieces plus Tailwind utilities, so the whole platform stays
 * visually consistent and accessible (labels, aria-live, focus states).
 */

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type ReactNode,
} from 'react';
import { cn, copyToClipboard, downloadBlob, formatBytes, sizeBucket } from '@/lib/utils';
import { trackEvent, trackToolUsed } from '@/lib/analytics';
import { takeSharedFile } from '@/lib/shared-inbox';

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */

export function CopyButton({
  text,
  label = 'Copy',
  className,
  disabled,
}: {
  text: string;
  label?: string;
  className?: string;
  disabled?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function handleCopy() {
    const ok = await copyToClipboard(text);
    if (!ok) return;
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={disabled || !text}
      className={cn('btn btn-secondary btn-sm', className)}
      aria-label={copied ? 'Copied to clipboard' : label}
    >
      {copied ? (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 6 9 17l-5-5" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="9" y="9" width="12" height="12" rx="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
      )}
      <span aria-live="polite">{copied ? 'Copied' : label}</span>
    </button>
  );
}

export function DownloadButton({
  data,
  filename,
  mime = 'text/plain;charset=utf-8',
  label = 'Download',
  className,
  disabled,
}: {
  data: string | Blob;
  filename: string;
  mime?: string;
  label?: string;
  className?: string;
  disabled?: boolean;
}) {
  function handleDownload() {
    const blob = typeof data === 'string' ? new Blob([data], { type: mime }) : data;
    downloadBlob(blob, filename);
  }
  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={disabled || (typeof data === 'string' && data.length === 0)}
      className={cn('btn btn-secondary btn-sm', className)}
    >
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3v12" />
        <path d="m7 11 5 5 5-5" />
        <path d="M5 21h14" />
      </svg>
      {label}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Form primitives                                                     */
/* ------------------------------------------------------------------ */

export function Field({
  label,
  htmlFor,
  hint,
  optional,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: ReactNode;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="label">
        {label}
        {optional ? <span className="ml-1.5 font-normal text-slate-500">(optional)</span> : null}
      </label>
      {children}
      {hint ? (
        <p id={htmlFor ? `${htmlFor}-hint` : undefined} className="mt-1.5 text-xs leading-relaxed text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function ErrorNote({ children, className }: { children?: ReactNode; className?: string }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className={cn('mt-2 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700', className)}
    >
      <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v4M12 16h.01" />
      </svg>
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={ariaLabel} className={cn('seg', className)}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={cn('seg-btn', active && 'seg-btn-active')}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function CheckboxField({
  label,
  checked,
  onChange,
  hint,
  className,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: string;
  className?: string;
}) {
  return (
    <label className={cn('flex cursor-pointer items-start gap-2.5 text-sm text-slate-700', className)}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-brand-600 accent-brand-600 focus:ring-brand-500"
      />
      <span>
        <span className="font-medium text-slate-800">{label}</span>
        {hint ? <span className="block text-xs leading-relaxed text-slate-500">{hint}</span> : null}
      </span>
    </label>
  );
}

export function RangeField({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  display,
  className,
}: {
  id?: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  /** Text shown on the right of the label, e.g. "75%". Defaults to the numeric value. */
  display?: ReactNode;
  className?: string;
}) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <label htmlFor={inputId} className="label mb-0">
          {label}
        </label>
        <span className="text-sm font-semibold tabular-nums text-slate-800">{display ?? value}</span>
      </div>
      <input
        id={inputId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer accent-brand-600"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Output primitives                                                   */
/* ------------------------------------------------------------------ */

export function OutputBox({
  label = 'Result',
  value,
  placeholder = 'Your result will appear here.',
  minHeight = 'min-h-[120px]',
  filename,
  downloadMime,
  copyLabel = 'Copy',
  className,
  live = true,
}: {
  label?: string;
  value: string;
  placeholder?: string;
  minHeight?: string;
  /** When provided, a Download button is shown that saves the value under this name. */
  filename?: string;
  downloadMime?: string;
  copyLabel?: string;
  className?: string;
  live?: boolean;
}) {
  return (
    <div className={className}>
      <div className="mb-1.5 flex min-h-[30px] flex-wrap items-center justify-between gap-2">
        <span className="label mb-0">{label}</span>
        {value ? (
          <div className="flex flex-wrap items-center gap-2">
            {filename ? <DownloadButton data={value} filename={filename} mime={downloadMime} /> : null}
            <CopyButton text={value} label={copyLabel} />
          </div>
        ) : null}
      </div>
      <pre
        tabIndex={0}
        aria-label={label}
        aria-live={live ? 'polite' : 'off'}
        className={cn('result-box', minHeight)}
      >
        {value || <span className="font-sans italic text-slate-500">{placeholder}</span>}
      </pre>
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  className?: string;
}) {
  return (
    <div data-stat={label} className={cn('rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3', className)}>
      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</div>
      <div className="mt-1 break-words text-xl font-bold tabular-nums leading-tight text-slate-900 sm:text-2xl">{value}</div>
      {hint ? <div className="mt-1 text-xs leading-relaxed text-slate-500">{hint}</div> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* File input                                                          */
/* ------------------------------------------------------------------ */

export function FileDrop({
  accept,
  onFile,
  onClear,
  file,
  maxSizeMB = 25,
  hint,
  className,
  compact = false,
}: {
  accept: string;
  onFile: (file: File) => void;
  onClear?: () => void;
  file?: File | null;
  maxSizeMB?: number;
  hint?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function acceptFile(candidate: File | undefined | null) {
    if (!candidate) return;
    if (maxSizeMB > 0 && candidate.size > maxSizeMB * 1024 * 1024) {
      setError(
        `That file is ${formatBytes(candidate.size)} — over the ${maxSizeMB} MB limit for this tool. Try a smaller file.`,
      );
      trackEvent('error_occurred', { reason: 'file_too_large', bucket: sizeBucket(candidate.size) });
      return;
    }
    if (candidate.size === 0) {
      setError('That file is empty. Choose a different file.');
      return;
    }
    setError(null);
    trackEvent('file_size_bucket', { bucket: sizeBucket(candidate.size) });
    onFile(candidate);
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    acceptFile(e.target.files?.[0]);
  }

  function handleDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragging(false);
    acceptFile(e.dataTransfer.files?.[0]);
  }

  function handleClear() {
    setError(null);
    if (inputRef.current) inputRef.current.value = '';
    onClear?.();
  }

  // Phase 4 (PWA share target / file handlers): when a shared file is handed off to this
  // tool (/tools/...?shared=<id>), pick it up once on mount if it matches this drop zone.
  useEffect(() => {
    let cancelled = false;
    const preferred = new URLSearchParams(window.location.search).get('shared');
    takeSharedFile(accept, preferred)
      .then((shared) => {
        if (cancelled || !shared) return;
        if (preferred) {
          const next = new URL(window.location.href);
          next.searchParams.delete('shared');
          window.history.replaceState(null, '', `${next.pathname}${next.search}${next.hash}`);
        }
        acceptFile(shared);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // Mount-only: the pending share (if any) is consumed exactly once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={className}>
      {file ? (
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <path d="M14 2v6h6" />
            </svg>
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-900" title={file.name}>
              {file.name}
            </p>
            <p className="text-xs text-slate-500">
              {formatBytes(file.size)} · {file.type || 'unknown type'}
            </p>
          </div>
          {onClear ? (
            <button type="button" onClick={handleClear} className="btn btn-secondary btn-sm">
              Change
            </button>
          ) : null}
        </div>
      ) : (
        <label
          htmlFor={inputId}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed text-center transition focus-within:ring-2 focus-within:ring-brand-500 focus-within:ring-offset-2',
            compact ? 'gap-1 px-4 py-5' : 'gap-2 px-4 py-8',
            dragging ? 'border-brand-500 bg-brand-50' : 'border-slate-300 bg-slate-50 hover:border-brand-400 hover:bg-brand-50/40',
          )}
        >
          <svg viewBox="0 0 24 24" className="h-7 w-7 text-slate-500" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 16V4" />
            <path d="m7 9 5-5 5 5" />
            <path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
          </svg>
          <span className="text-sm font-semibold text-slate-800">
            <span className="text-brand-700">Choose a file</span> or drag and drop
          </span>
          <span className="text-xs text-slate-500">{hint ?? `Processed on your device — never uploaded. Up to ${maxSizeMB} MB.`}</span>
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={accept}
            onChange={handleChange}
            className="sr-only"
          />
        </label>
      )}
      <ErrorNote>{error}</ErrorNote>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Hooks                                                               */
/* ------------------------------------------------------------------ */

/**
 * Fire the `tool_used` analytics event (debounced, no file data) whenever
 * `active` is true. Call with `active = hasValidResult`.
 *
 *   useToolUsed('word-counter', text.trim().length > 0);
 */
export function useToolUsed(slug: string, active: boolean): void {
  useEffect(() => {
    if (active) trackToolUsed(slug);
  }, [slug, active]);
}

/**
 * Debounced mirror of a rapidly changing value (for polite screen-reader status
 * messages, so live-updating stats do not announce on every keystroke).
 */
export function useDebouncedValue<T>(value: T, delay = 600): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/** Reset a value to its initial state when a "Reset" / "Clear" button is clicked. */
export function useReset<T>(initial: T): [T, (next: T) => void, () => void] {
  const [value, setValue] = useState<T>(initial);
  return [value, setValue, () => setValue(initial)];
}
