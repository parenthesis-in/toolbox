'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  DownloadButton,
  ErrorNote,
  RangeField,
  SegmentedControl,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { formatNumber } from '@/lib/utils';
import {
  QR_DEFAULT_BACKGROUND,
  QR_DEFAULT_FOREGROUND,
  QR_DEFAULT_TEXT,
  QR_LEVEL_OPTIONS,
  QR_RECOVERY_PERCENT,
  normalizeQrColor,
  qrDownloadFilename,
  qrReadabilityWarning,
  validateQrInput,
  type QrErrorCorrectionLevel,
} from '@/tools/generators/qr-code-generator';

/** Decode the base64 payload of a PNG data URL into a Blob for a real file download. */
function dataUrlToBlob(dataUrl: string): Blob {
  const comma = dataUrl.indexOf(',');
  const header = dataUrl.slice(0, comma);
  const body = dataUrl.slice(comma + 1);
  const mime = /^data:([^;]+)/.exec(header)?.[1] ?? 'image/png';
  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export default function QrCodeGeneratorTool() {
  const [text, setText] = useState(QR_DEFAULT_TEXT);
  const debouncedText = useDebouncedValue(text, 300);
  const [size, setSize] = useState(320);
  const [level, setLevel] = useState<QrErrorCorrectionLevel>('M');
  const [fg, setFg] = useState(QR_DEFAULT_FOREGROUND);
  const [bg, setBg] = useState(QR_DEFAULT_BACKGROUND);
  const [margin, setMargin] = useState(4);

  const [dataUrl, setDataUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const liveValidation = useMemo(() => validateQrInput(text, level), [text, level]);
  const warning = useMemo(() => qrReadabilityWarning(fg, bg), [fg, bg]);

  useEffect(() => {
    let cancelled = false;
    const check = validateQrInput(debouncedText, level);

    if (!check.ok) {
      setDataUrl('');
      setError(check.error);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    void (async () => {
      try {
        // Loaded on demand so the qrcode encoder stays out of the initial page bundle.
        const QRCode = (await import('qrcode')).default;
        const url = await QRCode.toDataURL(debouncedText, {
          width: size,
          margin,
          errorCorrectionLevel: level,
          color: {
            dark: normalizeQrColor(fg, QR_DEFAULT_FOREGROUND),
            light: normalizeQrColor(bg, QR_DEFAULT_BACKGROUND),
          },
        });
        if (cancelled) return;
        setDataUrl(url);
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        setDataUrl('');
        setLoading(false);
        const tooLong = err instanceof Error && /too long|too big|overflow/i.test(err.message);
        setError(
          tooLong
            ? 'This text is too long for a QR code at the selected error correction level. Shorten it or choose a lower level.'
            : 'The QR code could not be generated from this input. Check the text and try again.',
        );
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [debouncedText, size, level, fg, bg, margin]);

  const pngBlob = useMemo(() => (dataUrl ? dataUrlToBlob(dataUrl) : null), [dataUrl]);
  const ready = Boolean(dataUrl) && !loading && !error;
  useToolUsed('qr-code-generator', ready);

  const filename = qrDownloadFilename(debouncedText);
  const trimmedText = debouncedText.trim();
  const overCapacity = liveValidation.bytes > liveValidation.capacity;

  function swapColours() {
    setFg(bg);
    setBg(fg);
  }

  return (
    <div className="tool-panel">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* ------------------------------------------------------------ */}
        {/* Content and options                                          */}
        {/* ------------------------------------------------------------ */}
        <div className="min-w-0 space-y-5">
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="qr-text" className="label mb-0">
                Text or URL
              </label>
              <div className="flex gap-1.5">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setText(QR_DEFAULT_TEXT)}>
                  Load sample
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setText('')} disabled={!text}>
                  Clear
                </button>
              </div>
            </div>
            <textarea
              id="qr-text"
              value={text}
              onChange={(event) => setText(event.target.value)}
              spellCheck={false}
              placeholder="https://example.com, a short message or a Wi-Fi login string…"
              aria-invalid={!liveValidation.ok ? true : undefined}
              aria-describedby="qr-bytes"
              className="textarea min-h-[112px] font-sans text-base"
            />
            <div
              id="qr-bytes"
              className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-slate-500"
            >
              <span className="tabular-nums">
                <span className={overCapacity ? 'font-semibold text-red-600' : 'font-semibold text-slate-700'}>
                  {formatNumber(liveValidation.bytes)}
                </span>{' '}
                {liveValidation.bytes === 1 ? 'byte' : 'bytes'} used of {formatNumber(liveValidation.capacity)} allowed at
                level {level}
              </span>
              <span className="tabular-nums">
                {formatNumber(liveValidation.remaining)} {liveValidation.remaining === 1 ? 'byte' : 'bytes'} left
              </span>
            </div>
            <div
              className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
              role="presentation"
              aria-hidden="true"
            >
              <div
                className={overCapacity ? 'h-full rounded-full bg-red-500' : 'h-full rounded-full bg-brand-500'}
                style={{ width: `${Math.min(100, Math.round((liveValidation.bytes / liveValidation.capacity) * 100))}%` }}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="label" id="qr-level-label">
                Error correction
              </span>
              <SegmentedControl
                ariaLabel="Error correction level"
                options={QR_LEVEL_OPTIONS}
                value={level}
                onChange={setLevel}
              />
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Recovers about {QR_RECOVERY_PERCENT[level]} of damaged modules. Higher levels survive more wear but
                hold fewer bytes.
              </p>
            </div>
            <RangeField
              label="PNG size"
              value={size}
              min={128}
              max={1024}
              step={32}
              onChange={setSize}
              display={`${size} px`}
            />
          </div>

          <RangeField
            label="Quiet-zone margin"
            value={margin}
            min={0}
            max={8}
            onChange={setMargin}
            display={`${margin} ${margin === 1 ? 'module' : 'modules'}`}
          />

          <div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="qr-fg" className="label">
                  Foreground
                </label>
                <div className="flex items-center gap-2.5">
                  <input
                    id="qr-fg"
                    type="color"
                    value={fg}
                    onChange={(event) => setFg(event.target.value)}
                    className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
                  />
                  <span className="font-mono text-sm font-medium uppercase text-slate-700">{fg}</span>
                </div>
              </div>
              <div>
                <label htmlFor="qr-bg" className="label">
                  Background
                </label>
                <div className="flex items-center gap-2.5">
                  <input
                    id="qr-bg"
                    type="color"
                    value={bg}
                    onChange={(event) => setBg(event.target.value)}
                    className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
                  />
                  <span className="font-mono text-sm font-medium uppercase text-slate-700">{bg}</span>
                </div>
              </div>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button type="button" className="btn btn-secondary btn-sm" onClick={swapColours}>
                Swap colours
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setFg(QR_DEFAULT_FOREGROUND);
                  setBg(QR_DEFAULT_BACKGROUND);
                }}
                disabled={fg === QR_DEFAULT_FOREGROUND && bg === QR_DEFAULT_BACKGROUND}
              >
                Reset colours
              </button>
            </div>
            {warning ? (
              <p
                role="status"
                className="mt-2.5 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-relaxed text-amber-800"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="mt-0.5 h-4 w-4 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
                  <path d="M12 9v4M12 17h.01" />
                </svg>
                <span className="min-w-0">{warning}</span>
              </p>
            ) : null}
          </div>
        </div>

        {/* ------------------------------------------------------------ */}
        {/* Preview                                                      */}
        {/* ------------------------------------------------------------ */}
        <div className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="label mb-0">Preview</span>
            <DownloadButton
              data={pngBlob ?? ''}
              filename={filename}
              mime="image/png"
              label="Download PNG"
              disabled={!pngBlob || loading}
            />
          </div>

          <div className="mt-3 flex flex-1 items-center justify-center">
            {loading ? (
              <div
                role="status"
                className="flex aspect-square w-full max-w-[300px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-300 bg-white text-sm text-slate-500"
              >
                <span
                  className="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-brand-600"
                  aria-hidden="true"
                />
                Generating QR code…
              </div>
            ) : ready ? (
              <img
                src={dataUrl}
                alt={`QR code for ${trimmedText.slice(0, 80)}`}
                width={size}
                height={size}
                className="h-auto max-h-[340px] w-auto max-w-full rounded-xl border border-slate-200 bg-white shadow-sm"
              />
            ) : (
              <div className="flex aspect-square w-full max-w-[300px] items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center text-sm leading-relaxed text-slate-500">
                {error ? 'Fix the issue below and the QR code will appear here.' : 'Your QR code will appear here.'}
              </div>
            )}
          </div>

          <ErrorNote className="mt-3">{error}</ErrorNote>

          <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-200 pt-3 text-xs">
            <div>
              <dt className="text-slate-500">Output</dt>
              <dd className="mt-0.5 font-semibold tabular-nums text-slate-800">
                {size} × {size} px
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Level</dt>
              <dd className="mt-0.5 font-semibold tabular-nums text-slate-800">
                {level} · {QR_RECOVERY_PERCENT[level]} recovery
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">File name</dt>
              <dd className="mt-0.5 truncate font-semibold text-slate-800" title={filename}>
                {filename}
              </dd>
            </div>
          </dl>

          <p className="sr-only" role="status" aria-live="polite">
            {loading ? 'Generating QR code' : ready ? `QR code ready for ${trimmedText.slice(0, 60)}` : ''}
          </p>
        </div>
      </div>

      <p className="mt-4 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">
        The encoder runs in this tab and the image is built from your text locally. After your first online use, the
        QR library is stored in the browser cache, so later codes can be generated without a connection.
      </p>
    </div>
  );
}
