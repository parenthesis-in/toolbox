'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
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
  IMAGE_FORMATS,
  convertTargetFormat,
  normalizeSourceMime,
  outputFilenameForFormat,
  type ConversionTarget,
  type ImageFormat,
} from '@/tools/image/image-format-converter';

interface ConvertedResult {
  blob: Blob;
  filename: string;
  mime: string;
  label: string;
  bytes: number;
}

export default function ImageFormatConverterTool() {
  const [file, setFile] = useState<File | null>(null);
  const [source, setSource] = useState<HTMLImageElement | null>(null);
  const [target, setTarget] = useState<ImageFormat>('webp');
  const [quality, setQuality] = useState(0.9);
  const [previewUrl, setPreviewUrl] = useState('');
  const [result, setResult] = useState<ConvertedResult | null>(null);
  const [resultUrl, setResultUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const runIdRef = useRef(0);

  const sourceMime = file ? normalizeSourceMime(file.type) : null;
  const sourceLabel = useMemo(
    () => IMAGE_FORMATS.find((item) => item.mime === sourceMime)?.label ?? null,
    [sourceMime],
  );
  const targetInfo = useMemo(() => convertTargetFormat(sourceMime ?? '', target), [sourceMime, target]);

  // Keep one object URL for the source preview and decode the file for canvas drawing.
  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      setSource(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      if (!img.naturalWidth || !img.naturalHeight) {
        setSource(null);
        setError('This image has no readable dimensions. Try a different file.');
        return;
      }
      setSource(img);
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

  async function convertImage(
    img: HTMLImageElement,
    info: ConversionTarget,
    q: number,
    name: string,
    runId: number,
  ) {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D is unavailable in this browser');
      if (info.format === 'jpeg') {
        // JPEG cannot store alpha, so fill white underneath transparent regions first.
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0);
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, info.mime, info.lossy ? q : undefined);
      });
      if (runIdRef.current !== runId) return;
      // Some browsers return null or silently hand back a PNG when they cannot encode the type.
      if (!blob || blob.type !== info.mime) {
        setResult(null);
        setError(
          `Your browser cannot encode ${info.label} from a canvas. PNG and JPEG work in every modern browser, so try one of those instead.`,
        );
        return;
      }
      setResult({
        blob,
        filename: outputFilenameForFormat(name, info.mime),
        mime: info.mime,
        label: info.label,
        bytes: blob.size,
      });
    } catch (err) {
      if (runIdRef.current !== runId) return;
      setResult(null);
      const detail = err instanceof Error && err.message ? ` (${err.message})` : '';
      setError(`Conversion failed${detail}. Try another image or a different target format.`);
    } finally {
      if (runIdRef.current === runId) setBusy(false);
    }
  }

  // Convert automatically (debounced) whenever the source, target format or quality changes.
  useEffect(() => {
    if (!source || !file) {
      runIdRef.current += 1;
      setResult(null);
      setBusy(false);
      return;
    }
    const runId = ++runIdRef.current;
    const info = convertTargetFormat(file.type, target);
    setError(null);
    setBusy(true);
    const timer = window.setTimeout(() => {
      if (runIdRef.current !== runId) return;
      void convertImage(source, info, quality, file.name, runId);
    }, 250);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, target, quality, file]);

  function resetAll() {
    runIdRef.current += 1;
    setFile(null);
    setSource(null);
    setResult(null);
    setBusy(false);
    setError(null);
  }

  function handleFile(next: File) {
    const mime = normalizeSourceMime(next.type);
    if (!mime) {
      resetAll();
      setError('That file type is not supported here. Choose a PNG, JPEG or WebP image.');
      return;
    }
    resetAll();
    setFile(next);
    setTarget(mime === 'image/webp' ? 'png' : 'webp');
  }

  useToolUsed('image-format-converter', Boolean(result));

  const previewSrc = result && resultUrl ? resultUrl : previewUrl;

  return (
    <div className="tool-panel">
      <FileDrop
        accept="image/png,image/jpeg,image/webp"
        onFile={handleFile}
        onClear={resetAll}
        file={file}
        maxSizeMB={20}
        hint="PNG, JPEG or WebP · converted in your browser · up to 20 MB."
      />

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field
          label="Convert to"
          htmlFor="ifc-target"
          hint={targetInfo ? `Output type: ${targetInfo.label} (${targetInfo.mime})` : 'Choose the format you want to save.'}
        >
          <select
            id="ifc-target"
            value={target}
            onChange={(event) => setTarget(event.target.value as ImageFormat)}
            className="select"
          >
            {IMAGE_FORMATS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>
        {targetInfo.lossy ? (
          <RangeField
            id="ifc-quality"
            label="Quality"
            value={quality}
            min={0.5}
            max={0.95}
            step={0.05}
            onChange={setQuality}
            display={`${Math.round(quality * 100)}%`}
            className="self-end"
          />
        ) : (
          <p className="self-end text-xs leading-relaxed text-slate-500">
            PNG is lossless, so there is no quality slider to tune.
          </p>
        )}
      </div>

      {target === 'jpeg' || (file && targetInfo.sameAsSource) ? (
        <div className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
          {target === 'jpeg' ? (
            <p className="rounded-lg bg-slate-50 px-3 py-2">
              <span className="font-semibold text-slate-800">Heads-up:</span> JPEG has no transparency. Transparent
              pixels are painted white before the image is exported.
            </p>
          ) : null}
          {file && targetInfo.sameAsSource ? (
            <p className="rounded-lg bg-slate-50 px-3 py-2">
              Your file is already {targetInfo.label}. Converting re-encodes it through the canvas, which can change
              its size or quality.
            </p>
          ) : null}
        </div>
      ) : null}

      <ErrorNote>{error}</ErrorNote>

      {busy && file ? (
        <p className="mt-3 text-sm text-slate-500" role="status" aria-live="polite">
          Converting to {targetInfo.label}…
        </p>
      ) : null}

      {result ? (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatCard
            className="col-span-2 sm:col-span-1"
            label="Source type"
            value={sourceLabel ?? '—'}
            hint={file ? formatBytes(file.size) : undefined}
          />
          <StatCard label="Target type" value={result.label} hint={result.mime} />
          <StatCard
            label="Output size"
            value={formatBytes(result.bytes)}
            hint={`Original: ${file ? formatBytes(file.size) : '—'}`}
          />
        </div>
      ) : null}

      {file ? (
        <div className="mt-5 flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center">
          <div className="flex min-h-[120px] flex-1 items-center justify-center overflow-hidden rounded-lg bg-white p-2">
            {previewSrc ? (
              <img
                src={previewSrc}
                alt={
                  result && resultUrl
                    ? `Preview of the converted ${result.label} image`
                    : `Preview of ${file.name}`
                }
                className="max-h-56 w-auto max-w-full rounded-lg object-contain"
              />
            ) : null}
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:w-52">
            {result ? (
              <>
                <DownloadButton
                  data={result.blob}
                  filename={result.filename}
                  mime={result.mime}
                  label={busy ? 'Converting…' : `Download ${result.label}`}
                  disabled={busy}
                  className="w-full"
                />
                <p className="text-center text-xs text-slate-500">Saves as {result.filename}</p>
              </>
            ) : (
              <p className="text-center text-xs text-slate-500">
                {busy ? 'The converted file will appear here.' : 'Pick a target format to see the converted file here.'}
              </p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
