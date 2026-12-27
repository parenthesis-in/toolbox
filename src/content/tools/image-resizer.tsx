'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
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
  OUTPUT_FORMATS,
  SCALE_PRESETS,
  fitDimensions,
  formatFromSourceMime,
  isLossyFormat,
  outputMimeForFormat,
  parseDimensionInput,
  resizedFileName,
  scaleDimensions,
  type OutputFormat,
} from '@/tools/image/image-resizer';

interface SourceImage {
  img: HTMLImageElement;
  width: number;
  height: number;
}

interface RenderResult {
  blob: Blob;
  width: number;
  height: number;
  bytes: number;
  filename: string;
  format: OutputFormat;
}

export default function ImageResizerTool() {
  const [file, setFile] = useState<File | null>(null);
  const [source, setSource] = useState<SourceImage | null>(null);
  const [widthInput, setWidthInput] = useState('');
  const [heightInput, setHeightInput] = useState('');
  const [lockAspect, setLockAspect] = useState(true);
  const [format, setFormat] = useState<OutputFormat>('png');
  const [quality, setQuality] = useState(0.9);
  const [result, setResult] = useState<RenderResult | null>(null);
  const [resultUrl, setResultUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const runIdRef = useRef(0);

  const widthValue = parseDimensionInput(widthInput);
  const heightValue = parseDimensionInput(heightInput);

  const dims = useMemo(() => {
    if (!source || widthValue === null || heightValue === null) return null;
    return fitDimensions(source.width, source.height, { width: widthValue, height: heightValue, lockAspect });
  }, [source, widthValue, heightValue, lockAspect]);

  const matchedPreset = useMemo(() => {
    if (!source || !dims) return null;
    const match = SCALE_PRESETS.find((percent) => {
      const scaled = scaleDimensions(source.width, source.height, percent);
      return scaled.width === dims.width && scaled.height === dims.height;
    });
    return match ?? null;
  }, [source, dims]);

  // Decode the chosen file once and seed the width/height inputs with its natural size.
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
        setError('This image has no readable dimensions. Try a different file.');
        return;
      }
      setSource({ img, width: img.naturalWidth, height: img.naturalHeight });
      setWidthInput(String(img.naturalWidth));
      setHeightInput(String(img.naturalHeight));
      const initialFormat = formatFromSourceMime(file.type);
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

  // Object URL for the rendered preview; revoked whenever the result changes or on unmount.
  useEffect(() => {
    if (!result) {
      setResultUrl('');
      return;
    }
    const url = URL.createObjectURL(result.blob);
    setResultUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [result]);

  useEffect(
    () => () => {
      runIdRef.current += 1;
    },
    [],
  );

  async function renderOutput(
    img: HTMLImageElement,
    width: number,
    height: number,
    fmt: OutputFormat,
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
      const mime = outputMimeForFormat(fmt);
      if (fmt === 'jpeg') {
        // JPEG has no alpha channel: paint white first so transparent pixels do not turn black.
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, width, height);
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, mime, isLossyFormat(fmt) ? q : undefined);
      });
      if (runIdRef.current !== runId) return;
      // Browsers without an encoder either return null or silently fall back to PNG.
      if (!blob || blob.type !== mime) {
        setResult(null);
        setError(
          `Your browser could not export ${fmt.toUpperCase()} from the canvas. Choose PNG or JPEG, or try smaller dimensions.`,
        );
        return;
      }
      setResult({ blob, width, height, bytes: blob.size, filename: resizedFileName(name, fmt), format: fmt });
    } catch (err) {
      if (runIdRef.current !== runId) return;
      setResult(null);
      const detail = err instanceof Error && err.message ? ` (${err.message})` : '';
      setError(`Resizing failed${detail}. Try smaller output dimensions or a different format.`);
    } finally {
      if (runIdRef.current === runId) setBusy(false);
    }
  }

  // Re-render (debounced) whenever the image, dimensions, format or quality change.
  useEffect(() => {
    if (!source || !dims || !file) {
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
      void renderOutput(source.img, dims.width, dims.height, format, quality, file.name, runId);
    }, 250);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, dims, format, quality, file]);

  function resetAll() {
    runIdRef.current += 1;
    setFile(null);
    setSource(null);
    setResult(null);
    setBusy(false);
    setError(null);
    setWidthInput('');
    setHeightInput('');
  }

  function handleFile(next: File) {
    if (!formatFromSourceMime(next.type)) {
      resetAll();
      setError('That file type is not supported here. Choose a PNG, JPEG or WebP image.');
      return;
    }
    resetAll();
    setFile(next);
  }

  function handleWidthChange(value: string) {
    setWidthInput(value);
    if (lockAspect && source) {
      const parsed = parseDimensionInput(value);
      if (parsed !== null) {
        setHeightInput(String(fitDimensions(source.width, source.height, { width: parsed, lockAspect: true }).height));
      }
    }
  }

  function handleHeightChange(value: string) {
    setHeightInput(value);
    if (lockAspect && source) {
      const parsed = parseDimensionInput(value);
      if (parsed !== null) {
        setWidthInput(String(fitDimensions(source.width, source.height, { height: parsed, lockAspect: true }).width));
      }
    }
  }

  function handleLockChange(checked: boolean) {
    setLockAspect(checked);
    if (checked && source && widthValue !== null) {
      setHeightInput(String(fitDimensions(source.width, source.height, { width: widthValue, lockAspect: true }).height));
    }
  }

  function applyPreset(percent: number) {
    if (!source) return;
    const scaled = scaleDimensions(source.width, source.height, percent);
    setWidthInput(String(scaled.width));
    setHeightInput(String(scaled.height));
  }

  useToolUsed('image-resizer', Boolean(result));

  return (
    <div className="tool-panel">
      <FileDrop
        accept="image/png,image/jpeg,image/webp"
        onFile={handleFile}
        onClear={resetAll}
        file={file}
        maxSizeMB={20}
        hint="PNG, JPEG or WebP · resized on your device · up to 20 MB."
      />

      <ErrorNote>{error}</ErrorNote>
      {file && !source && !error ? (
        <p className="mt-3 text-sm text-slate-500" role="status" aria-live="polite">
          Reading image dimensions…
        </p>
      ) : null}

      {source ? (
        <>
          <div className="mt-5">
            <span className="label" id="ir-presets-label">
              Scale presets
            </span>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby="ir-presets-label">
              {SCALE_PRESETS.map((percent) => (
                <button
                  key={percent}
                  type="button"
                  aria-pressed={matchedPreset === percent}
                  onClick={() => applyPreset(percent)}
                  className={matchedPreset === percent ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
                >
                  {percent}%
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Width (px)" htmlFor="ir-width" hint={`Original: ${source.width} px`}>
              <input
                id="ir-width"
                type="number"
                inputMode="numeric"
                min={1}
                max={10000}
                step={1}
                value={widthInput}
                onChange={(event) => handleWidthChange(event.target.value)}
                aria-invalid={widthValue === null || undefined}
                className="input"
              />
            </Field>
            <Field label="Height (px)" htmlFor="ir-height" hint={`Original: ${source.height} px`}>
              <input
                id="ir-height"
                type="number"
                inputMode="numeric"
                min={1}
                max={10000}
                step={1}
                value={heightInput}
                onChange={(event) => handleHeightChange(event.target.value)}
                aria-invalid={heightValue === null || undefined}
                className="input"
              />
            </Field>
            <Field label="Output format" htmlFor="ir-format">
              <select
                id="ir-format"
                value={format}
                onChange={(event) => setFormat(event.target.value as OutputFormat)}
                className="select"
              >
                {OUTPUT_FORMATS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </Field>
            {isLossyFormat(format) ? (
              <RangeField
                id="ir-quality"
                label="Quality"
                value={quality}
                min={0.5}
                max={0.95}
                step={0.05}
                onChange={setQuality}
                display={`${Math.round(quality * 100)}%`}
                className="self-end"
              />
            ) : null}
          </div>

          <CheckboxField
            label="Lock aspect ratio"
            checked={lockAspect}
            onChange={handleLockChange}
            hint="Changing one side recalculates the other so the image never stretches."
            className="mt-4"
          />

          <ErrorNote>
            {!dims ? 'Enter a width and a height between 1 and 10,000 px as whole numbers.' : null}
          </ErrorNote>

          {result ? (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard label="Output dimensions" value={`${result.width} × ${result.height}`} hint="pixels" />
              <StatCard
                label="Output size"
                value={formatBytes(result.bytes)}
                hint={`Source: ${formatBytes(file?.size ?? 0)}`}
              />
              <StatCard label="Source dimensions" value={`${source.width} × ${source.height}`} hint="pixels" />
              <StatCard
                label="Width scale"
                value={`${Math.round((result.width / source.width) * 100)}%`}
                hint={`Format: ${result.format.toUpperCase()}`}
              />
            </div>
          ) : null}

          {result ? (
            <div className="mt-5 flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center">
              <div className="flex min-h-[120px] flex-1 items-center justify-center overflow-hidden rounded-lg bg-white p-2">
                {resultUrl ? (
                  <img
                    src={resultUrl}
                    alt={`Resized preview at ${result.width} by ${result.height} pixels`}
                    className="max-h-56 w-auto max-w-full rounded-lg object-contain"
                  />
                ) : null}
              </div>
              <div className="flex shrink-0 flex-col gap-2 sm:w-52">
                <DownloadButton
                  data={result.blob}
                  filename={result.filename}
                  mime={result.blob.type || outputMimeForFormat(result.format)}
                  label={busy ? 'Rendering…' : 'Download resized image'}
                  disabled={busy}
                  className="w-full"
                />
                <p className="text-center text-xs text-slate-500">
                  {busy ? 'Rendering the new size…' : `Saves as ${result.filename}`}
                </p>
              </div>
            </div>
          ) : busy ? (
            <p className="mt-5 text-sm text-slate-500" role="status" aria-live="polite">
              Rendering your resized image…
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
