'use client';

import { useEffect, useRef, useState } from 'react';
import {
  CheckboxField,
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
  MAX_ROTATE_ANGLE,
  MAX_ROTATE_QUALITY,
  MIN_ROTATE_ANGLE,
  MIN_ROTATE_QUALITY,
  ROTATE_FORMATS,
  normalizeAngle,
  rotateDimensions,
  rotateFormatFromMime,
  rotateFormatMeta,
  rotatedOutputName,
  totalRotation,
  type RotateFormat,
} from '@/tools/image/image-rotate';

interface SourceImage {
  img: HTMLImageElement;
  width: number;
  height: number;
}

interface RotateResult {
  blob: Blob;
  width: number;
  height: number;
  angle: number;
  flipH: boolean;
  flipV: boolean;
  bytes: number;
  filename: string;
  format: RotateFormat;
}

const QUICK_BUTTONS: ReadonlyArray<{ delta: number; label: string; description: string }> = [
  { delta: -90, label: '−90°', description: 'Rotate 90 degrees anticlockwise' },
  { delta: 90, label: '+90°', description: 'Rotate 90 degrees clockwise' },
  { delta: 180, label: '180°', description: 'Rotate 180 degrees' },
];

export default function ImageRotateTool() {
  const [file, setFile] = useState<File | null>(null);
  const [source, setSource] = useState<SourceImage | null>(null);
  const [angle, setAngle] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [format, setFormat] = useState<RotateFormat>('png');
  const [quality, setQuality] = useState(0.9);
  const [result, setResult] = useState<RotateResult | null>(null);
  const [resultUrl, setResultUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const runIdRef = useRef(0);

  const defaultFormat: RotateFormat = file ? rotateFormatFromMime(file.type) ?? 'png' : 'png';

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
      const initialFormat = rotateFormatFromMime(file.type);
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

  // Object URL for the rotated preview; revoked whenever the result changes or on unmount.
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

  async function renderRotated(
    img: HTMLImageElement,
    fmt: RotateFormat,
    q: number,
    angleDeg: number,
    mirrorH: boolean,
    mirrorV: boolean,
    name: string,
    runId: number,
  ) {
    try {
      const meta = rotateFormatMeta(fmt);
      const rotation = normalizeAngle(angleDeg);
      const sourceW = img.naturalWidth;
      const sourceH = img.naturalHeight;
      // Output canvas covers the whole rotated bounding box so no corner is cropped.
      const dims = rotateDimensions(sourceW, sourceH, rotation);
      const canvas = document.createElement('canvas');
      canvas.width = dims.width;
      canvas.height = dims.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D is unavailable in this browser');
      if (fmt === 'jpeg') {
        // JPEG has no alpha channel: paint white first so empty corners do not turn black.
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, dims.width, dims.height);
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.translate(dims.width / 2, dims.height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(mirrorH ? -1 : 1, mirrorV ? -1 : 1);
      ctx.drawImage(img, -sourceW / 2, -sourceH / 2, sourceW, sourceH);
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
        width: dims.width,
        height: dims.height,
        angle: rotation,
        flipH: mirrorH,
        flipV: mirrorV,
        bytes: blob.size,
        filename: rotatedOutputName(name, meta.mime),
        format: fmt,
      });
    } catch (err) {
      if (runIdRef.current !== runId) return;
      setResult(null);
      const detail = err instanceof Error && err.message ? ` (${err.message})` : '';
      setError(`Rotating failed${detail}. Try a right-angle turn, another format or a smaller image.`);
    } finally {
      if (runIdRef.current === runId) setBusy(false);
    }
  }

  // Re-render (debounced) whenever the image, angle, flips, format or quality changes.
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
      void renderRotated(source.img, format, quality, angle, flipH, flipV, file.name, runId);
    }, 220);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, angle, flipH, flipV, format, quality, file]);

  function resetAll() {
    runIdRef.current += 1;
    setFile(null);
    setSource(null);
    setResult(null);
    setBusy(false);
    setError(null);
  }

  function handleFile(next: File) {
    if (!rotateFormatFromMime(next.type)) {
      resetAll();
      setError('That file type is not supported here. Choose a PNG, JPEG or WebP image.');
      return;
    }
    resetAll();
    setFile(next);
  }

  function applyQuickRotation(delta: number) {
    setAngle((current) => totalRotation(current, delta));
  }

  function resetAdjustments() {
    setAngle(MIN_ROTATE_ANGLE);
    setFlipH(false);
    setFlipV(false);
    setFormat(defaultFormat);
    setQuality(0.9);
  }

  useToolUsed('image-rotate', Boolean(result));

  const isAdjusted = angle !== 0 || flipH || flipV || format !== defaultFormat || quality !== 0.9;
  const flipSummary = flipH && flipV ? 'Flipped horizontally and vertically' : flipH ? 'Flipped horizontally' : flipV ? 'Flipped vertically' : 'No flips applied';
  const outputMime = result ? rotateFormatMeta(result.format).mime : 'image/png';
  const sizeChange = result && file ? Math.round(((result.bytes - file.size) / file.size) * 1000) / 10 : null;

  return (
    <div className="tool-panel">
      <FileDrop
        accept="image/png,image/jpeg,image/webp"
        onFile={handleFile}
        onClear={resetAll}
        file={file}
        maxSizeMB={20}
        hint="PNG, JPEG or WebP · rotated on your device · up to 20 MB."
      />

      <ErrorNote>{error}</ErrorNote>
      {file && !source && !error ? (
        <p className="mt-3 text-sm text-slate-500" role="status" aria-live="polite">
          Reading image…
        </p>
      ) : null}

      {source ? (
        <>
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <span className="label" id="iro-quick-label">
              Quick rotate
            </span>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-labelledby="iro-quick-label">
              {QUICK_BUTTONS.map((item) => (
                <button
                  key={item.delta}
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => applyQuickRotation(item.delta)}
                  title={item.description}
                >
                  {item.label}
                  <span className="sr-only"> ({item.description})</span>
                </button>
              ))}
              <span className="ml-auto text-sm text-slate-600" aria-live="polite">
                Current rotation: <strong className="tabular-nums text-slate-900">{angle}°</strong>
              </span>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <RangeField
              id="iro-angle"
              label="Fine angle"
              value={angle}
              min={MIN_ROTATE_ANGLE}
              max={MAX_ROTATE_ANGLE}
              step={1}
              onChange={(value) => setAngle(normalizeAngle(value))}
              display={`${angle}°`}
            />
            <Field label="Output format" htmlFor="iro-format">
              <select
                id="iro-format"
                value={format}
                onChange={(event) => setFormat(event.target.value as RotateFormat)}
                className="select"
              >
                {ROTATE_FORMATS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </Field>
            {rotateFormatMeta(format).lossy ? (
              <RangeField
                id="iro-quality"
                label="Quality"
                value={quality}
                min={MIN_ROTATE_QUALITY}
                max={MAX_ROTATE_QUALITY}
                step={0.05}
                onChange={setQuality}
                display={`${Math.round(quality * 100)}%`}
              />
            ) : null}
          </div>

          <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              <CheckboxField
                label="Flip horizontal"
                checked={flipH}
                onChange={setFlipH}
                hint="Mirrors left to right before the turn."
              />
              <CheckboxField
                label="Flip vertical"
                checked={flipV}
                onChange={setFlipV}
                hint="Mirrors top to bottom before the turn."
              />
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={resetAdjustments}
              disabled={!isAdjusted}
            >
              Reset adjustments
            </button>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            The output canvas grows to fit the rotated bounding box, so nothing is cropped. Angles that are not
            multiples of 90° leave empty corners, which stay transparent in PNG and WebP and are filled white in
            JPEG.
          </p>

          {result ? (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard
                label="Output dimensions"
                value={`${result.width} × ${result.height}`}
                hint={`Source: ${source.width} × ${source.height}`}
              />
              <StatCard label="Rotation" value={`${result.angle}°`} hint={flipSummary} />
              <StatCard
                label="Output size"
                value={formatBytes(result.bytes)}
                hint={`Source: ${formatBytes(file?.size ?? 0)} · ${rotateFormatMeta(result.format).label}`}
              />
              <StatCard
                label="Size change"
                value={
                  sizeChange === null || sizeChange === 0
                    ? '0%'
                    : sizeChange < 0
                      ? `−${Math.abs(sizeChange)}%`
                      : `+${sizeChange}%`
                }
                hint={
                  sizeChange === null || sizeChange === 0
                    ? 'Same size as the source'
                    : sizeChange < 0
                      ? `${formatBytes(Math.abs(result.bytes - (file?.size ?? 0)))} smaller than the source`
                      : `${formatBytes(result.bytes - (file?.size ?? 0))} larger than the source`
                }
              />
            </div>
          ) : null}

          {result ? (
            <div className="mt-5 flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center">
              <div className="flex min-h-[120px] flex-1 items-center justify-center overflow-hidden rounded-lg bg-white p-2">
                {resultUrl ? (
                  <img
                    src={resultUrl}
                    alt={`Preview of ${file?.name ?? 'the image'} rotated ${result.angle} degrees at ${result.width} by ${result.height} pixels`}
                    className="max-h-56 w-auto max-w-full rounded-lg object-contain"
                  />
                ) : null}
              </div>
              <div className="flex shrink-0 flex-col gap-2 sm:w-52">
                <DownloadButton
                  data={result.blob}
                  filename={result.filename}
                  mime={result.blob.type || outputMime}
                  label={busy ? 'Rendering…' : 'Download rotated image'}
                  disabled={busy}
                  className="w-full"
                />
                <p className="break-all text-center text-xs text-slate-500">
                  {busy ? 'Rotating on your device…' : `Saves as ${result.filename}`}
                </p>
              </div>
            </div>
          ) : busy ? (
            <p className="mt-5 text-sm text-slate-500" role="status" aria-live="polite">
              Rotating your image on your device…
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
