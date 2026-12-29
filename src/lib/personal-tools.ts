/**
 * Personal, on-device Toolbox data: pinned tools and recently used tools.
 *
 * Everything lives in the browser's localStorage — nothing is uploaded, synced or sent
 * to analytics. Unknown/corrupt values are ignored safely (the features simply appear
 * empty), and multi-tab changes are picked up through the `storage` event.
 *
 * Keys:
 *   toolbox:pinned-tools  JSON array of tool slugs (newest pin first, max 12)
 *   toolbox:tool-history  JSON array of { slug, at } entries (newest use first, max 20)
 *
 * Pure list helpers are exported separately from the storage helpers so they can be
 * unit-tested without a browser.
 */

export const PINNED_TOOLS_KEY = 'toolbox:pinned-tools';
export const TOOL_HISTORY_KEY = 'toolbox:tool-history';
export const MAX_PINNED_TOOLS = 12;
export const MAX_TOOL_HISTORY = 20;

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_SLUG_LENGTH = 80;

export interface ToolHistoryEntry {
  slug: string;
  /** Unix timestamp in milliseconds of the most recent use. */
  at: number;
}

export const EMPTY_PINNED: string[] = [];
export const EMPTY_HISTORY: ToolHistoryEntry[] = [];

function cleanSlug(value: unknown): string {
  return typeof value === 'string' && value.length <= MAX_SLUG_LENGTH && SLUG_RE.test(value) ? value : '';
}

/* ------------------------------------------------------------------ */
/* Pure list operations                                                */
/* ------------------------------------------------------------------ */

/** Parse a stored pinned-tools value into a clean, de-duplicated, capped slug list. */
export function parsePinnedTools(raw: string | null | undefined): string[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const out: string[] = [];
  for (const item of data) {
    const slug = cleanSlug(item);
    if (slug && !out.includes(slug)) {
      out.push(slug);
      if (out.length >= MAX_PINNED_TOOLS) break;
    }
  }
  return out;
}

/** Pin a tool (newest first) or unpin it when already pinned. Returns a new array. */
export function togglePinnedTool(pins: string[], slug: string): string[] {
  const clean = cleanSlug(slug);
  if (!clean) return pins;
  if (pins.includes(clean)) return pins.filter((item) => item !== clean);
  return [clean, ...pins.filter((item) => item !== clean)].slice(0, MAX_PINNED_TOOLS);
}

/** Parse a stored tool-history value: valid entries only, one per slug (newest kept), newest first, capped. */
export function parseToolHistory(raw: string | null | undefined): ToolHistoryEntry[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const bySlug = new Map<string, number>();
  for (const item of data) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const slug = cleanSlug(record.slug);
    if (!slug) continue;
    const at = typeof record.at === 'number' && Number.isFinite(record.at) && record.at > 0 ? record.at : 0;
    const previous = bySlug.get(slug);
    if (previous === undefined || at > previous) bySlug.set(slug, at);
  }
  return [...bySlug.entries()]
    .map(([slug, at]) => ({ slug, at }))
    .sort((a, b) => b.at - a.at)
    .slice(0, MAX_TOOL_HISTORY);
}

/** Record a tool use: moves the slug to the front with a fresh timestamp and caps the list. */
export function addToolHistoryEntry(history: ToolHistoryEntry[], slug: string, at: number = Date.now()): ToolHistoryEntry[] {
  const clean = cleanSlug(slug);
  if (!clean) return history;
  const stamp = typeof at === 'number' && Number.isFinite(at) && at > 0 ? at : Date.now();
  return [{ slug: clean, at: stamp }, ...history.filter((entry) => entry.slug !== clean)].slice(0, MAX_TOOL_HISTORY);
}

/** Remove one tool from the history list. */
export function removeToolHistoryEntry(history: ToolHistoryEntry[], slug: string): ToolHistoryEntry[] {
  return history.filter((entry) => entry.slug !== slug);
}

/* ------------------------------------------------------------------ */
/* Storage (browser only, all guarded)                                 */
/* ------------------------------------------------------------------ */

function storageAvailable(): boolean {
  return typeof window !== 'undefined';
}

function readRaw(key: string): string | null {
  if (!storageAvailable()) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeRaw(key: string, value: string | null): boolean {
  if (!storageAvailable()) return false;
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
    return true;
  } catch {
    /* storage may be unavailable (private mode, quota) — features stay in-memory only */
    return false;
  }
}

const listeners = new Set<() => void>();
let storageListenerAttached = false;

function emitChange(): void {
  for (const listener of [...listeners]) listener();
}

function handleStorageEvent(event: StorageEvent): void {
  if (event.key === null || event.key === PINNED_TOOLS_KEY || event.key === TOOL_HISTORY_KEY) emitChange();
}

/** Subscribe to pin/history changes in this tab and in other tabs. Returns an unsubscribe function. */
export function subscribePersonalTools(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  listeners.add(listener);
  if (!storageListenerAttached) {
    storageListenerAttached = true;
    window.addEventListener('storage', handleStorageEvent);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && storageListenerAttached) {
      storageListenerAttached = false;
      window.removeEventListener('storage', handleStorageEvent);
    }
  };
}

let cachedPinnedRaw: string | null | undefined;
let cachedPinned: string[] = EMPTY_PINNED;

/** Referentially-stable snapshot of the pinned slugs for useSyncExternalStore. */
export function getPinnedSnapshot(): string[] {
  const raw = readRaw(PINNED_TOOLS_KEY);
  if (raw !== cachedPinnedRaw) {
    cachedPinnedRaw = raw;
    const parsed = parsePinnedTools(raw);
    cachedPinned = parsed.length > 0 ? parsed : EMPTY_PINNED;
  }
  return cachedPinned;
}

let cachedHistoryRaw: string | null | undefined;
let cachedHistory: ToolHistoryEntry[] = EMPTY_HISTORY;

/** Referentially-stable snapshot of the tool history for useSyncExternalStore. */
export function getHistorySnapshot(): ToolHistoryEntry[] {
  const raw = readRaw(TOOL_HISTORY_KEY);
  if (raw !== cachedHistoryRaw) {
    cachedHistoryRaw = raw;
    const parsed = parseToolHistory(raw);
    cachedHistory = parsed.length > 0 ? parsed : EMPTY_HISTORY;
  }
  return cachedHistory;
}

/** Pin or unpin a tool. Returns the new pinned list. */
export function togglePinned(slug: string): string[] {
  const next = togglePinnedTool(getPinnedSnapshot(), slug);
  if (writeRaw(PINNED_TOOLS_KEY, next.length > 0 ? JSON.stringify(next) : null)) emitChange();
  return next;
}

/** Record that a tool was used (moves it to the front of the recent list). */
export function addToolToHistory(slug: string, at: number = Date.now()): ToolHistoryEntry[] {
  const next = addToolHistoryEntry(getHistorySnapshot(), slug, at);
  if (writeRaw(TOOL_HISTORY_KEY, next.length > 0 ? JSON.stringify(next) : null)) emitChange();
  return next;
}

/** Clear the entire "Recently used" list. */
export function clearToolHistory(): void {
  if (writeRaw(TOOL_HISTORY_KEY, null)) emitChange();
}
