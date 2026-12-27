'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ErrorNote,
  Field,
  FileDrop,
  OutputBox,
  SegmentedControl,
  StatCard,
  useToolUsed,
} from '@/components/tool-ui';
import { formatBytes, formatNumber } from '@/lib/utils';
import {
  altFromFilename,
  buildSnippet,
  dataUriStats,
  snippetFilename,
  type SnippetFormat,
} from '@/tools/image/image-to-base64';

const FORMAT_OPTIONS: Array<{ value: SnippetFormat; label: string }> = [
  { value: 'data-uri', label: 'Data URI' },
  { value: 'img', label: 'HTML <img>' },
  { value: 'css', label: 'CSS background' },
];

const FORMAT_LABELS: Record<SnippetFormat, string> = {
  'data-uri': 'Data URI output',
  img: 'HTML image tag',
  css: 'CSS background rule',
};

export default function ImageToBase64Tool() {
  const [file, setFile] = useState<File | null>(null);
  const [dataUri, setDataUri] = useState('');
  const [format, setFormat] = useState<SnippetFormat>('data-uri');
  const [alt, setAlt] = useState('Image');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const runIdRef = useRef(0);

  // Invalidate pending FileReader callbacks when the tool unmounts.
  useEffect(
    () => () => {
      runIdRef.current += 1;
    },
    [],
  );

  const stats = useMemo(() => (dataUri ? dataUriStats(dataUri) : null), [dataUri]);
  const output = useMemo(() => (dataUri ? buildSnippet(format, dataUri, alt) : ''), [dataUri, format, alt]);
  useToolUsed('image-to-base64', Boolean(dataUri));

  function resetAll() {
    runIdRef.current += 1;
    setFile(null);
    setDataUri('');
    setBusy(false);
    setError(null);
  }

  function handleFile(next: File) {
    if (!next.type.toLowerCase().startsWith('image/')) {
      resetAll();
      setError(
        `“${next.name}” is not an image file${
          next.type ? ` (detected type: ${next.type})` : ''
        }. Choose a PNG, JPEG, WebP, GIF, SVG, BMP or AVIF image.`,
      );
      return;
    }

    const runId = ++runIdRef.current;
    setFile(next);
    setDataUri('');
    setError(null);
    setBusy(true);
    setAlt(altFromFilename(next.name));

    const reader = new FileReader();
    reader.onload = () => {
      if (runIdRef.current !== runId) return;
      setBusy(false);
      if (typeof reader.result === 'string' && reader.result.startsWith('data:')) {
        setDataUri(reader.result);
      } else {
        setError('The file could not be read as a data URI. It may be corrupted or empty.');
      }
    };
    reader.onerror = () => {
      if (runIdRef.current !== runId) return;
      setBusy(false);
      setError('Reading this file failed. It may be corrupted or blocked by the browser.');
    };
    reader.onabort = () => {
      if (runIdRef.current !== runId) return;
      setBusy(false);
    };

    try {
      reader.readAsDataURL(next);
    } catch {
      if (runIdRef.current !== runId) return;
      setBusy(false);
      setError('This file could not be read. Try choosing it again.');
    }
  }

  return (
    <div className="tool-panel">
      <FileDrop
        accept="image/*"
        onFile={handleFile}
        onClear={resetAll}
        file={file}
        maxSizeMB={10}
        hint="PNG, JPEG, WebP, GIF, SVG, BMP or AVIF · read on your device · up to 10 MB."
      />

      <div className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-4">
        <div>
          <span className="label" id="i64-format-label">
            Output format
          </span>
          <SegmentedControl ariaLabel="Output format" value={format} onChange={setFormat} options={FORMAT_OPTIONS} />
        </div>
        {format === 'img' ? (
          <Field
            label="Alt text"
            htmlFor="i64-alt"
            className="w-full sm:w-72"
            hint="Quotes, ampersands and angle brackets are escaped automatically."
          >
            <input
              id="i64-alt"
              type="text"
              value={alt}
              onChange={(event) => setAlt(event.target.value)}
              placeholder="Describe the image"
              className="input"
            />
          </Field>
        ) : null}
      </div>

      <ErrorNote>{error}</ErrorNote>

      {dataUri && stats ? (
        <>
          <div className="mt-5 grid gap-4 md:grid-cols-[220px_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-2">
              <span className="label mb-0">Preview</span>
              <div className="flex min-h-[140px] items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                <img
                  src={dataUri}
                  alt={alt || 'Preview of the selected image'}
                  className="max-h-40 max-w-full object-contain"
                />
              </div>
              {file ? <p className="break-all text-center text-xs text-slate-500">{file.name}</p> : null}
            </div>
            <OutputBox
              label={FORMAT_LABELS[format]}
              value={output}
              filename={snippetFilename(file?.name ?? '')}
              downloadMime="text/plain;charset=utf-8"
              minHeight="min-h-[170px] max-h-[360px]"
              className="min-w-0"
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="MIME type" value={<span className="text-base sm:text-xl">{stats.mime}</span>} />
            <StatCard label="Base64 length" value={formatNumber(stats.base64Length)} hint="characters" />
            <StatCard
              label="Data URI size"
              value={`${(stats.dataUriBytes / 1024).toFixed(2)} KB`}
              hint={formatBytes(stats.dataUriBytes)}
            />
            <StatCard label="Original size" value={file ? formatBytes(file.size) : '—'} hint="File on disk" />
          </div>
        </>
      ) : (
        <>
          <p className="mt-5 text-sm text-slate-500" role="status" aria-live="polite">
            {busy
              ? 'Reading your image…'
              : 'Choose an image to turn it into a Base64 data URI, HTML tag or CSS rule.'}
          </p>
          <OutputBox
            className="mt-4"
            label="Output"
            value=""
            placeholder="Base64 output will appear here once you choose an image."
          />
        </>
      )}
    </div>
  );
}
