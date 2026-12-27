'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DownloadButton,
  ErrorNote,
  Field,
  FileDrop,
  SegmentedControl,
  StatCard,
  useToolUsed,
} from '@/components/tool-ui';
import { trackEvent } from '@/lib/analytics';
import { withBase } from '@/lib/site';
import { formatBytes } from '@/lib/utils';
import {
  MAX_SPLIT_OUTPUTS,
  chunkRanges,
  parsePageRanges,
  rangeLabel,
  singlePageRanges,
  splitOutputName,
  type PageRange,
} from '@/tools/pdf/pdf-split';

type SplitMode = 'ranges' | 'every' | 'each';

interface PdfInfo {
  pageCount: number;
  size: number;
}

interface SplitOutput {
  key: string;
  filename: string;
  start: number;
  end: number;
  pageCount: number;
  bytes: number;
  blob: Blob;
}

interface PagePreview {
  page: number;
  dataUrl: string;
}

const MAX_PREVIEW_PAGES = 24;

const MODE_OPTIONS: Array<{ value: SplitMode; label: string }> = [
  { value: 'ranges', label: 'Ranges' },
  { value: 'every', label: 'Every N pages' },
  { value: 'each', label: 'Each page separately' },
];

function pdfBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
}

/** Loads a File into a pdf-lib document (the library itself is imported lazily by the caller). */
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

/** A sensible starting range that always fits the loaded document. */
function defaultRangesInput(pageCount: number): string {
  if (pageCount <= 3) {
    return singlePageRanges(pageCount)
      .map((range) => rangeLabel(range.start, range.end))
      .join(', ');
  }
  const half = Math.ceil(pageCount / 2);
  return `${rangeLabel(1, half)}, ${rangeLabel(half + 1, pageCount)}`;
}

/**
 * Renders small page thumbnails with pdf.js. This is an optional preview: the
 * caller wraps it in try/catch and splitting never depends on it.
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

export default function PdfSplitTool() {
  const [file, setFile] = useState<File | null>(null);
  const [info, setInfo] = useState<PdfInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [thumbs, setThumbs] = useState<PagePreview[]>([]);
  const [previewsDone, setPreviewsDone] = useState(false);

  const [mode, setMode] = useState<SplitMode>('ranges');
  const [rangesInput, setRangesInput] = useState('');
  const [everyInput, setEveryInput] = useState('2');

  const [outputs, setOutputs] = useState<SplitOutput[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  const loadIdRef = useRef(0);
  const splitIdRef = useRef(0);

  useEffect(
    () => () => {
      loadIdRef.current += 1;
      splitIdRef.current += 1;
    },
    [],
  );

  const everyNumber = useMemo(() => {
    const raw = everyInput.trim();
    if (!/^\d+$/.test(raw)) return null;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 1 ? value : null;
  }, [everyInput]);

  const plan = useMemo<{ ranges: PageRange[]; error: string | null }>(() => {
    if (!info) return { ranges: [], error: null };
    let ranges: PageRange[];
    if (mode === 'ranges') {
      const parsed = parsePageRanges(rangesInput, info.pageCount);
      if ('error' in parsed) return { ranges: [], error: parsed.error };
      ranges = parsed.ranges;
    } else if (mode === 'every') {
      if (everyNumber === null) {
        return {
          ranges: [],
          error:
            everyInput.trim() === ''
              ? 'Enter how many pages each output file should contain, for example 2.'
              : 'Pages per file must be a whole number of 1 or more.',
        };
      }
      ranges = chunkRanges(info.pageCount, everyNumber);
    } else {
      ranges = singlePageRanges(info.pageCount);
    }
    if (ranges.length === 0) {
      return { ranges: [], error: 'There are no pages to split in this PDF.' };
    }
    if (ranges.length > MAX_SPLIT_OUTPUTS) {
      return {
        ranges: [],
        error: `That would create ${ranges.length} PDFs. Split into at most ${MAX_SPLIT_OUTPUTS} files at a time.`,
      };
    }
    return { ranges, error: null };
  }, [info, mode, rangesInput, everyNumber, everyInput]);

  const everyHint = useMemo(() => {
    if (!info) return undefined;
    if (everyNumber === null) return `Enter how many pages each file should hold. This PDF has ${info.pageCount} pages.`;
    const count = chunkRanges(info.pageCount, everyNumber).length;
    if (count > MAX_SPLIT_OUTPUTS) {
      return `This PDF has ${info.pageCount} pages, so N = ${everyNumber} would create ${count} files — more than the ${MAX_SPLIT_OUTPUTS}-file limit.`;
    }
    return `This PDF has ${info.pageCount} pages, so N = ${everyNumber} creates ${count} ${count === 1 ? 'file' : 'files'}.`;
  }, [info, everyNumber]);

  function clearOutputs() {
    splitIdRef.current += 1;
    setOutputs([]);
    setProgress(null);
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
        trackEvent('error_occurred', { tool: 'pdf-split', reason: 'pdf_load_failed' });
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
      setRangesInput(defaultRangesInput(pageCount));
      setEveryInput(pageCount > 1 ? '2' : '1');
      setLoading(false);

      // Previews are optional; any failure leaves splitting fully usable.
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
      trackEvent('error_occurred', { tool: 'pdf-split', reason: 'pdf_load_failed' });
    }
  }

  function handleFile(next: File) {
    const loadId = loadIdRef.current + 1;
    loadIdRef.current = loadId;
    splitIdRef.current += 1;
    setFile(next);
    setInfo(null);
    setLoading(true);
    setLoadError(null);
    setThumbs([]);
    setPreviewsDone(false);
    setOutputs([]);
    setProgress(null);
    setRunError(null);
    setBusy(false);
    void loadPdf(next, loadId);
  }

  function clearAll() {
    loadIdRef.current += 1;
    splitIdRef.current += 1;
    setFile(null);
    setInfo(null);
    setLoading(false);
    setLoadError(null);
    setThumbs([]);
    setPreviewsDone(false);
    setOutputs([]);
    setProgress(null);
    setRunError(null);
    setBusy(false);
    setRangesInput('');
    setEveryInput('2');
  }

  function changeMode(next: SplitMode) {
    if (next === mode) return;
    clearOutputs();
    setMode(next);
  }

  function changeRanges(value: string) {
    clearOutputs();
    setRangesInput(value);
  }

  function changeEvery(value: string) {
    clearOutputs();
    setEveryInput(value);
  }

  async function splitNow() {
    if (!file || !info || plan.error || busy) return;
    const ranges = plan.ranges;
    const runId = splitIdRef.current + 1;
    splitIdRef.current = runId;
    setBusy(true);
    setRunError(null);
    setOutputs([]);
    setProgress({ done: 0, total: ranges.length });
    try {
      const { PDFDocument } = await import('pdf-lib');
      let source: Awaited<ReturnType<typeof openPdfDocument>>;
      try {
        source = await openPdfDocument(PDFDocument, file);
      } catch (readError) {
        if (splitIdRef.current !== runId) return;
        setRunError(pdfReadError(readError));
        setProgress(null);
        trackEvent('error_occurred', { tool: 'pdf-split', reason: 'pdf_load_failed' });
        return;
      }
      const produced: SplitOutput[] = [];
      for (let index = 0; index < ranges.length; index += 1) {
        if (splitIdRef.current !== runId) return;
        const range = ranges[index];
        const target = await PDFDocument.create();
        const pageIndices: number[] = [];
        for (let page = range.start; page <= range.end; page += 1) pageIndices.push(page - 1);
        const copiedPages = await target.copyPages(source, pageIndices);
        for (const page of copiedPages) target.addPage(page);
        const bytes = await target.save();
        if (splitIdRef.current !== runId) return;
        const blob = pdfBlob(bytes);
        produced.push({
          key: `part-${index + 1}`,
          filename: splitOutputName(file.name, index + 1, range),
          start: range.start,
          end: range.end,
          pageCount: range.end - range.start + 1,
          bytes: blob.size,
          blob,
        });
        setOutputs(produced.slice());
        setProgress({ done: index + 1, total: ranges.length });
      }
    } catch (error) {
      if (splitIdRef.current !== runId) return;
      setRunError(pdfReadError(error));
      setProgress(null);
      trackEvent('error_occurred', { tool: 'pdf-split', reason: 'split_failed' });
    } finally {
      if (splitIdRef.current === runId) setBusy(false);
    }
  }

  useToolUsed('pdf-split', outputs.length > 0);

  const totalOutputBytes = outputs.reduce((sum, output) => sum + output.bytes, 0);
  const canSplit = Boolean(file && info) && !plan.error && !busy && !loading;
  const rangeMode = mode === 'ranges';
  const everyMode = mode === 'every';

  return (
    <div className="tool-panel">
      <FileDrop
        accept="application/pdf"
        onFile={handleFile}
        onClear={clearAll}
        file={file}
        maxSizeMB={50}
        hint="One PDF · up to 50 MB · split on your device · nothing uploaded."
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
              hint={info.pageCount === 1 ? 'single-page document' : 'ready to divide'}
            />
            <StatCard label="File size" value={formatBytes(info.size)} hint="original, left unchanged" />
            <StatCard
              className="col-span-2 sm:col-span-1"
              label="Output files"
              value={plan.error ? '—' : plan.ranges.length}
              hint={plan.error ? 'fix the settings below' : `limit ${MAX_SPLIT_OUTPUTS} per split`}
            />
          </div>

          <div className="mt-5">
            <span className="label">Split mode</span>
            <SegmentedControl
              options={MODE_OPTIONS}
              value={mode}
              onChange={changeMode}
              ariaLabel="Split mode"
              className="max-w-full"
            />
          </div>

          {rangeMode ? (
            <Field
              className="mt-4"
              label="Page ranges"
              htmlFor="sp-ranges"
              hint="Separate groups with commas: 1-3, 4-6, 8. A single number makes a one-page file; 5- runs to the last page."
            >
              <input
                id="sp-ranges"
                type="text"
                inputMode="text"
                autoComplete="off"
                spellCheck={false}
                value={rangesInput}
                onChange={(event) => changeRanges(event.target.value)}
                placeholder="e.g. 1-3, 4-6, 8"
                aria-invalid={Boolean(plan.error) || undefined}
                aria-describedby="sp-ranges-hint"
                className="input font-mono"
              />
            </Field>
          ) : null}

          {everyMode ? (
            <Field className="mt-4" label="Pages per file" htmlFor="sp-every" hint={everyHint}>
              <input
                id="sp-every"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={everyInput}
                onChange={(event) => changeEvery(event.target.value)}
                placeholder="e.g. 2"
                aria-invalid={Boolean(plan.error) || undefined}
                aria-describedby="sp-every-hint"
                className="input max-w-[12rem]"
              />
            </Field>
          ) : null}

          {mode === 'each' ? (
            <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm leading-relaxed text-slate-600">
              Every page of this {info.pageCount}-page PDF becomes its own single-page document, with one download button
              per file.
            </p>
          ) : null}

          <ErrorNote>{plan.error}</ErrorNote>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-primary" onClick={() => void splitNow()} disabled={!canSplit}>
              {busy ? 'Splitting…' : 'Split PDF'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={clearAll}>
              {busy ? 'Cancel' : 'Clear'}
            </button>
            {busy && progress ? (
              <span className="text-xs text-slate-500" role="status" aria-live="polite">
                Creating file {Math.min(progress.done + 1, progress.total)} of {progress.total} in your browser…
              </span>
            ) : null}
          </div>

          <ErrorNote>{runError}</ErrorNote>

          {outputs.length > 0 ? (
            <section className="mt-5" aria-live="polite">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  {busy && progress
                    ? `${outputs.length} of ${progress.total} files ready…`
                    : `${outputs.length} ${outputs.length === 1 ? 'file' : 'files'} ready`}
                </h3>
                <span className="text-xs text-slate-500">{formatBytes(totalOutputBytes)} in total</span>
              </div>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {outputs.map((output) => (
                  <li
                    key={output.key}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900" title={output.filename}>
                        {output.filename}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {output.pageCount === 1
                          ? `Page ${output.start}`
                          : `Pages ${output.start}–${output.end}`}{' '}
                        · {output.pageCount} {output.pageCount === 1 ? 'page' : 'pages'} · {formatBytes(output.bytes)}
                      </p>
                    </div>
                    <DownloadButton
                      data={output.blob}
                      filename={output.filename}
                      label="Download"
                      className="w-full shrink-0 sm:w-auto"
                    />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="mt-6">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <span className="label mb-0">Page previews</span>
              {info.pageCount > MAX_PREVIEW_PAGES ? (
                <span className="text-xs text-slate-500">
                  Showing the first {MAX_PREVIEW_PAGES} of {info.pageCount} pages
                </span>
              ) : null}
            </div>
            {thumbs.length > 0 ? (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {thumbs.map((thumb) => (
                  <li key={thumb.page} className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                    <div className="flex h-28 items-center justify-center overflow-hidden rounded bg-white">
                      <img
                        src={thumb.dataUrl}
                        alt={`Page ${thumb.page} preview`}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <p className="mt-1.5 text-center text-xs font-medium text-slate-600">Page {thumb.page}</p>
                  </li>
                ))}
              </ul>
            ) : !previewsDone ? (
              <p className="text-sm text-slate-500" role="status" aria-live="polite">
                Rendering page previews…
              </p>
            ) : (
              <p className="text-xs leading-relaxed text-slate-500">
                Page previews are not available for this PDF, but splitting still works normally.
              </p>
            )}
            {thumbs.length > 0 && thumbs.length < info.pageCount ? (
              <p className="mt-2 text-xs text-slate-500">
                Previews stop at page {thumbs.length} to keep memory use low; every page is still available for
                splitting.
              </p>
            ) : null}
          </section>
        </>
      ) : null}
    </div>
  );
}
