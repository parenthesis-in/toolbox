'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CopyButton, ErrorNote, FileDrop, StatCard, useToolUsed } from '@/components/tool-ui';
import { trackEvent } from '@/lib/analytics';
import { formatBytes } from '@/lib/utils';
import { pdfErrorMessage } from '@/tools/pdf/pdf-page-extractor';
import {
  cleanMetadataValue,
  formatPdfDate,
  parsePdfDate,
  pdfHeaderVersion,
  summarisePageSizes,
  type PageSize,
  type PageSizeSummary,
} from '@/tools/pdf/pdf-metadata-viewer';
import type { PDFDocument as PDFDocumentType } from 'pdf-lib';

interface DocumentFields {
  title: string | null;
  author: string | null;
  subject: string | null;
  keywords: string | null;
  creator: string | null;
  producer: string | null;
  created: string | null;
  modified: string | null;
}

interface MetadataReport {
  headerVersion: string | null;
  pageCount: number;
  pageSizes: PageSizeSummary[];
  fields: DocumentFields;
}

const PDF_ACCEPT = 'application/pdf,.pdf';
const MAX_FILE_MB = 50;

const DOCUMENT_ROWS: Array<{ key: keyof DocumentFields; label: string }> = [
  { key: 'title', label: 'Title' },
  { key: 'author', label: 'Author' },
  { key: 'subject', label: 'Subject' },
  { key: 'keywords', label: 'Keywords' },
  { key: 'creator', label: 'Creator' },
  { key: 'producer', label: 'Producer' },
  { key: 'created', label: 'Created' },
  { key: 'modified', label: 'Modified' },
];

/** Read a text getter defensively: malformed entries or unexpected types become "Not set". */
function readText(read: () => string | undefined): string | null {
  try {
    return cleanMetadataValue(read());
  } catch {
    return null;
  }
}

/** Read a date getter defensively: missing, malformed or invalid dates become "Not set". */
function readDate(read: () => Date | undefined): string | null {
  try {
    return formatPdfDate(parsePdfDate(read()));
  } catch {
    return null;
  }
}

function buildSummary(fileName: string, fileSize: number, report: MetadataReport): string {
  const lines = [
    `File: ${fileName}`,
    `Size: ${formatBytes(fileSize)}`,
    `PDF version: ${report.headerVersion ? `PDF ${report.headerVersion}` : 'Unknown'}`,
    `Pages: ${report.pageCount}`,
    '',
    ...DOCUMENT_ROWS.map((row) => `${row.label}: ${report.fields[row.key] ?? 'Not set'}`),
  ];
  return lines.join('\n');
}

function formatShare(share: number): string {
  return `${Math.round(share * 100)}%`;
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:gap-4">
      <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500 sm:w-32 sm:shrink-0 sm:pt-0.5">
        {label}
      </dt>
      <dd className="min-w-0 break-words text-sm text-slate-800">{value}</dd>
    </div>
  );
}

function NotSet() {
  return <span className="italic text-slate-400">Not set</span>;
}

export default function PdfMetadataViewerTool() {
  const [file, setFile] = useState<File | null>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<MetadataReport | null>(null);

  // Invalidates an in-flight read when another file is picked, the tool is cleared or unmounted.
  const runIdRef = useRef(0);

  useEffect(
    () => () => {
      runIdRef.current += 1;
    },
    [],
  );

  async function handleFile(next: File) {
    const runId = ++runIdRef.current;
    setFile(next);
    setReading(true);
    setError(null);
    setReport(null);

    try {
      const buffer = await next.arrayBuffer();
      if (runIdRef.current !== runId) return;
      const bytes = new Uint8Array(buffer);
      const headerVersion = pdfHeaderVersion(bytes);
      // Imported lazily so pdf-lib stays out of the initial page bundle.
      const { PDFDocument } = await import('pdf-lib');
      if (runIdRef.current !== runId) return;

      let doc: PDFDocumentType;
      try {
        // Encryption is deliberately not ignored: locked files get a plain explanation
        // instead of a half-read report.
        doc = await PDFDocument.load(bytes);
      } catch (loadError) {
        if (runIdRef.current !== runId) return;
        setError(pdfErrorMessage(loadError));
        trackEvent('error_occurred', { tool: 'pdf-metadata-viewer', reason: 'pdf_load_failed' });
        return;
      }
      if (runIdRef.current !== runId) return;

      const pageCount = doc.getPageCount();
      let sizes: PageSize[] = [];
      try {
        sizes = doc.getPages().map((page) => {
          const { width, height } = page.getSize();
          return { width, height };
        });
      } catch {
        sizes = [];
      }

      const fields: DocumentFields = {
        title: readText(() => doc.getTitle()),
        author: readText(() => doc.getAuthor()),
        subject: readText(() => doc.getSubject()),
        keywords: readText(() => doc.getKeywords()),
        creator: readText(() => doc.getCreator()),
        producer: readText(() => doc.getProducer()),
        created: readDate(() => doc.getCreationDate()),
        modified: readDate(() => doc.getModificationDate()),
      };

      if (runIdRef.current !== runId) return;
      setReport({ headerVersion, pageCount, pageSizes: summarisePageSizes(sizes), fields });
    } catch {
      if (runIdRef.current !== runId) return;
      setError('Could not read this file as a PDF. It may be damaged, empty or not a PDF at all.');
    } finally {
      if (runIdRef.current === runId) setReading(false);
    }
  }

  function clearAll() {
    runIdRef.current += 1;
    setFile(null);
    setReading(false);
    setError(null);
    setReport(null);
  }

  useToolUsed('pdf-metadata-viewer', report !== null);

  const fileName = file?.name ?? 'document';
  const fileSize = file?.size ?? 0;

  return (
    <div className="tool-panel">
      <FileDrop
        accept={PDF_ACCEPT}
        onFile={(next) => void handleFile(next)}
        onClear={clearAll}
        file={file}
        maxSizeMB={MAX_FILE_MB}
        hint="One PDF · up to 50 MB · properties are read in your browser · nothing is uploaded."
      />

      {reading ? (
        <p className="mt-4 text-sm text-slate-500" role="status" aria-live="polite">
          Reading document properties in your browser…
        </p>
      ) : null}

      {error ? (
        <div className="mt-4">
          <ErrorNote className="mt-0">{error}</ErrorNote>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Use Change above to choose a different PDF. Files locked with a password cannot be inspected until the
            protection is removed.
          </p>
        </div>
      ) : null}

      {report ? (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              label="Pages"
              value={report.pageCount}
              hint={report.pageCount === 1 ? 'single-page PDF' : 'in the document'}
            />
            <StatCard label="File size" value={formatBytes(fileSize)} hint="the file as stored on disk" />
            <StatCard
              label="PDF version"
              value={report.headerVersion ? `PDF ${report.headerVersion}` : 'Unknown'}
              hint="read from the %PDF- header"
            />
            <StatCard
              label="Page sizes"
              value={report.pageSizes.length === 0 ? '—' : report.pageSizes.length}
              hint={
                report.pageSizes.length === 0
                  ? 'sizes unavailable'
                  : report.pageSizes.length === 1
                    ? 'one size on every page'
                    : 'distinct sizes found'
              }
            />
          </div>

          <section
            className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
            aria-labelledby="pmv-document-heading"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id="pmv-document-heading" className="text-sm font-semibold text-slate-900">
                Document properties
              </h3>
              <CopyButton text={buildSummary(fileName, fileSize, report)} label="Copy metadata" />
            </div>
            <dl className="mt-3 divide-y divide-slate-200 border-t border-slate-200">
              {DOCUMENT_ROWS.map((row) => {
                const value = report.fields[row.key];
                return <DetailRow key={row.key} label={row.label} value={value ?? <NotSet />} />;
              })}
            </dl>
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              Values are shown exactly as stored in the document information dictionary; empty entries are marked Not
              set.
            </p>
          </section>

          <section className="mt-4 rounded-xl border border-slate-200 bg-white p-4" aria-labelledby="pmv-file-heading">
            <h3 id="pmv-file-heading" className="text-sm font-semibold text-slate-900">
              File details
            </h3>
            <dl className="mt-3 divide-y divide-slate-200 border-t border-slate-200">
              <DetailRow label="File name" value={<span className="break-all">{fileName}</span>} />
              <DetailRow
                label="File size"
                value={`${formatBytes(fileSize)} (${fileSize.toLocaleString('en-US')} bytes)`}
              />
              <DetailRow
                label="PDF version"
                value={
                  report.headerVersion ? (
                    `PDF ${report.headerVersion}`
                  ) : (
                    <span className="italic text-slate-400">Not found in the file header</span>
                  )
                }
              />
              <DetailRow
                label="Page count"
                value={`${report.pageCount} ${report.pageCount === 1 ? 'page' : 'pages'}`}
              />
              <DetailRow label="Encrypted" value="No — the document opened without a password" />
            </dl>
          </section>

          <section className="mt-4 rounded-xl border border-slate-200 bg-white p-4" aria-labelledby="pmv-sizes-heading">
            <h3 id="pmv-sizes-heading" className="text-sm font-semibold text-slate-900">
              Page sizes
            </h3>
            {report.pageSizes.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">Page dimensions could not be read from this document.</p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-200 border-t border-slate-200">
                {report.pageSizes.map((size) => (
                  <li
                    key={`${size.widthPt}x${size.heightPt}`}
                    className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                  >
                    <div className="min-w-0">
                      <p className="break-words text-sm font-medium text-slate-900">
                        {size.label}{' '}
                        <span className="font-normal capitalize text-slate-500">· {size.orientation}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {size.label === size.millimetres ? size.points : `${size.millimetres} · ${size.points}`}
                      </p>
                    </div>
                    <p className="shrink-0 text-xs font-medium tabular-nums text-slate-600">
                      {size.count} {size.count === 1 ? 'page' : 'pages'} · {formatShare(size.share)} of pages
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              Sizes come from each page’s media box. Pages within 6 pt of A4 (595.3 × 841.9 pt), US Letter (612 × 792
              pt) or Legal (612 × 1008 pt) are labelled with that paper name.
            </p>
          </section>

          <div className="mt-4">
            <button type="button" onClick={clearAll} className="btn btn-ghost btn-sm">
              Clear
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
