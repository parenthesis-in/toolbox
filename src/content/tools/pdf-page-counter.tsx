'use client';

import { useEffect, useRef, useState } from 'react';
import { ErrorNote, FileDrop, StatCard, useToolUsed } from '@/components/tool-ui';
import { formatBytes } from '@/lib/utils';
import {
  MAX_COUNT_FILES,
  fileKey,
  formatPagesLabel,
  looksLikePdf,
  pageCountErrorMessage,
  sumCounts,
} from '@/tools/pdf/pdf-page-counter';

interface CountItem {
  id: string;
  file: File;
  name: string;
  size: number;
  /** Page count once read; null while still reading or after a failure. */
  pages: number | null;
  error: string | null;
}

const MAX_FILE_MB = 100;

export default function PdfPageCounterTool() {
  const [items, setItems] = useState<CountItem[]>([]);
  const [addError, setAddError] = useState<string | null>(null);
  // Bumped after every pick so FileDrop's file input resets and the same file can be chosen again.
  const [dropKey, setDropKey] = useState(0);

  // Mirror of the list so async readers always merge into the latest rows.
  const itemsRef = useRef<CountItem[]>([]);
  const idRef = useRef(0);
  // Incremented by Clear all and on unmount; readers from an older generation are ignored.
  const generationRef = useRef(0);

  useEffect(
    () => () => {
      generationRef.current += 1;
    },
    [],
  );

  function commit(next: CountItem[]) {
    itemsRef.current = next;
    setItems(next);
  }

  async function readCount(item: CountItem, generation: number) {
    let pages: number | null = null;
    let error: string | null = null;

    try {
      const bytes = new Uint8Array(await item.file.arrayBuffer());
      if (generationRef.current !== generation) return;
      // Imported lazily so pdf-lib stays out of the initial page bundle and is cached for later runs.
      const { PDFDocument } = await import('pdf-lib');
      if (generationRef.current !== generation) return;
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      pages = doc.getPageCount();
    } catch (err) {
      error = pageCountErrorMessage(err);
    }

    if (generationRef.current !== generation) return;
    const current = itemsRef.current;
    const index = current.findIndex((entry) => entry.id === item.id);
    if (index === -1) return; // removed or cleared while this file was being read
    const updated = current.slice();
    updated[index] = { ...current[index], pages, error };
    commit(updated);
  }

  function handleAdd(next: File) {
    setDropKey((key) => key + 1);
    setAddError(null);

    if (!looksLikePdf(next.name, next.type)) {
      setAddError(
        `“${next.name}” is not a PDF. Choose a file whose name ends in .pdf — other document types cannot be counted here.`,
      );
      return;
    }
    if (itemsRef.current.length >= MAX_COUNT_FILES) {
      setAddError(
        `This counter holds up to ${MAX_COUNT_FILES} PDFs at a time. Remove a file, or press Clear all and start a fresh list.`,
      );
      return;
    }
    const key = fileKey(next);
    if (itemsRef.current.some((entry) => fileKey(entry) === key)) {
      setAddError(`“${next.name}” is already in the list with the same size, so it was skipped.`);
      return;
    }

    const item: CountItem = {
      id: `pdf-${Date.now()}-${(idRef.current += 1)}`,
      file: next,
      name: next.name,
      size: next.size,
      pages: null,
      error: null,
    };
    commit([...itemsRef.current, item]);
    void readCount(item, generationRef.current);
  }

  function removeItem(id: string) {
    setAddError(null);
    commit(itemsRef.current.filter((entry) => entry.id !== id));
  }

  function clearAll() {
    generationRef.current += 1;
    commit([]);
    setAddError(null);
    setDropKey((key) => key + 1);
  }

  const summary = sumCounts(items);
  useToolUsed('pdf-page-counter', summary.counted > 0);

  return (
    <div className="tool-panel">
      <span className="label">Add PDF files</span>
      <FileDrop
        key={dropKey}
        accept="application/pdf,.pdf"
        onFile={handleAdd}
        maxSizeMB={MAX_FILE_MB}
        hint={`PDF only · up to ${MAX_FILE_MB} MB per file · as many as ${MAX_COUNT_FILES} per list · counted on your device.`}
      />

      <ErrorNote>{addError}</ErrorNote>

      {items.length === 0 ? (
        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          No PDFs added yet. Pick a document above and it joins the list; repeat to add more. Page counts appear as
          each file is read, and the totals below combine every document in the list.
        </p>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              label="Total pages"
              value={summary.totalPages.toLocaleString('en-US')}
              hint={
                summary.pending > 0
                  ? `${summary.pending} ${summary.pending === 1 ? 'file' : 'files'} still being read`
                  : 'across every counted PDF'
              }
            />
            <StatCard
              label="Files counted"
              value={summary.counted}
              hint={`of ${summary.fileCount} ${summary.fileCount === 1 ? 'file' : 'files'} listed`}
            />
            <StatCard
              label="Failed files"
              value={summary.failed}
              hint={summary.failed > 0 ? 'see the notes in the list' : 'none so far'}
            />
            <StatCard label="Total size" value={formatBytes(summary.totalSize)} hint="all listed files combined" />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-600" role="status" aria-live="polite">
              <span className="font-semibold text-slate-900">{summary.fileCount}</span>{' '}
              {summary.fileCount === 1 ? 'file' : 'files'} ·{' '}
              <span className="font-semibold text-slate-900">{formatPagesLabel(summary.totalPages)}</span> counted
              {summary.pending > 0 ? ` · ${summary.pending} still reading…` : ''}
            </p>
            <button type="button" onClick={clearAll} className="btn btn-ghost btn-sm">
              Clear all
            </button>
          </div>

          <ul className="mt-2 space-y-2" aria-label="PDF files in the list">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-[10px] font-bold tracking-wide text-orange-700 ring-1 ring-orange-200"
                    aria-hidden="true"
                  >
                    PDF
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900" title={item.name}>
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">{formatBytes(item.size)}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end sm:pl-4">
                  <div className="min-w-0 text-left sm:max-w-[15rem] sm:text-right" aria-live="polite">
                    {item.pages !== null ? (
                      <p className="text-sm font-semibold tabular-nums text-slate-900">{formatPagesLabel(item.pages)}</p>
                    ) : item.error ? (
                      <p className="break-words text-xs font-medium leading-relaxed text-red-700">{item.error}</p>
                    ) : (
                      <p className="text-sm text-slate-500" role="status">
                        Counting pages…
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="btn btn-ghost btn-sm shrink-0 text-red-600 hover:bg-red-50 hover:text-red-700"
                    aria-label={`Remove ${item.name}`}
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Each document is opened in this tab just long enough to read its page tree, then released. Nothing about
            the files or their contents is sent anywhere.
          </p>
        </>
      )}
    </div>
  );
}
