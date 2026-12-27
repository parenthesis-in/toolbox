'use client';

import { useEffect, useRef, useState } from 'react';
import { DownloadButton, ErrorNote, FileDrop, StatCard, useToolUsed } from '@/components/tool-ui';
import { trackEvent } from '@/lib/analytics';
import { formatBytes } from '@/lib/utils';
import {
  MAX_MERGE_FILES,
  canMerge,
  formatPageCount,
  isDuplicateFile,
  isPdfFile,
  moveItem,
  suggestedMergeName,
  tallyPages,
  totalSize,
} from '@/tools/pdf/pdf-merge';

interface MergeItem {
  id: number;
  file: File;
  pageCount: number | null;
  pageState: 'reading' | 'ready' | 'unknown';
}

interface MergeResult {
  blob: Blob;
  filename: string;
  pages: number;
  fileCount: number;
  sourceBytes: number;
}

function pdfBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
}

/** Loads a File into a pdf-lib document (the library itself is imported lazily by the caller). */
async function openPdfDocument(PDFDocument: typeof import('pdf-lib').PDFDocument, file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  return PDFDocument.load(bytes);
}

function mergeErrorMessage(error: unknown, fileName?: string): string {
  const name = error instanceof Error ? error.name : '';
  const message = error instanceof Error ? error.message : '';
  const encrypted = name === 'EncryptedPDFError' || /encrypt|password/i.test(message);
  const prefix = fileName ? `Could not merge "${fileName}". ` : '';
  return encrypted
    ? `${prefix}This PDF is password-protected or encrypted. Remove the protection first, then try again.`
    : `${prefix}Could not read this file as a PDF. The file may be damaged or not a real PDF.`;
}

export default function PdfMergeTool() {
  const [items, setItems] = useState<MergeItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<MergeResult | null>(null);
  const nextIdRef = useRef(1);
  const runIdRef = useRef(0);

  // Invalidate any in-flight merge when the tool unmounts.
  useEffect(
    () => () => {
      runIdRef.current += 1;
    },
    [],
  );

  const files = items.map((item) => item.file);
  const pageStats = tallyPages(items.map((item) => item.pageCount));
  const sourceBytes = totalSize(files);
  const ready = canMerge(files);
  const atLimit = items.length >= MAX_MERGE_FILES;
  const readingPages = items.some((item) => item.pageState === 'reading');

  async function loadPageCount(id: number, file: File) {
    let count: number | null = null;
    try {
      const { PDFDocument } = await import('pdf-lib');
      const bytes = new Uint8Array(await file.arrayBuffer());
      // ignoreEncryption lets the list still show a count for locked files; the
      // merge itself refuses encrypted documents with a clear explanation.
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      count = doc.getPageCount();
    } catch {
      count = null;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, pageCount: count, pageState: count === null ? 'unknown' : 'ready' } : item,
      ),
    );
  }

  function handleFile(next: File) {
    // The drop zone stays active during a merge, so adding a file invalidates
    // any run that is already in flight.
    runIdRef.current += 1;
    setBusy(false);
    setResult(null);
    if (!isPdfFile(next)) {
      setError(`"${next.name}" is not a PDF. Choose a file with the .pdf extension or the application/pdf type.`);
      trackEvent('error_occurred', { tool: 'pdf-merge', reason: 'unsupported_file_type' });
      return;
    }
    if (isDuplicateFile(files, next)) {
      setError(`"${next.name}" (${formatBytes(next.size)}) is already in the list, so it was not added again.`);
      return;
    }
    if (items.length >= MAX_MERGE_FILES) {
      setError(`You can merge up to ${MAX_MERGE_FILES} PDFs at once. Remove one from the list to make room.`);
      return;
    }
    const id = nextIdRef.current;
    nextIdRef.current += 1;
    setError(null);
    setItems((prev) => [...prev, { id, file: next, pageCount: null, pageState: 'reading' }]);
    void loadPageCount(id, next);
  }

  function moveBy(id: number, direction: -1 | 1) {
    if (busy) return;
    setItems((prev) => {
      const from = prev.findIndex((item) => item.id === id);
      if (from < 0) return prev;
      const to = from + direction;
      if (to < 0 || to >= prev.length) return prev;
      return moveItem(prev, from, to);
    });
    setResult(null);
    setError(null);
  }

  function removeItem(id: number) {
    if (busy) return;
    setItems((prev) => prev.filter((item) => item.id !== id));
    setResult(null);
    setError(null);
  }

  function clearAll() {
    runIdRef.current += 1;
    setItems([]);
    setResult(null);
    setError(null);
    setBusy(false);
  }

  async function mergeNow() {
    if (!ready || busy) return;
    const runId = runIdRef.current + 1;
    runIdRef.current = runId;
    const snapshot = items;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const merged = await PDFDocument.create();
      for (const item of snapshot) {
        if (runIdRef.current !== runId) return;
        let source: Awaited<ReturnType<typeof openPdfDocument>>;
        try {
          source = await openPdfDocument(PDFDocument, item.file);
        } catch (loadError) {
          if (runIdRef.current !== runId) return;
          setError(mergeErrorMessage(loadError, item.file.name));
          trackEvent('error_occurred', { tool: 'pdf-merge', reason: 'pdf_load_failed' });
          return;
        }
        const copiedPages = await merged.copyPages(source, source.getPageIndices());
        for (const page of copiedPages) merged.addPage(page);
      }
      const bytes = await merged.save();
      if (runIdRef.current !== runId) return;
      setResult({
        blob: pdfBlob(bytes),
        filename: suggestedMergeName(),
        pages: merged.getPageCount(),
        fileCount: snapshot.length,
        sourceBytes: totalSize(snapshot.map((item) => item.file)),
      });
    } catch (mergeError) {
      if (runIdRef.current !== runId) return;
      setError(mergeErrorMessage(mergeError));
      trackEvent('error_occurred', { tool: 'pdf-merge', reason: 'merge_failed' });
    } finally {
      if (runIdRef.current === runId) setBusy(false);
    }
  }

  useToolUsed('pdf-merge', Boolean(result));

  const pageValue =
    items.length === 0
      ? '0'
      : pageStats.unknown === 0
        ? String(pageStats.total)
        : pageStats.total > 0
          ? `${pageStats.total} + ?`
          : '?';
  const pageHint = readingPages
    ? 'Reading page counts…'
    : pageStats.unknown > 0
      ? `${pageStats.unknown} file${pageStats.unknown === 1 ? '' : 's'} could not be read`
      : 'across all listed files';

  return (
    <div className="tool-panel">
      <FileDrop
        // Remount when the list length changes so the same file can be picked
        // again after it has been removed from the list.
        key={`pdf-add-${items.length}`}
        accept="application/pdf"
        onFile={handleFile}
        maxSizeMB={50}
        hint="PDF only · up to 50 MB per file · add up to 20 files · combined on your device."
      />

      <ErrorNote>{error}</ErrorNote>

      {items.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">
          No PDFs added yet. Add at least two documents to combine them into one file.
        </p>
      ) : (
        <>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Files to merge <span className="font-normal text-slate-500">({items.length} of {MAX_MERGE_FILES})</span>
            </h3>
            {atLimit ? (
              <span className="badge bg-amber-50 text-amber-800">File limit reached</span>
            ) : (
              <span className="text-xs text-slate-500">The merge follows this order, top to bottom.</span>
            )}
          </div>

          <ol className="mt-3 space-y-2.5" aria-label="PDFs to merge in order">
            {items.map((item, index) => (
              <li
                key={item.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold tabular-nums text-brand-700"
                    aria-hidden="true"
                  >
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900" title={item.file.name}>
                      {item.file.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatBytes(item.file.size)} ·{' '}
                      {item.pageState === 'reading'
                        ? 'Reading pages…'
                        : item.pageState === 'unknown' || item.pageCount === null
                          ? 'Page count unavailable'
                          : formatPageCount(item.pageCount)}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-auto">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => moveBy(item.id, -1)}
                    disabled={busy || index === 0}
                    title={`Move ${item.file.name} up`}
                  >
                    Move up
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => moveBy(item.id, 1)}
                    disabled={busy || index === items.length - 1}
                    title={`Move ${item.file.name} down`}
                  >
                    Move down
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm text-red-700 hover:bg-red-50 hover:text-red-800"
                    onClick={() => removeItem(item.id)}
                    disabled={busy}
                    title={`Remove ${item.file.name}`}
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatCard label="Files" value={items.length} hint={`maximum ${MAX_MERGE_FILES}`} />
            <StatCard label="Total pages" value={pageValue} hint={pageHint} />
            <StatCard
              className="col-span-2 sm:col-span-1"
              label="Total size"
              value={formatBytes(sourceBytes)}
              hint="source files combined"
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-primary" onClick={() => void mergeNow()} disabled={!ready || busy}>
              {busy ? 'Merging…' : 'Merge PDFs'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={clearAll} disabled={busy}>
              Clear all
            </button>
            {!ready && !busy ? (
              <span className="text-xs text-slate-500">Add at least two PDFs to enable merging.</span>
            ) : null}
          </div>

          {busy ? (
            <p className="mt-3 text-sm text-slate-500" role="status" aria-live="polite">
              Joining {items.length} PDFs in your browser. Large files can take a few seconds, so keep this tab open.
            </p>
          ) : null}
        </>
      )}

      {result ? (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900">Your merged PDF is ready</p>
              <p className="mt-1 text-sm text-slate-700">
                {result.pages} {result.pages === 1 ? 'page' : 'pages'} from {result.fileCount} files ·{' '}
                {formatBytes(result.blob.size)}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Saves as {result.filename}. The source files totalled {formatBytes(result.sourceBytes)} and were left
                unchanged.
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
    </div>
  );
}
