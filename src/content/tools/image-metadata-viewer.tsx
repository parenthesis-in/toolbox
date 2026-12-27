'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ErrorNote, FileDrop, OutputBox, StatCard, useToolUsed } from '@/components/tool-ui';
import { formatBytes, formatNumber } from '@/lib/utils';
import {
  formatAspectRatio,
  formatExifDate,
  formatMimeLabel,
  groupExifEntries,
  megapixels,
  rawExifEntries,
} from '@/tools/image/image-metadata-viewer';

interface ImageDimensions {
  width: number;
  height: number;
}

type ViewerStatus = 'idle' | 'loading' | 'done';

function safeTimestamp(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '—';
  return formatExifDate(new Date(ms));
}

export default function ImageMetadataViewerTool() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [dims, setDims] = useState<ImageDimensions | null>(null);
  const [exifRecord, setExifRecord] = useState<Record<string, unknown> | null>(null);
  const [status, setStatus] = useState<ViewerStatus>('idle');
  const [decodeFailed, setDecodeFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const runIdRef = useRef(0);

  // Object URL for the preview only; revoked when the file changes or on unmount.
  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Decode dimensions with the browser and parse EXIF lazily on the device.
  useEffect(() => {
    if (!file) {
      setDims(null);
      setExifRecord(null);
      setStatus('idle');
      setDecodeFailed(false);
      return;
    }

    const runId = ++runIdRef.current;
    let cancelled = false;
    setDims(null);
    setExifRecord(null);
    setStatus('loading');
    setDecodeFailed(false);
    setError(null);

    const decodeUrl = URL.createObjectURL(file);
    let localDecodeFailed = false;

    const decode = new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        if (cancelled || runIdRef.current !== runId) {
          resolve();
          return;
        }
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          setDims({ width: img.naturalWidth, height: img.naturalHeight });
        } else {
          localDecodeFailed = true;
        }
        resolve();
      };
      img.onerror = () => {
        localDecodeFailed = true;
        resolve();
      };
      img.src = decodeUrl;
    });

    const readExif = (async () => {
      try {
        // Imported lazily so the EXIF parser stays out of the initial page bundle.
        const exifr = await import('exifr');
        const parser = exifr.default && typeof exifr.default.parse === 'function' ? exifr.default : exifr;
        const parsed: unknown = await parser.parse(file, true);
        if (cancelled || runIdRef.current !== runId) return;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const cleaned: Record<string, unknown> = {};
          for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
            if (key === 'errors') continue;
            if (value === undefined || value === null) continue;
            cleaned[key] = value;
          }
          if (Object.keys(cleaned).length > 0) setExifRecord(cleaned);
        }
      } catch {
        // No EXIF block, or a container exifr cannot read (WebP, GIF, SVG): shown as "no EXIF found".
      }
    })();

    void Promise.all([decode, readExif]).then(() => {
      if (cancelled || runIdRef.current !== runId) return;
      setStatus('done');
      setDecodeFailed(localDecodeFailed);
      if (localDecodeFailed) {
        setError(
          'Your browser could not decode this image or report its pixel dimensions, so the preview and size facts are unavailable. File details and any EXIF tags that could be read are shown below.',
        );
      }
    });

    return () => {
      cancelled = true;
      runIdRef.current += 1;
      URL.revokeObjectURL(decodeUrl);
    };
  }, [file]);

  const groups = useMemo(
    () => (exifRecord ? groupExifEntries(exifRecord).filter((group) => group.id !== 'other') : []),
    [exifRecord],
  );
  const rawEntries = useMemo(() => (exifRecord ? rawExifEntries(exifRecord) : []), [exifRecord]);
  const rawText = useMemo(
    () => rawEntries.map((entry) => `${entry.key}: ${entry.value}`).join('\n'),
    [rawEntries],
  );

  const hasExif = rawEntries.length > 0;
  const usageActive = Boolean(file) && status === 'done' && (dims !== null || hasExif);
  useToolUsed('image-metadata-viewer', usageActive);

  function handleClear() {
    setFile(null);
    setError(null);
  }

  function handleFile(next: File) {
    if (!next.type.toLowerCase().startsWith('image/')) {
      setFile(null);
      setError(
        `“${next.name}” does not look like an image file${
          next.type ? ` (detected type: ${next.type})` : ''
        }. Choose a JPEG, PNG, WebP, HEIC, AVIF or TIFF photo.`,
      );
      return;
    }
    setError(null);
    setFile(next);
  }

  const baseName = file ? file.name.replace(/\.[^.]+$/, '').trim() || 'image' : 'image';
  const rawFilename = `${baseName}-metadata.txt`;

  return (
    <div className="tool-panel">
      <FileDrop
        accept="image/*"
        onFile={handleFile}
        onClear={handleClear}
        file={file}
        maxSizeMB={30}
        hint="JPEG, PNG, WebP, HEIC, AVIF, TIFF and more · parsed on your device · up to 30 MB."
      />

      <ErrorNote>{error}</ErrorNote>

      {!file ? (
        <p className="mt-5 text-sm leading-relaxed text-slate-500">
          Choose an image to inspect its camera settings, capture details, GPS coordinates and file facts. Parsing
          runs locally in this tab.
        </p>
      ) : null}

      {file && status === 'loading' ? (
        <p className="mt-5 text-sm text-slate-500" role="status" aria-live="polite">
          Reading file facts and EXIF metadata on your device…
        </p>
      ) : null}

      {file && status === 'done' ? (
        <>
          <div className="mt-5 grid gap-4 md:grid-cols-[220px_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-2">
              <span className="label mb-0">Preview</span>
              <div className="flex min-h-[140px] items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                {previewUrl && !decodeFailed ? (
                  <img
                    src={previewUrl}
                    alt={`Preview of ${file.name}`}
                    className="max-h-52 max-w-full object-contain"
                  />
                ) : (
                  <span className="px-2 text-center text-xs text-slate-500">
                    Preview unavailable for this file
                  </span>
                )}
              </div>
            </div>

            <div className="min-w-0">
              <span className="label mb-0">File facts</span>
              <div className="mt-1.5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <StatCard
                  className="col-span-2 sm:col-span-3"
                  label="File name"
                  value={<span className="break-all text-base sm:text-lg">{file.name}</span>}
                  hint="Name as stored on your device"
                />
                <StatCard
                  label="File type"
                  value={<span className="break-words text-base sm:text-lg">{formatMimeLabel(file.type)}</span>}
                  hint={file.type || 'No MIME type reported'}
                />
                <StatCard
                  label="File size"
                  value={formatBytes(file.size)}
                  hint={`${formatNumber(file.size, 0)} bytes`}
                />
                <StatCard
                  label="Dimensions"
                  value={dims ? `${dims.width} × ${dims.height}` : '—'}
                  hint={dims ? 'pixels (width × height)' : 'Not decoded'}
                />
                <StatCard
                  label="Aspect ratio"
                  value={dims ? formatAspectRatio(dims.width, dims.height) : '—'}
                  hint="width : height"
                />
                <StatCard
                  label="Megapixels"
                  value={dims ? `${formatNumber(megapixels(dims.width, dims.height), 2)} MP` : '—'}
                  hint="1 MP = 1,000,000 pixels"
                />
                <StatCard
                  label="Last modified"
                  value={
                    <span className="text-base sm:text-xl">{safeTimestamp(file.lastModified)}</span>
                  }
                  hint="From your device clock"
                />
              </div>
            </div>
          </div>

          <aside
            aria-label="Privacy note"
            className="mt-5 rounded-xl border border-brand-200 bg-brand-50/60 px-4 py-3 text-sm leading-relaxed text-slate-700"
          >
            <p>
              <strong className="font-semibold text-slate-900">Privacy:</strong> This file was read inside your
              browser tab, and no bytes, file name or metadata left your device. EXIF blocks can nevertheless
              reveal GPS coordinates, device serial numbers and timestamps, so review this page before posting the
              original picture online.
            </p>
          </aside>

          {!hasExif ? (
            <div
              role="note"
              className="mt-5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm leading-relaxed text-slate-700"
            >
              <p className="font-semibold text-slate-900">
                This image has no EXIF metadata — here is what the file itself reveals.
              </p>
              <p className="mt-1">
                Camera settings, timestamps and GPS coordinates are often stripped by messaging apps, social
                networks, screenshot tools and image editors. The file facts above come from the file name, type,
                byte size and the pixels your browser decoded.
              </p>
            </div>
          ) : (
            <>
              <p className="mt-5 text-sm leading-relaxed text-slate-600">
                <strong className="font-semibold text-slate-900">
                  {rawEntries.length} metadata {rawEntries.length === 1 ? 'tag' : 'tags'} found.
                </strong>{' '}
                Tags are grouped by topic below, and every raw key and value is listed at the end so nothing is
                hidden.
              </p>

              {groups.length > 0 ? (
                <div className="mt-3 grid gap-4 lg:grid-cols-2">
                  {groups.map((group) => (
                    <section
                      key={group.id}
                      aria-labelledby={`exif-group-${group.id}`}
                      className="min-w-0 rounded-xl border border-slate-200 bg-white"
                    >
                      <h3
                        id={`exif-group-${group.id}`}
                        className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-800"
                      >
                        <span>{group.title}</span>
                        <span className="badge bg-white text-slate-600">
                          {group.entries.length} {group.entries.length === 1 ? 'tag' : 'tags'}
                        </span>
                      </h3>
                      <dl className="divide-y divide-slate-100">
                        {group.entries.map((entry) => (
                          <div
                            key={entry.key}
                            className="grid grid-cols-1 gap-0.5 px-4 py-2.5 text-sm sm:grid-cols-[190px_minmax(0,1fr)] sm:gap-4"
                          >
                            <dt className="font-medium text-slate-500" title={entry.key}>
                              {entry.label}
                            </dt>
                            <dd className="min-w-0 break-words text-slate-900">{entry.value}</dd>
                          </div>
                        ))}
                      </dl>
                    </section>
                  ))}
                </div>
              ) : null}

              <OutputBox
                className="mt-5"
                label={`Full raw EXIF tags (${rawEntries.length})`}
                value={rawText}
                filename={rawFilename}
                downloadMime="text/plain;charset=utf-8"
                copyLabel="Copy tags"
                minHeight="min-h-[180px] max-h-[420px]"
              />
            </>
          )}
        </>
      ) : null}
    </div>
  );
}
