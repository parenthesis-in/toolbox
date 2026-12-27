'use client';

import { useMemo, useState } from 'react';
import { useDebouncedValue, useToolUsed } from '@/components/tool-ui';
import { cn } from '@/lib/utils';
import {
  MIME_TYPES,
  lookupMimeTypes,
  mimeClass,
  mimeParts,
  type MimeClass,
} from '@/tools/files/mime-type-lookup';

const CLASS_BADGE: Record<MimeClass, string> = {
  text: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  image: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200',
  audio: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  video: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
  application: 'bg-sky-50 text-sky-800 ring-1 ring-sky-200',
  font: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  multipart: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200',
  message: 'bg-teal-50 text-teal-700 ring-1 ring-teal-200',
};

const EXAMPLES = ['image/png', 'text/', 'json', '.svg', 'woff2', 'spreadsheet'];
const TOTAL = MIME_TYPES.length;

export default function MimeTypeLookupTool() {
  const [query, setQuery] = useState('');
  const results = useMemo(() => lookupMimeTypes(query), [query]);

  const trimmedQuery = query.trim();
  const isFiltered = trimmedQuery !== '';
  const hasResults = results.length > 0;

  useToolUsed('mime-type-lookup', hasResults);

  const spokenStatus = useDebouncedValue(
    hasResults
      ? `${results.length} ${results.length === 1 ? 'MIME type' : 'MIME types'} found.`
      : 'No matching MIME types found.',
    500,
  );

  return (
    <div className="tool-panel">
      <div className="min-w-0">
        <p className="eyebrow">MIME type lookup</p>
        <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
          Find a MIME type by name, extension or keyword
        </h2>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="mtl-query" className="label mb-0">
            Search MIME types
          </label>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setQuery('')}
            disabled={!isFiltered}
          >
            Clear search
          </button>
        </div>
        <input
          id="mtl-query"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Try image/png, .svg, woff2 or spreadsheet"
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          aria-describedby="mtl-query-hint"
          className="input"
        />
        <p id="mtl-query-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
          Accepts a full media type (<code className="font-mono">image/png</code>), a type prefix (
          <code className="font-mono">text/</code>), a file extension (<code className="font-mono">png</code> or{' '}
          <code className="font-mono">.svg</code>), or a plain keyword such as{' '}
          <code className="font-mono">spreadsheet</code>. Results filter as you type, entirely in this tab.
        </p>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-medium text-slate-500">Examples:</span>
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => setQuery(example)}
            aria-pressed={query === example}
            className={cn(
              'rounded-full px-2.5 py-1 font-mono text-xs font-medium transition',
              query === example
                ? 'bg-brand-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
            )}
          >
            {example}
          </button>
        ))}
      </div>

      <p className="mt-4 text-sm text-slate-700">
        {isFiltered ? (
          <>
            Showing <span className="font-semibold tabular-nums text-slate-900">{results.length}</span> of {TOTAL}{' '}
            MIME types for &ldquo;<span className="font-medium break-words">{trimmedQuery}</span>&rdquo;
          </>
        ) : (
          <>
            Showing all <span className="font-semibold tabular-nums text-slate-900">{TOTAL}</span> MIME types in
            alphabetical order
          </>
        )}
      </p>

      {hasResults ? (
        <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[820px] text-left text-sm">
            <caption className="sr-only">
              MIME types matching your search with class, type and subtype, common file extensions and description
            </caption>
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  Class
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  MIME type
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  Type / subtype
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  Common extensions
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  Description
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {results.map((entry) => {
                const cls = mimeClass(entry.type);
                const parts = mimeParts(entry.type);
                return (
                  <tr key={entry.type} className="align-top hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-3.5 py-2.5">
                      <span className={cn('badge text-[11px]', CLASS_BADGE[cls])}>{cls}</span>
                    </td>
                    <td className="px-3.5 py-2.5">
                      <code className="break-all font-mono text-xs font-semibold text-slate-900">{entry.type}</code>
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-xs text-slate-600">
                      {parts ? (
                        <>
                          <span className="font-medium text-slate-800">{parts.type}</span>
                          <span className="text-slate-400"> / </span>
                          <span className="break-all font-mono">{parts.subtype}</span>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-3.5 py-2.5">
                      {entry.extensions.length > 0 ? (
                        <span className="flex flex-wrap gap-1">
                          {entry.extensions.map((ext) => (
                            <code
                              key={ext}
                              className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700"
                            >
                              .{ext}
                            </code>
                          ))}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="min-w-[240px] px-3.5 py-2.5 text-slate-600">{entry.description}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
          <p className="text-sm font-semibold text-slate-800">
            No MIME types match &ldquo;<span className="break-words">{trimmedQuery}</span>&rdquo;
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-600">
            Try a complete media type such as <code className="font-mono text-xs">image/png</code>, a prefix such as{' '}
            <code className="font-mono text-xs">text/</code>, just an extension like{' '}
            <code className="font-mono text-xs">.svg</code>, or a simpler keyword such as{' '}
            <span className="font-medium text-slate-800">font</span> or{' '}
            <span className="font-medium text-slate-800">video</span>.
          </p>
          <button type="button" className="btn btn-primary btn-sm mt-4" onClick={() => setQuery('')}>
            Clear search
          </button>
        </div>
      )}

      <p className="mt-4 rounded-lg bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
        <span className="font-semibold text-slate-800">How to read a MIME type: </span>
        the part before the slash is the class (text, image, application and so on) and the part after it is the
        subtype. Optional parameters such as <code className="font-mono">; charset=utf-8</code> can follow the subtype.
        Servers send these labels in the <code className="font-mono">Content-Type</code> header, browsers use them to
        decide whether to render or download a response, and HTML forms use the multipart and urlencoded types for
        uploads.
      </p>

      <p className="sr-only" role="status" aria-live="polite">
        {spokenStatus}
      </p>
    </div>
  );
}
