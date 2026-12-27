import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { trackEvent, trackToolUsed } from './analytics';

class FakeCustomEvent {
  type: string;
  detail: unknown;
  constructor(type: string, init?: { detail?: unknown }) {
    this.type = type;
    this.detail = init?.detail;
  }
}

let gtag: ReturnType<typeof vi.fn>;
let plausible: ReturnType<typeof vi.fn>;
let toolboxTrack: ReturnType<typeof vi.fn>;
let dispatchEvent: ReturnType<typeof vi.fn>;
let buffer: unknown[];

beforeEach(() => {
  gtag = vi.fn();
  plausible = vi.fn();
  toolboxTrack = vi.fn();
  dispatchEvent = vi.fn();
  buffer = [];
  vi.stubGlobal('window', {
    gtag,
    plausible,
    toolboxAnalytics: { track: toolboxTrack },
    dispatchEvent,
  });
  vi.stubGlobal('sessionStorage', {
    getItem: vi.fn(() => (buffer.length ? JSON.stringify(buffer) : null)),
    setItem: vi.fn((_key: string, value: string) => {
      buffer = JSON.parse(value);
    }),
  });
  vi.stubGlobal('CustomEvent', FakeCustomEvent);
  vi.stubGlobal('navigator', { onLine: true });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('analytics facade → Google Analytics 4 adapter', () => {
  it('forwards events to gtag with sanitised, coarse properties only', () => {
    trackEvent('tool_used', {
      tool: 'word-counter',
      offline: false,
      query_length: 3,
      big: 'x'.repeat(200),
      skipped: undefined,
      notFinite: Number.NaN,
    });

    expect(gtag).toHaveBeenCalledTimes(1);
    expect(gtag).toHaveBeenCalledWith('event', 'tool_used', {
      tool: 'word-counter',
      offline: false,
      query_length: 3,
      big: 'x'.repeat(80),
    });
    // The other adapters receive the same clean properties.
    expect(plausible).toHaveBeenCalledWith('tool_used', {
      props: { tool: 'word-counter', offline: false, query_length: 3, big: 'x'.repeat(80) },
    });
    expect(toolboxTrack).toHaveBeenCalledWith('tool_used', {
      tool: 'word-counter',
      offline: false,
      query_length: 3,
      big: 'x'.repeat(80),
    });
  });

  it('sends nothing to gtag when no adapter exists', () => {
    vi.stubGlobal('window', { dispatchEvent });
    trackEvent('search_performed', { query_length: 4, results: 2, opened: true });
    expect(gtag).not.toHaveBeenCalled();
    expect(dispatchEvent).toHaveBeenCalledWith(expect.objectContaining({ type: 'toolbox:analytics' }));
  });

  it('never lets a throwing gtag break the caller and still buffers the event locally', () => {
    gtag.mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => trackEvent('error_occurred', { reason: 'file_too_large', bucket: '1MB-5MB' })).not.toThrow();
    expect(buffer).toHaveLength(1);
    expect(buffer[0]).toMatchObject({ e: 'error_occurred', reason: 'file_too_large', bucket: '1MB-5MB' });
  });

  it('records offline tool use as two gtag events (debounced once per tool)', () => {
    vi.stubGlobal('navigator', { onLine: false });
    trackToolUsed('word-counter');
    expect(gtag).toHaveBeenCalledWith('event', 'tool_used', { tool: 'word-counter', offline: true });
    expect(gtag).toHaveBeenCalledWith('event', 'offline_tool_used', { tool: 'word-counter' });
    // A second call within the 8 s window is ignored.
    gtag.mockClear();
    trackToolUsed('word-counter');
    expect(gtag).not.toHaveBeenCalled();
  });
});
