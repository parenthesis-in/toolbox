'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CheckboxField,
  DownloadButton,
  ErrorNote,
  Field,
  RangeField,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { normalizeHex } from '@/lib/color';
import { downloadBlob } from '@/lib/utils';
import {
  BARCODE_FORMATS,
  DEFAULT_BARCODE_FORMAT,
  barcodeFileName,
  getBarcodeFormat,
  isBarcodeFormat,
  validateBarcodeValue,
  type BarcodeFormat,
} from '@/tools/generators/barcode-generator';

const SVG_NS = 'http://www.w3.org/2000/svg';

interface RenderedBarcode {
  /** Serialised SVG markup produced by JsBarcode. */
  markup: string;
  /** Format + encoded value + styling options this render belongs to. */
  signature: string;
  /** Normalised value that was actually encoded. */
  text: string;
  format: BarcodeFormat;
}

/** Draw an SVG string onto a canvas at `scale`× and resolve with a PNG Blob. */
function rasteriseSvg(svgMarkup: string, scale: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      try {
        const viewBox = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svgMarkup);
        const width = image.naturalWidth || image.width || (viewBox ? Number(viewBox[1]) : 0);
        const height = image.naturalHeight || image.height || (viewBox ? Number(viewBox[2]) : 0);
        if (!width || !height) {
          reject(new Error('The SVG has no intrinsic size.'));
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas is not available.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('PNG encoding failed.'));
        }, 'image/png');
      } catch (err) {
        reject(err instanceof Error ? err : new Error('PNG encoding failed.'));
      }
    };
    image.onerror = () => reject(new Error('The SVG could not be loaded as an image.'));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
  });
}

export default function BarcodeGeneratorTool() {
  const [format, setFormat] = useState<BarcodeFormat>(DEFAULT_BARCODE_FORMAT);
  const [value, setValue] = useState(() => getBarcodeFormat(DEFAULT_BARCODE_FORMAT).example);
  const [barWidth, setBarWidth] = useState(2);
  const [barHeight, setBarHeight] = useState(80);
  const [displayValue, setDisplayValue] = useState(true);
  const [lineColor, setLineColor] = useState('#000000');
  const [background, setBackground] = useState('#FFFFFF');

  const [rendered, setRendered] = useState<RenderedBarcode | null>(null);
  const [generating, setGenerating] = useState(true);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [pngBusy, setPngBusy] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const meta = getBarcodeFormat(format);
  const liveValidation = useMemo(() => validateBarcodeValue(format, value), [format, value]);

  const currentSignature = `${format}|${liveValidation.ok ? liveValidation.normalized : value}|${barWidth}|${barHeight}|${
    displayValue ? 1 : 0
  }|${lineColor}|${background}`;
  const upToDate = rendered !== null && rendered.signature === currentSignature;
  const pending = liveValidation.ok && (!upToDate || generating);
  const ready = liveValidation.ok && upToDate && !renderError && !generating;
  const showImage = rendered !== null && liveValidation.ok;
  const error = liveValidation.ok ? renderError : liveValidation.error;

  // True when the user supplied a payload without its check digit and the validator completed it.
  const digitsOnly = value.replace(/[\s-]+/g, '');
  const checkDigitAdded =
    liveValidation.ok &&
    meta.payloadLength !== undefined &&
    digitsOnly.length === meta.payloadLength &&
    /^\d+$/.test(digitsOnly);

  useToolUsed('barcode-generator', ready);
  const liveMessage = useDebouncedValue(
    ready && rendered ? `Barcode ready: ${getBarcodeFormat(rendered.format).label} for ${rendered.text}` : '',
    600,
  );

  useEffect(() => {
    let cancelled = false;
    const check = validateBarcodeValue(format, value);

    if (!check.ok) {
      setGenerating(false);
      setRenderError(null);
      return () => {
        cancelled = true;
      };
    }

    const line = normalizeHex(lineColor) ?? '#000000';
    const fill = normalizeHex(background) ?? '#FFFFFF';
    const label = getBarcodeFormat(format).label;
    const signature = `${format}|${check.normalized}|${barWidth}|${barHeight}|${displayValue ? 1 : 0}|${lineColor}|${background}`;

    setGenerating(true);
    setRenderError(null);

    void (async () => {
      try {
        // Loaded on demand so the barcode encoder stays out of the initial page bundle.
        const JsBarcode = (await import('jsbarcode')).default;
        if (cancelled) return;

        const svgEl = document.createElementNS(SVG_NS, 'svg');
        let isValid = false;
        JsBarcode(svgEl, check.normalized, {
          format,
          width: barWidth,
          height: barHeight,
          displayValue,
          fontSize: 18,
          margin: 12,
          lineColor: line,
          background: fill,
          valid: (valid: boolean) => {
            isValid = valid;
          },
        });
        if (cancelled) return;

        if (!isValid) {
          setRendered(null);
          setGenerating(false);
          setRenderError(`${label} could not encode "${check.normalized}". Check the value and try again.`);
          return;
        }

        const markup = new XMLSerializer().serializeToString(svgEl);
        setRendered({ markup, signature, text: check.normalized, format });
        setGenerating(false);
      } catch {
        if (cancelled) return;
        setRendered(null);
        setGenerating(false);
        setRenderError(
          'The barcode encoder could not be loaded or the value could not be drawn. If this is your first visit, check your connection and then try again.',
        );
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [value, format, barWidth, barHeight, displayValue, lineColor, background]);

  function handleFormatChange(next: BarcodeFormat) {
    if (next === format) return;
    const previous = getBarcodeFormat(format);
    const nextMeta = getBarcodeFormat(next);
    setFormat(next);
    // Swap the sample value when the field still holds the previous format's example.
    if (value.trim() === '' || value === previous.example) {
      setValue(nextMeta.example);
    }
    setDownloadError(null);
  }

  function handleValueChange(raw: string) {
    setValue(format === 'CODE39' ? raw.toUpperCase() : raw);
    setDownloadError(null);
  }

  async function handleDownloadPng() {
    if (!rendered || !ready || pngBusy) return;
    setPngBusy(true);
    setDownloadError(null);
    try {
      const blob = await rasteriseSvg(rendered.markup, 2);
      downloadBlob(blob, barcodeFileName(rendered.text, rendered.format, 'png'));
    } catch {
      setDownloadError('The PNG could not be created in this browser. Download the SVG instead or try another browser.');
    } finally {
      setPngBusy(false);
    }
  }

  const svgDataUrl = rendered
    ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(rendered.markup)}`
    : '';
  const normalizedForDisplay = liveValidation.ok ? liveValidation.normalized : null;

  return (
    <div className="tool-panel">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* ------------------------------------------------------------ */}
        {/* Input and options                                            */}
        {/* ------------------------------------------------------------ */}
        <div className="min-w-0 space-y-5">
          <Field label="Barcode format" htmlFor="bc-format">
            <select
              id="bc-format"
              value={format}
              onChange={(event) => {
                const next = event.target.value;
                if (isBarcodeFormat(next)) handleFormatChange(next);
              }}
              className="select"
            >
              {BARCODE_FORMATS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>

          <div>
            <Field label="Value to encode" htmlFor="bc-value" hint={meta.hint}>
              <div className="flex gap-2">
                <input
                  id="bc-value"
                  type="text"
                  value={value}
                  onChange={(event) => handleValueChange(event.target.value)}
                  placeholder={meta.placeholder}
                  inputMode={meta.inputMode}
                  autoComplete="off"
                  autoCapitalize={format === 'CODE39' ? 'characters' : 'off'}
                  spellCheck={false}
                  aria-invalid={!liveValidation.ok ? true : undefined}
                  aria-describedby="bc-value-hint"
                  className="input min-w-0 flex-1 font-mono"
                />
                <button
                  type="button"
                  className="btn btn-secondary shrink-0"
                  onClick={() => setValue(meta.example)}
                  title="Fill in the sample value for this format"
                >
                  Example
                </button>
              </div>
            </Field>
            {liveValidation.ok &&
            (checkDigitAdded || normalizedForDisplay !== value.trim()) ? (
              <p className="mt-1.5 break-words text-xs leading-relaxed text-slate-500">
                {checkDigitAdded ? (
                  <>
                    Check digit{' '}
                    <span className="font-semibold text-slate-700">{liveValidation.normalized.slice(-1)}</span> added:{' '}
                  </>
                ) : (
                  <>Encoded as: </>
                )}
                <span className="break-all font-mono font-semibold text-slate-700">
                  {liveValidation.normalized}
                </span>
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <RangeField
              id="bc-width"
              label="Bar width"
              value={barWidth}
              min={1}
              max={4}
              onChange={setBarWidth}
              display={`${barWidth} px`}
            />
            <RangeField
              id="bc-height"
              label="Bar height"
              value={barHeight}
              min={40}
              max={160}
              step={5}
              onChange={setBarHeight}
              display={`${barHeight} px`}
            />
          </div>

          <CheckboxField
            label="Show value text"
            checked={displayValue}
            onChange={setDisplayValue}
            hint="Prints the encoded value in monospace beneath the bars."
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="bc-line" className="label">
                Bar colour
              </label>
              <div className="flex items-center gap-2.5">
                <input
                  id="bc-line"
                  type="color"
                  value={lineColor.toLowerCase()}
                  onChange={(event) => setLineColor(event.target.value.toUpperCase())}
                  className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
                />
                <span className="font-mono text-sm font-medium uppercase text-slate-700">{lineColor}</span>
              </div>
            </div>
            <div>
              <label htmlFor="bc-bg" className="label">
                Background
              </label>
              <div className="flex items-center gap-2.5">
                <input
                  id="bc-bg"
                  type="color"
                  value={background.toLowerCase()}
                  onChange={(event) => setBackground(event.target.value.toUpperCase())}
                  className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
                />
                <span className="font-mono text-sm font-medium uppercase text-slate-700">{background}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------ */}
        {/* Preview and downloads                                        */}
        {/* ------------------------------------------------------------ */}
        <div className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="label mb-0">Preview</span>
            <div className="flex flex-wrap items-center gap-2">
              <DownloadButton
                data={
                  rendered && ready
                    ? new Blob([rendered.markup], { type: 'image/svg+xml;charset=utf-8' })
                    : ''
                }
                filename={
                  rendered ? barcodeFileName(rendered.text, rendered.format, 'svg') : 'barcode.svg'
                }
                mime="image/svg+xml;charset=utf-8"
                label="Download SVG"
                disabled={!ready}
              />
              <button
                type="button"
                onClick={() => void handleDownloadPng()}
                disabled={!ready || pngBusy}
                aria-busy={pngBusy}
                className="btn btn-secondary btn-sm"
              >
                {pngBusy ? (
                  <span
                    className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-300 border-t-brand-600"
                    aria-hidden="true"
                  />
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    className="h-3.5 w-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 3v12" />
                    <path d="m7 11 5 5 5-5" />
                    <path d="M5 21h14" />
                  </svg>
                )}
                {pngBusy ? 'Creating PNG…' : 'Download PNG'}
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-1 items-center justify-center overflow-hidden">
            {showImage && rendered ? (
              <img
                src={svgDataUrl}
                alt={`Barcode (${getBarcodeFormat(rendered.format).label}) for ${rendered.text}`}
                className={`h-auto max-w-full rounded-lg border border-slate-200 bg-white shadow-sm transition-opacity ${
                  pending ? 'opacity-60' : 'opacity-100'
                }`}
              />
            ) : pending ? (
              <div
                role="status"
                className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-sm text-slate-500"
              >
                <span
                  className="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-brand-600"
                  aria-hidden="true"
                />
                Generating barcode…
              </div>
            ) : (
              <div className="flex min-h-[180px] w-full items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center text-sm leading-relaxed text-slate-500">
                {error
                  ? 'Fix the issue shown below and the barcode will appear here.'
                  : 'Your barcode preview will appear here.'}
              </div>
            )}
          </div>

          <ErrorNote className="mt-3">{error}</ErrorNote>
          <ErrorNote className="mt-2">{downloadError}</ErrorNote>

          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-slate-200 pt-3 text-xs">
            <div>
              <dt className="text-slate-500">Format</dt>
              <dd className="mt-0.5 font-semibold text-slate-800">{meta.label}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Encoded value</dt>
              <dd className="mt-0.5 break-all font-mono font-semibold text-slate-800">
                {normalizedForDisplay ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Bar size</dt>
              <dd className="mt-0.5 font-semibold tabular-nums text-slate-800">
                {barWidth} px × {barHeight} px
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Downloads</dt>
              <dd className="mt-0.5 font-semibold text-slate-800">SVG · PNG at 2×</dd>
            </div>
          </dl>

          <p className="sr-only" role="status" aria-live="polite">
            {liveMessage}
          </p>
        </div>
      </div>

      <p className="mt-4 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">
        Barcodes are drawn in this tab with the JsBarcode library, which loads on first use and is then kept in the
        browser cache for offline visits. The values you type are never transmitted.
      </p>
    </div>
  );
}
