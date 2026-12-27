'use client';

import { useMemo, useState } from 'react';
import { CheckboxField, ErrorNote, useDebouncedValue, useToolUsed } from '@/components/tool-ui';
import { cn, formatNumber } from '@/lib/utils';
import {
  MAX_REGEX_MATCHES,
  REGEX_FLAG_INFO,
  joinFlags,
  segmentMatches,
  testRegex,
  type RegexFlag,
} from '@/tools/developer/regex-tester';

const TABLE_LIMIT = 200;
const DEFAULT_FLAGS: RegexFlag[] = ['g'];

const SAMPLE_PATTERN = '(\\w+)@([\\w-]+\\.\\w+)';
const SAMPLE_TEXT = `Contact ada@example.com for billing, or grace@toolbox.test for press.
Invalid addresses such as ada@ or @example.com are skipped.`;

export default function RegexTesterTool() {
  const [pattern, setPattern] = useState('');
  const [flags, setFlags] = useState<RegexFlag[]>(DEFAULT_FLAGS);
  const [text, setText] = useState('');

  const flagString = useMemo(() => joinFlags(flags), [flags]);

  const { result, segments } = useMemo(() => {
    if (!pattern) {
      return { result: null, segments: text ? [{ text, matchNumber: null }] : [] };
    }
    const next = testRegex(pattern, flagString, text);
    return {
      result: next,
      segments: segmentMatches(text, next.error ? [] : next.matches),
    };
  }, [pattern, flagString, text]);

  const error = result?.error ?? null;
  const matches = result && !error ? result.matches : [];
  const visibleMatches = matches.slice(0, TABLE_LIMIT);
  const groupCount = visibleMatches.reduce((max, item) => Math.max(max, item.groups.length), 0);

  const liveCount = useDebouncedValue(pattern && !error ? matches.length : -1, 600);
  useToolUsed('regex-tester', matches.length > 0);

  function toggleFlag(flag: RegexFlag) {
    setFlags((current) => (current.includes(flag) ? current.filter((item) => item !== flag) : [...current, flag]));
  }

  function loadSample() {
    setPattern(SAMPLE_PATTERN);
    setFlags(['g', 'i']);
    setText(SAMPLE_TEXT);
  }

  function clearAll() {
    setPattern('');
    setFlags(DEFAULT_FLAGS);
    setText('');
  }

  return (
    <div className="tool-panel">
      <div>
        <label htmlFor="rt-pattern" className="label">
          Regular expression
        </label>
        <div
          className={cn(
            'flex min-w-0 items-center rounded-xl border bg-white shadow-sm transition focus-within:ring-2',
            error
              ? 'border-red-300 focus-within:border-red-400 focus-within:ring-red-500/20'
              : 'border-slate-300 focus-within:border-brand-500 focus-within:ring-brand-500/25',
          )}
        >
          <span aria-hidden="true" className="select-none pl-3.5 font-mono text-base text-slate-500">
            /
          </span>
          <input
            id="rt-pattern"
            type="text"
            value={pattern}
            onChange={(event) => setPattern(event.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            placeholder="[a-z]+"
            aria-invalid={error ? true : undefined}
            aria-describedby="rt-pattern-hint"
            className="min-w-0 flex-1 border-0 bg-transparent px-1.5 py-2.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <span aria-hidden="true" className="select-none whitespace-nowrap pr-3.5 font-mono text-sm text-slate-500">
            /{flagString}
          </span>
        </div>
        <p id="rt-pattern-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
          Type the pattern without slashes — the slashes and active flags are shown around the field for readability.
          Matching runs in this tab with your browser&apos;s own JavaScript regex engine.
        </p>
        {error ? (
          <ErrorNote>
            <span>
              <span className="font-semibold">Invalid pattern: </span>
              {error}
            </span>
          </ErrorNote>
        ) : null}
      </div>

      <fieldset className="mt-4">
        <legend className="label">Flags</legend>
        <div className="grid gap-x-5 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
          {REGEX_FLAG_INFO.map((flag) => (
            <CheckboxField
              key={flag.value}
              label={`${flag.value} — ${flag.label}`}
              checked={flags.includes(flag.value)}
              onChange={() => toggleFlag(flag.value)}
              hint={flag.hint}
            />
          ))}
        </div>
      </fieldset>

      <div className="mt-4">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="rt-text" className="label mb-0">
            Test string
          </label>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" className="btn btn-ghost btn-sm" onClick={loadSample}>
              Load sample
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={clearAll}
              disabled={!pattern && !text && flagString === 'g'}
            >
              Clear
            </button>
          </div>
        </div>
        <textarea
          id="rt-text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          spellCheck={false}
          placeholder="Paste or type the text you want to test…"
          className="textarea min-h-[130px] font-sans text-base"
        />
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <span id="rt-preview-label" className="label mb-0">
            Highlighted preview
          </span>
          {result && !error ? (
            <span className="badge bg-brand-50 text-brand-700 ring-1 ring-brand-100">
              {formatNumber(matches.length)} {matches.length === 1 ? 'match' : 'matches'}
            </span>
          ) : null}
        </div>
        <div
          role="group"
          aria-labelledby="rt-preview-label"
          className="min-h-[92px] whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-sm leading-relaxed text-slate-800"
        >
          {segments.length === 0 ? (
            <span className="font-sans italic text-slate-500">Matches will be highlighted here as you type.</span>
          ) : (
            segments.map((segment, index) =>
              segment.matchNumber === null ? (
                <span key={index}>{segment.text}</span>
              ) : (
                <mark key={index} className="rounded-sm bg-amber-200 px-0.5 text-slate-900 ring-1 ring-amber-300">
                  {segment.text}
                </mark>
              ),
            )
          )}
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
          Zero-length matches (such as <code className="font-mono">^</code>, <code className="font-mono">$</code> or{' '}
          <code className="font-mono">a*</code>) are listed in the table but highlight no characters.
        </p>
        <p className="sr-only" role="status" aria-live="polite">
          {liveCount >= 0 ? `${liveCount === 1 ? '1 match' : `${liveCount} matches`} found.` : ''}
        </p>
      </div>

      {result && !error && matches.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-3.5 py-4 text-center text-sm text-slate-500">
          No matches in this test string. Adjust the pattern or flags and try again.
        </p>
      ) : null}

      {visibleMatches.length > 0 ? (
        <div className="mt-4">
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[420px] border-collapse text-left text-sm">
              <caption className="sr-only">Matches found by the regular expression</caption>
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    #
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Index
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Full match
                  </th>
                  {Array.from({ length: groupCount }, (_, index) => (
                    <th key={index} scope="col" className="px-3 py-2 font-semibold">
                      Group {index + 1}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleMatches.map((item, index) => (
                  <tr key={`${item.index}-${index}`} className="border-t border-slate-100 align-top">
                    <td className="px-3 py-2 font-mono text-xs text-slate-500">{index + 1}</td>
                    <td className="px-3 py-2 font-mono tabular-nums text-slate-700">{item.index}</td>
                    <td className="max-w-[280px] whitespace-pre-wrap break-words px-3 py-2 font-mono text-slate-900">
                      {item.match === '' ? <span className="italic text-slate-500">(empty)</span> : item.match}
                    </td>
                    {Array.from({ length: groupCount }, (_, groupIndex) => {
                      const group = item.groups[groupIndex];
                      return (
                        <td
                          key={groupIndex}
                          className="max-w-[220px] whitespace-pre-wrap break-words px-3 py-2 font-mono text-slate-700"
                        >
                          {group === undefined || group === null ? (
                            <span className="italic text-slate-500">unmatched</span>
                          ) : group === '' ? (
                            <span className="italic text-slate-500">(empty)</span>
                          ) : (
                            group
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {matches.length > TABLE_LIMIT ? (
            <p className="mt-1.5 text-xs text-slate-500">
              Showing the first {formatNumber(TABLE_LIMIT)} of {formatNumber(matches.length)} matches
              {result?.truncated ? `; scanning stopped at ${formatNumber(MAX_REGEX_MATCHES)} matches.` : '.'}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
