'use client';

import { useEffect, useRef, useState } from 'react';
import {
  DownloadButton,
  ErrorNote,
  Field,
  FileDrop,
  RangeField,
  StatCard,
  useToolUsed,
} from '@/components/tool-ui';
import { formatBytes } from '@/lib/utils';
import {
  BLUR_FORMATS,
  DEFAULT_BLUR_RADIUS,
  MAX_BLUR_QUALITY,
  MAX_BLUR_RADIUS,
  MIN_BLUR_QUALITY,
  MIN_BLUR_RADIUS,
  blurFilterValue,
  blurFormatFromMime,
  blurFormatMeta,
  blurOutputName,
  blurSizeDelta,
  clampBlurRadius,
  type BlurFormat,
} from '@/tools/image/image-blur';

interface SourceImage {
  img: HTMLImageElement;
  width: number;
  height: number;
}

interface BlurResult {
  blob: Blob;
  width: number;
  height: number;
  radius: number;
  bytes: number;
  filename: string;
  format: BlurFormat;
}

export default function ImageBlurTool() {
  const [file, setFile] = useState<File | null>(null);
  const [source, setSource] = useState<SourceImage | null>(null);
  const [radius, setRadius] = useState(DEFAULT_BLUR_RADIUS);
  const [format, setFormat] = useState<BlurFormat>('png');
  const [quality, setQuality] = useState(0.9);
  const [result, setResult] = useState<BlurResult | null>(null);
  const [resultUrl, setResultUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const runIdRef = useRef(0);

  // Decode the chosen file once and seed the output format from its MIME type.
  useEffect(() => {
    if (!file) {
      setSource(null);
      return;
    }
    const url = URL.createObjectURL(file);
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      if (!img.naturalWidth || !img.naturalHeight) {
        setSource(null);
        setError('This image has no readable dimensions. Try a different file.');
        return;
      }
      setSource({ img, width: img.naturalWidth, height: img.naturalHeight });
      const initialFormat = blurFormatFromMime(file.type);
      if (initialFormat) setFormat(initialFormat);
    };
    img.onerror = () => {
      if (cancelled) return;
      setSource(null);
      setError('This image could not be decoded. It may be corrupted or not a real PNG, JPEG or WebP file.');
    };
    img.src = url;
    return () => {
      cancelled = true;
      URL.revokeObjectURL(url);
    };
  }, [file]);

  // Object URL for the blurred preview; revoked whenever the result changes or on unmount.
  useEffect(() => {
    if (!result) {
      setResultUrl('');
      return;
    }
    const url = URL.createObjectURL(result.blob);
    setResultUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [result]);

  // Invalidate in-flight renders when the tool unmounts.
  useEffect(
    () => () => {
      runIdRef.current += 1;
    },
    [],
  );

  async function renderBlurred(
    img: HTMLImageElement,
    width: number,
    height: number,
    radiusPx: number,
    fmt: BlurFormat,
    q: number,
    name: string,
    runId: number,
  ) {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D is unavailable in this browser');
      if (typeof ctx.filter !== 'string') {
        throw new Error('Canvas filters are not supported in this browser');
      }
      const meta = blurFormatMeta(fmt);
      if (fmt === 'jpeg') {
        // JPEG has no alpha channel: paint white first so blurred transparent edges blend into white.
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.filter = blurFilterValue(radiusPx);
      ctx.drawImage(img, 0, 0);
      ctx.filter = 'none';
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, meta.mime, meta.lossy ? q : undefined);
      });
      if (runIdRef.current !== runId) return;
      // Browsers without an encoder either return null or silently fall back to PNG.
      if (!blob || blob.type !== meta.mime) {
        setResult(null);
        setError(
          `Your browser could not export ${meta.label} from the canvas. Choose PNG or JPEG, or try a smaller image.`,
        );
        return;
      }
      setResult({
        blob,
        width,
        height,
        radius: clampBlurRadius(radiusPx),
        bytes: blob.size,
        filename: blurOutputName(name, meta.mime),
        format: fmt,
      });
    } catch (err) {
      if (runIdRef.current !== runId) return;
      setResult(null);
      const detail = err instanceof Error && err.message ? ` (${err.message})` : '';
      setError(`Blurring failed${detail}. Try a smaller radius, another format or a different image.`);
    } finally {
      if (runIdRef.current === runId) setBusy(false);
    }
  }

  // Re-render (debounced) whenever the image, radius, format or quality changes.
  useEffect(() => {
    if (!source || !file) {
      runIdRef.current += 1;
      setResult(null);
      setBusy(false);
      return;
    }
    const runId = ++runIdRef.current;
    setError(null);
    setBusy(true);
    const timer = window.setTimeout(() => {
      if (runIdRef.current !== runId) return;
      void renderBlurred(source.img, source.width, source.height, radius, format, quality, file.name, runId);
    }, 250);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, radius, format, quality, file]);

  function resetAll() {
    runIdRef.current += 1;
    setFile(null);
    setSource(null);
    setResult(null);
    setBusy(false);
    setError(null);
  }

  function handleFile(next: File) {
    if (!blurFormatFromMime(next.type)) {
      resetAll();
      setError('That file type is not supported here. Choose a PNG, JPEG or WebP image.');
      return;
    }
    resetAll();
    setFile(next);
  }

  useToolUsed('image-blur', Boolean(result));

  const delta = result && file ? blurSizeDelta(file.size, result.bytes) : null;
  const deltaValue = delta
    ? delta.direction === 'smaller'
      ? `−${delta.percent}%`
      : delta.direction === 'larger'
        ? `+${delta.percent}%`
        : '0%'
    : '—';
  const deltaHint = delta
    ? delta.direction === 'smaller'
      ? `${formatBytes(Math.abs(delta.bytes))} smaller than the source`
      : delta.direction === 'larger'
        ? `${formatBytes(delta.bytes)} larger than the source`
        : 'Same size as the source'
    : undefined;

  return (
    <div className="tool-panel">
      <FileDrop
        accept="image/png,image/jpeg,image/webp"
        onFile={handleFile}
        onClear={resetAll}
        file={file}
        maxSizeMB={20}
        hint="PNG, JPEG or WebP · blurred on your device · up to 20 MB."
      />

      <ErrorNote>{error}</ErrorNote>
      {file && !source && !error ? (
        <p className="mt-3 text-sm text-slate-500" role="status" aria-live="polite">
          Reading image…
        </p>
      ) : null}

      {source ? (
        <>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <RangeField
              id="ib-radius"
              label="Blur radius"
              value={radius}
              min={MIN_BLUR_RADIUS}
              max={MAX_BLUR_RADIUS}
              step={1}
              onChange={setRadius}
              display={`${radius} px`}
            />
            <Field label="Output format" htmlFor="ib-format">
              <select
                id="ib-format"
                value={format}
                onChange={(event) => setFormat(event.target.value as BlurFormat)}
                className="select"
              >
                {BLUR_FORMATS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </Field>
            {blurFormatMeta(format).lossy ? (
              <RangeField
                id="ib-quality"
                label="Quality"
                value={quality}
                min={MIN_BLUR_QUALITY}
                max={MAX_BLUR_QUALITY}
                step={0.05}
                onChange={setQuality}
                display={`${Math.round(quality * 100)}%`}
              />
            ) : null}
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            0 px exports a sharp re-encoded copy; 8 px gently softens textures; 20–40 px is strong enough to hide
            faces and text. Larger radii take longer on high-resolution photos. Canvas blur can soften the outer
            edge of the picture, and JPEG output is placed on a white background.
          </p>

          {result && delta ? (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard
                label="Output size"
                value={formatBytes(result.bytes)}
                hint={`Source: ${formatBytes(file?.size ?? 0)}`}
              />
              <StatCard label="Size change" value={deltaValue} hint={deltaHint} />
              <StatCard
                label="Dimensions"
                value={`${result.width} × ${result.height}`}
                hint={`Format: ${blurFormatMeta(result.format).label}`}
              />
              <StatCard label="Blur radius" value={`${result.radius} px`} hint="Gaussian canvas filter" />
            </div>
          ) : null}

          {result ? (
            <div className="mt-5 flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center">
              <div className="flex min-h-[120px] flex-1 items-center justify-center overflow-hidden rounded-lg bg-white p-2">
                {resultUrl ? (
                  <img
                    src={resultUrl}
                    alt={`Blurred preview of ${file?.name ?? 'your image'} with a radius of ${result.radius} pixels`}
                    className="max-h-56 w-auto max-w-full rounded-lg object-contain"
                  />
                ) : null}
              </div>
              <div className="flex shrink-0 flex-col gap-2 sm:w-52">
                <DownloadButton
                  data={result.blob}
                  filename={result.filename}
                  mime={result.blob.type || blurFormatMeta(result.format).mime}
                  label={busy ? 'Rendering…' : 'Download blurred image'}
                  disabled={busy}
                  className="w-full"
                />
                <p className="break-all text-center text-xs text-slate-500">
                  {busy ? 'Applying the blur…' : `Saves as ${result.filename}`}
                </p>
              </div>
            </div>
          ) : busy ? (
            <p className="mt-5 text-sm text-slate-500" role="status" aria-live="polite">
              Blurring your image on your device…
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
