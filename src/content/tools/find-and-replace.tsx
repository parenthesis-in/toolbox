'use client';

import { useMemo, useState } from 'react';
import {
  CheckboxField,
  ErrorNote,
  Field,
  OutputBox,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { cn, formatNumber } from '@/lib/utils';
import { findAndReplace } from '@/tools/text/find-and-replace';

const SAMPLE = `The quick brown fox jumps over the lazy dog.
The dog barks, and the fox runs away.
Email hello@example.com or support@example.com for help.`;

export default function FindAndReplaceTool() {
  const [text, setText] = useState('');
  const [find, setFind] = useState('');
  const [replacement, setReplacement] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [regexMode, setRegexMode] = useState(false);

  const active = text.length > 0 && find.length > 0;
  const result = useMemo(
    () => (active ? findAndReplace(text, find, replacement, { caseSensitive, wholeWord, regex: regexMode }) : null),
    [active, text, find, replacement, caseSensitive, wholeWord, regexMode],
  );
  const failure = result?.error ?? null;
  useToolUsed('find-and-replace', Boolean(active && result && !result.error));

  const output = result && !result.error ? result.output : '';
  const matchCount = result && !result.error ? result.matches : null;
  const matchLabel =
    matchCount === null
      ? null
      : matchCount === 0
        ? 'No matches'
        : `${formatNumber(matchCount)} ${matchCount === 1 ? 'match' : 'matches'}`;

  const placeholder = failure
    ? 'Fix the regular expression to see the replaced text.'
    : !text
      ? 'The replaced text will appear here as you type.'
      : !find
        ? 'Type something in the Find box to start replacing.'
        : 'Every character matched, so the replacement left the output empty.';

  const status = failure
    ? 'Invalid regular expression. The output was not updated.'
    : matchCount === null
      ? ''
      : `${formatNumber(matchCount)} ${matchCount === 1 ? 'match' : 'matches'} replaced. Output updated.`;
  const liveStatus = useDebouncedValue(status, 700);

  function loadSample() {
    setText(SAMPLE);
    setFind('the');
    setReplacement('a');
    setCaseSensitive(false);
    setWholeWord(false);
    setRegexMode(false);
  }

  function clearAll() {
    setText('');
    setFind('');
    setReplacement('');
  }

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="fr-text" className="label mb-0">
              Your text
            </label>
            <div className="flex gap-1.5">
              <button type="button" className="btn btn-ghost btn-sm" onClick={loadSample}>
                Load sample
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={clearAll}
                disabled={!text && !find && !replacement}
              >
                Clear
              </button>
            </div>
          </div>
          <textarea
            id="fr-text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            spellCheck={false}
            placeholder="Paste or type the text you want to edit…"
            className="textarea min-h-[260px] font-sans text-base"
          />
        </div>

        <OutputBox
          label="Replaced text"
          value={output}
          placeholder={placeholder}
          filename="replaced.txt"
          minHeight="min-h-[260px]"
          live={false}
        />
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {liveStatus}
      </p>

      <div className="mt-4 border-t border-slate-100 pt-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Find"
            htmlFor="fr-find"
            hint={
              regexMode
                ? 'Regex mode: patterns such as (\\w+)@(\\w+) work, and $1, $2… in the replacement insert captured groups.'
                : wholeWord
                  ? 'Whole word: matches are skipped when they touch another letter or number.'
                  : 'Literal mode: punctuation and symbols are matched exactly as typed.'
            }
          >
            <input
              id="fr-find"
              type="text"
              value={find}
              onChange={(event) => setFind(event.target.value)}
              placeholder={regexMode ? '(\\w+)@(\\w+)\\.com' : 'Word or phrase to find'}
              spellCheck={false}
              autoComplete="off"
              aria-invalid={failure ? true : undefined}
              aria-describedby="fr-find-hint fr-error"
              className="input font-mono"
            />
          </Field>
          <Field
            label="Replace with"
            htmlFor="fr-replace"
            hint={
              regexMode
                ? 'Use $1, $2… for capture groups or $& for the whole match. Leave empty to delete matches.'
                : 'Leave empty to delete every match. Dollar signs are inserted literally.'
            }
          >
            <input
              id="fr-replace"
              type="text"
              value={replacement}
              onChange={(event) => setReplacement(event.target.value)}
              placeholder="Replacement text"
              spellCheck={false}
              autoComplete="off"
              className="input font-mono"
            />
          </Field>
        </div>

        {failure ? (
          <div id="fr-error">
            <ErrorNote>{failure}</ErrorNote>
          </div>
        ) : (
          <div id="fr-error" />
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex flex-wrap gap-x-5 gap-y-2.5">
            <CheckboxField label="Case sensitive" checked={caseSensitive} onChange={setCaseSensitive} />
            <CheckboxField label="Whole word" checked={wholeWord} onChange={setWholeWord} />
            <CheckboxField label="Regex mode" checked={regexMode} onChange={setRegexMode} />
          </div>
          {matchLabel !== null ? (
            <span
              className={cn(
                'badge ring-1',
                matchCount && matchCount > 0
                  ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                  : 'bg-slate-100 text-slate-600 ring-slate-200',
              )}
            >
              {matchLabel}
            </span>
          ) : !active ? (
            <span className="text-xs text-slate-500">Enter text and a search term to count matches.</span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
