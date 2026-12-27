'use client';

import { useMemo, useState } from 'react';
import {
  ErrorNote,
  OutputBox,
  SegmentedControl,
  StatCard,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { formatBytes, formatNumber } from '@/lib/utils';
import {
  decodeUrl,
  encodeUrl,
  utf8ByteLength,
  type UrlDecodeResult,
  type UrlMode,
} from '@/tools/developer/url-encoder-decoder';

type Direction = 'encode' | 'decode';

const SAMPLE = 'https://example.com/search?q=privacy tools&tag=café#top';

const HINTS: Record<Direction, Record<UrlMode, string>> = {
  encode: {
    component: 'Component mode escapes reserved characters such as &, =, ?, / and # — ideal for query values and path segments.',
    full: 'Full URL mode keeps :, /, ?, &, = and # intact and only escapes spaces, quotes and non-ASCII characters.',
  },
  decode: {
    component: 'Every %XX escape is turned back into its character. A literal + sign stays a +; form-encoded spaces are not converted.',
    full: 'Every %XX escape except reserved URL delimiters (such as %26 or %3D) is decoded, matching encodeURI in reverse.',
  },
};

export default function UrlEncoderDecoderTool() {
  const [direction, setDirection] = useState<Direction>('encode');
  const [scope, setScope] = useState<UrlMode>('component');
  const [input, setInput] = useState('');

  const decoded = useMemo<UrlDecodeResult | null>(
    () => (direction === 'decode' && input !== '' ? decodeUrl(input, scope) : null),
    [direction, input, scope],
  );

  const output = useMemo(() => {
    if (input === '') return '';
    if (direction === 'encode') return encodeUrl(input, scope);
    return decoded?.ok ? decoded.output : '';
  }, [direction, input, scope, decoded]);

  const error = decoded && !decoded.ok ? decoded.error : null;
  const hasOutput = output.length > 0;
  const hasResult = direction === 'encode' ? input !== '' : decoded?.ok === true;
  useToolUsed('url-encoder-decoder', hasResult);

  const liveSummary = useDebouncedValue(
    input === '' ? '' : `${formatNumber(input.length)} characters in, ${formatNumber(output.length)} characters out.`,
    700,
  );

  function loadSample() {
    setInput(direction === 'encode' ? SAMPLE : encodeUrl(SAMPLE, scope));
  }

  function handleSwap() {
    if (!output) return;
    setInput(output);
    setDirection(direction === 'encode' ? 'decode' : 'encode');
  }

  const placeholder = hasOutput
    ? ''
    : error
      ? 'Fix the percent-encoding error to see the decoded text.'
      : direction === 'encode'
        ? 'Encoded output will appear here as you type.'
        : 'Decoded text will appear here as you type.';

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="url-input" className="label mb-0">
              {direction === 'encode' ? 'Text or URL to encode' : 'Encoded text or URL to decode'}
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
            id="url-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            placeholder={
              direction === 'encode'
                ? 'https://example.com/search?q=hello world&lang=en'
                : 'https://example.com/search?q=hello%20world%26more'
            }
            aria-describedby="url-hint"
            aria-invalid={error ? true : undefined}
            className="textarea min-h-[240px]"
          />
          <p id="url-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            {HINTS[direction][scope]}
          </p>
          {error ? <ErrorNote>{error}</ErrorNote> : null}
        </div>

        <OutputBox
          label={direction === 'encode' ? 'Encoded output' : 'Decoded output'}
          value={output}
          placeholder={placeholder}
          filename={direction === 'encode' ? 'encoded-url.txt' : 'decoded-url.txt'}
          minHeight="min-h-[240px]"
        />
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {liveSummary}
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-slate-100 pt-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <div>
            <span className="label">Direction</span>
            <SegmentedControl<Direction>
              ariaLabel="Encode or decode"
              value={direction}
              onChange={setDirection}
              options={[
                { value: 'encode', label: 'Encode' },
                { value: 'decode', label: 'Decode' },
              ]}
            />
          </div>
          <div>
            <span className="label">Mode</span>
            <SegmentedControl<UrlMode>
              ariaLabel="Encoding scope"
              value={scope}
              onChange={setScope}
              options={[
                { value: 'component', label: 'Component' },
                { value: 'full', label: 'Full URL' },
              ]}
            />
          </div>
        </div>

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

      {input !== '' ? (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard label="Input characters" value={formatNumber(input.length)} />
          <StatCard label="Output characters" value={formatNumber(output.length)} />
          <StatCard label="Output size" value={formatBytes(utf8ByteLength(output))} hint="UTF-8 bytes" />
        </div>
      ) : null}
    </div>
  );
}
