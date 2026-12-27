/**
 * Client-side "shared inbox" for the PWA share target and file handlers (Phase 4).
 *
 * Everything shared with Toolbox stays on the device: the service worker stores POSTed
 * share payloads in the `toolbox-inbox` Cache Storage bucket (shared with this module —
 * the name is unversioned so pending shares survive service-worker updates), and the
 * /share-target/ page plus FileDrop read from the same bucket.
 *
 * Layout (keys are absolute URLs so Cache Storage can match them directly):
 *   `${origin}${BASE}/__inbox/${id}/meta`       → JSON InboxMeta
 *   `${origin}${BASE}/__inbox/${id}/file/${i}`  → the i-th shared File
 *
 * Pure helpers (classification, accept matching) live in share-target.ts.
 */
import { fileMatchesAccept, type SharedFileLike } from './share-target';
import { withBase } from './site';

export const INBOX_CACHE = 'toolbox-inbox';
const INBOX_PATH = '/__inbox/';
/** Inbox entries older than this are pruned when the share page opens. */
export const INBOX_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export interface InboxFileMeta {
  name: string;
  type: string;
  size: number;
  /** Index of the Cache Storage file entry (stable within the entry). */
  slot: number;
}

export interface InboxMeta {
  id: string;
  createdAt: number;
  title?: string;
  text?: string;
  url?: string;
  files: InboxFileMeta[];
}

export interface InboxEntry {
  meta: InboxMeta;
  files: File[];
}

function inboxSupported(): boolean {
  return typeof window !== 'undefined' && typeof caches !== 'undefined';
}

function entryBase(id: string): string {
  return `${window.location.origin}${withBase(INBOX_PATH)}${id}`;
}

function metaKey(id: string): string {
  return `${entryBase(id)}/meta`;
}

function fileKey(id: string, slot: number): string {
  return `${entryBase(id)}/file/${slot}`;
}

export function newInboxId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `share-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function jsonResponse(value: unknown): Response {
  return new Response(JSON.stringify(value), { headers: { 'Content-Type': 'application/json' } });
}

async function readMetaFromCache(cache: Cache, id: string): Promise<InboxMeta | null> {
  const response = await cache.match(metaKey(id));
  if (!response) return null;
  try {
    const meta = (await response.json()) as InboxMeta;
    if (!meta || typeof meta.id !== 'string' || !Array.isArray(meta.files)) return null;
    return meta;
  } catch {
    return null;
  }
}

/** Store shared files/text/url locally (used for launchQueue file handlers and the manual picker). */
export async function saveInbox(payload: {
  title?: string;
  text?: string;
  url?: string;
  files?: File[];
}): Promise<InboxMeta | null> {
  if (!inboxSupported()) return null;
  const files = (payload.files ?? []).filter((f) => f && f.size > 0);
  const title = (payload.title ?? '').trim();
  const text = (payload.text ?? '').trim();
  const url = (payload.url ?? '').trim();
  if (files.length === 0 && !title && !text && !url) return null;

  const id = newInboxId();
  const cache = await caches.open(INBOX_CACHE);
  const fileMetas: InboxFileMeta[] = [];
  for (let i = 0; i < files.length; i += 1) {
    const file = files[i];
    await cache.put(
      fileKey(id, i),
      new Response(file, {
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
          'X-File-Name': encodeURIComponent(file.name || `file-${i}`),
        },
      }),
    );
    fileMetas.push({ name: file.name || `file-${i}`, type: file.type || 'application/octet-stream', size: file.size, slot: i });
  }
  const meta: InboxMeta = { id, createdAt: Date.now(), ...(title ? { title } : {}), ...(text ? { text } : {}), ...(url ? { url } : {}), files: fileMetas };
  await cache.put(metaKey(id), jsonResponse(meta));
  return meta;
}

async function cacheFileToFile(response: Response, meta: InboxFileMeta): Promise<File> {
  const encodedName = response.headers.get('X-File-Name');
  let name = meta.name;
  if (encodedName) {
    try {
      name = decodeURIComponent(encodedName);
    } catch {
      name = meta.name;
    }
  }
  const type = meta.type || response.headers.get('Content-Type') || 'application/octet-stream';
  const blob = await response.blob();
  return new File([blob], name, { type });
}

/** Read one inbox entry (metadata + files) or null when it no longer exists. */
export async function readInbox(id: string): Promise<InboxEntry | null> {
  if (!inboxSupported()) return null;
  const cache = await caches.open(INBOX_CACHE);
  const meta = await readMetaFromCache(cache, id);
  if (!meta) return null;
  const files: File[] = [];
  for (const fm of meta.files) {
    const response = await cache.match(fileKey(id, fm.slot));
    if (response) files.push(await cacheFileToFile(response, fm));
  }
  return { meta, files };
}

/** Delete an inbox entry and all of its files. */
export async function deleteInbox(id: string): Promise<void> {
  if (!inboxSupported()) return;
  const cache = await caches.open(INBOX_CACHE);
  const meta = await readMetaFromCache(cache, id);
  const slots = meta ? meta.files.map((f) => f.slot) : [];
  await Promise.all([cache.delete(metaKey(id)), ...slots.map((slot) => cache.delete(fileKey(id, slot)))]);
}

/** All inbox entries, newest first. */
export async function listInbox(): Promise<InboxEntry[]> {
  if (!inboxSupported()) return [];
  const cache = await caches.open(INBOX_CACHE);
  const requests = await cache.keys();
  const ids = new Set<string>();
  const prefix = `${window.location.origin}${withBase(INBOX_PATH)}`;
  for (const request of requests) {
    if (!request.url.startsWith(prefix) || !request.url.endsWith('/meta')) continue;
    const rest = request.url.slice(prefix.length, -'/meta'.length);
    if (rest && !rest.includes('/')) ids.add(decodeURIComponent(rest));
  }
  const entries: InboxEntry[] = [];
  for (const id of ids) {
    const entry = await readInbox(id);
    if (entry) entries.push(entry);
  }
  entries.sort((a, b) => b.meta.createdAt - a.meta.createdAt);
  return entries;
}

/** Remove entries older than maxAgeMs (default 24 h). Returns how many were removed. */
export async function pruneInbox(maxAgeMs: number = INBOX_MAX_AGE_MS): Promise<number> {
  if (!inboxSupported()) return 0;
  const entries = await listInbox();
  const cutoff = Date.now() - maxAgeMs;
  let removed = 0;
  for (const entry of entries) {
    if (entry.meta.createdAt < cutoff) {
      await deleteInbox(entry.meta.id);
      removed += 1;
    }
  }
  return removed;
}

/**
 * Take the first pending shared file that satisfies an <input accept> string.
 * `preferredId` (from ?shared=<id> after clicking a recommendation) restricts the
 * search to that inbox entry. Consuming removes the file from the inbox (and the entry
 * itself when nothing else remains), so a share is never loaded twice.
 */
export function takeSharedFile(accept: string, preferredId?: string | null): Promise<File | null> {
  // Serialise takes: a page can mount several FileDrops at once, and only one of them
  // may consume a pending share.
  const run = () => takeSharedFileNow(accept, preferredId);
  const result = takeChain.then(run, run);
  takeChain = result.then(
    () => null,
    () => null,
  );
  return result;
}

let takeChain: Promise<unknown> = Promise.resolve();

async function takeSharedFileNow(accept: string, preferredId?: string | null): Promise<File | null> {
  if (!inboxSupported()) return null;
  const cache = await caches.open(INBOX_CACHE);
  const tryEntry = async (meta: InboxMeta): Promise<File | null> => {
    for (const fm of meta.files) {
      const fileLike: SharedFileLike = { name: fm.name, type: fm.type };
      if (!fileMatchesAccept(fileLike, accept)) continue;
      const response = await cache.match(fileKey(meta.id, fm.slot));
      if (!response) continue;
      const file = await cacheFileToFile(response, fm);
      const remaining = meta.files.filter((f) => f.slot !== fm.slot);
      await cache.delete(fileKey(meta.id, fm.slot));
      if (remaining.length === 0) {
        // The share has been handed to a tool: drop the whole entry (title/text too) so
        // returning to /share-target/ does not show a stale leftover of the same share.
        await cache.delete(metaKey(meta.id));
      } else {
        await cache.put(metaKey(meta.id), jsonResponse({ ...meta, files: remaining }));
      }
      return file;
    }
    return null;
  };

  if (preferredId) {
    const meta = await readMetaFromCache(cache, preferredId);
    if (!meta) return null;
    return tryEntry(meta);
  }

  const entries = await listInbox();
  for (const entry of entries) {
    const file = await tryEntry(entry.meta);
    if (file) return file;
  }
  return null;
}

/** URL of a tool page that should pick up inbox entry `id` (see FileDrop). */
export function handoffHref(id: string, category: string, slug: string): string {
  return `${withBase(`/tools/${category}/${slug}/`)}?shared=${encodeURIComponent(id)}`;
}
