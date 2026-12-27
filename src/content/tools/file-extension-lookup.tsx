'use client';

import { useMemo, useState } from 'react';
import { useDebouncedValue, useToolUsed } from '@/components/tool-ui';
import { cn } from '@/lib/utils';
import {
  EXTENSION_CATEGORIES,
  FILE_EXTENSIONS,
  lookupFileExtensions,
  type ExtensionCategory,
} from '@/tools/files/file-extension-lookup';

type CategoryFilter = 'All' | ExtensionCategory;

const CATEGORY_COUNTS = EXTENSION_CATEGORIES.reduce(
  (counts, category) => {
    counts[category] = 0;
    return counts;
  },
  {} as Record<ExtensionCategory, number>,
);
for (const entry of FILE_EXTENSIONS) {
  CATEGORY_COUNTS[entry.category] += 1;
}

const CATEGORY_BADGE: Record<ExtensionCategory, string> = {
  Documents: 'bg-sky-50 text-sky-800 ring-1 ring-sky-200',
  Images: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200',
  Audio: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  Video: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
  Archives: 'bg-orange-50 text-orange-800 ring-1 ring-orange-200',
  Code: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  'Data & Config': 'bg-cyan-50 text-cyan-800 ring-1 ring-cyan-200',
  Fonts: 'bg-fuchsia-50 text-fuchsia-700 ring-1 ring-fuchsia-200',
  '3D & CAD': 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200',
  'Executables & Disk': 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  Web: 'bg-teal-50 text-teal-700 ring-1 ring-teal-200',
  Other: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200',
};

const TOTAL = FILE_EXTENSIONS.length;

export default function FileExtensionLookupTool() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('All');

  const searched = useMemo(() => lookupFileExtensions(query), [query]);
  const results = useMemo(
    () => (category === 'All' ? searched : searched.filter((entry) => entry.category === category)),
    [searched, category],
  );

  const trimmedQuery = query.trim();
  const isFiltered = trimmedQuery !== '' || category !== 'All';
  const hasResults = results.length > 0;

  useToolUsed('file-extension-lookup', hasResults);

  const spokenStatus = useDebouncedValue(
    hasResults
      ? `${results.length} ${results.length === 1 ? 'extension' : 'extensions'} found.`
      : 'No matching extensions found.',
    500,
  );

  function clearAll() {
    setQuery('');
    setCategory('All');
  }

  return (
    <div className="tool-panel">
      <div className="min-w-0">
        <p className="eyebrow">File extension lookup</p>
        <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
          Search {TOTAL} file extensions, MIME types and categories
        </h2>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="fel-query" className="label mb-0">
            Search file extensions
          </label>
          <button type="button" className="btn btn-ghost btn-sm" onClick={clearAll} disabled={!isFiltered}>
            Clear search
          </button>
        </div>
        <input
          id="fel-query"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Try pdf, .png, image, archive or font"
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          aria-describedby="fel-query-hint"
          className="input"
        />
        <p id="fel-query-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
          Matches extensions, file type names, MIME types, categories and descriptions. A leading dot is optional, so{' '}
          <code className="font-mono">pdf</code>, <code className="font-mono">.pdf</code> and{' '}
          <code className="font-mono">PDF</code> all work. Everything filters instantly on your device.
        </p>
      </div>

      <div role="group" aria-label="Filter by category" className="mt-4 flex flex-wrap gap-1.5">
        <button
          type="button"
          aria-pressed={category === 'All'}
          onClick={() => setCategory('All')}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition',
            category === 'All'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
          )}
        >
          All
          <span className={cn('tabular-nums', category === 'All' ? 'text-brand-100' : 'text-slate-500')}>{TOTAL}</span>
        </button>
        {EXTENSION_CATEGORIES.map((name) => {
          const active = category === name;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={active}
              onClick={() => setCategory(active ? 'All' : name)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition',
                active
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
              )}
            >
              {name}
              <span className={cn('tabular-nums', active ? 'text-brand-100' : 'text-slate-500')}>
                {CATEGORY_COUNTS[name]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-sm text-slate-700">
          {isFiltered ? (
            <>
              Showing <span className="font-semibold tabular-nums text-slate-900">{results.length}</span> of {TOTAL}{' '}
              extensions
              {trimmedQuery !== '' ? (
                <>
                  {' '}
                  for &ldquo;<span className="font-medium break-words">{trimmedQuery}</span>&rdquo;
                </>
              ) : null}
              {category !== 'All' ? <> in {category}</> : null}
            </>
          ) : (
            <>
              Showing all <span className="font-semibold tabular-nums text-slate-900">{TOTAL}</span> extensions in
              alphabetical order
            </>
          )}
        </p>
        {category !== 'All' ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCategory('All')}>
            Remove category filter
          </button>
        ) : null}
      </div>

      {hasResults ? (
        <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[760px] text-left text-sm">
            <caption className="sr-only">File extensions matching your search with type name, MIME type, category and description</caption>
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  Extension
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  File type
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  MIME type
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  Category
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  Description
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {results.map((entry) => (
                <tr key={entry.ext} className="align-top hover:bg-slate-50/70">
                  <th scope="row" className="whitespace-nowrap px-3.5 py-2.5">
                    <code className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-900">
                      .{entry.ext}
                    </code>
                  </th>
                  <td className="px-3.5 py-2.5 font-medium text-slate-900">{entry.name}</td>
                  <td className="px-3.5 py-2.5">
                    <code className="break-all font-mono text-xs text-slate-600">{entry.mime}</code>
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2.5">
                    <span className={cn('badge text-[11px]', CATEGORY_BADGE[entry.category])}>{entry.category}</span>
                  </td>
                  <td className="min-w-[220px] px-3.5 py-2.5 text-slate-600">{entry.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
          <p className="text-sm font-semibold text-slate-800">
            {trimmedQuery !== '' ? (
              <>
                No file extensions match &ldquo;<span className="break-words">{trimmedQuery}</span>&rdquo;
              </>
            ) : (
              <>No file extensions in {category}</>
            )}
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-600">
            Check the spelling, drop any extra words, or try a broader term such as{' '}
            <span className="font-medium text-slate-800">image</span>,{' '}
            <span className="font-medium text-slate-800">audio</span>,{' '}
            <span className="font-medium text-slate-800">archive</span> or{' '}
            <span className="font-medium text-slate-800">code</span>. Pasting just the extension itself (for example{' '}
            <code className="font-mono">.webp</code>) works best.
          </p>
          <button type="button" className="btn btn-primary btn-sm mt-4" onClick={clearAll}>
            Clear search
          </button>
        </div>
      )}

      <p className="mt-4 rounded-lg bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
        <span className="font-semibold text-slate-800">Good to know: </span>
        an extension is only a naming habit, and renaming a file never changes its contents. Operating systems, browsers
        and mail servers rely on MIME types instead, so the same extension can map to more than one type and the table
        shows the value most tools use. Types marked <code className="font-mono">x-</code> or{' '}
        <code className="font-mono">vnd.</code> are unregistered or vendor-specific conventions rather than strict
        standards.
      </p>

      <p className="sr-only" role="status" aria-live="polite">
        {spokenStatus}
      </p>
    </div>
  );
}
