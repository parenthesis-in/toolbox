import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  INBOX_CACHE,
  deleteInbox,
  handoffHref,
  listInbox,
  pruneInbox,
  readInbox,
  saveInbox,
  takeSharedFile,
} from './shared-inbox';

/** Minimal in-memory stand-in for the Cache Storage API used by the shared inbox. */
class FakeCache {
  private store = new Map<string, Response>();
  private keyOf(request: RequestInfo | URL): string {
    if (typeof request === 'string') return request;
    if (request instanceof URL) return request.href;
    return (request as Request).url;
  }
  async match(request: RequestInfo | URL): Promise<Response | undefined> {
    return this.store.get(this.keyOf(request))?.clone();
  }
  async put(request: RequestInfo | URL, response: Response): Promise<void> {
    this.store.set(this.keyOf(request), response.clone());
  }
  async delete(request: RequestInfo | URL): Promise<boolean> {
    return this.store.delete(this.keyOf(request));
  }
  async keys(): Promise<Request[]> {
    return [...this.store.keys()].map((url) => new Request(url));
  }
}

class FakeCacheStorage {
  private buckets = new Map<string, FakeCache>();
  async open(name: string): Promise<FakeCache> {
    if (!this.buckets.has(name)) this.buckets.set(name, new FakeCache());
    return this.buckets.get(name)!;
  }
  async keys(): Promise<string[]> {
    return [...this.buckets.keys()];
  }
}

function file(name: string, type: string, content: string): File {
  return new File([content], name, { type });
}

beforeEach(() => {
  vi.stubGlobal('caches', new FakeCacheStorage());
  vi.stubGlobal('window', { location: { origin: 'https://example.test' } });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('shared inbox', () => {
  it('saves files and text locally and lists them newest first', async () => {
    const first = await saveInbox({ files: [file('photo.png', 'image/png', 'PNGDATA')], title: 'Photo', text: 'hello' });
    expect(first).not.toBeNull();
    expect(first!.files).toEqual([{ name: 'photo.png', type: 'image/png', size: 7, slot: 0 }]);
    const second = await saveInbox({ files: [file('doc.pdf', 'application/pdf', '%PDF-1.4')] });

    const entries = await listInbox();
    expect(entries).toHaveLength(2);
    expect(new Set(entries.map((e) => e.meta.id))).toEqual(new Set([first!.id, second!.id]));
    // Newest first (allow equal timestamps by checking the sort comparator).
    expect(entries[0].meta.createdAt).toBeGreaterThanOrEqual(entries[1].meta.createdAt);

    const entry = await readInbox(first!.id);
    expect(entry?.meta.title).toBe('Photo');
    expect(entry?.meta.text).toBe('hello');
    expect(entry?.files).toHaveLength(1);
    expect(entry?.files[0].name).toBe('photo.png');
    expect(entry?.files[0].type).toBe('image/png');
    expect(await entry!.files[0].text()).toBe('PNGDATA');
    expect(await (await readInbox(second!.id))!.files[0].text()).toBe('%PDF-1.4');
  });

  it('ignores empty shares', async () => {
    expect(await saveInbox({})).toBeNull();
    expect(await saveInbox({ text: '   ', files: [] })).toBeNull();
    expect((await saveInbox({ text: 'only text' }))?.files).toEqual([]);
  });

  it('keeps entries in the toolbox-inbox bucket', async () => {
    await saveInbox({ files: [file('a.txt', 'text/plain', 'x')] });
    expect(await caches.keys()).toContain(INBOX_CACHE);
  });

  it('takes the first matching file and removes it from the inbox', async () => {
    await saveInbox({ files: [file('notes.txt', 'text/plain', 'notes')] });
    const image = await saveInbox({ files: [file('photo.png', 'image/png', 'PNG')] });

    // A PDF request does not consume the image or the text file.
    expect(await takeSharedFile('application/pdf')).toBeNull();
    expect(await listInbox()).toHaveLength(2);

    const taken = await takeSharedFile('image/png,image/jpeg,image/webp');
    expect(taken?.name).toBe('photo.png');
    expect(await taken!.text()).toBe('PNG');
    // The image entry had nothing else, so the whole entry is gone; the text entry remains.
    const remaining = await listInbox();
    expect(remaining.map((e) => e.meta.id)).toEqual(expect.not.arrayContaining([image!.id]));
    expect(remaining).toHaveLength(1);
    expect(remaining[0].meta.files[0].name).toBe('notes.txt');
    // Taking the same share twice yields nothing.
    expect(await takeSharedFile('image/png')).toBeNull();
  });

  it('removes only the consumed file when an entry holds several files', async () => {
    const meta = await saveInbox({
      files: [file('one.png', 'image/png', 'ONE'), file('two.jpg', 'image/jpeg', 'TWO')],
    });
    expect(await takeSharedFile('image/png')).toMatchObject({ name: 'one.png' });
    const entry = await readInbox(meta!.id);
    expect(entry?.files.map((f) => f.name)).toEqual(['two.jpg']);
    const next = await takeSharedFile('image/jpeg');
    expect(next?.name).toBe('two.jpg');
    expect(await next!.text()).toBe('TWO');
    expect(await readInbox(meta!.id)).toBeNull();
  });

  it('drops the whole entry once its last file is consumed (no stale text leftover)', async () => {
    const meta = await saveInbox({ files: [file('a.png', 'image/png', 'A')], text: 'caption', url: 'https://example.com' });
    expect(await takeSharedFile('image/*')).toMatchObject({ name: 'a.png' });
    expect(await readInbox(meta!.id)).toBeNull();
    expect(await listInbox()).toEqual([]);
  });

  it('keeps text-only shares until they are removed manually', async () => {
    const meta = await saveInbox({ text: 'just text', url: 'https://example.com' });
    expect(await takeSharedFile('image/*')).toBeNull();
    const entry = await readInbox(meta!.id);
    expect(entry?.meta.text).toBe('just text');
    expect(entry?.meta.url).toBe('https://example.com');
  });

  it('honours a preferred inbox id (from ?shared=<id>)', async () => {
    const text = await saveInbox({ files: [file('notes.txt', 'text/plain', 'x')] });
    const image = await saveInbox({ files: [file('photo.png', 'image/png', 'PNG')] });

    // Preferring the text entry for an image request must not fall back to the image entry.
    expect(await takeSharedFile('image/png', text!.id)).toBeNull();
    expect(await listInbox()).toHaveLength(2);

    const taken = await takeSharedFile('image/png', image!.id);
    expect(taken?.name).toBe('photo.png');
    expect((await listInbox()).map((e) => e.meta.id)).toEqual([text!.id]);
    // Unknown id → nothing taken.
    expect(await takeSharedFile('text/plain', 'missing-id')).toBeNull();
  });

  it('serialises concurrent takes so a share is loaded exactly once', async () => {
    await saveInbox({ files: [file('photo.png', 'image/png', 'PNG')] });
    const [a, b] = await Promise.all([takeSharedFile('image/*'), takeSharedFile('image/*')]);
    expect([a, b].filter(Boolean)).toHaveLength(1);
  });

  it('deletes entries and prunes stale ones', async () => {
    const old = await saveInbox({ text: 'old share' });
    const fresh = await saveInbox({ text: 'fresh share' });
    await deleteInbox(fresh!.id);
    expect((await listInbox()).map((e) => e.meta.id)).toEqual([old!.id]);

    const kept = await saveInbox({ text: 'kept share' });
    // Age the first entry by rewriting its metadata timestamp.
    const cache = await caches.open(INBOX_CACHE);
    const url = `https://example.test/__inbox/${old!.id}/meta`;
    const meta = await (await cache.match(url))!.json();
    await cache.put(url, new Response(JSON.stringify({ ...meta, createdAt: Date.now() - 48 * 60 * 60 * 1000 }), { headers: { 'Content-Type': 'application/json' } }));

    expect(await pruneInbox()).toBe(1);
    expect((await listInbox()).map((e) => e.meta.id)).toEqual([kept!.id]);
  });

  it('builds handoff URLs with the shared id', () => {
    expect(handoffHref('abc-123', 'image', 'image-compressor')).toBe('/tools/image/image-compressor/?shared=abc-123');
    expect(handoffHref('id with space', 'pdf', 'pdf-to-images')).toBe('/tools/pdf/pdf-to-images/?shared=id%20with%20space');
  });

  it('degrades gracefully when Cache Storage is unavailable', async () => {
    vi.stubGlobal('caches', undefined);
    expect(await saveInbox({ text: 'x' })).toBeNull();
    expect(await listInbox()).toEqual([]);
    expect(await takeSharedFile('image/*')).toBeNull();
    expect(await readInbox('x')).toBeNull();
    await expect(deleteInbox('x')).resolves.toBeUndefined();
    expect(await pruneInbox()).toBe(0);
  });
});
