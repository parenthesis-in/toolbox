'use client';

import { useEffect, useMemo, useState } from 'react';
import ToolCard from '@/components/ToolCard';
import { searchTools } from '@/lib/search';
import { trackEvent } from '@/lib/analytics';
import type { Category, ToolSummary } from '@/lib/types';
import { cn } from '@/lib/utils';

interface CategoryOption {
  slug: Category;
  name: string;
  count: number;
}

/**
 * Client-side explorer for /tools/: category filter chips + instant search over
 * the pre-filtered tool summaries. Supports /tools/?q=... deep links.
 */
export default function ToolsExplorer({ tools, categories }: { tools: ToolSummary[]; categories: CategoryOption[] }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | 'all'>('all');

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q');
    if (q) setQuery(q);
  }, []);

  const filtered = useMemo(() => {
    const pool = category === 'all' ? tools : tools.filter((t) => t.category === category);
    if (!query.trim()) return pool;
    return searchTools(pool, query, 200);
  }, [tools, query, category]);

  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-md">
          <label htmlFor="tools-explorer-search" className="sr-only">
            Search all tools
          </label>
          <svg
            viewBox="0 0 24 24"
            className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-500"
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
            id="tools-explorer-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${tools.length} tools…`}
            autoComplete="off"
            className="input pl-10"
          />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          <button
            type="button"
            aria-pressed={category === 'all'}
            onClick={() => setCategory('all')}
            className={cn('badge border px-3 py-1.5 text-sm transition', category === 'all' ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900')}
          >
            All <span className="opacity-70">{tools.length}</span>
          </button>
          {categories.map((c) => (
            <button
              key={c.slug}
              type="button"
              aria-pressed={category === c.slug}
              onClick={() => setCategory(c.slug)}
              className={cn('badge border px-3 py-1.5 text-sm transition', category === c.slug ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900')}
            >
              {c.name} <span className="opacity-70">{c.count}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="mt-6 text-sm text-slate-500" aria-live="polite">
        {query.trim()
          ? `${filtered.length} ${filtered.length === 1 ? 'tool' : 'tools'} matching “${query.trim()}”`
          : `${filtered.length} ${filtered.length === 1 ? 'tool' : 'tools'}${category === 'all' ? '' : ' in this category'}`}
      </p>

      {filtered.length === 0 ? (
        <div className="card mt-4 px-6 py-14 text-center">
          <p className="text-base font-semibold text-slate-900">No tools match your search</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            Try a shorter keyword like “json”, “image”, “gst” or “password”.
          </p>
          <button
            type="button"
            className="btn btn-secondary mt-5"
            onClick={() => {
              setQuery('');
              setCategory('all');
              trackEvent('search_performed', { query_length: 0, results: tools.length, opened: false });
            }}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      )}
    </div>
  );
}
