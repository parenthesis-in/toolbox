'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckboxField,
  DownloadButton,
  ErrorNote,
  Field,
  FileDrop,
  StatCard,
  useToolUsed,
} from '@/components/tool-ui';
import { withBase } from '@/lib/site';
import { formatBytes } from '@/lib/utils';
import {
  CORRUPT_PDF_MESSAGE,
  extractedName,
  parsePageSelection,
  pdfErrorMessage,
  summarisePages,
} from '@/tools/pdf/pdf-page-extractor';
import type { PDFDocumentLoadingTask } from 'pdfjs-dist';

interface Thumbnail {
  page: number;
  url: string;
  width: number;
  height: number;
}

interface ExtractedResult {
  blob: Blob;
  bytes: number;
  pages: number[];
  filename: string;
  summary: string;
}

/** Only the first pages are rendered as previews so huge documents stay responsive. */
const MAX_THUMBS = 24;
const THUMB_SCALE = 0.4;
const PDF_ACCEPT = 'application/pdf,.pdf';

export default function PdfPageExtractorTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [reading, setReading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selection, setSelection] = useState('');
  const [showThumbs, setShowThumbs] = useState(true);
  const [thumbs, setThumbs] = useState<Thumbnail[]>([]);
  const [thumbsNote, setThumbsNote] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [result, setResult] = useState<ExtractedResult | null>(null);

  // Invalidates in-flight reads, previews and extractions when the file changes or the tool unmounts.
  const runIdRef = useRef(0);

  useEffect(
    () => () => {
      runIdRef.current += 1;
    },
    [],
  );

  /** Read the PDF header with pdf-lib (loaded on demand) to learn its page count. */
  async function handleFile(next: File) {
    const runId = ++runIdRef.current;
    setFile(next);
    setPageCount(null);
    setReading(true);
    setLoadError(null);
    setSelection('');
    setThumbs([]);
    setThumbsNote(null);
    setBusy(false);
    setExtractError(null);
    setResult(null);

    try {
      const buffer = await next.arrayBuffer();
      if (runIdRef.current !== runId) return;
      const { PDFDocument } = await import('pdf-lib');
      if (runIdRef.current !== runId) return;
      let count: number;
      try {
        const doc = await PDFDocument.load(buffer);
        count = doc.getPageCount();
      } catch (err) {
        if (runIdRef.current !== runId) return;
        setLoadError(pdfErrorMessage(err));
        return;
      }
      if (runIdRef.current !== runId) return;
      if (count < 1) {
        setLoadError('This PDF has no pages to extract.');
        return;
      }
      setPageCount(count);
      setSelection(count === 1 ? '1' : `1-${count}`);
    } catch {
      if (runIdRef.current !== runId) return;
      setLoadError(CORRUPT_PDF_MESSAGE);
    } finally {
      if (runIdRef.current === runId) setReading(false);
    }
  }

  function resetAll() {
    runIdRef.current += 1;
    setFile(null);
    setPageCount(null);
    setReading(false);
    setLoadError(null);
    setSelection('');
    setShowThumbs(true);
    setThumbs([]);
    setThumbsNote(null);
    setBusy(false);
    setExtractError(null);
    setResult(null);
  }

  // Optional page previews. pdf.js is fetched only when previews are shown, and every
  // failure here is swallowed: thumbnails never block extracting pages.
  useEffect(() => {
    if (!file || pageCount === null || !showThumbs) {
      setThumbs([]);
      setThumbsNote(null);
      return;
    }

    let cancelled = false;
    let loadingTask: PDFDocumentLoadingTask | null = null;
    setThumbs([]);
    setThumbsNote('Rendering page previews…');

    (async () => {
      try {
        // Pass a private copy of the bytes: pdf.js may detach the buffer when handing it to its worker.
        const buffer = await file.arrayBuffer();
        if (cancelled) return;
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = withBase('/pdf.worker.min.mjs');
        const task = pdfjs.getDocument({ data: new Uint8Array(buffer) });
        loadingTask = task;
        const doc = await task.promise;
        if (cancelled) return;

        const limit = Math.min(pageCount, MAX_THUMBS);
        for (let pageNumber = 1; pageNumber <= limit; pageNumber += 1) {
          if (cancelled) break;
          const page = await doc.getPage(pageNumber);
          if (cancelled) break;
          const viewport = page.getViewport({ scale: THUMB_SCALE });
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.floor(viewport.width));
          canvas.height = Math.max(1, Math.floor(viewport.height));
          const ctx = canvas.getContext('2d');
          if (ctx) {
            await page.render({ canvas, viewport }).promise;
            if (cancelled) break;
            const url = canvas.toDataURL('image/jpeg', 0.82);
            const thumb: Thumbnail = {
              page: pageNumber,
              url,
              width: canvas.width,
              height: canvas.height,
            };
            setThumbs((previous) => [...previous, thumb]);
          }
          page.cleanup();
        }
        if (!cancelled) setThumbsNote(null);
      } catch {
        if (!cancelled) {
          setThumbs([]);
          setThumbsNote('Page previews are not available for this file, but extracting pages still works.');
        }
      } finally {
        if (loadingTask) {
          try {
            // Destroys the pdf.js document and tears down its worker for this preview run.
            await loadingTask.destroy();
          } catch {
            /* the preview document is already gone */
          }
        }
      }
    })();

    return () => {
      cancelled = true;
      if (loadingTask) {
        // Abort an in-flight load or render and release the preview worker right away.
        void loadingTask.destroy().catch(() => {});
      }
    };
  }, [file, pageCount, showThumbs]);

  const parsed = useMemo(
    () => (pageCount !== null ? parsePageSelection(selection, pageCount) : null),
    [selection, pageCount],
  );
  const validPages = parsed && !('error' in parsed) ? parsed.pages : null;
  const liveError = parsed && 'error' in parsed && selection.trim() !== '' ? parsed.error : null;
  const selectedSet = useMemo(() => new Set(validPages ?? []), [validPages]);

  function handleSelectionChange(value: string) {
    setSelection(value);
    setExtractError(null);
    setResult(null);
  }

  function selectAllPages() {
    if (pageCount === null) return;
    handleSelectionChange(pageCount === 1 ? '1' : `1-${pageCount}`);
  }

  async function handleExtract() {
    if (!file || pageCount === null || busy || reading) return;
    const checked = parsePageSelection(selection, pageCount);
    if ('error' in checked) {
      setResult(null);
      setExtractError(checked.error);
      return;
    }
    const pages = checked.pages;
    const runId = ++runIdRef.current;
    setBusy(true);
    setExtractError(null);
    setResult(null);

    try {
      const buffer = await file.arrayBuffer();
      if (runIdRef.current !== runId) return;
      const { PDFDocument } = await import('pdf-lib');
      if (runIdRef.current !== runId) return;
      const source = await PDFDocument.load(buffer);
      if (runIdRef.current !== runId) return;
      const output = await PDFDocument.create();
      const copiedPages = await output.copyPages(
        source,
        pages.map((page) => page - 1),
      );
      for (const page of copiedPages) output.addPage(page);
      const bytes = await output.save();
      if (runIdRef.current !== runId) return;
      const blob = new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
      setResult({
        blob,
        bytes: blob.size,
        pages,
        filename: extractedName(file.name),
        summary: summarisePages(pages),
      });
    } catch (err) {
      if (runIdRef.current !== runId) return;
      setResult(null);
      setExtractError(pdfErrorMessage(err));
    } finally {
      if (runIdRef.current === runId) setBusy(false);
    }
  }

  useToolUsed('pdf-page-extractor', Boolean(result));

  const ready = Boolean(file) && pageCount !== null && !reading;
  const truncatedPreviews = pageCount !== null && pageCount > MAX_THUMBS;

  return (
    <div className="tool-panel">
      <FileDrop
        accept={PDF_ACCEPT}
        onFile={handleFile}
        onClear={resetAll}
        file={file}
        maxSizeMB={50}
        hint="PDF only · read in your browser · up to 50 MB."
      />

      <ErrorNote>{loadError}</ErrorNote>

      {reading ? (
        <p className="mt-3 text-sm text-slate-500" role="status" aria-live="polite">
          Reading your PDF on this device…
        </p>
      ) : null}

      {ready ? (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatCard label="Pages in PDF" value={pageCount} hint="Detected in your browser" />
            <StatCard label="File size" value={formatBytes(file?.size ?? 0)} />
            <StatCard
              className="col-span-2 sm:col-span-1"
              label="Pages selected"
              value={validPages ? validPages.length : '—'}
              hint={
                validPages
                  ? validPages.length === pageCount
                    ? 'Every page in the document'
                    : summarisePages(validPages)
                  : 'Fix the page list below to continue'
              }
            />
          </div>

          <div className="mt-5">
            <CheckboxField
              label="Show page thumbnails"
              checked={showThumbs}
              onChange={setShowThumbs}
              hint={`Previews are drawn on your device for the first ${MAX_THUMBS} pages, so you can check page numbers before extracting.`}
            />
            {showThumbs ? (
              <div className="mt-3">
                {thumbsNote ? (
                  <p className="text-sm text-slate-500" role="status" aria-live="polite">
                    {thumbsNote}
                  </p>
                ) : null}
                {thumbs.length > 0 ? (
                  <ul
                    className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 md:grid-cols-6"
                    aria-label="Page previews"
                  >
                    {thumbs.map((thumb) => {
                      const selected = selectedSet.has(thumb.page);
                      return (
                        <li key={thumb.page}>
                          <figure
                            className={
                              selected
                                ? 'rounded-lg border-2 border-brand-500 bg-brand-50 p-1.5'
                                : 'rounded-lg border border-slate-200 bg-slate-50 p-1.5'
                            }
                          >
                            <img
                              src={thumb.url}
                              alt={`Preview of page ${thumb.page}`}
                              width={thumb.width}
                              height={thumb.height}
                              className="mx-auto block h-auto max-h-40 w-auto max-w-full rounded-sm bg-white shadow-sm"
                            />
                            <figcaption
                              className={
                                selected
                                  ? 'mt-1 text-center text-[11px] font-semibold text-brand-700'
                                  : 'mt-1 text-center text-[11px] font-medium text-slate-500'
                              }
                            >
                              Page {thumb.page}
                              {selected ? <span className="sr-only"> (selected)</span> : null}
                            </figcaption>
                          </figure>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
                {truncatedPreviews && !thumbsNote ? (
                  <p className="mt-2 text-xs text-slate-500">
                    Showing the first {MAX_THUMBS} of {pageCount} pages. You can still extract any page number up to{' '}
                    {pageCount}.
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>

          <Field
            className="mt-5"
            label="Pages to extract"
            htmlFor="ppe-pages"
            hint="Type page numbers or ranges separated by commas, e.g. 1-3, 5, 8. Leave the end of a range open (4-) to run through the last page."
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                id="ppe-pages"
                type="text"
                inputMode="text"
                autoComplete="off"
                spellCheck={false}
                value={selection}
                onChange={(event) => handleSelectionChange(event.target.value)}
                placeholder="e.g. 1-3, 5, 8"
                aria-invalid={Boolean(liveError) || undefined}
                aria-describedby="ppe-pages-hint"
                className="input sm:flex-1"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={selectAllPages}
                  disabled={busy}
                  className="btn btn-secondary btn-sm flex-1 sm:flex-none"
                >
                  All pages
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectionChange('')}
                  disabled={busy || selection === ''}
                  className="btn btn-ghost btn-sm flex-1 sm:flex-none"
                >
                  Clear pages
                </button>
              </div>
            </div>
          </Field>

          <ErrorNote>{extractError ?? liveError}</ErrorNote>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExtract}
              disabled={!ready || busy || reading}
              className="btn btn-primary w-full sm:w-auto"
            >
              {busy ? 'Extracting pages…' : 'Extract pages'}
            </button>
            <button
              type="button"
              onClick={resetAll}
              disabled={busy}
              className="btn btn-ghost w-full sm:w-auto"
            >
              Reset
            </button>
            <span className="text-xs text-slate-500">
              Pages are copied in the order you type them; repeated page numbers are included once.
            </span>
          </div>

          {busy ? (
            <p className="mt-3 text-sm text-slate-500" role="status" aria-live="polite">
              Building the new PDF in your browser…
            </p>
          ) : null}

          {result ? (
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4" aria-live="polite">
              <div className="grid grid-cols-2 gap-3">
                <StatCard
                  label="Pages kept"
                  value={result.pages.length}
                  hint={`of ${pageCount} in the original`}
                />
                <StatCard
                  label="Output size"
                  value={formatBytes(result.bytes)}
                  hint={`Original: ${formatBytes(file?.size ?? 0)}`}
                />
              </div>
              <p className="mt-4 break-words text-sm leading-relaxed text-slate-700">
                <span className="font-semibold text-slate-900">{result.summary}</span>{' '}
                {result.pages.length === 1 ? 'was' : 'were'} copied into a fresh PDF in the order you typed.
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                <DownloadButton
                  data={result.blob}
                  filename={result.filename}
                  mime="application/pdf"
                  label="Download extracted PDF"
                  className="w-full sm:w-auto"
                />
                <p className="break-all text-xs text-slate-500">
                  Saves as <span className="font-medium text-slate-700">{result.filename}</span>
                </p>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
