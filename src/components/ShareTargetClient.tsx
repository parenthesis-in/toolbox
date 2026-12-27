'use client';

import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import Link from 'next/link';
import { CopyButton } from '@/components/tool-ui';
import {
  deleteInbox,
  handoffHref,
  listInbox,
  pruneInbox,
  saveInbox,
  type InboxEntry,
  type InboxMeta,
} from '@/lib/shared-inbox';
import {
  classifyFile,
  isTextLikeKind,
  kindLabel,
  recommendForSharedText,
  recommendTools,
  type ShareKind,
} from '@/lib/share-target';
import { toolUrl } from '@/lib/site';
import { formatBytes } from '@/lib/utils';

interface LaunchFileHandle {
  getFile(): Promise<File>;
}

interface LaunchParams {
  files?: LaunchFileHandle[];
}

interface LaunchQueue {
  setConsumer(callback: (params: LaunchParams) => void | Promise<void>): void;
}

interface TextPreview {
  preview: string;
  full: string;
  truncated: boolean;
}

const PREVIEW_LIMIT = 4000;
const PREVIEW_MAX_BYTES = 256 * 1024;

function previewKey(metaId: string, slot: number): string {
  return `${metaId}:${slot}`;
}

function entryHasFiles(entry: InboxEntry): boolean {
  return entry.files.length > 0;
}

function toolLinksForKind(kind: ShareKind) {
  return recommendTools(kind);
}

/**
 * Client half of the PWA share target / file handlers (Phase 4).
 * Reads payloads the service worker (or launchQueue / the manual picker) stored in the
 * local inbox cache, shows what was shared and recommends tools. Image and PDF files
 * are handed off to file-input tools with ?shared=<id> (FileDrop loads them); text-like
 * files and shared text/URLs are shown for copying into a tool.
 */
export default function ShareTargetClient() {
  const [entries, setEntries] = useState<InboxEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [previews, setPreviews] = useState<Record<string, TextPreview>>({});
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const next = await listInbox();
      setEntries(next);
    } catch {
      setNotice('Shared items could not be read. Your browser may be blocking local storage (Cache Storage).');
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('error') === 'share') {
      setNotice('Something went wrong while receiving the shared item. Please try sharing it again.');
    }
    const inboxId = params.get('inbox');
    let cancelled = false;

    (async () => {
      try {
        await pruneInbox();
        await refresh();
        if (inboxId && !cancelled) {
          // If the redirect target is no longer present (expired or blocked), say so.
          const present = await listInbox();
          if (!present.some((entry) => entry.meta.id === inboxId)) {
            setNotice('That shared item is no longer available. It may have expired or already been opened in a tool.');
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    // File Handling API: file launches arrive here through window.launchQueue. Chrome
    // buffers launches until a consumer is registered, so setting it on mount is safe.
    const launchQueue = (window as unknown as { launchQueue?: LaunchQueue }).launchQueue;
    if (launchQueue && typeof launchQueue.setConsumer === 'function') {
      try {
        launchQueue.setConsumer(async (launchParams) => {
          const files: File[] = [];
          for (const handle of launchParams.files ?? []) {
            try {
              files.push(await handle.getFile());
            } catch {
              /* skip unreadable handle */
            }
          }
          if (files.length === 0) return;
          await saveInbox({ files });
          await refresh();
          setNotice(null);
        });
      } catch {
        /* File Handling API is an enhancement */
      }
    }

    return () => {
      cancelled = true;
    };
  }, [refresh]);

  // Load short text previews for text-like files (JSON, XML, CSV, Markdown, plain text).
  useEffect(() => {
    let cancelled = false;
    const missing = entries.flatMap((entry) =>
      entry.files
        .map((file, index) => ({ entry, file, index }))
        .filter(
          ({ entry, file, index }) =>
            isTextLikeKind(classifyFile(file)) &&
            file.size > 0 &&
            file.size <= PREVIEW_MAX_BYTES &&
            !previews[previewKey(entry.meta.id, entry.meta.files[index]?.slot ?? index)],
        ),
    );
    if (missing.length === 0) return;
    (async () => {
      const additions: Record<string, TextPreview> = {};
      for (const { entry, file, index } of missing) {
        try {
          const full = await file.text();
          const truncated = full.length > PREVIEW_LIMIT;
          additions[previewKey(entry.meta.id, entry.meta.files[index]?.slot ?? index)] = {
            preview: truncated ? full.slice(0, PREVIEW_LIMIT) : full,
            full,
            truncated,
          };
        } catch {
          /* unreadable file — skip preview */
        }
      }
      if (!cancelled && Object.keys(additions).length > 0) {
        setPreviews((prev) => ({ ...prev, ...additions }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [entries, previews]);

  const hasEntries = entries.length > 0;

  async function handleRemove(id: string) {
    setBusy(true);
    try {
      await deleteInbox(id);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleManualFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;
    setBusy(true);
    try {
      const meta = await saveInbox({ files });
      if (meta) setNotice(null);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  const totalFiles = useMemo(() => entries.reduce((sum, entry) => sum + entry.files.length, 0), [entries]);

  return (
    <div>
      {notice ? (
        <p className="mt-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900" role="status">
          {notice}
        </p>
      ) : null}

      {loading ? (
        <p className="mt-8 text-sm text-slate-500" role="status">
          Checking for shared items…
        </p>
      ) : null}

      {!loading && !hasEntries ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
          <h2 className="text-lg font-bold tracking-tight text-slate-900">Nothing shared yet</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Install Toolbox, then use your device’s share menu (Android, ChromeOS, Windows or Linux) and choose{' '}
            <strong className="font-semibold text-slate-800">Toolbox</strong>. Images, PDFs, JSON, XML, CSV, Markdown and
            text files arrive here — nothing is uploaded, because the file never leaves this device.
          </p>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            On desktop Chromium you can also open a supported file with Toolbox when it is installed as an app, or add a
            file below to try the flow.
          </p>

          <label className="mt-6 flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-7 text-center transition hover:border-brand-400 hover:bg-brand-50/40 focus-within:ring-2 focus-within:ring-brand-500 focus-within:ring-offset-2">
            <span className="text-sm font-semibold text-slate-800">
              <span className="text-brand-700">Choose files</span> to add to the inbox
            </span>
            <span className="text-xs text-slate-500">Stays on your device · images, PDF, JSON, XML, CSV, Markdown, text</span>
            <input type="file" multiple className="sr-only" onChange={(event) => void handleManualFiles(event)} />
          </label>
        </div>
      ) : null}

      {hasEntries ? (
        <div className="mt-8 space-y-6">
          <p className="text-sm text-slate-500">
            {entries.length} shared {entries.length === 1 ? 'item' : 'items'} · {totalFiles} {totalFiles === 1 ? 'file' : 'files'} — stored only
            on this device.
          </p>

          {entries.map((entry) => (
            <SharedEntryCard
              key={entry.meta.id}
              entry={entry}
              previews={previews}
              busy={busy}
              onRemove={() => void handleRemove(entry.meta.id)}
            />
          ))}

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-brand-300 hover:text-brand-700">
            Add more files…
            <input type="file" multiple className="sr-only" onChange={(event) => void handleManualFiles(event)} />
          </label>
        </div>
      ) : null}
    </div>
  );
}

function SharedEntryCard({
  entry,
  previews,
  busy,
  onRemove,
}: {
  entry: InboxEntry;
  previews: Record<string, TextPreview>;
  busy: boolean;
  onRemove: () => void;
}) {
  const { meta, files } = entry;
  const text = (meta.text ?? '').trim();
  const url = (meta.url ?? '').trim();
  const title = (meta.title ?? '').trim();
  const textLinks = recommendForSharedText(text, url);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6" aria-label={title || files[0]?.name || 'Shared item'}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-words text-base font-bold text-slate-900">
            {title || (files.length > 0 ? files[0].name : 'Shared text')}
          </h2>
          {title && files.length > 0 ? <p className="mt-0.5 truncate text-xs text-slate-500">{files[0].name}</p> : null}
        </div>
        <button type="button" onClick={onRemove} disabled={busy} className="btn btn-secondary btn-sm shrink-0">
          Remove
        </button>
      </div>

      {url ? (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Shared link</p>
          <p className="mt-1 break-all text-sm font-medium text-slate-800">{url}</p>
          <div className="mt-2">
            <CopyButton text={url} label="Copy link" />
          </div>
        </div>
      ) : null}

      {text ? (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Shared text</p>
          <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-words font-sans text-sm leading-6 text-slate-800">{text}</pre>
          <div className="mt-2">
            <CopyButton text={text} label="Copy text" />
          </div>
        </div>
      ) : null}

      {!entryHasFiles(entry) && (text || url) ? (
        <div className="mt-4">
          <p className="text-sm text-slate-600">Copy the text, then open a tool and paste it there:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {textLinks.map((link) => (
              <Link
                key={link.slug}
                href={toolUrl(link.category, link.slug)}
                className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:border-brand-300 hover:text-brand-700"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      {files.length > 0 ? (
        <ul className="mt-4 space-y-4">
          {files.map((file, index) => {
            const slot = meta.files[index]?.slot ?? index;
            const kind = classifyFile(file);
            return (
              <FileRow
                key={`${meta.id}:${slot}`}
                meta={meta}
                file={file}
                kind={kind}
                preview={previews[previewKey(meta.id, slot)]}
              />
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}

function FileRow({
  meta,
  file,
  kind,
  preview,
}: {
  meta: InboxMeta;
  file: File;
  kind: ShareKind;
  preview?: TextPreview;
}) {
  const tools = toolLinksForKind(kind);
  const handoffTools = tools.filter((tool) => tool.handoff);
  const pasteTools = tools.filter((tool) => !tool.handoff);
  const textLike = isTextLikeKind(kind);

  return (
    <li className="rounded-xl border border-slate-200 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">{kindLabel(kind)}</span>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800" title={file.name}>
          {file.name}
        </span>
        <span className="text-xs text-slate-500">{formatBytes(file.size)}</span>
      </div>

      {handoffTools.length > 0 ? (
        <div className="mt-3">
          <p className="text-xs text-slate-500">Open this file in a tool — it loads automatically from this device:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {handoffTools.map((tool, i) => (
              <a
                key={tool.slug}
                href={handoffHref(meta.id, tool.category, tool.slug)}
                className={i === 0 ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
              >
                {tool.label}
              </a>
            ))}
          </div>
        </div>
      ) : null}

      {textLike ? (
        <div className="mt-3">
          {!preview && file.size > PREVIEW_MAX_BYTES ? (
            <p className="text-xs text-slate-500">
              This file is {formatBytes(file.size)} — too large to preview here. Open a tool below and paste its contents after
              copying them from your editor.
            </p>
          ) : null}
          {preview ? (
            <div>
              <p className="text-xs text-slate-500">
                {preview.truncated ? `Preview (first ${PREVIEW_LIMIT.toLocaleString()} characters of ${preview.full.length.toLocaleString()}) — copy, then paste into a tool:` : 'Copy the contents, then paste them into a tool:'}
              </p>
              <pre className="mt-1.5 max-h-44 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 font-mono text-xs leading-5 text-slate-800">
                {preview.preview}
              </pre>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <CopyButton text={preview.full} label="Copy contents" />
                <span className="text-xs text-slate-500">The file stays in your inbox until you remove it.</span>
              </div>
            </div>
          ) : null}
          {pasteTools.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {pasteTools.map((tool) => (
                <Link
                  key={tool.slug}
                  href={toolUrl(tool.category, tool.slug)}
                  className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:border-brand-300 hover:text-brand-700"
                >
                  {tool.label}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {!textLike && handoffTools.length === 0 && pasteTools.length > 0 ? (
        <div className="mt-3">
          <p className="text-xs text-slate-500">Not sure what this file is? Look it up, then open it in a tool that accepts pasted text:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {pasteTools.map((tool) => (
              <Link
                key={tool.slug}
                href={toolUrl(tool.category, tool.slug)}
                className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:border-brand-300 hover:text-brand-700"
              >
                {tool.label}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </li>
  );
}
