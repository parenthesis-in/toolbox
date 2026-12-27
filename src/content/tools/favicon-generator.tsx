'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckboxField,
  DownloadButton,
  ErrorNote,
  Field,
  FileDrop,
  OutputBox,
  RangeField,
  SegmentedControl,
  StatCard,
  useToolUsed,
} from '@/components/tool-ui';
import { downloadBlob, formatBytes } from '@/lib/utils';
import {
  DEFAULT_THEME_COLOR,
  FAVICON_ZIP_NAME,
  buildFaviconHtml,
  buildWebManifest,
  containRect,
  createZip,
  faviconFileList,
  type FaviconSize,
} from '@/tools/image/favicon-generator';

type SourceMode = 'monogram' | 'image';

interface DecodedSource {
  img: HTMLImageElement;
  width: number;
  height: number;
}

interface GeneratedIcon extends FaviconSize {
  blob: Blob;
  bytes: number;
}

const MODE_OPTIONS: Array<{ value: SourceMode; label: string }> = [
  { value: 'monogram', label: 'Text or emoji' },
  { value: 'image', label: 'Upload image' },
];

const MAX_FAVICON_FILE_MB = 10;
const FAVICON_ACCEPT = 'image/png,image/jpeg,image/webp,image/svg+xml';
const SUPPORTED_SOURCE_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/svg+xml']);

function isSupportedSource(file: File): boolean {
  const type = file.type.toLowerCase();
  if (SUPPORTED_SOURCE_TYPES.has(type)) return true;
  if (type && type !== 'application/octet-stream') return false;
  return /\.(png|jpe?g|webp|svg)$/i.test(file.name);
}

function fontFor(size: number): string {
  return `700 ${size}px ui-rounded, "SF Pro Rounded", "Segoe UI", system-ui, -apple-system, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
}

/** Rounded-rectangle path using arcTo so it also works in browsers without ctx.roundRect. */
function traceRoundedRect(ctx: CanvasRenderingContext2D, size: number, radius: number): void {
  const r = Math.min(Math.max(0, radius), size / 2);
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(size - r, 0);
  ctx.arcTo(size, 0, size, r, r);
  ctx.lineTo(size, size - r);
  ctx.arcTo(size, size, size - r, size, r);
  ctx.lineTo(r, size);
  ctx.arcTo(0, size, 0, size - r, r);
  ctx.lineTo(0, r);
  ctx.arcTo(0, 0, r, 0, r);
  ctx.closePath();
}

interface MonogramOptions {
  text: string;
  background: string;
  foreground: string;
  rounded: boolean;
  padding: number;
}

function drawMonogramIcon(ctx: CanvasRenderingContext2D, size: number, options: MonogramOptions): void {
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = options.background;
  if (options.rounded) {
    traceRoundedRect(ctx, size, size * 0.22);
    ctx.fill();
  } else {
    ctx.fillRect(0, 0, size, size);
  }

  const content = options.text.trim();
  if (!content) return;

  const pad = Math.min(30, Math.max(0, options.padding)) / 100;
  const inner = size * (1 - 2 * pad);
  const maxBox = Math.max(1, inner * 0.82);

  // Measure once at the largest plausible size, then shrink so the glyph run fits the padded box.
  let fontSize = Math.max(8, Math.floor(maxBox));
  ctx.font = fontFor(fontSize);
  ctx.textAlign = 'center';
  const measured = ctx.measureText(content);
  const measuredWidth = Math.max(measured.width, 1);
  const ascent = measured.actualBoundingBoxAscent;
  const descent = measured.actualBoundingBoxDescent;
  const measuredHeight =
    Number.isFinite(ascent) && Number.isFinite(descent) && ascent + descent > 0 ? ascent + descent : fontSize * 0.8;
  const scale = Math.min(1, maxBox / measuredWidth, (maxBox * 0.96) / measuredHeight);
  if (scale < 1) {
    fontSize = Math.max(6, Math.floor(fontSize * scale));
    ctx.font = fontFor(fontSize);
  }

  const finalMetrics = ctx.measureText(content);
  const finalAscent = finalMetrics.actualBoundingBoxAscent;
  const finalDescent = finalMetrics.actualBoundingBoxDescent;
  ctx.fillStyle = options.foreground;
  if (Number.isFinite(finalAscent) && Number.isFinite(finalDescent) && finalAscent + finalDescent > 0) {
    // Centre the glyph's real ink box rather than the font's line box.
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(content, size / 2, size / 2 + (finalAscent - finalDescent) / 2);
  } else {
    ctx.textBaseline = 'middle';
    ctx.fillText(content, size / 2, size / 2);
  }
}

function drawImageIcon(ctx: CanvasRenderingContext2D, size: number, source: DecodedSource, padding: number): void {
  ctx.clearRect(0, 0, size, size);
  const rect = containRect(source.width, source.height, size, padding);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source.img, rect.x, rect.y, rect.width, rect.height);
}

export default function FaviconGeneratorTool() {
  const [mode, setMode] = useState<SourceMode>('monogram');
  const [text, setText] = useState('T');
  const [bgColor, setBgColor] = useState('#4F46E5');
  const [fgColor, setFgColor] = useState('#FFFFFF');
  const [rounded, setRounded] = useState(true);
  const [padding, setPadding] = useState(10);
  const [siteName, setSiteName] = useState('');

  const [file, setFile] = useState<File | null>(null);
  const [source, setSource] = useState<DecodedSource | null>(null);
  const [decoding, setDecoding] = useState(false);

  const [hasInteracted, setHasInteracted] = useState(false);
  const [results, setResults] = useState<GeneratedIcon[] | null>(null);
  const [archive, setArchive] = useState<Uint8Array | null>(null);
  const [previews, setPreviews] = useState<Array<{ name: string; url: string }>>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const runIdRef = useRef(0);

  // Invalidate in-flight icon generation when the tool unmounts.
  useEffect(
    () => () => {
      runIdRef.current += 1;
    },
    [],
  );

  // Decode the uploaded logo (PNG, JPEG, WebP or SVG) once when it is chosen.
  useEffect(() => {
    if (mode !== 'image' || !file) {
      setSource(null);
      setDecoding(false);
      return;
    }
    let cancelled = false;
    setSource(null);
    setDecoding(true);
    setError(null);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      // SVGs without intrinsic width/height can report 0; fall back to a square viewBox.
      const width = img.naturalWidth || img.width || 512;
      const height = img.naturalHeight || img.height || 512;
      setSource({ img, width, height });
      setDecoding(false);
      setHasInteracted(true);
    };
    img.onerror = () => {
      if (cancelled) return;
      setSource(null);
      setDecoding(false);
      setError(
        'This image could not be decoded in your browser. Try a PNG, JPEG, WebP or SVG file, or switch to a text monogram.',
      );
    };
    img.src = url;
    return () => {
      cancelled = true;
      URL.revokeObjectURL(url);
    };
  }, [mode, file]);

  // Object URLs for the previews; revoked whenever the result set changes or on unmount.
  useEffect(() => {
    if (!results || results.length === 0) {
      setPreviews([]);
      return;
    }
    const next = results.map((item) => ({ name: item.name, url: URL.createObjectURL(item.blob) }));
    setPreviews(next);
    return () => {
      for (const item of next) URL.revokeObjectURL(item.url);
    };
  }, [results]);

  const canGenerate = mode === 'monogram' || source !== null;

  async function generateIcons(runId: number) {
    try {
      const outputs: GeneratedIcon[] = [];
      for (const item of faviconFileList) {
        const canvas = document.createElement('canvas');
        canvas.width = item.size;
        canvas.height = item.size;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D is unavailable in this browser');
        if (mode === 'monogram') {
          drawMonogramIcon(ctx, item.size, {
            text,
            background: bgColor,
            foreground: fgColor,
            rounded,
            padding,
          });
        } else {
          if (!source) throw new Error('No source image is ready');
          drawImageIcon(ctx, item.size, source, padding);
        }
        const blob = await new Promise<Blob | null>((resolve) => {
          canvas.toBlob(resolve, 'image/png');
        });
        if (runIdRef.current !== runId) return;
        if (!blob || blob.type !== 'image/png') {
          throw new Error('This browser could not encode PNG icons from the canvas');
        }
        outputs.push({ ...item, blob, bytes: blob.size });
      }
      const entries = await Promise.all(
        outputs.map(async (item) => ({ name: item.name, data: new Uint8Array(await item.blob.arrayBuffer()) })),
      );
      const zip = createZip(entries);
      if (runIdRef.current !== runId) return;
      setArchive(zip);
      setResults(outputs);
    } catch (err) {
      if (runIdRef.current !== runId) return;
      setResults(null);
      setArchive(null);
      const detail = err instanceof Error && err.message ? ` (${err.message})` : '';
      setError(
        `The favicon set could not be generated${detail}. Try a different image, a simpler monogram or smaller padding.`,
      );
    } finally {
      if (runIdRef.current === runId) setBusy(false);
    }
  }

  // Re-render the whole icon set (debounced) whenever an input changes.
  useEffect(() => {
    if (!hasInteracted || !canGenerate) {
      runIdRef.current += 1;
      setResults(null);
      setArchive(null);
      setBusy(false);
      return;
    }
    const runId = ++runIdRef.current;
    setError(null);
    setBusy(true);
    const timer = window.setTimeout(() => {
      if (runIdRef.current !== runId) return;
      void generateIcons(runId);
    }, 200);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, text, bgColor, fgColor, rounded, padding, source, hasInteracted, canGenerate]);

  function markTouched() {
    setHasInteracted(true);
  }

  function clearDerived() {
    runIdRef.current += 1;
    setResults(null);
    setArchive(null);
    setBusy(false);
  }

  function handleModeChange(next: SourceMode) {
    if (next === mode) return;
    clearDerived();
    setMode(next);
    setError(null);
    if (next === 'image') {
      setFile(null);
      setSource(null);
      setDecoding(false);
    } else {
      setHasInteracted(true);
    }
  }

  function handleClear() {
    clearDerived();
    setFile(null);
    setSource(null);
    setDecoding(false);
    setError(null);
  }

  function handleFile(next: File) {
    if (!isSupportedSource(next)) {
      handleClear();
      setError('That file type is not supported here. Choose a PNG, JPEG, WebP or SVG image up to 10 MB.');
      return;
    }
    clearDerived();
    setError(null);
    setFile(next);
  }

  function downloadAll() {
    if (!archive || !results) return;
    try {
      downloadBlob(new Blob([new Uint8Array(archive)], { type: 'application/zip' }), FAVICON_ZIP_NAME);
    } catch {
      setError('The ZIP archive could not be saved by this browser. Download the PNG icons individually instead.');
    }
  }

  const themeColor = mode === 'monogram' ? bgColor : DEFAULT_THEME_COLOR;
  const htmlSnippet = useMemo(() => buildFaviconHtml({ themeColor }), [themeColor]);
  const manifestSnippet = useMemo(
    () =>
      buildWebManifest({
        name: siteName.trim() || undefined,
        shortName: siteName.trim() || undefined,
        themeColor,
        backgroundColor: mode === 'monogram' ? bgColor : '#FFFFFF',
      }),
    [siteName, themeColor, mode, bgColor],
  );

  const hasResult = Boolean(results && archive);
  useToolUsed('favicon-generator', hasResult);

  const previewByName = new Map(previews.map((item) => [item.name, item.url]));
  const trimmedText = text.trim();
  const sourceLabel =
    mode === 'monogram'
      ? trimmedText
        ? `Monogram “${trimmedText}”`
        : 'Blank colour tile'
      : source
        ? `${source.width} × ${source.height} px image`
        : 'No image yet';

  const promptText =
    mode === 'image'
      ? !file
        ? 'Choose a PNG, JPEG, WebP or SVG image above to generate your favicon set. A text or emoji monogram works too.'
        : null
      : !hasInteracted
        ? 'Edit the monogram text, colours or padding to generate six PNG favicons, ready-made HTML link tags and a web manifest.'
        : null;

  return (
    <div className="tool-panel">
      <div>
        <span className="label">Icon source</span>
        <SegmentedControl ariaLabel="Icon source" value={mode} onChange={handleModeChange} options={MODE_OPTIONS} />
      </div>

      {mode === 'monogram' ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field
            label="Monogram text or emoji"
            htmlFor="fg-text"
            hint="A letter, two initials or a single emoji works best."
          >
            <input
              id="fg-text"
              type="text"
              value={text}
              maxLength={6}
              onChange={(event) => {
                setText(event.target.value);
                markTouched();
              }}
              placeholder="T"
              autoComplete="off"
              spellCheck={false}
              className="input"
            />
          </Field>
          <Field label="Background colour" htmlFor="fg-bg">
            <div className="flex items-center gap-2">
              <input
                id="fg-bg"
                type="color"
                value={bgColor}
                onChange={(event) => {
                  setBgColor(event.target.value);
                  markTouched();
                }}
                className="h-10 w-14 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
              />
              <span className="font-mono text-sm uppercase text-slate-600">{bgColor}</span>
            </div>
          </Field>
          <Field label="Foreground colour" htmlFor="fg-fg">
            <div className="flex items-center gap-2">
              <input
                id="fg-fg"
                type="color"
                value={fgColor}
                onChange={(event) => {
                  setFgColor(event.target.value);
                  markTouched();
                }}
                className="h-10 w-14 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
              />
              <span className="font-mono text-sm uppercase text-slate-600">{fgColor}</span>
            </div>
          </Field>
        </div>
      ) : (
        <div className="mt-4">
          <FileDrop
            accept={FAVICON_ACCEPT}
            onFile={handleFile}
            onClear={handleClear}
            file={file}
            maxSizeMB={MAX_FAVICON_FILE_MB}
            hint="PNG, JPEG, WebP or SVG · drawn on your device · up to 10 MB."
          />
          {file && decoding ? (
            <p className="mt-3 text-sm text-slate-500" role="status" aria-live="polite">
              Reading your image…
            </p>
          ) : null}
        </div>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <RangeField
          id="fg-padding"
          label="Padding"
          value={padding}
          min={0}
          max={25}
          step={1}
          onChange={(value) => {
            setPadding(value);
            markTouched();
          }}
          display={`${padding}%`}
        />
        {mode === 'monogram' ? (
          <div className="flex items-end pb-0.5">
            <CheckboxField
              label="Rounded square"
              checked={rounded}
              onChange={(checked) => {
                setRounded(checked);
                markTouched();
              }}
              hint="Rounds the tile corners and leaves them transparent; untick for a full square."
            />
          </div>
        ) : null}
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-500">
        Padding is the empty margin kept around the artwork on each side. A little padding keeps letters and logos
        readable at 16 × 16 and inside the maskable safe zone Android uses.
      </p>

      <ErrorNote>{error}</ErrorNote>

      {promptText && !results && !busy ? (
        <p className="mt-5 text-sm leading-relaxed text-slate-500" role="status" aria-live="polite">
          {promptText}
        </p>
      ) : null}

      {busy && !results ? (
        <p className="mt-5 text-sm text-slate-500" role="status" aria-live="polite">
          Drawing six PNG icons on your device…
        </p>
      ) : null}

      {results && archive ? (
        <>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900" aria-live="polite">
                {busy ? 'Updating your favicon set…' : 'Your favicon set is ready'}
              </p>
              <p className="text-xs text-slate-500">
                {results.length} PNG icons · {formatBytes(archive.byteLength)} ZIP archive
              </p>
            </div>
            <button type="button" className="btn btn-primary" onClick={downloadAll} disabled={busy}>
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
                <path d="M12 3v12" />
                <path d="m7 11 5 5 5-5" />
                <path d="M5 21h14" />
              </svg>
              Download all (.zip)
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {results.map((item) => {
              const url = previewByName.get(item.name);
              // Show tiny icons enlarged 2× so the design is visible; cap large icons at 96 px.
              const displaySize = item.size < 48 ? item.size * 2 : Math.min(item.size, 96);
              return (
                <div
                  key={item.name}
                  className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-3"
                >
                  <div className="flex h-28 items-center justify-center overflow-hidden rounded-lg border border-slate-100 bg-slate-100 p-2">
                    {url ? (
                      <img
                        src={url}
                        alt={`${item.label} preview of ${item.name}`}
                        width={displaySize}
                        height={displaySize}
                        style={{ width: displaySize, height: displaySize }}
                        className="max-w-full object-contain"
                      />
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{item.label}</p>
                  <p className="text-[11px] leading-snug text-slate-500">{item.hint}</p>
                  <p className="mt-1 break-all font-mono text-[11px] leading-snug text-slate-500">{item.name}</p>
                  <p className="text-[11px] text-slate-500">{formatBytes(item.bytes)}</p>
                  <div className="mt-auto pt-2.5">
                    <DownloadButton
                      data={item.blob}
                      filename={item.name}
                      mime="image/png"
                      label="Download"
                      disabled={busy}
                      className="w-full"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Icons generated" value={String(results.length)} hint="PNG, 16 to 512 px" />
            <StatCard
              label="ZIP archive"
              value={formatBytes(archive.byteLength)}
              hint={`${results.length} stored PNG files, CRC-32 checked`}
            />
            <StatCard
              label="Largest icon"
              value={formatBytes(results[results.length - 1]?.bytes ?? 0)}
              hint="android-chrome-512x512.png"
            />
            <StatCard
              className="col-span-2 sm:col-span-1"
              label="Source"
              value={<span className="break-words text-base sm:text-lg">{sourceLabel}</span>}
              hint={mode === 'monogram' ? 'Drawn at every size' : 'Fitted with contain scaling'}
            />
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <OutputBox
              className="min-w-0"
              label="HTML <link> tags"
              value={htmlSnippet}
              filename="favicon-links.html"
              downloadMime="text/html;charset=utf-8"
              minHeight="min-h-[200px] max-h-[320px]"
            />
            <div className="min-w-0">
              <Field
                label="Site name (for the manifest)"
                htmlFor="fg-site-name"
                optional
                hint="Used as name and short_name in site.webmanifest. Leave empty to keep “My Site”."
              >
                <input
                  id="fg-site-name"
                  type="text"
                  value={siteName}
                  maxLength={60}
                  onChange={(event) => setSiteName(event.target.value)}
                  placeholder="My Site"
                  autoComplete="off"
                  className="input"
                />
              </Field>
              <OutputBox
                className="mt-3"
                label="site.webmanifest"
                value={manifestSnippet}
                filename="site.webmanifest"
                downloadMime="application/manifest+json;charset=utf-8"
                minHeight="min-h-[200px] max-h-[320px]"
              />
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            The snippets assume the icons and manifest sit in your site root (for example /favicon-32x32.png). If
            you upload them to a subfolder, update the href and src values to match.
          </p>
        </>
      ) : null}
    </div>
  );
}
