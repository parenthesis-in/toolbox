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
  MAX_QUALITY,
  MIN_QUALITY,
  compressionSavings,
  compressedFileName,
  normalizeCompressionMime,
  parseMaxDimension,
  type CompressionSavings,
} from '@/tools/image/image-compressor';

interface CompressionResult {
  blob: Blob;
  filename: string;
  bytes: number;
  savings: CompressionSavings;
  keptOriginal: boolean;
}

export default function ImageCompressorTool() {
  const [file, setFile] = useState<File | null>(null);
  const [quality, setQuality] = useState(0.8);
  const [maxDimInput, setMaxDimInput] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [result, setResult] = useState<CompressionResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const runIdRef = useRef(0);

  const maxDim = useMemo(() => parseMaxDimension(maxDimInput), [maxDimInput]);

  // Object URL for the preview; revoked when the file changes or the tool unmounts.
  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Invalidate in-flight compressions on unmount.
  useEffect(
    () => () => {
      runIdRef.current += 1;
    },
    [],
  );

  async function runCompression(source: File, q: number, maxDimValue: number | undefined, runId: number) {
    setBusy(true);
    setProgress(0);
    setError(null);
    try {
      // Loaded lazily so the compression engine stays out of the initial page bundle.
      const imageCompression = (await import('browser-image-compression')).default;
      const compressed = await imageCompression(source, {
        initialQuality: q,
        maxWidthOrHeight: maxDimValue || undefined,
        // Keep compression on this device only: the library's built-in worker
        // mode fetches its worker script from a third-party CDN, which our CSP
        // and privacy promise both forbid. Main-thread canvas encoding is local.
        useWebWorker: false,
        fileType: source.type,
        alwaysKeepResolution: !maxDimValue,
        onProgress: (value) => {
          if (runIdRef.current === runId) {
            setProgress(Math.min(100, Math.max(0, Math.round(value))));
          }
        },
      });
      if (runIdRef.current !== runId) return;

      const savings = compressionSavings(source.size, compressed.size);
      const keptOriginal = savings.keepOriginal;
      setResult({
        blob: keptOriginal ? source : compressed,
        filename: keptOriginal ? source.name : compressedFileName(source.name, source.type),
        bytes: keptOriginal ? source.size : compressed.size,
        savings,
        keptOriginal,
      });
    } catch (err) {
      if (runIdRef.current !== runId) return;
      const detail = err instanceof Error && err.message ? ` (${err.message.slice(0, 140)})` : '';
      setResult(null);
      setError(`This image could not be compressed${detail}. Try another PNG, JPEG or WebP file.`);
    } finally {
      if (runIdRef.current === runId) setBusy(false);
    }
  }

  // Recompress automatically (debounced) whenever the file or a valid option changes.
  useEffect(() => {
    if (!file) return;
    if (!maxDim.ok) {
      runIdRef.current += 1;
      setBusy(false);
      setResult(null);
      return;
    }
    const runId = ++runIdRef.current;
    setError(null);
    setBusy(true);
    setProgress(0);
    const timer = window.setTimeout(() => {
      if (runIdRef.current !== runId) return;
      void runCompression(file, quality, maxDim.value, runId);
    }, 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, quality, maxDim]);

  function resetDerived() {
    runIdRef.current += 1;
    setResult(null);
    setError(null);
    setBusy(false);
    setProgress(0);
  }

  function handleFile(next: File) {
    const mime = normalizeCompressionMime(next.type);
    if (!mime) {
      resetDerived();
      setFile(null);
      setError('That file type is not supported here. Choose a PNG, JPEG or WebP image.');
      return;
    }
    resetDerived();
    // Normalise aliases such as image/jpg so the encoder and the saved extension agree.
    setFile(next.type === mime ? next : new File([next], next.name, { type: mime, lastModified: next.lastModified }));
  }

  function handleClear() {
    resetDerived();
    setFile(null);
  }

  function compressNow() {
    if (!file || !maxDim.ok) return;
    const runId = ++runIdRef.current;
    void runCompression(file, quality, maxDim.value, runId);
  }

  useToolUsed('image-compressor', Boolean(result));

  const canCompress = Boolean(file) && maxDim.ok;

  return (
    <div className="tool-panel">
      <FileDrop
        accept="image/png,image/jpeg,image/webp"
        onFile={handleFile}
        onClear={handleClear}
        file={file}
        maxSizeMB={20}
        hint="PNG, JPEG or WebP · compressed on your device · up to 20 MB."
      />

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <RangeField
          id="ic-quality"
          label="Quality"
          value={quality}
          min={MIN_QUALITY}
          max={MAX_QUALITY}
          step={0.05}
          onChange={setQuality}
          display={`${Math.round(quality * 100)}%`}
        />
        <Field
          label="Max width or height (px)"
          htmlFor="ic-maxdim"
          optional
          hint="The longest side is scaled down to this value. Leave empty to keep the original dimensions."
        >
          <input
            id="ic-maxdim"
            type="number"
            inputMode="numeric"
            min={1}
            max={10000}
            step={1}
            value={maxDimInput}
            onChange={(event) => setMaxDimInput(event.target.value)}
            placeholder="e.g. 1600"
            aria-invalid={!maxDim.ok || undefined}
            className="input"
          />
        </Field>
      </div>
      <ErrorNote>{!maxDim.ok ? maxDim.error : null}</ErrorNote>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" onClick={compressNow} disabled={!canCompress || busy}>
          {busy ? 'Compressing…' : 'Compress image'}
        </button>
        <span className="text-xs text-slate-500">
          Lower quality means a smaller file. Photos usually shrink far more than flat PNG graphics.
        </span>
      </div>

      {busy ? (
        <div className="mt-4" role="status" aria-live="polite">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <span>Compressing on your device…</span>
            <span className="tabular-nums">{progress}%</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-brand-600 transition-[width] duration-200"
              style={{ width: `${Math.max(4, progress)}%` }}
            />
          </div>
        </div>
      ) : null}

      <ErrorNote>{error}</ErrorNote>

      {result ? (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatCard label="Original size" value={formatBytes(result.savings.originalBytes)} />
          <StatCard
            label="Compressed size"
            value={formatBytes(result.savings.compressedBytes)}
            hint={result.keptOriginal ? 'Recompressed copy' : `${Math.round(quality * 100)}% quality`}
          />
          <StatCard
            className="col-span-2 sm:col-span-1"
            label="Savings"
            value={result.savings.isLarger ? `-${Math.abs(result.savings.percent)}%` : `${result.savings.percent}%`}
            hint={
              result.savings.isLarger
                ? `${formatBytes(Math.abs(result.savings.savedBytes))} larger than the original`
                : `${formatBytes(result.savings.savedBytes)} smaller`
            }
          />
        </div>
      ) : null}

      {result?.keptOriginal ? (
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm leading-relaxed text-amber-800">
          {result.savings.isLarger
            ? `The recompressed copy (${formatBytes(result.savings.compressedBytes)}) came out larger than your original (${formatBytes(result.savings.originalBytes)}), so the download keeps the smaller original file unchanged.`
            : `Compression did not shrink this file, so the download keeps your original ${formatBytes(result.savings.originalBytes)} file unchanged. Try a lower quality or a smaller maximum dimension.`}
        </p>
      ) : null}

      {file ? (
        <div className="mt-5 flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center">
          <div className="flex min-h-[120px] flex-1 items-center justify-center overflow-hidden rounded-lg bg-white p-2">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={`Preview of ${file.name}`}
                className="max-h-56 w-auto max-w-full rounded-lg object-contain"
              />
            ) : null}
          </div>
          {result ? (
            <div className="flex shrink-0 flex-col gap-2 sm:w-52">
              <DownloadButton
                data={result.blob}
                filename={result.filename}
                mime={result.blob.type || 'application/octet-stream'}
                label={result.keptOriginal ? 'Download original' : 'Download compressed'}
                disabled={busy}
                className="w-full"
              />
              <p className="text-center text-xs text-slate-500">Saves as {result.filename}</p>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
