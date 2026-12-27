'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DownloadButton,
  ErrorNote,
  Field,
  FileDrop,
  RangeField,
  SegmentedControl,
  StatCard,
  useToolUsed,
} from '@/components/tool-ui';
import { trackEvent } from '@/lib/analytics';
import { withBase } from '@/lib/site';
import { formatBytes } from '@/lib/utils';
import { createZip } from '@/tools/image/favicon-generator';
import {
  CORRUPT_PDF_MESSAGE,
  parsePageSelection,
  pdfErrorMessage,
  summarisePages,
} from '@/tools/pdf/pdf-page-extractor';
import {
  MAX_RENDER_PAGES,
  capPageSelection,
  dpiToScale,
  dpiToScaleLabel,
  fitScaleToCanvas,
  imageNameForPage,
  outputMime,
  zipNameFor,
  type ImageFormat,
} from '@/tools/pdf/pdf-to-images';
import type { PDFDocumentLoadingTask } from 'pdfjs-dist';

interface RenderedPage {
  page: number;
  filename: string;
  blob: Blob;
  bytes: number;
  width: number;
  height: number;
  /** Object URL of the encoded image, also used for the result thumbnail. */
  url: string;
}

interface ZipResult {
  blob: Blob;
  filename: string;
  bytes: number;
}

interface RenderProgress {
  /** Pages finished so far. */
  done: number;
  total: number;
  /** 1-based PDF page currently being drawn. */
  current: number;
}

interface SelectionPlan {
  pages: number[];
  requested: number;
  dropped: number;
  error: string | null;
  summary: string;
}

type DpiPreset = '72' | '150' | '300';

const PDF_ACCEPT = 'application/pdf,.pdf';
const MAX_FILE_MB = 50;
const DEFAULT_DPI: DpiPreset = '150';
const DEFAULT_QUALITY = 85;
const MIN_QUALITY = 40;
const MAX_QUALITY = 100;

const FORMAT_OPTIONS: Array<{ value: ImageFormat; label: string }> = [
  { value: 'png', label: 'PNG' },
  { value: 'jpeg', label: 'JPEG' },
  { value: 'webp', label: 'WebP' },
];

const FORMAT_LABEL: Record<ImageFormat, string> = { png: 'PNG', jpeg: 'JPEG', webp: 'WebP' };

const DPI_OPTIONS: Array<{ value: DpiPreset; label: string }> = [
  { value: '72', label: '72 DPI' },
  { value: '150', label: '150 DPI' },
  { value: '300', label: '300 DPI' },
];

/** Raised by this tool's own rendering pipeline, so its message is shown as written. */
class RenderError extends Error {}

function revokeUrls(urls: readonly string[]): void {
  for (const url of urls) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      /* the URL was already released */
    }
  }
}

export default function PdfToImagesTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [reading, setReading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [format, setFormat] = useState<ImageFormat>('png');
  const [dpiPreset, setDpiPreset] = useState<DpiPreset>(DEFAULT_DPI);
  const [quality, setQuality] = useState(DEFAULT_QUALITY);
  const [selection, setSelection] = useState('');

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<RenderProgress | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [results, setResults] = useState<RenderedPage[]>([]);
  const [zip, setZip] = useState<ZipResult | null>(null);

  // One counter invalidates page-count reads and render runs when the file changes,
  // the user resets the tool, or the component unmounts.
  const runIdRef = useRef(0);
  const taskRef = useRef<PDFDocumentLoadingTask | null>(null);
  const urlsRef = useRef<string[]>([]);

  useEffect(
    () => () => {
      runIdRef.current += 1;
      const task = taskRef.current;
      taskRef.current = null;
      if (task) {
        try {
          void task.destroy().catch(() => {});
        } catch {
          /* the worker is already gone */
        }
      }
      revokeUrls(urlsRef.current);
      urlsRef.current = [];
    },
    [],
  );

  function clearResults() {
    revokeUrls(urlsRef.current);
    urlsRef.current = [];
    setResults([]);
    setZip(null);
  }

  /** Bump the run counter and tear down any pdf.js worker still rendering for an older run. */
  function cancelActiveTask() {
    runIdRef.current += 1;
    const task = taskRef.current;
    taskRef.current = null;
    if (task) {
      try {
        void task.destroy().catch(() => {});
      } catch {
        /* the worker is already gone */
      }
    }
  }

  async function handleFile(next: File) {
    cancelActiveTask();
    clearResults();
    const readId = ++runIdRef.current;
    setFile(next);
    setPageCount(null);
    setReading(true);
    setLoadError(null);
    setSelection('');
    setRunError(null);
    setBusy(false);
    setProgress(null);

    try {
      const buffer = await next.arrayBuffer();
      if (runIdRef.current !== readId) return;
      // Imported lazily so pdf-lib stays out of the initial page bundle.
      const { PDFDocument } = await import('pdf-lib');
      if (runIdRef.current !== readId) return;
      let count: number;
      try {
        const doc = await PDFDocument.load(buffer);
        count = doc.getPageCount();
      } catch (readError) {
        if (runIdRef.current !== readId) return;
        setLoadError(pdfErrorMessage(readError));
        trackEvent('error_occurred', { tool: 'pdf-to-images', reason: 'pdf_load_failed' });
        return;
      }
      if (runIdRef.current !== readId) return;
      if (count < 1) {
        setLoadError(CORRUPT_PDF_MESSAGE);
        return;
      }
      setPageCount(count);
    } catch {
      if (runIdRef.current !== readId) return;
      setLoadError(CORRUPT_PDF_MESSAGE);
    } finally {
      if (runIdRef.current === readId) setReading(false);
    }
  }

  function clearAll() {
    cancelActiveTask();
    clearResults();
    setFile(null);
    setPageCount(null);
    setReading(false);
    setLoadError(null);
    setSelection('');
    setFormat('png');
    setDpiPreset(DEFAULT_DPI);
    setQuality(DEFAULT_QUALITY);
    setBusy(false);
    setProgress(null);
    setRunError(null);
  }

  function invalidateOutput() {
    if (busy) return;
    clearResults();
    setRunError(null);
  }

  function changeFormat(next: ImageFormat) {
    if (next === format || busy) return;
    setFormat(next);
    invalidateOutput();
  }

  function changeDpi(next: DpiPreset) {
    if (next === dpiPreset || busy) return;
    setDpiPreset(next);
    invalidateOutput();
  }

  function changeQuality(next: number) {
    if (busy) return;
    setQuality(next);
    invalidateOutput();
  }

  function changeSelection(value: string) {
    if (busy) return;
    setSelection(value);
    invalidateOutput();
  }

  const plan = useMemo<SelectionPlan | null>(() => {
    if (pageCount === null) return null;
    const raw = selection.trim();
    if (raw === '') {
      const everyPage = Array.from({ length: pageCount }, (_, index) => index + 1);
      const capped = capPageSelection(everyPage, MAX_RENDER_PAGES);
      return {
        pages: capped.pages,
        requested: capped.pages.length + capped.dropped,
        dropped: capped.dropped,
        error: null,
        summary: summarisePages(capped.pages),
      };
    }
    const parsed = parsePageSelection(selection, pageCount);
    if ('error' in parsed) {
      return { pages: [], requested: 0, dropped: 0, error: parsed.error, summary: '' };
    }
    const capped = capPageSelection(parsed.pages, MAX_RENDER_PAGES);
    return {
      pages: capped.pages,
      requested: parsed.pages.length,
      dropped: capped.dropped,
      error: null,
      summary: summarisePages(capped.pages),
    };
  }, [pageCount, selection]);

  async function convert() {
    if (!file || pageCount === null || !plan || plan.error || busy || reading) return;
    const pages = plan.pages;
    if (pages.length === 0) {
      setRunError(`Enter at least one page number or range, or leave the box empty to render the first ${MAX_RENDER_PAGES} pages.`);
      return;
    }

    cancelActiveTask();
    clearResults();
    const runId = ++runIdRef.current;
    setBusy(true);
    setRunError(null);
    setProgress({ done: 0, total: pages.length, current: pages[0] });

    const produced: RenderedPage[] = [];
    let loadingTask: PDFDocumentLoadingTask | null = null;

    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (runIdRef.current !== runId) return;
      const pdfjs = await import('pdfjs-dist');
      if (runIdRef.current !== runId) return;
      pdfjs.GlobalWorkerOptions.workerSrc = withBase('/pdf.worker.min.mjs');
      // pdf.js may transfer (detach) the buffer it is handed, so pass a private copy.
      const task = pdfjs.getDocument({ data: bytes.slice() });
      loadingTask = task;
      taskRef.current = task;
      const doc = await task.promise;
      if (runIdRef.current !== runId) return;

      const mime = outputMime(format);
      const requestedScale = dpiToScale(Number(dpiPreset));
      const qualityArg = mime === 'image/png' ? undefined : quality / 100;

      for (let index = 0; index < pages.length; index += 1) {
        if (runIdRef.current !== runId) return;
        const pageNumber = pages[index];
        setProgress({ done: index, total: pages.length, current: pageNumber });

        const page = await doc.getPage(pageNumber);
        if (runIdRef.current !== runId) {
          page.cleanup();
          return;
        }
        const baseViewport = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({
          scale: fitScaleToCanvas(baseViewport.width, baseViewport.height, requestedScale),
        });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));
        const context = canvas.getContext('2d');
        if (!context) throw new RenderError('This browser did not provide a 2D canvas context.');
        // PDF pages are transparent by default and JPEG has no alpha channel, so start from white.
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({ canvas, canvasContext: context, viewport }).promise;
        page.cleanup();
        if (runIdRef.current !== runId) return;

        const blob = await new Promise<Blob | null>((resolve) => {
          canvas.toBlob(resolve, mime, qualityArg);
        });
        if (runIdRef.current !== runId) return;
        if (!blob) throw new RenderError(`This browser could not encode page ${pageNumber} as ${FORMAT_LABEL[format]}.`);
        if (blob.type && blob.type !== mime) {
          throw new RenderError(
            `This browser saved page ${pageNumber} as ${blob.type} instead of ${FORMAT_LABEL[format]}. Pick PNG or JPEG for this browser.`,
          );
        }

        const url = URL.createObjectURL(blob);
        urlsRef.current.push(url);
        produced.push({
          page: pageNumber,
          filename: imageNameForPage(file.name, pageNumber, mime),
          blob,
          bytes: blob.size,
          width: canvas.width,
          height: canvas.height,
          url,
        });
        setResults(produced.slice());
        setProgress({ done: index + 1, total: pages.length, current: pageNumber });

        // Free the canvas backing store, then yield so the progress text can repaint.
        canvas.width = 0;
        canvas.height = 0;
        await new Promise<void>((resolve) => {
          window.setTimeout(resolve, 0);
        });
      }

      if (runIdRef.current !== runId) return;
      const entries = await Promise.all(
        produced.map(async (item) => ({
          name: item.filename,
          data: new Uint8Array(await item.blob.arrayBuffer()),
        })),
      );
      if (runIdRef.current !== runId) return;
      const zipBytes = createZip(entries);
      const zipBlob = new Blob([zipBytes as unknown as BlobPart], { type: 'application/zip' });
      setZip({ blob: zipBlob, filename: zipNameFor(file.name), bytes: zipBlob.size });
    } catch (error) {
      if (runIdRef.current !== runId) return; // cancelled or superseded by a newer run
      setRunError(error instanceof RenderError ? error.message : pdfErrorMessage(error));
      trackEvent('error_occurred', { tool: 'pdf-to-images', reason: 'render_failed' });
    } finally {
      if (loadingTask) {
        try {
          await loadingTask.destroy();
        } catch {
          /* the worker was already torn down by a cancel */
        }
      }
      if (taskRef.current === loadingTask) taskRef.current = null;
      if (runIdRef.current === runId) {
        setBusy(false);
        setProgress(null);
      }
    }
  }

  useToolUsed('pdf-to-images', results.length > 0);

  const dpi = Number(dpiPreset);
  const formatName = FORMAT_LABEL[format];
  const percent = progress && progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;
  const totalResultBytes = results.reduce((sum, item) => sum + item.bytes, 0);
  const canConvert = pageCount !== null && plan !== null && !plan.error && plan.pages.length > 0 && !busy && !reading;

  return (
    <div className="tool-panel">
      <FileDrop
        accept={PDF_ACCEPT}
        onFile={(next) => void handleFile(next)}
        onClear={clearAll}
        file={file}
        maxSizeMB={MAX_FILE_MB}
        hint="One PDF · up to 50 MB · pages are rendered in your browser · nothing is uploaded."
      />

      {reading ? (
        <p className="mt-4 text-sm text-slate-500" role="status" aria-live="polite">
          Reading your PDF and counting pages…
        </p>
      ) : null}

      {loadError ? (
        <div className="mt-4">
          <ErrorNote className="mt-0">{loadError}</ErrorNote>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Use Change above to pick another file. Password-protected PDFs need their protection removed before they
            can be rendered.
          </p>
        </div>
      ) : null}

      {pageCount !== null && plan ? (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatCard
              label="Pages in PDF"
              value={pageCount}
              hint={pageCount === 1 ? 'single-page document' : 'available to render'}
            />
            <StatCard label="File size" value={formatBytes(file?.size ?? 0)} hint="original PDF, left untouched" />
            <StatCard
              className="col-span-2 sm:col-span-1"
              label="Images to render"
              value={plan.error ? '—' : plan.pages.length}
              hint={plan.error ? 'fix the page list below' : `${formatName} at ${dpi} DPI (${dpiToScaleLabel(dpi)})`}
            />
          </div>

          <fieldset disabled={busy} className="mt-5 min-w-0 rounded-xl border border-slate-200 bg-white p-4">
            <legend className="px-1 text-sm font-semibold text-slate-800">Image settings</legend>

            <div>
              <span className="label">Image format</span>
              <SegmentedControl
                options={FORMAT_OPTIONS}
                value={format}
                onChange={changeFormat}
                ariaLabel="Image format"
              />
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                {format === 'png'
                  ? 'PNG is lossless and keeps text and line art crisp, but the files are larger.'
                  : format === 'jpeg'
                    ? 'JPEG produces small files for scanned or photo-heavy pages and has no transparency.'
                    : 'WebP is compact for both text and photos and is supported by current browsers.'}
              </p>
            </div>

            <div className="mt-4">
              <span className="label">Resolution</span>
              <SegmentedControl options={DPI_OPTIONS} value={dpiPreset} onChange={changeDpi} ariaLabel="Resolution" />
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Scale = DPI ÷ 72, so 72 DPI renders at {dpiToScaleLabel(72)}, 150 DPI at {dpiToScaleLabel(150)} and 300
                DPI at {dpiToScaleLabel(300)}. An A4 page at 300 DPI comes out at roughly 2480 × 3508 pixels.
              </p>
            </div>

            {format !== 'png' ? (
              <div className="mt-4 max-w-md">
                <RangeField
                  id="pti-quality"
                  label="Image quality"
                  value={quality}
                  min={MIN_QUALITY}
                  max={MAX_QUALITY}
                  step={5}
                  onChange={changeQuality}
                  display={`${quality}%`}
                />
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                  Applies to {formatName} output. 85% is a good balance; lower values shrink files, higher values keep
                  fine detail.
                </p>
              </div>
            ) : (
              <p className="mt-4 text-xs leading-relaxed text-slate-500">
                PNG is lossless, so the quality slider does not apply.
              </p>
            )}

            <Field
              className="mt-4"
              label="Pages to render"
              htmlFor="pti-pages"
              hint={`Leave this empty to render every page (up to ${MAX_RENDER_PAGES} per run), or type pages and ranges like 1-3, 5, 8. Pages come out in the order you type.`}
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  id="pti-pages"
                  type="text"
                  inputMode="text"
                  autoComplete="off"
                  spellCheck={false}
                  value={selection}
                  onChange={(event) => changeSelection(event.target.value)}
                  placeholder={`All pages (max ${MAX_RENDER_PAGES})`}
                  aria-invalid={Boolean(plan.error) || undefined}
                  aria-describedby="pti-pages-hint"
                  className="input font-mono sm:flex-1"
                />
                <button
                  type="button"
                  onClick={() => changeSelection('')}
                  disabled={busy || selection === ''}
                  className="btn btn-secondary btn-sm w-full sm:w-auto"
                >
                  All pages
                </button>
              </div>
            </Field>

            <p className="mt-3 text-xs leading-relaxed text-slate-500" role="status" aria-live="polite">
              {plan.error
                ? 'Fix the page list to see how many images will be made.'
                : plan.pages.length === 0
                  ? 'No pages selected yet.'
                  : `${plan.summary} · ${plan.pages.length} ${plan.pages.length === 1 ? 'image' : 'images'} at ${dpi} DPI.`}
              {!plan.error && plan.dropped > 0
                ? ` Only the first ${MAX_RENDER_PAGES} of ${plan.requested} selected pages will be rendered; run the rest in a second pass.`
                : ''}
            </p>
          </fieldset>

          <ErrorNote>{plan.error ?? runError}</ErrorNote>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <button
              type="button"
              className="btn btn-primary w-full sm:w-auto"
              onClick={() => void convert()}
              disabled={!canConvert}
            >
              {busy ? 'Rendering…' : 'Convert to images'}
            </button>
            <button type="button" className="btn btn-secondary w-full sm:w-auto" onClick={clearAll}>
              {busy ? 'Cancel' : 'Reset'}
            </button>
            <span className="text-xs leading-relaxed text-slate-500">
              Each selected page becomes one image, drawn one at a time to keep memory use low.
            </span>
          </div>

          {busy && progress ? (
            <div className="mt-4" role="status" aria-live="polite">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs font-medium text-slate-600">
                <span>
                  Rendering page {Math.min(progress.done + 1, progress.total)} of {progress.total}… (PDF page{' '}
                  {progress.current})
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

          {results.length > 0 ? (
            <section className="mt-5" aria-label="Rendered images">
              <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900" role="status" aria-live="polite">
                    {busy && progress
                      ? `${results.length} of ${progress.total} images ready…`
                      : `${results.length} ${results.length === 1 ? 'image' : 'images'} ready`}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                    {formatBytes(totalResultBytes)} in total · {formatName} · {dpi} DPI
                    {!busy && plan.dropped > 0 ? ` · first ${MAX_RENDER_PAGES} of ${plan.requested} selected pages` : ''}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-1 sm:items-end">
                  <DownloadButton
                    data={zip?.blob ?? ''}
                    filename={zip?.filename ?? zipNameFor(file?.name ?? '')}
                    mime="application/zip"
                    label="Download all (.zip)"
                    disabled={!zip || busy}
                    className="w-full sm:w-auto"
                  />
                  {zip ? (
                    <span className="break-all text-xs text-slate-500">
                      {zip.filename} · {formatBytes(zip.bytes)}
                    </span>
                  ) : busy ? (
                    <span className="text-xs text-slate-500">The ZIP is packed once the last page finishes.</span>
                  ) : null}
                </div>
              </div>

              <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {results.map((item) => (
                  <li
                    key={item.page}
                    className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
                  >
                    <div className="flex h-44 items-center justify-center overflow-hidden border-b border-slate-100 bg-slate-50 p-2">
                      <img
                        src={item.url}
                        alt={`PDF page ${item.page} rendered as ${formatName}`}
                        className="max-h-full max-w-full rounded-sm bg-white object-contain shadow-sm"
                      />
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900" title={item.filename}>
                          {item.filename}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Page {item.page} · {item.width} × {item.height} px · {formatBytes(item.bytes)}
                        </p>
                      </div>
                      <DownloadButton
                        data={item.blob}
                        filename={item.filename}
                        mime={item.blob.type}
                        label="Download image"
                        className="mt-auto w-full"
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
