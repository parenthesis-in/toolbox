'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { DownloadButton, ErrorNote, Field, FileDrop, SegmentedControl, StatCard, useToolUsed } from '@/components/tool-ui';
import { trackEvent } from '@/lib/analytics';
import { withBase } from '@/lib/site';
import { cn, formatBytes } from '@/lib/utils';
import {
  ROTATION_OPTIONS,
  applyRotation,
  parsePageList,
  rotationLabel,
  type RotationDelta,
} from '@/tools/pdf/pdf-rotate';

type PageScope = 'all' | 'selected';

interface PdfInfo {
  pageCount: number;
  size: number;
}

interface RotateResult {
  blob: Blob;
  filename: string;
  pagesRotated: number;
  totalPages: number;
  delta: RotationDelta;
  bytes: number;
}

interface PagePreview {
  page: number;
  dataUrl: string;
}

const MAX_PREVIEW_PAGES = 24;

const SCOPE_OPTIONS: Array<{ value: PageScope; label: string }> = [
  { value: 'all', label: 'All pages' },
  { value: 'selected', label: 'Selected pages' },
];

function pdfBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
}

async function openPdfDocument(PDFDocument: typeof import('pdf-lib').PDFDocument, file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  return PDFDocument.load(bytes);
}

function pdfReadError(error: unknown): string {
  const name = error instanceof Error ? error.name : '';
  const message = error instanceof Error ? error.message : '';
  if (name === 'EncryptedPDFError' || /encrypt|password/i.test(message)) {
    return 'This PDF is password-protected or encrypted. Remove the protection first, then try again.';
  }
  return 'Could not read this file as a PDF. The file may be damaged or not a real PDF.';
}

/**
 * Renders small page thumbnails with pdf.js. This is an optional preview: the
 * caller wraps it in try/catch and rotating never depends on it.
 */
async function renderPagePreviews(
  bytes: Uint8Array,
  pageCount: number,
  isCancelled: () => boolean,
): Promise<PagePreview[]> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = withBase('/pdf.worker.min.mjs');
  // pdf.js may transfer (detach) the buffer it is given, so hand it a copy.
  const loadingTask = pdfjs.getDocument({ data: bytes.slice() });
  try {
    const doc = await loadingTask.promise;
    const limit = Math.min(pageCount, doc.numPages, MAX_PREVIEW_PAGES);
    const previews: PagePreview[] = [];
    for (let pageNumber = 1; pageNumber <= limit; pageNumber += 1) {
      if (isCancelled()) break;
      const page = await doc.getPage(pageNumber);
      const base = page.getViewport({ scale: 1 });
      const longest = Math.max(base.width, base.height) || 1;
      const viewport = page.getViewport({ scale: Math.min(0.9, 230 / longest) });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const context = canvas.getContext('2d');
      if (!context) break;
      await page.render({ canvas, canvasContext: context, viewport }).promise;
      if (isCancelled()) break;
      previews.push({ page: pageNumber, dataUrl: canvas.toDataURL('image/png') });
    }
    return previews;
  } finally {
    try {
      // Destroying the loading task also terminates the pdf.js worker for this document.
      await loadingTask.destroy();
    } catch {
      /* cleanup is best-effort */
    }
  }
}

export default function PdfRotateTool() {
  const [file, setFile] = useState<File | null>(null);
  const [info, setInfo] = useState<PdfInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [thumbs, setThumbs] = useState<PagePreview[]>([]);
  const [previewsDone, setPreviewsDone] = useState(false);

  const [delta, setDelta] = useState<RotationDelta>(90);
  const [scope, setScope] = useState<PageScope>('all');
  const [pagesInput, setPagesInput] = useState('');

  const [result, setResult] = useState<RotateResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);

  const loadIdRef = useRef(0);
  const rotateIdRef = useRef(0);

  useEffect(
    () => () => {
      loadIdRef.current += 1;
      rotateIdRef.current += 1;
    },
    [],
  );

  const selection = useMemo(
    () => (info && scope === 'selected' ? parsePageList(pagesInput, info.pageCount) : null),
    [info, scope, pagesInput],
  );
  const selectionError = selection && 'error' in selection ? selection.error : null;
  const selectedPages = selection && 'pages' in selection ? selection.pages : null;

  // `null` means every page is targeted; otherwise a set of 1-based page numbers.
  const targetSet = useMemo<Set<number> | null>(() => {
    if (!info) return new Set<number>();
    if (scope === 'all') return null;
    return new Set(selectedPages ?? []);
  }, [info, scope, selectedPages]);

  const targetCount = info ? (targetSet === null ? info.pageCount : targetSet.size) : 0;
  const canRotate = Boolean(file && info) && !busy && !loading && !selectionError && targetCount > 0;

  function clearResult() {
    rotateIdRef.current += 1;
    setResult(null);
    setRunError(null);
    setBusy(false);
  }

  async function loadPdf(next: File, loadId: number) {
    try {
      const { PDFDocument } = await import('pdf-lib');
      let pageCount: number;
      let bytes: Uint8Array;
      try {
        const buffer = new Uint8Array(await next.arrayBuffer());
        if (loadIdRef.current !== loadId) return;
        const doc = await PDFDocument.load(buffer);
        pageCount = doc.getPageCount();
        bytes = buffer;
      } catch (readError) {
        if (loadIdRef.current !== loadId) return;
        setLoadError(pdfReadError(readError));
        setLoading(false);
        setPreviewsDone(true);
        trackEvent('error_occurred', { tool: 'pdf-rotate', reason: 'pdf_load_failed' });
        return;
      }
      if (loadIdRef.current !== loadId) return;
      if (pageCount < 1) {
        setLoadError('Could not read this file as a PDF. The file may be damaged or not a real PDF.');
        setLoading(false);
        setPreviewsDone(true);
        return;
      }
      setInfo({ pageCount, size: next.size });
      setLoading(false);

      // Previews are optional; any failure leaves rotating fully usable.
      try {
        const previews = await renderPagePreviews(bytes, pageCount, () => loadIdRef.current !== loadId);
        if (loadIdRef.current === loadId) setThumbs(previews);
      } catch {
        if (loadIdRef.current === loadId) setThumbs([]);
      } finally {
        if (loadIdRef.current === loadId) setPreviewsDone(true);
      }
    } catch (error) {
      if (loadIdRef.current !== loadId) return;
      setLoadError(pdfReadError(error));
      setLoading(false);
      setPreviewsDone(true);
      trackEvent('error_occurred', { tool: 'pdf-rotate', reason: 'pdf_load_failed' });
    }
  }

  function handleFile(next: File) {
    const loadId = loadIdRef.current + 1;
    loadIdRef.current = loadId;
    rotateIdRef.current += 1;
    setFile(next);
    setInfo(null);
    setLoading(true);
    setLoadError(null);
    setThumbs([]);
    setPreviewsDone(false);
    setResult(null);
    setRunError(null);
    setBusy(false);
    setDelta(90);
    setScope('all');
    setPagesInput('');
    void loadPdf(next, loadId);
  }

  function clearAll() {
    loadIdRef.current += 1;
    rotateIdRef.current += 1;
    setFile(null);
    setInfo(null);
    setLoading(false);
    setLoadError(null);
    setThumbs([]);
    setPreviewsDone(false);
    setResult(null);
    setRunError(null);
    setBusy(false);
    setDelta(90);
    setScope('all');
    setPagesInput('');
  }

  function chooseDelta(next: RotationDelta) {
    if (busy || next === delta) return;
    clearResult();
    setDelta(next);
  }

  function chooseScope(next: PageScope) {
    if (busy || next === scope) return;
    clearResult();
    setScope(next);
    // Start with a valid selection so the preview highlights a page straight away.
    if (next === 'selected' && pagesInput.trim() === '') setPagesInput('1');
  }

  function changePages(value: string) {
    if (busy) return;
    clearResult();
    setPagesInput(value);
  }

  function resetOptions() {
    if (busy) return;
    clearResult();
    setDelta(90);
    setScope('all');
    setPagesInput('');
  }

  async function rotateNow() {
    if (!file || !info || !canRotate) return;
    const step = delta;
    const pagesToRotate = scope === 'all' ? null : selectedPages;
    if (scope === 'selected' && (!pagesToRotate || pagesToRotate.length === 0)) return;
    const runId = rotateIdRef.current + 1;
    rotateIdRef.current = runId;
    setBusy(true);
    setRunError(null);
    setResult(null);
    setDelta(step);
    try {
      const { PDFDocument, degrees } = await import('pdf-lib');
      let doc: Awaited<ReturnType<typeof openPdfDocument>>;
      try {
        doc = await openPdfDocument(PDFDocument, file);
      } catch (readError) {
        if (rotateIdRef.current !== runId) return;
        setRunError(pdfReadError(readError));
        trackEvent('error_occurred', { tool: 'pdf-rotate', reason: 'pdf_load_failed' });
        return;
      }
      if (rotateIdRef.current !== runId) return;
      const pages = doc.getPages();
      const indices =
        pagesToRotate === null
          ? pages.map((_, index) => index)
          : pagesToRotate.map((pageNumber) => pageNumber - 1).filter((index) => index >= 0 && index < pages.length);
      let rotated = 0;
      for (const index of indices) {
        const page = pages[index];
        if (!page) continue;
        const current = page.getRotation().angle;
        page.setRotation(degrees(applyRotation(current, step)));
        rotated += 1;
      }
      if (rotated === 0) {
        setRunError('None of the selected pages exist in this PDF, so nothing was rotated.');
        return;
      }
      const bytes = await doc.save();
      if (rotateIdRef.current !== runId) return;
      const blob = pdfBlob(bytes);
      setResult({
        blob,
        filename: 'rotated.pdf',
        pagesRotated: rotated,
        totalPages: pages.length,
        delta: step,
        bytes: blob.size,
      });
    } catch (error) {
      if (rotateIdRef.current !== runId) return;
      setRunError(pdfReadError(error));
      trackEvent('error_occurred', { tool: 'pdf-rotate', reason: 'rotate_failed' });
    } finally {
      if (rotateIdRef.current === runId) setBusy(false);
    }
  }

  useToolUsed('pdf-rotate', Boolean(result));

  const deltaOptions = ROTATION_OPTIONS.map((option) => ({ value: String(option.value), label: option.label }));

  return (
    <div className="tool-panel">
      <FileDrop
        accept="application/pdf"
        onFile={handleFile}
        onClear={clearAll}
        file={file}
        maxSizeMB={50}
        hint="One PDF · up to 50 MB · turned on your device · nothing uploaded."
      />

      {loading ? (
        <p className="mt-4 text-sm text-slate-500" role="status" aria-live="polite">
          Reading your PDF and counting pages…
        </p>
      ) : null}

      {loadError ? (
        <div className="mt-4">
          <ErrorNote className="mt-0">{loadError}</ErrorNote>
          <p className="mt-2 text-xs text-slate-500">Choose another file with the Change button above.</p>
        </div>
      ) : null}

      {info ? (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatCard
              label="Pages in PDF"
              value={info.pageCount}
              hint={info.pageCount === 1 ? 'single-page document' : 'ready to rotate'}
            />
            <StatCard label="File size" value={formatBytes(info.size)} hint="original, left unchanged" />
            <StatCard
              className="col-span-2 sm:col-span-1"
              label="Pages to rotate"
              value={targetCount}
              hint={
                scope === 'all'
                  ? 'every page selected'
                  : targetCount === 1
                    ? '1 selected page'
                    : `${targetCount} selected pages`
              }
            />
          </div>

          <div className="mt-5">
            <span className="label">Rotation</span>
            <SegmentedControl
              options={deltaOptions}
              value={String(delta)}
              onChange={(value) => chooseDelta(Number(value) as RotationDelta)}
              ariaLabel="Rotation angle"
              className="max-w-full"
            />
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Chosen turn: {rotationLabel(delta)}. Turns are added to whatever rotation each page already has.
            </p>
          </div>

          <div className="mt-4">
            <span className="label">Pages</span>
            <SegmentedControl
              options={SCOPE_OPTIONS}
              value={scope}
              onChange={chooseScope}
              ariaLabel="Pages to rotate"
              className="max-w-full"
            />
          </div>

          {scope === 'selected' ? (
            <Field
              className="mt-4"
              label="Selected page numbers"
              htmlFor="pr-pages"
              hint={`Use commas or spaces: 1, 3-5 or 5-. This PDF has ${info.pageCount} ${info.pageCount === 1 ? 'page' : 'pages'}; overlapping ranges are merged.`}
            >
              <input
                id="pr-pages"
                type="text"
                inputMode="text"
                autoComplete="off"
                spellCheck={false}
                value={pagesInput}
                onChange={(event) => changePages(event.target.value)}
                disabled={busy}
                placeholder="e.g. 1, 3-5"
                aria-invalid={Boolean(selectionError) || undefined}
                aria-describedby="pr-pages-hint"
                className="input font-mono"
              />
            </Field>
          ) : null}

          <ErrorNote>{selectionError}</ErrorNote>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-primary" onClick={() => void rotateNow()} disabled={!canRotate}>
              {busy ? 'Rotating…' : 'Rotate PDF'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={resetOptions} disabled={busy}>
              Reset options
            </button>
            {busy ? (
              <span className="text-xs text-slate-500" role="status" aria-live="polite">
                Turning {targetCount} {targetCount === 1 ? 'page' : 'pages'} in your browser…
              </span>
            ) : null}
          </div>

          <ErrorNote>{runError}</ErrorNote>

          {result ? (
            <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">Your rotated PDF is ready</p>
                  <p className="mt-1 text-sm text-slate-700">
                    {result.pagesRotated} of {result.totalPages} {result.totalPages === 1 ? 'page' : 'pages'} turned{' '}
                    {rotationLabel(result.delta)} · {formatBytes(result.bytes)}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Saves as {result.filename}. The original file was not modified.
                  </p>
                </div>
                <DownloadButton
                  data={result.blob}
                  filename={result.filename}
                  label={`Download ${result.filename}`}
                  className="w-full shrink-0 sm:w-auto"
                />
              </div>
            </div>
          ) : null}

          <section className="mt-6">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <span className="label mb-0">Preview</span>
              <span className="text-xs text-slate-500">
                {info.pageCount > MAX_PREVIEW_PAGES
                  ? `First ${MAX_PREVIEW_PAGES} of ${info.pageCount} pages · tilted thumbnails show the planned turn`
                  : 'Tilted thumbnails show the planned turn'}
              </span>
            </div>
            {thumbs.length > 0 ? (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {thumbs.map((thumb) => {
                  const targeted = targetSet === null || targetSet.has(thumb.page);
                  const turn = targeted ? delta : 0;
                  return (
                    <li
                      key={thumb.page}
                      className={cn(
                        'rounded-lg border p-2',
                        targeted ? 'border-brand-300 bg-brand-50/50' : 'border-slate-200 bg-slate-50',
                      )}
                    >
                      <div className="flex h-28 items-center justify-center overflow-hidden rounded bg-white">
                        <img
                          src={thumb.dataUrl}
                          alt={`Page ${thumb.page} preview${targeted ? `, planned rotation ${rotationLabel(delta)}` : ', unchanged'}`}
                          className="max-h-24 max-w-full object-contain transition-transform duration-200"
                          style={{
                            transform:
                              turn === 0 ? undefined : `rotate(${turn}deg) scale(${turn === 180 ? 1 : 0.68})`,
                          }}
                        />
                      </div>
                      <p className="mt-1.5 text-center text-xs font-medium text-slate-600">
                        Page {thumb.page}
                        {targeted ? <span className="ml-1 text-brand-700">· {turn}°</span> : null}
                      </p>
                    </li>
                  );
                })}
              </ul>
            ) : !previewsDone ? (
              <p className="text-sm text-slate-500" role="status" aria-live="polite">
                Rendering page previews…
              </p>
            ) : (
              <p className="text-xs leading-relaxed text-slate-500">
                Page previews are not available for this PDF, but rotating still works normally.
              </p>
            )}
            {thumbs.length > 0 && thumbs.length < info.pageCount ? (
              <p className="mt-2 text-xs text-slate-500">
                Previews stop at page {thumbs.length} to keep memory use low; every page can still be rotated.
              </p>
            ) : null}
          </section>
        </>
      ) : null}
    </div>
  );
}
