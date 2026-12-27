'use client';

import { useMemo, useState } from 'react';
import { OutputBox, SegmentedControl, StatCard, useToolUsed } from '@/components/tool-ui';
import { formatNumber } from '@/lib/utils';
import {
  NAMED_ENTITY_COUNT,
  decodeHtmlEntities,
  encodeHtmlEntities,
  type HtmlEntityEncodeMode,
} from '@/tools/developer/html-entity-encoder-decoder';

type Mode = 'encode' | 'decode';

const ENCODE_SAMPLES: Record<HtmlEntityEncodeMode, string> = {
  basic: '<a href="/docs?tab=api&v=2" title=\'Toolbox guide\'>Tom & Jerry</a>',
  extended: '5 < 7 & "quotes" — café © 2026 🚀 costs ₹499',
};
const DECODE_SAMPLE = 'Tom &amp; Jerry &lt;3 &quot;caf&eacute;&quot; &#8377;499 &#x1F680; &copy; 2026 &bogus;';

const ENTITY_IN_TEXT = /&(?:#\d+|#[xX][0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);/g;

function countMatches(text: string): number {
  return text.match(ENTITY_IN_TEXT)?.length ?? 0;
}

function countCharacters(text: string): number {
  return Array.from(text).length;
}

export default function HtmlEntityEncoderDecoderTool() {
  const [mode, setMode] = useState<Mode>('encode');
  const [encodeMode, setEncodeMode] = useState<HtmlEntityEncodeMode>('basic');
  const [input, setInput] = useState('');

  const decoded = useMemo(
    () => (mode === 'decode' && input.length > 0 ? decodeHtmlEntities(input) : null),
    [mode, input],
  );
  const output = useMemo(() => {
    if (input.length === 0) return '';
    if (mode === 'encode') return encodeHtmlEntities(input, { mode: encodeMode });
    return decoded?.output ?? '';
  }, [mode, input, encodeMode, decoded]);

  const unknown = decoded?.unknown ?? [];
  const hasResult = input.length > 0 && output.length > 0;
  useToolUsed('html-entity-encoder-decoder', hasResult);

  const inputCharacters = countCharacters(input);
  const outputCharacters = countCharacters(output);
  const entitiesCreated = mode === 'encode' ? countMatches(output) : 0;
  const entitiesFound = mode === 'decode' ? countMatches(input) : 0;

  function handleModeChange(next: Mode) {
    setMode(next);
  }

  function loadSample() {
    setInput(mode === 'encode' ? ENCODE_SAMPLES[encodeMode] : DECODE_SAMPLE);
  }

  return (
    <div className="tool-panel">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div>
          <span className="label" id="he-mode-label">
            Mode
          </span>
          <SegmentedControl<Mode>
            ariaLabel="Encode or decode HTML entities"
            value={mode}
            onChange={handleModeChange}
            options={[
              { value: 'encode', label: 'Encode' },
              { value: 'decode', label: 'Decode' },
            ]}
          />
        </div>

        {mode === 'encode' ? (
          <div>
            <span className="label" id="he-scope-label">
              Characters to encode
            </span>
            <SegmentedControl<HtmlEntityEncodeMode>
              ariaLabel="Encoding scope"
              value={encodeMode}
              onChange={setEncodeMode}
              options={[
                { value: 'basic', label: 'Basic' },
                { value: 'extended', label: 'All supported symbols' },
              ]}
            />
          </div>
        ) : (
          <p className="max-w-xs text-xs leading-relaxed text-slate-500 sm:text-right">
            Accepts named entities, decimal references and hex references — emoji included.
          </p>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="he-input" className="label mb-0">
              {mode === 'encode' ? 'Text to encode' : 'HTML or text to decode'}
            </label>
            <div className="flex gap-1.5">
              <button type="button" className="btn btn-ghost btn-sm" onClick={loadSample}>
                Load sample
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setInput('')}
                disabled={!input}
              >
                Clear
              </button>
            </div>
          </div>

          <textarea
            id="he-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            placeholder={
              mode === 'encode'
                ? 'Type or paste text with <tags>, & ampersands or symbols…'
                : 'Paste text containing &amp;, &copy;, &#8377; or &#x1F680;…'
            }
            aria-describedby="he-hint"
            className="textarea min-h-[240px] font-sans text-base"
          />
          <p id="he-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            {mode === 'encode'
              ? encodeMode === 'basic'
                ? 'Basic escapes only & < > " and \' — the five characters that matter inside HTML elements and attribute values.'
                : 'Escapes the basic five, turns common symbols into named entities such as &copy; and &mdash;, and writes every other non-ASCII character as a hex numeric entity.'
              : `Recognises ${NAMED_ENTITY_COUNT} named entities plus decimal and hexadecimal numeric references. Unknown or invalid entities stay exactly as written and are listed below the output.`}
          </p>
        </div>

        <div>
          <OutputBox
            label={mode === 'encode' ? 'Encoded HTML' : 'Decoded text'}
            value={output}
            placeholder={
              mode === 'encode'
                ? 'Encoded text will appear here as you type.'
                : 'Decoded text will appear here as you type.'
            }
            filename={mode === 'encode' ? 'encoded-html.txt' : 'decoded-html.txt'}
            minHeight="min-h-[240px]"
          />

          {mode === 'decode' && unknown.length > 0 ? (
            <div
              role="status"
              className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-900"
            >
              <p className="font-semibold">
                {unknown.length === 1
                  ? '1 sequence was left untouched'
                  : `${unknown.length} sequences were left untouched`}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-amber-800">
                Unknown names or invalid code points — kept exactly as they appeared in the input:
              </p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {unknown.map((token) => (
                  <li key={token}>
                    <code className="inline-block rounded-md bg-white/80 px-1.5 py-0.5 font-mono text-xs text-amber-900 ring-1 ring-amber-200">
                      {token}
                    </code>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>

      {hasResult ? (
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard
            label="Input length"
            value={`${formatNumber(inputCharacters)} ${inputCharacters === 1 ? 'character' : 'characters'}`}
          />
          <StatCard
            label="Output length"
            value={`${formatNumber(outputCharacters)} ${outputCharacters === 1 ? 'character' : 'characters'}`}
          />
          {mode === 'encode' ? (
            <StatCard
              label="Entities created"
              value={formatNumber(entitiesCreated)}
              hint={encodeMode === 'basic' ? 'Basic escaping' : 'Named + hex numeric entities'}
            />
          ) : (
            <StatCard
              label="Entities decoded"
              value={formatNumber(Math.max(entitiesFound - unknown.length, 0))}
              hint={unknown.length > 0 ? `${unknown.length} left untouched` : 'All recognised and converted'}
            />
          )}
        </div>
      ) : null}
    </div>
  );
}
