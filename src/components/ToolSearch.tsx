'use client';

import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import CategoryIcon from '@/components/CategoryIcon';
import { trackEvent } from '@/lib/analytics';
import { CATEGORIES } from '@/lib/categories';
import { searchTools } from '@/lib/search';
import { toolUrl } from '@/lib/site';
import type { ToolSummary } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Compact header search with instant typeahead and keyboard navigation
 * (combobox pattern). Results come from the lightweight ToolSummary index
 * passed by the server; the full registry never ships to the client.
 *
 * Must be rendered inside a <Suspense> boundary because it reads `?q=`
 * (the SearchAction / sitelinks-search-box target).
 */
export default function ToolSearch({ tools }: { tools: ToolSummary[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';

  const [query, setQuery] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const baseId = useId();
  const inputId = `${baseId}-input`;
  const listId = `${baseId}-list`;

  const trimmed = query.trim();
  const results = useMemo(() => searchTools(tools, query, 7), [tools, query]);

  // Prefill from /?q=... (SearchAction sitelinks search box).
  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      setOpen(true);
      inputRef.current?.focus();
    }
  }, [initialQuery]);

  useEffect(() => {
    setActive(0);
  }, [trimmed]);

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
      router.push(trimmed ? `/tools/?q=${encodeURIComponent(trimmed)}` : '/tools/');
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

  return (
    <div ref={rootRef} className="relative w-full">
      <form role="search" onSubmit={handleSubmit} className="relative">
        <label htmlFor={inputId} className="sr-only">
          Search tools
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
          placeholder={`Search ${tools.length} tools…`}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/80 pl-9 pr-3 text-sm text-slate-800 shadow-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
        />
      </form>

      {expanded ? (
        <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-lift animate-fade-in sm:min-w-[26rem]">
          {results.length === 0 ? (
            <div className="px-4 py-4 text-sm text-slate-600">
              <p>
                No tools match <span className="font-semibold text-slate-900">“{trimmed}”</span> yet.
              </p>
              <Link href="/tools/" onClick={() => setOpen(false)} className="link mt-1 inline-block">
                Browse all tools →
              </Link>
            </div>
          ) : (
            <ul id={listId} role="listbox" aria-label="Matching tools" className="max-h-[22rem] overflow-auto p-1.5">
              {results.map((tool, index) => {
                const meta = CATEGORIES[tool.category];
                const isActive = index === active;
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
                        <span className="block truncate text-sm font-semibold text-slate-900">{tool.name}</span>
                        <span className="block truncate text-xs text-slate-500">{tool.description}</span>
                      </span>
                      <span className="hidden shrink-0 text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:block">
                        {meta.label}
                      </span>
                    </Link>
                  </li>
                );
              })}
              <li className="mt-1 border-t border-slate-100 px-3 pb-1 pt-2 text-xs text-slate-500">
                <kbd className="mr-1 hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] sm:inline">↑↓</kbd>
                to navigate
                <span className="mx-1.5 text-slate-300">·</span>
                <kbd className="mr-1 hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] sm:inline">Enter</kbd>
                to open
              </li>
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
