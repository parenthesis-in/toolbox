'use client';

import { useMemo, useState } from 'react';
import { ErrorNote, StatCard, useToolUsed } from '@/components/tool-ui';
import { defaultPortFor, parseUrl } from '@/tools/developer/url-parser';

const SAMPLE_URL =
  'https://user:pass@example.com:8080/blog/post?utm_source=newsletter&tag=js&tag=css#comments';

interface ParamRow {
  index: number;
  key: string;
  value: string;
  occurrence: number;
  total: number;
}

export default function UrlParserTool() {
  const [input, setInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const result = useMemo(() => (input.trim().length > 0 ? parseUrl(input) : null), [input]);
  const ok = result?.ok === true;
  useToolUsed('url-parser', ok);

  const failure = result && !result.ok ? result : null;
  const url = result?.ok ? result.url : null;

  const paramRows = useMemo<ParamRow[]>(() => {
    if (!url) return [];
    const totals = new Map<string, number>();
    for (const param of url.params) totals.set(param.key, (totals.get(param.key) ?? 0) + 1);
    const seen = new Map<string, number>();
    return url.params.map((param, index) => {
      const occurrence = (seen.get(param.key) ?? 0) + 1;
      seen.set(param.key, occurrence);
      return { index: index + 1, key: param.key, value: param.value, occurrence, total: totals.get(param.key) ?? 1 };
    });
  }, [url]);

  const uniqueKeys = new Set(url?.params.map((param) => param.key) ?? []).size;

  function handleInputChange(value: string) {
    setInput(value);
    setShowPassword(false);
  }

  const maskedPassword = url && url.password.length > 0 ? '•'.repeat(Math.min(Math.max(url.password.length, 8), 24)) : '';

  const protocolName = url ? url.protocol.replace(/:$/, '').toUpperCase() : '';
  const defaultPort = url ? defaultPortFor(url.protocol) : null;
  const portHint = url
    ? url.port.length > 0
      ? defaultPort !== null
        ? `Custom port — the default for ${url.protocol} is ${defaultPort}.`
        : `Custom port for ${url.protocol} (no default port is defined for this scheme).`
      : defaultPort !== null
        ? `Default port ${defaultPort} for ${url.protocol}, so it is not written explicitly.`
        : 'No port, and this scheme has no default port.'
    : '';

  const parsedAs = result?.ok && result.assumedScheme ? `https://${input.trim().replace(/^\/+/, '')}` : '';

  return (
    <div className="tool-panel">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="up-input" className="label mb-0">
          URL
        </label>
        <div className="flex gap-1.5">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleInputChange(SAMPLE_URL)}>
            Load sample
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => handleInputChange('')}
            disabled={!input}
          >
            Clear
          </button>
        </div>
      </div>

      <input
        id="up-input"
        type="text"
        value={input}
        onChange={(event) => handleInputChange(event.target.value)}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        inputMode="url"
        placeholder={SAMPLE_URL}
        aria-describedby="up-hint up-error"
        aria-invalid={failure ? true : undefined}
        className="input font-mono"
      />
      <p id="up-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
        Parsed with your browser&rsquo;s built-in URL engine. A missing scheme is retried with{' '}
        <code className="font-mono">https://</code>, while explicit schemes such as{' '}
        <code className="font-mono">mailto:</code> or <code className="font-mono">postgres://</code> are kept as written.
      </p>

      {failure ? (
        <div id="up-error">
          <ErrorNote>{failure.error}</ErrorNote>
        </div>
      ) : (
        <div id="up-error" />
      )}

      {result?.ok && url ? (
        <div className="mt-5 space-y-5">
          {result.assumedScheme ? (
            <div
              role="note"
              className="flex items-start gap-2.5 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-3 text-sm leading-relaxed text-brand-900"
            >
              <svg
                viewBox="0 0 24 24"
                className="mt-0.5 h-4 w-4 shrink-0 text-brand-600"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M12 16v-4M12 8h.01" />
              </svg>
              <p className="min-w-0">
                <span className="font-semibold">No scheme found — parsed as </span>
                <code className="break-all font-mono text-[13px]">{parsedAs}</code>
              </p>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatCard
              label="Query parameters"
              value={url.params.length}
              hint={url.params.length === 0 ? 'No query string' : `${uniqueKeys} unique ${uniqueKeys === 1 ? 'key' : 'keys'}`}
            />
            <StatCard
              label="Path segments"
              value={url.segments.length}
              hint={url.segments.length === 0 ? 'Root path only' : `Under ${url.pathname}`}
            />
            <StatCard
              label="Host"
              value={url.hostname || '—'}
              hint={url.port ? `Port ${url.port}` : defaultPort !== null ? `Default port ${defaultPort}` : protocolName || 'No host'}
              className="col-span-2 sm:col-span-1"
            />
          </div>

          <section aria-labelledby="up-components-heading">
            <h3 id="up-components-heading" className="text-sm font-semibold text-slate-900">
              URL components
            </h3>
            <dl className="mt-2 grid gap-3 sm:grid-cols-2">
              <div className="min-w-0 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Protocol</dt>
                <dd className="mt-1 break-all font-mono text-sm text-slate-900">{url.protocol}</dd>
              </div>

              <div className="min-w-0 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Hostname</dt>
                <dd className="mt-1 break-all font-mono text-sm text-slate-900">{url.hostname || '—'}</dd>
              </div>

              <div className="min-w-0 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Username</dt>
                <dd className="mt-1 break-all font-mono text-sm text-slate-900">
                  {url.username || <span className="font-sans italic text-slate-400">none</span>}
                </dd>
              </div>

              <div className="min-w-0 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Password</dt>
                <dd className="mt-1 flex flex-wrap items-center gap-2">
                  {url.password.length > 0 ? (
                    <>
                      <span className="break-all font-mono text-sm text-slate-900">
                        {showPassword ? url.password : maskedPassword}
                      </span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setShowPassword((visible) => !visible)}
                        aria-pressed={showPassword}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? 'Hide' : 'Show'}
                      </button>
                    </>
                  ) : (
                    <span className="font-sans italic text-slate-400">none</span>
                  )}
                </dd>
              </div>

              <div className="min-w-0 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Port</dt>
                <dd className="mt-1 break-all font-mono text-sm text-slate-900">
                  {url.port || <span className="font-sans italic text-slate-400">not specified</span>}
                </dd>
                <dd className="mt-0.5 text-xs leading-relaxed text-slate-500">{portHint}</dd>
              </div>

              <div className="min-w-0 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Origin</dt>
                <dd className="mt-1 break-all font-mono text-sm text-slate-900">{url.origin}</dd>
              </div>

              <div className="min-w-0 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 sm:col-span-2">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Pathname</dt>
                <dd className="mt-1 break-all font-mono text-sm text-slate-900">{url.pathname}</dd>
              </div>

              <div className="min-w-0 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Query string</dt>
                <dd className="mt-1 break-all font-mono text-sm text-slate-900">
                  {url.search || <span className="font-sans italic text-slate-400">none</span>}
                </dd>
              </div>

              <div className="min-w-0 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Fragment (hash)</dt>
                <dd className="mt-1 break-all font-mono text-sm text-slate-900">
                  {url.hash || <span className="font-sans italic text-slate-400">none</span>}
                </dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="up-segments-heading">
            <h3 id="up-segments-heading" className="text-sm font-semibold text-slate-900">
              Path segments
              <span className="ml-2 text-xs font-normal text-slate-500">
                {url.segments.length} {url.segments.length === 1 ? 'segment' : 'segments'}, percent-decoded
              </span>
            </h3>
            {url.segments.length > 0 ? (
              <ol className="mt-2 flex flex-wrap items-center gap-1.5">
                {url.segments.map((segment, index) => (
                  <li key={`${index}-${segment}`} className="flex items-center gap-1.5">
                    {index > 0 ? (
                      <span className="text-slate-400" aria-hidden="true">
                        /
                      </span>
                    ) : null}
                    <code className="badge max-w-full break-all bg-slate-100 font-mono text-slate-800">
                      {segment}
                    </code>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 rounded-xl border border-dashed border-slate-200 px-3.5 py-3 text-sm text-slate-500">
                No path segments — the path is just <code className="font-mono">/</code>.
              </p>
            )}
          </section>

          <section aria-labelledby="up-params-heading">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <h3 id="up-params-heading" className="text-sm font-semibold text-slate-900">
                Query parameters
              </h3>
              <p className="text-xs text-slate-500">
                {url.params.length} {url.params.length === 1 ? 'parameter' : 'parameters'} · {uniqueKeys} unique{' '}
                {uniqueKeys === 1 ? 'key' : 'keys'} · values shown decoded
              </p>
            </div>

            {paramRows.length > 0 ? (
              <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-semibold">
                        #
                      </th>
                      <th scope="col" className="px-3 py-2 font-semibold">
                        Key
                      </th>
                      <th scope="col" className="px-3 py-2 font-semibold">
                        Value (decoded)
                      </th>
                      <th scope="col" className="px-3 py-2 font-semibold">
                        Occurrence
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paramRows.map((row) => (
                      <tr key={row.index} className="align-top">
                        <td className="px-3 py-2.5 tabular-nums text-slate-500">{row.index}</td>
                        <td className="break-all px-3 py-2.5 font-mono text-slate-900">{row.key}</td>
                        <td className="break-all px-3 py-2.5 font-mono text-slate-700">
                          {row.value === '' ? (
                            <span className="font-sans italic text-slate-400">(empty)</span>
                          ) : (
                            row.value
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5">
                          {row.total > 1 ? (
                            <span className="badge bg-amber-50 text-amber-800 ring-1 ring-amber-200">
                              #{row.occurrence} of {row.total}
                            </span>
                          ) : (
                            <span className="text-xs tabular-nums text-slate-400">1 of 1</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="mt-2 rounded-xl border border-dashed border-slate-200 px-3.5 py-3 text-sm text-slate-500">
                This URL has no query parameters. Everything after a <code className="font-mono">?</code> would be
                listed here, with duplicate keys kept in order.
              </p>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}
