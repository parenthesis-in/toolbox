'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import CategoryIcon from '@/components/CategoryIcon';
import { trackEvent } from '@/lib/analytics';
import { CATEGORIES } from '@/lib/categories';
import { getDictionary, type Locale } from '@/lib/i18n';
import { searchTools } from '@/lib/search';
import { toolUrl, withBase } from '@/lib/site';
import type { ToolSummary } from '@/lib/types';
import { cn } from '@/lib/utils';

/** Static, registry-generated index (precached by the service worker for offline search). */
const SEARCH_INDEX_URL = withBase('/search-index.json');

/**
 * Compact header search with instant typeahead and keyboard navigation
 * (combobox pattern). The slim tool index is fetched on first use from
 * /search-index.json instead of being embedded in every page, so pages stay
 * light; the service worker precaches that file, so search also works offline.
 *
 * Must be rendered inside a <Suspense> boundary because it reads `?q=`
 * (the SearchAction / sitelinks-search-box target).
 */
export default function ToolSearch({ locale = 'en' }: { locale?: Locale }) {
  const router = useRouter();
  const d = getDictionary(locale);
  const browseHref = locale === 'hi' ? '/hi/#categories' : '/tools/';
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';

  const [tools, setTools] = useState<ToolSummary[] | null>(null);
  const [indexFailed, setIndexFailed] = useState(false);
  const [query, setQuery] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const loadingRef = useRef(false);
  const baseId = useId();
  const inputId = `${baseId}-input`;
  const listId = `${baseId}-list`;

  const loadIndex = useCallback(() => {
    if (tools || loadingRef.current) return;
    loadingRef.current = true;
    setIndexFailed(false);
    fetch(SEARCH_INDEX_URL)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<ToolSummary[]>;
      })
      .then((data) => {
        if (Array.isArray(data)) {
          setTools(data);
        } else {
          throw new Error('Unexpected search index');
        }
      })
      .catch(() => {
        loadingRef.current = false;
        setIndexFailed(true);
      });
  }, [tools]);

  const trimmed = query.trim();
  const results = useMemo(() => (tools ? searchTools(tools, query, 7) : []), [tools, query]);

  // Prefill from /?q=... (SearchAction sitelinks search box) and load the index straight away.
  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      setOpen(true);
      loadIndex();
      inputRef.current?.focus();
    }
  }, [initialQuery, loadIndex]);

  useEffect(() => {
    setActive(0);
  }, [trimmed]);

  // Warm the small index once the browser is idle, so the first search is instant
  // (and the placeholder can show the tool count) without blocking first paint.
  useEffect(() => {
    if (tools) return;
    const idleWindow = window as Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };
    if (typeof idleWindow.requestIdleCallback === 'function') {
      const handle = idleWindow.requestIdleCallback(() => loadIndex(), { timeout: 2500 });
      return () => idleWindow.cancelIdleCallback?.(handle);
    }
    const timer = window.setTimeout(() => loadIndex(), 1200);
    return () => window.clearTimeout(timer);
  }, [tools, loadIndex]);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  function openTool(tool: ToolSummary) {
    trackEvent('search_performed', { query_length: trimmed.length, results: results.length, opened: true });
    setOpen(false);
    router.push(toolUrl(tool.category, tool.slug));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    trackEvent('search_performed', { query_length: trimmed.length, results: results.length, opened: false });
    if (results.length > 0) {
      openTool(results[Math.min(active, results.length - 1)]);
    } else {
      setOpen(false);
      router.push(trimmed ? `/tools/?q=${encodeURIComponent(trimmed)}` : browseHref);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, Math.max(results.length - 1, 0)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (event.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
    }
  }

  const expanded = open && trimmed.length > 0;
  const indexReady = tools !== null;

  return (
    <div ref={rootRef} className="relative w-full">
      <form role="search" onSubmit={handleSubmit} className="relative">
        <label htmlFor={inputId} className="sr-only">
          {d.search.label}
        </label>
        <svg
          viewBox="0 0 24 24"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.2-3.2" />
        </svg>
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          inputMode="search"
          role="combobox"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={expanded && results.length > 0 ? `${listId}-opt-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={indexReady ? d.search.placeholder(tools.length) : d.search.placeholderFallback}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            loadIndex();
          }}
          onFocus={() => {
            setOpen(true);
            loadIndex();
          }}
          onKeyDown={handleKeyDown}
          className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/80 pl-9 pr-3 text-sm text-slate-800 shadow-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
        />
      </form>

      {expanded ? (
        <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-lift sm:min-w-[26rem]">
          {!indexReady ? (
            <div className="px-4 py-4 text-sm text-slate-600" role="status">
              {indexFailed ? (
                <>
                  <p className="font-medium text-slate-900">{d.search.indexErrorTitle}</p>
                  <p className="mt-1 text-slate-500">
                    {d.search.indexErrorBefore}
                    <Link href={browseHref} onClick={() => setOpen(false)} className="link">
                      {d.search.browseAll}
                    </Link>
                    .
                  </p>
                </>
              ) : (
                <p className="text-slate-500">{d.search.loading}</p>
              )}
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-4 text-sm text-slate-600">
              <p className="font-medium text-slate-900">{d.search.noResults(trimmed)}</p>
              <Link href={browseHref} onClick={() => setOpen(false)} className="link mt-1 inline-block">
                {d.search.browseAllArrow}
              </Link>
            </div>
          ) : (
            <ul id={listId} role="listbox" aria-label={d.search.listLabel} className="max-h-[22rem] overflow-auto p-1.5">
              {results.map((tool, index) => {
                const meta = CATEGORIES[tool.category];
                const isActive = index === active;
                const shownName = locale === 'hi' ? tool.nameHi ?? tool.name : tool.name;
                const shownDescription = locale === 'hi' ? tool.descriptionHi ?? tool.description : tool.description;
                const shownCategory = locale === 'hi' ? meta.labelHi ?? meta.label : meta.label;
                return (
                  <li key={tool.slug} id={`${listId}-opt-${index}`} role="option" aria-selected={isActive}>
                    <Link
                      href={toolUrl(tool.category, tool.slug)}
                      onClick={() => {
                        trackEvent('search_performed', { query_length: trimmed.length, results: results.length, opened: true });
                        setOpen(false);
                      }}
                      onMouseEnter={() => setActive(index)}
                      className={cn(
                        'flex items-center gap-3 rounded-lg px-2.5 py-2 transition-colors',
                        isActive ? 'bg-brand-50' : 'hover:bg-slate-50',
                      )}
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                        <CategoryIcon category={tool.category} className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-900">{shownName}</span>
                        <span className="block truncate text-xs text-slate-500">{shownDescription}</span>
                      </span>
                      <span className="hidden shrink-0 text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:block">
                        {shownCategory}
                      </span>
                    </Link>
                  </li>
                );
              })}
              <li className="mt-1 border-t border-slate-100 px-3 pb-1 pt-2 text-xs text-slate-500">
                <kbd className="mr-1 hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] sm:inline">↑↓</kbd>
                {d.search.navigateHint}
                <span className="mx-1.5 text-slate-300">·</span>
                <kbd className="mr-1 hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] sm:inline">Enter</kbd>
                {d.search.openHint}
              </li>
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
