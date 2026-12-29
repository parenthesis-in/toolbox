import { beforeEach, describe, expect, it, vi } from 'vitest';

type PersonalToolsModule = typeof import('./personal-tools');
let mod: PersonalToolsModule;
let storage: Map<string, string>;
let storageListeners: Array<(event: StorageEvent) => void>;
let addEventListener: ReturnType<typeof vi.fn>;
let removeEventListener: ReturnType<typeof vi.fn>;

beforeEach(async () => {
  vi.resetModules();
  storage = new Map();
  storageListeners = [];
  addEventListener = vi.fn((type: string, listener: (event: StorageEvent) => void) => {
    if (type === 'storage') storageListeners.push(listener);
  });
  removeEventListener = vi.fn((type: string, listener: (event: StorageEvent) => void) => {
    if (type === 'storage') storageListeners = storageListeners.filter((l) => l !== listener);
  });
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (key: string) => (storage.has(key) ? storage.get(key)! : null),
      setItem: (key: string, value: string) => storage.set(key, String(value)),
      removeItem: (key: string) => storage.delete(key),
    },
    addEventListener,
    removeEventListener,
  });
  mod = await import('./personal-tools');
});

describe('pinned tools — pure list helpers', () => {
  it('parses only valid, de-duplicated slugs in order and caps the list', () => {
    expect(mod.parsePinnedTools(null)).toEqual([]);
    expect(mod.parsePinnedTools('')).toEqual([]);
    expect(mod.parsePinnedTools('not json')).toEqual([]);
    expect(mod.parsePinnedTools('{"a":1}')).toEqual([]);
    expect(mod.parsePinnedTools('["word-counter", 42, "Bad Slug", "UPPER", "a--b", "../x", "json-formatter", "word-counter", ""]')).toEqual([
      'word-counter',
      'json-formatter',
    ]);
    const many = Array.from({ length: 20 }, (_, i) => `tool-${i}`);
    expect(mod.parsePinnedTools(JSON.stringify(many))).toHaveLength(mod.MAX_PINNED_TOOLS);
    expect(mod.MAX_PINNED_TOOLS).toBe(12);
  });

  it('toggles pins: prepend new pins, remove existing ones, cap at the maximum', () => {
    expect(mod.togglePinnedTool([], 'word-counter')).toEqual(['word-counter']);
    expect(mod.togglePinnedTool(['word-counter'], 'word-counter')).toEqual([]);
    expect(mod.togglePinnedTool(['a', 'b'], 'c')).toEqual(['c', 'a', 'b']);
    expect(mod.togglePinnedTool(['a', 'b', 'c'], 'b')).toEqual(['a', 'c']);
    // Invalid slugs are ignored (same array returned).
    const pins = ['a', 'b'];
    expect(mod.togglePinnedTool(pins, 'Not A Slug')).toBe(pins);
    expect(mod.togglePinnedTool(pins, '')).toBe(pins);

    let full = Array.from({ length: mod.MAX_PINNED_TOOLS }, (_, i) => `tool-${i}`);
    full = mod.togglePinnedTool(full, 'new-tool');
    expect(full).toHaveLength(mod.MAX_PINNED_TOOLS);
    expect(full[0]).toBe('new-tool');
    expect(full.at(-1)).toBe('tool-10');
  });
});

describe('tool history — pure list helpers', () => {
  it('parses history: valid entries only, newest per slug, newest first, capped', () => {
    expect(mod.parseToolHistory(null)).toEqual([]);
    expect(mod.parseToolHistory('{bad')).toEqual([]);
    expect(mod.parseToolHistory('{"slug":"a"}')).toEqual([]);
    const raw = JSON.stringify([
      { slug: 'word-counter', at: 100 },
      { slug: 'json-formatter', at: 300 },
      { slug: 'word-counter', at: 200 }, // newer duplicate wins
      { slug: 'Bad Slug', at: 999 },
      { slug: 'no-timestamp' },
      { slug: 'bad-time', at: 'yesterday' },
      null,
      'string-entry',
    ]);
    expect(mod.parseToolHistory(raw)).toEqual([
      { slug: 'json-formatter', at: 300 },
      { slug: 'word-counter', at: 200 },
      { slug: 'no-timestamp', at: 0 },
      { slug: 'bad-time', at: 0 },
    ]);

    const many = Array.from({ length: 30 }, (_, i) => ({ slug: `tool-${i}`, at: i + 1 }));
    const parsed = mod.parseToolHistory(JSON.stringify(many));
    expect(parsed).toHaveLength(mod.MAX_TOOL_HISTORY);
    expect(parsed[0]).toEqual({ slug: 'tool-29', at: 30 });
    expect(mod.MAX_TOOL_HISTORY).toBe(20);
  });

  it('moves a used tool to the front with a fresh timestamp and caps the list', () => {
    const history = [
      { slug: 'word-counter', at: 100 },
      { slug: 'json-formatter', at: 200 },
    ];
    expect(mod.addToolHistoryEntry(history, 'word-counter', 300)).toEqual([
      { slug: 'word-counter', at: 300 },
      { slug: 'json-formatter', at: 200 },
    ]);
    expect(mod.addToolHistoryEntry(history, 'qr-code-generator', 400)[0]).toEqual({ slug: 'qr-code-generator', at: 400 });
    expect(mod.addToolHistoryEntry(history, 'bad slug', 400)).toBe(history);

    let full = Array.from({ length: mod.MAX_TOOL_HISTORY }, (_, i) => ({ slug: `tool-${i}`, at: i + 1 }));
    full = mod.addToolHistoryEntry(full, 'new-tool', 500);
    expect(full).toHaveLength(mod.MAX_TOOL_HISTORY);
    expect(full[0]).toEqual({ slug: 'new-tool', at: 500 });
    expect(full.at(-1)!.slug).toBe('tool-18');
  });

  it('removes one entry without touching the rest', () => {
    const history = [
      { slug: 'a', at: 2 },
      { slug: 'b', at: 1 },
    ];
    expect(mod.removeToolHistoryEntry(history, 'a')).toEqual([{ slug: 'b', at: 1 }]);
    expect(mod.removeToolHistoryEntry(history, 'missing')).toEqual(history);
  });
});

describe('localStorage persistence, snapshots and subscriptions', () => {
  it('starts empty and returns stable empty snapshots', () => {
    expect(mod.getPinnedSnapshot()).toEqual([]);
    expect(mod.getPinnedSnapshot()).toBe(mod.getPinnedSnapshot());
    expect(mod.getHistorySnapshot()).toEqual([]);
    expect(mod.getPinnedSnapshot()).toBe(mod.EMPTY_PINNED);
    expect(mod.getHistorySnapshot()).toBe(mod.EMPTY_HISTORY);
  });

  it('persists pins, notifies subscribers and keeps snapshots referentially stable', () => {
    const listener = vi.fn();
    const unsubscribe = mod.subscribePersonalTools(listener);
    expect(addEventListener).toHaveBeenCalledWith('storage', expect.any(Function));

    const before = mod.getPinnedSnapshot();
    expect(mod.togglePinned('word-counter')).toEqual(['word-counter']);
    expect(storage.get(mod.PINNED_TOOLS_KEY)).toBe('["word-counter"]');
    expect(listener).toHaveBeenCalledTimes(1);
    const after = mod.getPinnedSnapshot();
    expect(after).toEqual(['word-counter']);
    expect(after).toBe(mod.getPinnedSnapshot());
    expect(after).not.toBe(before);

    // Pinning another keeps the newest first; unpinning the last removes the key.
    mod.togglePinned('json-formatter');
    expect(mod.getPinnedSnapshot()).toEqual(['json-formatter', 'word-counter']);
    mod.togglePinned('json-formatter');
    mod.togglePinned('word-counter');
    expect(mod.getPinnedSnapshot()).toEqual([]);
    expect(storage.has(mod.PINNED_TOOLS_KEY)).toBe(false);
    expect(listener).toHaveBeenCalledTimes(4);

    unsubscribe();
    expect(removeEventListener).toHaveBeenCalledWith('storage', expect.any(Function));
  });

  it('records, de-duplicates and clears tool history', () => {
    const listener = vi.fn();
    const unsubscribe = mod.subscribePersonalTools(listener);

    mod.addToolToHistory('word-counter', 1000);
    mod.addToolToHistory('json-formatter', 2000);
    mod.addToolToHistory('word-counter', 3000);
    expect(mod.getHistorySnapshot()).toEqual([
      { slug: 'word-counter', at: 3000 },
      { slug: 'json-formatter', at: 2000 },
    ]);
    expect(JSON.parse(storage.get(mod.TOOL_HISTORY_KEY)!)).toEqual([
      { slug: 'word-counter', at: 3000 },
      { slug: 'json-formatter', at: 2000 },
    ]);
    expect(listener).toHaveBeenCalledTimes(3);

    mod.clearToolHistory();
    expect(mod.getHistorySnapshot()).toEqual([]);
    expect(storage.has(mod.TOOL_HISTORY_KEY)).toBe(false);
    expect(listener).toHaveBeenCalledTimes(4);
    unsubscribe();
  });

  it('handles corrupt stored values and other-tab storage events', () => {
    storage.set(mod.PINNED_TOOLS_KEY, 'garbage');
    storage.set(mod.TOOL_HISTORY_KEY, '{"not":"an array"}');
    expect(mod.getPinnedSnapshot()).toEqual([]);
    expect(mod.getHistorySnapshot()).toEqual([]);

    storage.set(mod.TOOL_HISTORY_KEY, JSON.stringify([{ slug: 'qr-code-generator', at: 123 }]));
    const listener = vi.fn();
    const unsubscribe = mod.subscribePersonalTools(listener);
    // Simulate the browser firing a storage event from another tab.
    for (const l of storageListeners) l({ key: mod.TOOL_HISTORY_KEY } as StorageEvent);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(mod.getHistorySnapshot()).toEqual([{ slug: 'qr-code-generator', at: 123 }]);
    // Unrelated keys do not notify.
    listener.mockClear();
    for (const l of storageListeners) l({ key: 'something-else' } as StorageEvent);
    expect(listener).not.toHaveBeenCalled();
    unsubscribe();
  });

  it('does not throw when localStorage is blocked', async () => {
    vi.resetModules();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => {
          throw new Error('blocked');
        },
        setItem: () => {
          throw new Error('blocked');
        },
        removeItem: () => {
          throw new Error('blocked');
        },
      },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    const blocked = await import('./personal-tools');
    expect(blocked.getPinnedSnapshot()).toEqual([]);
    expect(blocked.getHistorySnapshot()).toEqual([]);
    expect(() => blocked.togglePinned('word-counter')).not.toThrow();
    expect(() => blocked.addToolToHistory('word-counter')).not.toThrow();
    expect(() => blocked.clearToolHistory()).not.toThrow();
  });
});
