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
 * Hero tool search: instant typeahead with keyboard navigation (combobox pattern).
 * Results come from the lightweight ToolSummary index passed by the server; the
 * full registry (copy, FAQ, etc.) never ships to the client.
 */
export default function ToolSearch({ tools }: { tools: ToolSummary[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';

  const [query, setQuery] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const baseId = useId();
  const inputId = `${baseId}-input`;
  const listId = `${baseId}-list`;

  const trimmed = query.trim();
  const results = useMemo(() => searchTools(tools, query, 7), [tools, query]);

  // Prefill from /?q=... (SearchAction sitelinks search box)
  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      setOpen(true);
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
    }
  }

  const expanded = open && trimmed.length > 0;

  return (
    <div ref={rootRef} className="relative w-full max-w-2xl">
      <form role="search" onSubmit={handleSubmit} className="relative">
        <label htmlFor={inputId} className="sr-only">
          Search tools
        </label>
        <svg
          viewBox="0 0 24 24"
          className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500"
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
          placeholder="Search tools — try “JSON”, “GST”, “compress image”…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          className="w-full rounded-2xl border border-white/10 bg-white py-4 pl-12 pr-24 text-base text-slate-900 shadow-lift placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-brand-400/50 sm:pr-28"
        />
        <button type="submit" className="btn btn-primary absolute right-2 top-1/2 -translate-y-1/2">
          Search
        </button>
      </form>

      {expanded ? (
        <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-lift animate-fade-in">
          {results.length === 0 ? (
            <div className="px-4 py-5 text-sm text-slate-600">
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
                        'flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors',
                        isActive ? 'bg-brand-50' : 'hover:bg-slate-50',
                      )}
                    >
                      <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1', meta.accent)}>
                        <CategoryIcon category={tool.category} className="h-[18px] w-[18px]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-900">{tool.name}</span>
                        <span className="block truncate text-xs text-slate-500">{tool.description}</span>
                      </span>
                      <span className="hidden shrink-0 text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:block">
                        {meta.label}
                      </span>
                    </Link>
                  </li>
                );
              })}
              <li className="mt-1 border-t border-slate-100 px-3 pb-1 pt-2 text-xs text-slate-500">
                <span className="mr-1.5 hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] sm:inline">
                  ↑↓
                </span>
                to navigate ·{' '}
                <span className="mr-1.5 hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] sm:inline">
                  Enter
                </span>
                to open
              </li>
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
