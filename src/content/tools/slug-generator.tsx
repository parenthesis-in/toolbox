'use client';

import { useMemo, useState, type ChangeEvent } from 'react';
import {
  CheckboxField,
  Field,
  OutputBox,
  SegmentedControl,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { clamp } from '@/lib/utils';
import { slugify, type SlugSeparator } from '@/tools/text/slug-generator';

const SAMPLE = 'The Complete Guide to Café Crème Brûlée & Fine Bakery (2026 Edition)';
const MAX_LENGTH_LIMIT = 200;

export default function SlugGeneratorTool() {
  const [text, setText] = useState('');
  const [separator, setSeparator] = useState<SlugSeparator>('-');
  const [stripStopWords, setStripStopWords] = useState(false);
  const [maxLength, setMaxLength] = useState(0);
  const [transliterate, setTransliterate] = useState(true);

  const slug = useMemo(
    () => slugify(text, { separator, stripStopWords, maxLength, transliterate }),
    [text, separator, stripStopWords, maxLength, transliterate],
  );
  const hasText = text.trim().length > 0;
  useToolUsed('slug-generator', slug.length > 0);

  const summary = !hasText
    ? ''
    : slug
      ? `Slug: ${slug}. ${slug.length} characters.`
      : 'No URL-safe characters were left, so the slug is empty.';
  const liveSummary = useDebouncedValue(summary, 700);

  function handleMaxLength(event: ChangeEvent<HTMLInputElement>) {
    const parsed = Number.parseInt(event.target.value, 10);
    setMaxLength(Number.isFinite(parsed) ? clamp(parsed, 0, MAX_LENGTH_LIMIT) : 0);
  }

  function loadSample() {
    setText(SAMPLE);
    setSeparator('-');
    setStripStopWords(false);
    setMaxLength(0);
    setTransliterate(true);
  }

  function clearAll() {
    setText('');
    setSeparator('-');
    setStripStopWords(false);
    setMaxLength(0);
    setTransliterate(true);
  }

  return (
    <div className="tool-panel">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="sg-text" className="label mb-0">
          Text to slugify
        </label>
        <div className="flex gap-1.5">
          <button type="button" className="btn btn-ghost btn-sm" onClick={loadSample}>
            Load sample
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={clearAll}
            disabled={!hasText && !stripStopWords && !maxLength && transliterate && separator === '-'}
          >
            Clear
          </button>
        </div>
      </div>
      <textarea
        id="sg-text"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Type a title, headline or phrase, e.g. 10 Best Café & Bakery Ideas"
        spellCheck={false}
        aria-describedby="sg-hint"
        className="textarea min-h-[110px] font-sans text-base"
      />
      <p id="sg-hint" className="mt-1.5 text-xs text-slate-500">
        The slug updates on every keystroke. Words are lowercased, punctuation becomes the separator and nothing is
        sent anywhere.
      </p>

      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="grid gap-4 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-start lg:gap-x-8">
          <div>
            <span className="label" id="sg-sep-label">
              Separator
            </span>
            <SegmentedControl<SlugSeparator>
              ariaLabel="Word separator"
              value={separator}
              onChange={setSeparator}
              options={[
                { value: '-', label: 'Hyphen (-)' },
                { value: '_', label: 'Underscore (_)' },
              ]}
            />
          </div>
          <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
            <Field
              label="Max length"
              htmlFor="sg-max"
              hint="0 = unlimited. Longer slugs are trimmed at a word boundary."
              className="w-32"
            >
              <input
                id="sg-max"
                type="number"
                inputMode="numeric"
                min={0}
                max={MAX_LENGTH_LIMIT}
                step={1}
                value={maxLength}
                onChange={handleMaxLength}
                className="input tabular-nums"
              />
            </Field>
            <div className="space-y-2.5">
              <CheckboxField
                label="Strip stop words"
                checked={stripStopWords}
                onChange={setStripStopWords}
                hint="Drops filler words such as a, an, the, and, to, of, in and with."
              />
              <CheckboxField
                label="Transliterate accents (é → e)"
                checked={transliterate}
                onChange={setTransliterate}
                hint="Off keeps accented and non-Latin letters as they are."
              />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5">
        <OutputBox
          label="URL slug"
          value={slug}
          placeholder={hasText ? 'No URL-safe characters found' : 'your-url-slug-will-appear-here'}
          filename="slug.txt"
          copyLabel="Copy slug"
          minHeight="min-h-[76px]"
          live={false}
        />
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          {slug ? (
            <>
              <span className="badge bg-brand-50 text-brand-700 ring-1 ring-brand-100">{slug.length} characters</span>
              <span>Ready for a URL path, anchor link or file name.</span>
            </>
          ) : hasText ? (
            <span>No URL-safe characters were left. Add letters or numbers, or turn off stop-word removal.</span>
          ) : (
            <span>Your slug appears as soon as you start typing.</span>
          )}
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {liveSummary}
      </p>
    </div>
  );
}
