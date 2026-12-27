'use client';

import { useMemo, useState } from 'react';
import { OutputBox, SegmentedControl, useToolUsed } from '@/components/tool-ui';
import { cn, formatNumber } from '@/lib/utils';
import {
  MORSE_CHART_DIGITS,
  MORSE_CHART_LETTERS,
  MORSE_CHART_SYMBOLS,
  MORSE_CODE,
  morseToText,
  textToMorse,
  type MorseMode,
} from '@/tools/text/morse-code-translator';

const MODE_OPTIONS: Array<{ value: MorseMode; label: string }> = [
  { value: 'encode', label: 'Text → Morse' },
  { value: 'decode', label: 'Morse → Text' },
];

const SAMPLE_TEXT = 'Hello, World! Meet me at 10:30.';
const SAMPLE_MORSE = '.... . .-.. .-.. --- / .-- --- .-. .-.. -..';

const MAX_LISTED = 10;

function listSome(items: string[]): string {
  const listed = items.slice(0, MAX_LISTED).join('  ');
  if (items.length <= MAX_LISTED) return listed;
  return `${listed}  …and ${items.length - MAX_LISTED} more`;
}

export default function MorseCodeTranslatorTool() {
  const [mode, setMode] = useState<MorseMode>('encode');
  const [input, setInput] = useState('');

  const encoded = useMemo(() => (mode === 'encode' ? textToMorse(input) : null), [mode, input]);
  const decoded = useMemo(() => (mode === 'decode' ? morseToText(input) : null), [mode, input]);
  const output = encoded ? encoded.output : decoded ? decoded.output : '';

  const hasInput = input.length > 0;
  const hasOutput = output.length > 0;
  useToolUsed('morse-code-translator', hasOutput);

  let warning: string | null = null;
  if (encoded && encoded.skipped > 0) {
    warning =
      `${formatNumber(encoded.skipped)} ${encoded.skipped === 1 ? 'character was' : 'characters were'} skipped: ` +
      `${listSome(encoded.unsupported)}. Morse code here covers A–Z, 0–9 and common punctuation only.`;
  } else if (decoded && decoded.invalid.length > 0) {
    warning =
      `${formatNumber(decoded.invalid.length)} invalid Morse ${decoded.invalid.length === 1 ? 'token was' : 'tokens were'} skipped: ` +
      `${listSome(decoded.invalid)}. Use dots (.), dashes (-), spaces between letters and a slash (/) between words.`;
  }

  const placeholder = !hasInput
    ? mode === 'encode'
      ? 'Type or paste text above — its Morse code will appear here.'
      : 'Paste Morse code above — the decoded text will appear here.'
    : !hasOutput
      ? mode === 'encode'
        ? 'None of the characters in the box are in the Morse table. Try A–Z, 0–9 or common punctuation.'
        : 'No valid Morse tokens were found. Separate letters with spaces and words with a slash (/).'
      : 'The result appears here.';

  function loadSample() {
    setInput(mode === 'encode' ? SAMPLE_TEXT : SAMPLE_MORSE);
  }

  return (
    <div className="tool-panel">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl ariaLabel="Translation direction" options={MODE_OPTIONS} value={mode} onChange={setMode} />
        <div className="flex gap-1.5">
          <button type="button" className="btn btn-ghost btn-sm" onClick={loadSample}>
            Load sample
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setInput('')}
            disabled={!hasInput}
          >
            Clear
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <label htmlFor="morse-input" className="label">
            {mode === 'encode' ? 'Text to encode' : 'Morse code to decode'}
          </label>
          <textarea
            id="morse-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={
              mode === 'encode'
                ? 'Type or paste text, for example: Hello, World!'
                : 'Paste Morse code, for example: .... . .-.. .-.. --- / .-- --- .-. .-.. -..'
            }
            spellCheck={false}
            aria-describedby="morse-hint"
            className={cn('textarea min-h-[240px] text-base', mode === 'encode' ? 'font-sans' : 'font-mono')}
          />
          <p id="morse-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            {mode === 'encode'
              ? 'Letters become dots and dashes separated by one space, and each word is separated by a slash with spaces around it ( / ). Capital letters and lower case give the same code.'
              : 'Separate letters with a space and words with a slash (/). Extra spaces, tabs and line breaks are ignored.'}
          </p>
        </div>

        <OutputBox
          label={mode === 'encode' ? 'Morse code' : 'Decoded text'}
          value={output}
          placeholder={placeholder}
          filename={mode === 'encode' ? 'morse-code.txt' : 'decoded-text.txt'}
          minHeight="min-h-[240px]"
        />
      </div>

      {warning ? (
        <p
          role="status"
          className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-relaxed text-amber-800"
        >
          <svg
            viewBox="0 0 24 24"
            className="mt-0.5 h-4 w-4 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 9v4M12 17h.01" />
            <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
          </svg>
          <span className="min-w-0 break-words">{warning}</span>
        </p>
      ) : null}

      <section className="mt-6 border-t border-slate-100 pt-5" aria-labelledby="morse-chart-heading">
        <h2 id="morse-chart-heading" className="text-sm font-semibold text-slate-800">
          Morse code reference chart
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          International Morse Code for letters A–Z and digits 0–9. Letters are separated by one space and words by a
          slash (/).
        </p>
        <div className="mt-3 grid grid-cols-3 gap-1.5 sm:grid-cols-4 md:grid-cols-6">
          {[...MORSE_CHART_LETTERS, ...MORSE_CHART_DIGITS].map((char) => (
            <div
              key={char}
              className="flex min-w-0 items-baseline justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5"
            >
              <span className="text-sm font-semibold text-slate-800">{char}</span>
              <code className="whitespace-nowrap font-mono text-xs text-slate-600">{MORSE_CODE[char]}</code>
            </div>
          ))}
        </div>

        <details className="mt-3 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2">
          <summary className="cursor-pointer select-none text-sm font-medium text-slate-700">
            Punctuation and symbols ({MORSE_CHART_SYMBOLS.length})
          </summary>
          <div className="mt-3 grid grid-cols-3 gap-1.5 sm:grid-cols-4 md:grid-cols-6">
            {MORSE_CHART_SYMBOLS.map((char) => (
              <div
                key={char}
                className="flex min-w-0 items-baseline justify-between gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5"
              >
                <span className="text-sm font-semibold text-slate-800">{char}</span>
                <code className="whitespace-nowrap font-mono text-xs text-slate-600">{MORSE_CODE[char]}</code>
              </div>
            ))}
          </div>
        </details>
      </section>
    </div>
  );
}
