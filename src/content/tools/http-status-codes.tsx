'use client';

import { useMemo, useState } from 'react';
import { CopyButton, useDebouncedValue, useToolUsed } from '@/components/tool-ui';
import { cn } from '@/lib/utils';
import {
  HTTP_STATUS_CODES,
  STATUS_CATEGORIES,
  countStatusCodesByCategory,
  filterHttpStatusCodes,
  statusCategoryLabel,
  type StatusCategory,
} from '@/tools/developer/http-status-codes';

type CategoryFilter = StatusCategory | 'all';

const TOTAL = HTTP_STATUS_CODES.length;
const CATEGORY_COUNTS = countStatusCodesByCategory();
const EXAMPLES = ['404', 'redirect', 'rate limit', 'teapot', 'RFC 7725'];

const CODE_BADGE: Record<StatusCategory, string> = {
  informational: 'bg-sky-50 text-sky-900 ring-sky-200',
  success: 'bg-emerald-50 text-emerald-900 ring-emerald-200',
  redirect: 'bg-violet-50 text-violet-900 ring-violet-200',
  'client-error': 'bg-amber-50 text-amber-950 ring-amber-300',
  'server-error': 'bg-red-50 text-red-900 ring-red-200',
};

const CLASS_NAME: Record<StatusCategory, string> = {
  informational: 'Informational',
  success: 'Success',
  redirect: 'Redirection',
  'client-error': 'Client error',
  'server-error': 'Server error',
};

export default function HttpStatusCodesTool() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');

  const results = useMemo(() => filterHttpStatusCodes(query, category), [query, category]);

  const trimmedQuery = query.trim();
  const isFiltered = trimmedQuery !== '' || category !== 'all';
  const hasResults = results.length > 0;

  useToolUsed('http-status-codes', hasResults && isFiltered);

  const spokenStatus = useDebouncedValue(
    hasResults
      ? `${results.length} ${results.length === 1 ? 'status code' : 'status codes'} found.`
      : 'No matching HTTP status codes found.',
    500,
  );

  function clearAll() {
    setQuery('');
    setCategory('all');
  }

  return (
    <div className="tool-panel">
      <div className="min-w-0">
        <p className="eyebrow">HTTP status code lookup</p>
        <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
          Search {TOTAL} HTTP status codes from 1xx to 5xx
        </h2>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="http-status-query" className="label mb-0">
            Search HTTP status codes
          </label>
          <button type="button" className="btn btn-ghost btn-sm" onClick={clearAll} disabled={!isFiltered}>
            Clear search
          </button>
        </div>
        <input
          id="http-status-query"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by code, name or meaning…"
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          aria-describedby="http-status-query-hint"
          className="input"
        />
        <p id="http-status-query-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
          Matches status numbers, names, plain-English meanings, older aliases and RFC references. Try{' '}
          <code className="font-mono">404</code>, <code className="font-mono">teapot</code>,{' '}
          <code className="font-mono">rate limit</code> or <code className="font-mono">RFC 7725</code>. Everything
          filters locally in this tab.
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
              query === example ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
            )}
          >
            {example}
          </button>
        ))}
      </div>

      <div role="group" aria-label="Filter by status class" className="mt-4 flex flex-wrap gap-1.5">
        <button
          type="button"
          aria-pressed={category === 'all'}
          onClick={() => setCategory('all')}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition',
            category === 'all'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
          )}
        >
          All
          <span className={cn('tabular-nums', category === 'all' ? 'text-brand-100' : 'text-slate-500')}>{TOTAL}</span>
        </button>
        {STATUS_CATEGORIES.map((item) => {
          const active = category === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setCategory(active ? 'all' : item.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition',
                active
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
              )}
            >
              <span aria-hidden="true" className="font-mono">
                {item.short}
              </span>
              <span className="sr-only sm:not-sr-only">{item.label.replace(`${item.short} `, '')}</span>
              <span className={cn('tabular-nums', active ? 'text-brand-100' : 'text-slate-500')}>
                {CATEGORY_COUNTS[item.id]}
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
              status codes
              {trimmedQuery !== '' ? (
                <>
                  {' '}
                  for &ldquo;<span className="font-medium break-words">{trimmedQuery}</span>&rdquo;
                </>
              ) : null}
              {category !== 'all' ? <> in {statusCategoryLabel(category)}</> : null}
            </>
          ) : (
            <>
              Showing all <span className="font-semibold tabular-nums text-slate-900">{TOTAL}</span> HTTP status codes
              in numeric order
            </>
          )}
        </p>
        {category !== 'all' ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCategory('all')}>
            Remove class filter
          </button>
        ) : null}
      </div>

      {hasResults ? (
        <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[780px] text-left text-sm">
            <caption className="sr-only">
              HTTP status codes matching your search with code badge, class, official name, plain-English meaning, RFC
              reference and a copy button
            </caption>
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  Code
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  Name
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  Meaning
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  RFC
                </th>
                <th scope="col" className="px-3.5 py-2.5 text-right font-semibold">
                  Copy
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {results.map((entry) => (
                <tr key={entry.code} className="align-top hover:bg-slate-50/70">
                  <th scope="row" className="whitespace-nowrap px-3.5 py-2.5">
                    <span
                      className={cn(
                        'inline-flex min-w-[3.25rem] items-center justify-center rounded-lg px-2 py-1 font-mono text-sm font-bold tabular-nums ring-1',
                        CODE_BADGE[entry.category],
                      )}
                    >
                      {entry.code}
                    </span>
                    <span className="mt-1 block text-[11px] font-medium text-slate-500">
                      {CLASS_NAME[entry.category]}
                    </span>
                  </th>
                  <td className="px-3.5 py-2.5 font-medium text-slate-900">{entry.name}</td>
                  <td className="min-w-[260px] px-3.5 py-2.5 text-slate-600">
                    {entry.description}
                    {entry.aka && entry.aka.length > 0 ? (
                      <span className="mt-1 block text-xs text-slate-500">
                        Also known as: {entry.aka.join(', ')}
                      </span>
                    ) : null}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 text-xs text-slate-600">
                    <span className="font-mono">{entry.rfc ?? '—'}</span>
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 text-right">
                    <CopyButton text={`${entry.code} ${entry.name}`} label={`Copy ${entry.code}`} />
                  </td>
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
                No HTTP status codes match &ldquo;<span className="break-words">{trimmedQuery}</span>&rdquo;
                {category !== 'all' ? <> in {statusCategoryLabel(category)}</> : null}
              </>
            ) : (
              <>No HTTP status codes in {category === 'all' ? 'the table' : statusCategoryLabel(category)}</>
            )}
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-600">
            Check the number or wording, or try a broader term such as{' '}
            <span className="font-medium text-slate-800">redirect</span>,{' '}
            <span className="font-medium text-slate-800">timeout</span> or{' '}
            <span className="font-medium text-slate-800">rate limit</span>. You can also search an RFC number like{' '}
            <code className="font-mono">RFC 7725</code>.
          </p>
          <button type="button" className="btn btn-primary btn-sm mt-4" onClick={clearAll}>
            Clear search
          </button>
        </div>
      )}

      <p className="mt-4 rounded-lg bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
        <span className="font-semibold text-slate-800">Good to know: </span>
        the first digit of a status code names its class and the other two identify the specific condition. RFC 9110
        renamed a few codes, so 413 now reads Content Too Large and 422 reads Unprocessable Content; the older names stay
        searchable here and appear beneath each meaning. Some registered codes, such as 305 Use Proxy, are deprecated or
        unused in practice. A status code only describes the outcome of the request — any application-specific error
        detail lives in the response body.
      </p>

      <p className="sr-only" role="status" aria-live="polite">
        {spokenStatus}
      </p>
    </div>
  );
}
