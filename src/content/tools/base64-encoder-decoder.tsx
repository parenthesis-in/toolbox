'use client';

import { useMemo, useState } from 'react';
import {
  CheckboxField,
  ErrorNote,
  OutputBox,
  SegmentedControl,
  useToolUsed,
} from '@/components/tool-ui';
import {
  decodeBase64,
  encodeBase64,
  type Base64DecodeResult,
} from '@/tools/developer/base64-encoder-decoder';

type Mode = 'encode' | 'decode';

const SAMPLE_TEXT = 'Toolbox encodes text locally — café ☕ 🚀';
const SAMPLE_ENCODED = encodeBase64(SAMPLE_TEXT);

export default function Base64EncoderDecoderTool() {
  const [mode, setMode] = useState<Mode>('encode');
  const [urlSafe, setUrlSafe] = useState(false);
  const [input, setInput] = useState('');

  const decoded = useMemo<Base64DecodeResult | null>(
    () => (mode === 'decode' && input.trim() ? decodeBase64(input) : null),
    [mode, input],
  );

  const output = useMemo(() => {
    if (mode === 'encode') return input === '' ? '' : encodeBase64(input, { urlSafe });
    return decoded?.ok ? decoded.text : '';
  }, [mode, input, urlSafe, decoded]);

  const error = decoded && !decoded.ok ? decoded.error : null;
  const hasOutput = output.length > 0;
  const hasResult = mode === 'encode' ? input.length > 0 : hasOutput;
  useToolUsed('base64-encoder-decoder', hasResult);

  function handleSwap() {
    if (!output) return;
    setInput(output);
    setMode(mode === 'encode' ? 'decode' : 'encode');
  }

  function loadSample() {
    setInput(mode === 'encode' ? SAMPLE_TEXT : SAMPLE_ENCODED);
  }

  const placeholder = hasOutput
    ? ''
    : error
      ? 'Fix the Base64 error to see the decoded text.'
      : mode === 'encode'
        ? 'Encoded Base64 will appear here as you type.'
        : 'Decoded text will appear here as you type.';

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="b64-input" className="label mb-0">
              {mode === 'encode' ? 'Text to encode' : 'Base64 to decode'}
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
            id="b64-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            placeholder={mode === 'encode' ? 'Type or paste text to encode as Base64…' : 'Paste Base64 to decode into text…'}
            aria-describedby="b64-hint"
            aria-invalid={error ? true : undefined}
            className="textarea min-h-[240px]"
          />
          <p id="b64-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            {mode === 'encode'
              ? 'Text is converted to UTF-8 bytes before encoding, so accents, emoji and non-Latin scripts stay intact.'
              : 'Both standard and URL-safe Base64 are accepted, with or without padding. Spaces and line breaks are ignored.'}
          </p>
          {error ? <ErrorNote>{error}</ErrorNote> : null}
        </div>

        <OutputBox
          label={mode === 'encode' ? 'Base64 output' : 'Decoded text'}
          value={output}
          placeholder={placeholder}
          filename={mode === 'encode' ? (urlSafe ? 'encoded-url-safe.txt' : 'encoded.txt') : 'decoded.txt'}
          minHeight="min-h-[240px]"
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-slate-100 pt-4">
        <SegmentedControl<Mode>
          ariaLabel="Encode or decode"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'encode', label: 'Encode' },
            { value: 'decode', label: 'Decode' },
          ]}
        />

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {mode === 'encode' ? (
            <CheckboxField
              label="URL-safe (Base64URL)"
              checked={urlSafe}
              onChange={setUrlSafe}
              hint="Uses - and _ instead of + and /, and drops = padding."
            />
          ) : null}
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleSwap} disabled={!hasOutput}>
            <svg
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M8 3 4 7l4 4" />
              <path d="M4 7h16" />
              <path d="m16 21 4-4-4-4" />
              <path d="M20 17H4" />
            </svg>
            Use output as input
          </button>
        </div>
      </div>
    </div>
  );
}
