'use client';

import { useEffect, useRef, useState } from 'react';
import {
  DownloadButton,
  ErrorNote,
  FileDrop,
  RangeField,
  SegmentedControl,
  StatCard,
  useToolUsed,
} from '@/components/tool-ui';
import { formatBytes } from '@/lib/utils';
import {
  DEFAULT_MARGIN_PT,
  MAX_IMAGES,
  MAX_MARGIN_PT,
  MIN_MARGIN_PT,
  isDuplicateImage,
  moveItem,
  normalizeImageMime,
  planImagePage,
  pointsToMillimetres,
  suggestedPdfName,
  type ImagePageMode,
  type SupportedImageMime,
} from '@/tools/pdf/images-to-pdf';
import type { PDFDocument as PDFDocumentType, PDFImage } from 'pdf-lib';

interface ImageItem {
  id: string;
  file: File;
  name: string;
  size: number;
  mime: SupportedImageMime;
  width: number;
  height: number;
  previewUrl: string;
}

interface PdfResult {
  blob: Blob;
  bytes: number;
  images: number;
  filename: string;
}

const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';
const MAX_FILE_MB = 25;

/** Canvas limits used only when a WebP (or an unusual JPEG/PNG) has to be re-encoded in the browser. */
const MAX_CANVAS_SIDE = 8192;
const MAX_CANVAS_AREA = 16_000_000;

const MODE_OPTIONS: Array<{ value: ImagePageMode; label: string }> = [
  { value: 'fit', label: 'Fit page to image' },
  { value: 'a4', label: 'A4 pages with margins' },
];

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image could not be decoded'));
    img.src = src;
  });
}

/** Draw an image onto a white canvas and return baseline JPEG bytes. Used for WebP and as a fallback. */
async function rasterizeToJpeg(src: string, fallbackWidth: number, fallbackHeight: number): Promise<Uint8Array> {
  const img = await loadImageElement(src);
  const naturalWidth = img.naturalWidth || fallbackWidth;
  const naturalHeight = img.naturalHeight || fallbackHeight;
  const scale = Math.min(
    1,
    MAX_CANVAS_SIDE / Math.max(naturalWidth, naturalHeight),
    Math.sqrt(MAX_CANVAS_AREA / (naturalWidth * naturalHeight)),
  );
  const width = Math.max(1, Math.round(naturalWidth * scale));
  const height = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not available in this browser');
  // JPEG has no alpha channel, so paint white first instead of letting transparent areas turn black.
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  if (!blob) throw new Error('The browser could not encode this image as JPEG');
  return new Uint8Array(await blob.arrayBuffer());
}

/** Embed one picture into the pdf-lib document, choosing the right encoder for its format. */
async function embedImage(pdfDoc: PDFDocumentType, item: ImageItem): Promise<PDFImage> {
  if (item.mime === 'image/png') {
    try {
      return await pdfDoc.embedPng(new Uint8Array(await item.file.arrayBuffer()));
    } catch {
      // Unusual PNG variants (for example malformed or unsupported colour types) go through the canvas.
      return pdfDoc.embedJpg(await rasterizeToJpeg(item.previewUrl, item.width, item.height));
    }
  }

  if (item.mime === 'image/jpeg') {
    try {
      return await pdfDoc.embedJpg(new Uint8Array(await item.file.arrayBuffer()));
    } catch {
      // Progressive or CMYK JPEGs that pdf-lib rejects are redrawn by the browser first.
      return pdfDoc.embedJpg(await rasterizeToJpeg(item.previewUrl, item.width, item.height));
    }
  }

  // WebP has no pdf-lib encoder, so the browser decodes it and hands back JPEG bytes.
  return pdfDoc.embedJpg(await rasterizeToJpeg(item.previewUrl, item.width, item.height));
}

function mimeLabel(mime: SupportedImageMime): string {
  if (mime === 'image/jpeg') return 'JPG';
  if (mime === 'image/png') return 'PNG';
  return 'WebP';
}

export default function ImagesToPdfTool() {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [mode, setMode] = useState<ImagePageMode>('a4');
  const [margin, setMargin] = useState<number>(DEFAULT_MARGIN_PT);
  const [dropKey, setDropKey] = useState(0);

  const [addError, setAddError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [convertError, setConvertError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfResult | null>(null);

  // Mirror of the list so async handlers always see the latest items without stale closures.
  const itemsRef = useRef<ImageItem[]>([]);
  const idRef = useRef(0);
  const runIdRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      runIdRef.current += 1;
      for (const item of itemsRef.current) URL.revokeObjectURL(item.previewUrl);
      itemsRef.current = [];
    };
  }, []);

  function commitItems(next: ImageItem[]) {
    itemsRef.current = next;
    setImages(next);
  }

  function invalidateResult() {
    setResult(null);
    setConvertError(null);
  }

  async function handleAdd(next: File) {
    // Reset the dropzone's internal input after every pick so the same file can be chosen again.
    setDropKey((key) => key + 1);
    setAddError(null);
    invalidateResult();

    const mime = normalizeImageMime(next.type, next.name);
    if (!mime) {
      setAddError(`“${next.name}” is not a JPG, PNG or WebP image. Choose a file in one of those formats.`);
      return;
    }
    if (itemsRef.current.length >= MAX_IMAGES) {
      setAddError(
        `This converter takes up to ${MAX_IMAGES} images at a time. Remove a few, or build two PDFs and combine them.`,
      );
      return;
    }
    if (isDuplicateImage(itemsRef.current, { name: next.name, size: next.size })) {
      setAddError(`“${next.name}” is already in the list, so it was not added a second time.`);
      return;
    }

    const previewUrl = URL.createObjectURL(next);
    try {
      const img = await loadImageElement(previewUrl);
      if (!mountedRef.current) {
        URL.revokeObjectURL(previewUrl);
        return;
      }
      const width = img.naturalWidth;
      const height = img.naturalHeight;
      if (!width || !height) {
        URL.revokeObjectURL(previewUrl);
        setAddError(`“${next.name}” has no readable dimensions. Try re-saving it as a standard JPG or PNG.`);
        return;
      }
      // Re-check against the latest list: another file may have been added while this one decoded.
      if (itemsRef.current.length >= MAX_IMAGES) {
        URL.revokeObjectURL(previewUrl);
        setAddError(`This converter takes up to ${MAX_IMAGES} images at a time. Remove a few before adding more.`);
        return;
      }
      if (isDuplicateImage(itemsRef.current, { name: next.name, size: next.size })) {
        URL.revokeObjectURL(previewUrl);
        setAddError(`“${next.name}” is already in the list, so it was not added a second time.`);
        return;
      }
      const item: ImageItem = {
        id: `img-${Date.now()}-${(idRef.current += 1)}`,
        file: next,
        name: next.name,
        size: next.size,
        mime,
        width,
        height,
        previewUrl,
      };
      commitItems([...itemsRef.current, item]);
    } catch {
      URL.revokeObjectURL(previewUrl);
      if (!mountedRef.current) return;
      setAddError(
        `“${next.name}” could not be decoded as an image. It may be damaged, or renamed from another format.`,
      );
    }
  }

  function moveImage(index: number, delta: number) {
    if (busy) return;
    const from = index;
    const to = index + delta;
    const current = itemsRef.current;
    if (from < 0 || from >= current.length || to < 0 || to >= current.length) return;
    commitItems(moveItem(current, from, to));
    invalidateResult();
  }

  function removeImage(index: number) {
    if (busy) return;
    const item = itemsRef.current[index];
    if (!item) return;
    URL.revokeObjectURL(item.previewUrl);
    commitItems(itemsRef.current.filter((_, i) => i !== index));
    invalidateResult();
  }

  function clearAll() {
    if (busy) return;
    for (const item of itemsRef.current) URL.revokeObjectURL(item.previewUrl);
    commitItems([]);
    setAddError(null);
    invalidateResult();
  }

  function handleModeChange(next: ImagePageMode) {
    if (busy) return;
    setMode(next);
    invalidateResult();
  }

  function handleMarginChange(next: number) {
    if (busy) return;
    setMargin(next);
    invalidateResult();
  }

  async function convert() {
    const items = itemsRef.current;
    if (items.length === 0 || busy) return;
    const runId = ++runIdRef.current;
    setBusy(true);
    setProgress(0);
    setConvertError(null);
    setResult(null);

    try {
      // Loaded lazily so pdf-lib stays out of the initial page bundle.
      const { PDFDocument } = await import('pdf-lib');
      if (runIdRef.current !== runId) return;
      const pdfDoc = await PDFDocument.create();

      for (let index = 0; index < items.length; index += 1) {
        if (runIdRef.current !== runId) return;
        const item = items[index];
        setProgress(index + 1);
        const embedded = await embedImage(pdfDoc, item);
        if (runIdRef.current !== runId) return;
        const plan = planImagePage({
          imageWidth: item.width,
          imageHeight: item.height,
          mode,
          margin,
        });
        const page = pdfDoc.addPage([plan.pageWidth, plan.pageHeight]);
        page.drawImage(embedded, {
          x: plan.drawX,
          y: plan.drawY,
          width: plan.drawWidth,
          height: plan.drawHeight,
        });
        // Yield to the browser between pictures so the progress text can repaint.
        if (index < items.length - 1) {
          await new Promise<void>((resolve) => {
            window.setTimeout(resolve, 0);
          });
        }
      }

      const bytes = await pdfDoc.save();
      if (runIdRef.current !== runId) return;
      const blob = new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
      setResult({
        blob,
        bytes: blob.size,
        images: items.length,
        filename: suggestedPdfName(items.length),
      });
    } catch (err) {
      if (runIdRef.current !== runId) return;
      const raw = err instanceof Error && err.message ? err.message.slice(0, 120) : '';
      const detail = raw ? ` (${raw})` : '';
      setResult(null);
      setConvertError(
        `The PDF could not be built${detail}. Try removing the last image you added, or convert fewer pictures at once.`,
      );
    } finally {
      if (runIdRef.current === runId) setBusy(false);
    }
  }

  useToolUsed('images-to-pdf', Boolean(result));

  const count = images.length;
  const totalBytes = images.reduce((sum, item) => sum + item.size, 0);
  const percent = count > 0 ? Math.round((progress / count) * 100) : 0;

  return (
    <div className="tool-panel">
      <FileDrop
        key={dropKey}
        accept={IMAGE_ACCEPT}
        onFile={handleAdd}
        maxSizeMB={MAX_FILE_MB}
        hint={`JPG, PNG or WebP · up to ${MAX_FILE_MB} MB per image · pick files one at a time (max ${MAX_IMAGES}).`}
      />

      <ErrorNote>{addError}</ErrorNote>

      {count > 0 ? (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-600" role="status" aria-live="polite">
              <span className="font-semibold text-slate-900">{count}</span>{' '}
              {count === 1 ? 'image' : 'images'} ·{' '}
              <span className="font-semibold text-slate-900">{formatBytes(totalBytes)}</span> total
            </p>
            <button type="button" onClick={clearAll} disabled={busy} className="btn btn-ghost btn-sm">
              Clear all
            </button>
          </div>

          <ul className="mt-2 space-y-2" aria-label="Images in page order">
            {images.map((item, index) => (
              <li
                key={item.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <img
                    src={item.previewUrl}
                    alt=""
                    className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 bg-white object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900" title={item.name}>
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                      {formatBytes(item.size)} · {item.width} × {item.height} px · {mimeLabel(item.mime)}
                    </p>
                  </div>
                  <span className="badge shrink-0 bg-white text-slate-600 ring-1 ring-slate-200">
                    Page {index + 1}
                  </span>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => moveImage(index, -1)}
                    disabled={index === 0 || busy}
                    title={`Move ${item.name} up`}
                    className="btn btn-secondary btn-sm flex-1 sm:flex-none"
                  >
                    Move up
                  </button>
                  <button
                    type="button"
                    onClick={() => moveImage(index, 1)}
                    disabled={index === count - 1 || busy}
                    title={`Move ${item.name} down`}
                    className="btn btn-secondary btn-sm flex-1 sm:flex-none"
                  >
                    Move down
                  </button>
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    disabled={busy}
                    title={`Remove ${item.name}`}
                    className="btn btn-ghost btn-sm flex-1 text-red-600 hover:bg-red-50 hover:text-red-700 sm:flex-none"
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <fieldset disabled={busy} className="mt-5 min-w-0 rounded-xl border border-slate-200 bg-white p-4">
            <legend className="px-1 text-sm font-semibold text-slate-800">Page layout</legend>
            <span className="label">Page size</span>
            <SegmentedControl
              options={MODE_OPTIONS}
              value={mode}
              onChange={handleModeChange}
              ariaLabel="Page size"
            />
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              {mode === 'fit'
                ? 'Every PDF page matches the picture’s pixel box exactly (1 px = 1 pt), with no added borders or margins.'
                : 'Each picture is centred on an A4 sheet (595.28 × 841.89 pt). Portrait pictures get portrait pages, wide pictures get landscape pages.'}
            </p>
            {mode === 'a4' ? (
              <div className="mt-4 max-w-md">
                <RangeField
                  id="itp-margin"
                  label="Margin"
                  value={margin}
                  min={MIN_MARGIN_PT}
                  max={MAX_MARGIN_PT}
                  step={1}
                  onChange={handleMarginChange}
                  display={`${margin} pt · ${pointsToMillimetres(margin)} mm`}
                />
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                  72 pt equals 1 inch (25.4 mm). The image is scaled down to fit inside the margins and is never
                  cropped or stretched; margins apply only to A4 pages.
                </p>
              </div>
            ) : null}
          </fieldset>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={convert}
              disabled={count === 0 || busy}
              className="btn btn-primary w-full sm:w-auto"
            >
              {busy ? 'Building PDF…' : 'Convert to PDF'}
            </button>
            <span className="text-xs leading-relaxed text-slate-500">
              Pictures are embedded as PDF pages in the order listed above. Large photos can take a second or two
              each.
            </span>
          </div>

          {busy ? (
            <div className="mt-4" role="status" aria-live="polite">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                <span>
                  Embedding image {Math.max(1, progress)} of {count} on your device…
                </span>
                <span className="tabular-nums">{percent}%</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-brand-600 transition-[width] duration-200"
                  style={{ width: `${Math.max(4, percent)}%` }}
                />
              </div>
            </div>
          ) : null}

          <ErrorNote>{convertError}</ErrorNote>

          {result ? (
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4" aria-live="polite">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <StatCard label="Images" value={result.images} hint="One page each" />
                <StatCard label="Pages" value={result.images} hint="In list order" />
                <StatCard
                  className="col-span-2 sm:col-span-1"
                  label="PDF size"
                  value={formatBytes(result.bytes)}
                  hint={`From ${formatBytes(totalBytes)} of source images`}
                />
              </div>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                <DownloadButton
                  data={result.blob}
                  filename={result.filename}
                  mime="application/pdf"
                  label="Download PDF"
                  className="w-full sm:w-auto"
                />
                <p className="break-all text-xs text-slate-500">
                  Saves as <span className="font-medium text-slate-700">{result.filename}</span>
                </p>
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          Nothing is added yet. Pick a JPG, PNG or WebP file above and it appears here as the first page of your
          PDF. Your pictures are read inside this tab and are never sent anywhere.
        </p>
      )}
    </div>
  );
}
