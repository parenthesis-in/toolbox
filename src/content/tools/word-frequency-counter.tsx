'use client';

import { useMemo, useState } from 'react';
import {
  CheckboxField,
  DownloadButton,
  Field,
  SegmentedControl,
  StatCard,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { formatNumber } from '@/lib/utils';
import {
  DEFAULT_MIN_WORD_LENGTH,
  SORT_OPTIONS,
  WORD_LENGTH_OPTIONS,
  countWordFrequencies,
  toFrequencyCsv,
  type FrequencyEntry,
  type FrequencySort,
} from '@/tools/text/word-frequency-counter';

const SAMPLE = `The best way to brew coffee at home is to start with fresh coffee beans.
Grind the beans just before brewing, because ground coffee loses aroma quickly.
Use filtered water and a ratio of about 60 grams of coffee per litre of water.
Pour slowly, let the coffee bloom for 30 seconds, then continue pouring.
Good coffee rewards patience, and fresh beans make the biggest difference.`;

const MAX_ROWS = 100;

export default function WordFrequencyCounterTool() {
  const [text, setText] = useState('');
  const [ignoreCase, setIgnoreCase] = useState(true);
  const [excludeStopWords, setExcludeStopWords] = useState(false);
  const [minWordLength, setMinWordLength] = useState(DEFAULT_MIN_WORD_LENGTH);
  const [sortBy, setSortBy] = useState<FrequencySort>('frequency');

  const result = useMemo(
    () => countWordFrequencies(text, { ignoreCase, excludeStopWords, minWordLength, sortBy }),
    [text, ignoreCase, excludeStopWords, minWordLength, sortBy],
  );

  const hasInput = text.length > 0;
  const hasEntries = result.entries.length > 0;
  useToolUsed('word-frequency-counter', hasEntries);

  const shown = result.entries.slice(0, MAX_ROWS);
  // The most frequent word does not depend on the chosen sort order, so find
  // it separately; it drives the Top word card and the share bars below.
  const top = useMemo<FrequencyEntry | null>(() => {
    let best: FrequencyEntry | null = null;
    for (const entry of result.entries) {
      if (best === null || entry.count > best.count) best = entry;
    }
    return best;
  }, [result.entries]);
  const maxCount = top?.count ?? 1;
  const csv = useMemo(() => toFrequencyCsv(result.entries), [result.entries]);
  const json = useMemo(() => JSON.stringify(result, null, 2), [result]);

  const status =
    hasEntries && top
      ? `${formatNumber(result.totalWords)} words counted, ${formatNumber(result.uniqueWords)} unique. Most frequent: ${top.word}, ${formatNumber(top.count)} ${top.count === 1 ? 'time' : 'times'}.`
      : hasInput
        ? 'No words match the current filters.'
        : '';
  const liveStatus = useDebouncedValue(status, 800);

  function clearAll() {
    setText('');
  }

  return (
    <div className="tool-panel">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="wfc-input" className="label mb-0">
          Your text
        </label>
        <div className="flex gap-1.5">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setText(SAMPLE)}>
            Load sample
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={clearAll} disabled={!hasInput}>
            Clear
          </button>
        </div>
      </div>
      <textarea
        id="wfc-input"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Paste an article, a transcript or a keyword list to see which words appear most often…"
        spellCheck={false}
        aria-describedby="wfc-hint"
        className="textarea min-h-[220px] font-sans text-base"
      />
      <p id="wfc-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
        Words are runs of letters and numbers, so apostrophes and hyphens stay inside words such as “don’t” or
        “well-known”. The counts refresh as you type and never leave this tab.
      </p>

      <div className="mt-4 border-t border-slate-100 pt-4">
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <span className="label">Filters</span>
            <div className="flex flex-col gap-3">
              <CheckboxField
                label="Ignore case"
                checked={ignoreCase}
                onChange={setIgnoreCase}
                hint="Count “The” and “the” as the same word, shown in lower case"
              />
              <CheckboxField
                label="Exclude common stop words"
                checked={excludeStopWords}
                onChange={setExcludeStopWords}
                hint="Skip English filler words like “the”, “and”, “of” and “is”"
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Minimum word length"
              htmlFor="wfc-min"
              hint="Shorter words are left out of the counts and totals"
            >
              <select
                id="wfc-min"
                value={minWordLength}
                onChange={(event) => setMinWordLength(Number(event.target.value))}
                className="select"
              >
                {WORD_LENGTH_OPTIONS.map((length) => (
                  <option key={length} value={length}>
                    {length}+ {length === 1 ? 'character' : 'characters'}
                  </option>
                ))}
              </select>
            </Field>
            <div>
              <span className="label">Sort results</span>
              <SegmentedControl
                ariaLabel="Sort results"
                options={SORT_OPTIONS}
                value={sortBy}
                onChange={setSortBy}
              />
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Ties are always listed alphabetically.
              </p>
            </div>
          </div>
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {liveStatus}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Total words"
          value={formatNumber(result.totalWords)}
          hint={`${formatNumber(result.totalTokens)} tokens before filters`}
        />
        <StatCard label="Unique words" value={formatNumber(result.uniqueWords)} hint="Distinct words counted" />
        <StatCard
          label="Shown in table"
          value={formatNumber(shown.length)}
          hint={
            result.entries.length > MAX_ROWS
              ? `Top ${MAX_ROWS} of ${formatNumber(result.entries.length)}`
              : 'Every counted word is listed'
          }
        />
        <StatCard
          label="Top word"
          value={top ? <span className="block truncate" title={top.word}>{top.word}</span> : '—'}
          hint={top ? `${formatNumber(top.count)} ${top.count === 1 ? 'use' : 'uses'} · ${formatNumber(top.density, 1)}% of words` : 'No words counted yet'}
        />
      </div>

      {!hasInput ? (
        <div className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center text-sm text-slate-500">
          Paste some text above, or press Load sample, to see word counts, density percentages and a sorted table.
        </div>
      ) : !hasEntries ? (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-4 text-sm leading-relaxed text-amber-800">
          No words matched the current filters. Try a shorter minimum word length or switch off stop-word exclusion.
        </div>
      ) : (
        <div className="mt-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-800">
              Word frequencies{' '}
              <span className="font-normal text-slate-500">
                ({formatNumber(result.entries.length)} {result.entries.length === 1 ? 'word' : 'words'})
              </span>
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <DownloadButton
                data={csv}
                filename="word-frequencies.csv"
                mime="text/csv;charset=utf-8"
                label="Download CSV"
              />
              <DownloadButton
                data={json}
                filename="word-frequencies.json"
                mime="application/json;charset=utf-8"
                label="Download JSON"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[440px] border-collapse text-left text-sm">
              <caption className="sr-only">
                Word frequency table: rank, word, count, density percentage and a bar showing relative frequency.
              </caption>
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th scope="col" className="w-12 px-3 py-2 font-semibold">
                    #
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Word
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">
                    Count
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">
                    Density
                  </th>
                  <th scope="col" className="w-32 px-3 py-2 font-semibold">
                    Share
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shown.map((entry, index) => (
                  <tr key={entry.word} className="align-middle">
                    <td className="px-3 py-2 text-xs tabular-nums text-slate-400">{formatNumber(index + 1)}</td>
                    <td className="max-w-[14rem] break-words px-3 py-2 font-medium text-slate-900">{entry.word}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-slate-700">{formatNumber(entry.count)}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-slate-700">
                      {formatNumber(entry.density, 2)}%
                    </td>
                    <td className="px-3 py-2">
                      <div className="h-2 w-full min-w-[4rem] overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-brand-500"
                          style={{ width: `${Math.max(2, (entry.count / maxCount) * 100)}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {result.entries.length > MAX_ROWS ? (
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Showing the top {MAX_ROWS} of {formatNumber(result.entries.length)} words. The CSV and JSON downloads
              always include the complete list.
            </p>
          ) : (
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Density is each word’s count divided by the {formatNumber(result.totalWords)} words counted, so the
              percentages add up to 100%. Bars are scaled to the most frequent word.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
