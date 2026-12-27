'use client';

import { useMemo, useState } from 'react';
import { CopyButton, ErrorNote, useToolUsed } from '@/components/tool-ui';
import { readableTextColor } from '@/lib/color';
import { randomHex } from '@/tools/image/color-picker';
import { convertHex } from '@/tools/image/hex-to-rgb';

const DEFAULT_HEX = '#4F46E5';

interface ValueCard {
  label: string;
  value: string;
  hint: string;
}

export default function HexToRgbTool() {
  const [input, setInput] = useState(DEFAULT_HEX);
  const result = useMemo(() => (input.trim() ? convertHex(input) : null), [input]);
  const ok = result !== null && result.ok;
  useToolUsed('hex-to-rgb', ok);

  let cards: ValueCard[];
  if (result && result.ok) {
    cards = [
      { label: 'HEX', value: result.hex, hint: 'CSS hex colour' },
      {
        label: 'RGB',
        value: result.cssRgb,
        hint: `R ${result.rgb.r} · G ${result.rgb.g} · B ${result.rgb.b}`,
      },
      {
        label: 'HSL',
        value: result.cssHsl,
        hint: `H ${Math.round(result.hsl.h)}° · S ${Math.round(result.hsl.s)}% · L ${Math.round(result.hsl.l)}%`,
      },
    ];
  } else {
    cards = [
      { label: 'HEX', value: '', hint: 'Normalised 6-digit hex' },
      { label: 'RGB', value: '', hint: 'Red, green and blue channels' },
      { label: 'HSL', value: '', hint: 'Hue, saturation and lightness' },
    ];
  }

  const previewHex = result && result.ok ? result.hex : null;
  const readable = result && result.ok ? readableTextColor(result.rgb) : '#0F172A';

  return (
    <div className="tool-panel">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px] lg:items-start">
        <div className="min-w-0">
          <label htmlFor="htr-input" className="label">
            Hex colour
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="htr-input"
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="#4F46E5 or 4F46E5"
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="characters"
              aria-invalid={result !== null && !result.ok ? true : undefined}
              aria-describedby="htr-hint"
              className="input font-mono text-base uppercase sm:flex-1"
            />
            <div className="flex gap-2">
              <button
                type="button"
                className="btn btn-secondary flex-1 sm:flex-none"
                onClick={() => setInput(randomHex())}
              >
                Random colour
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setInput('')} disabled={!input}>
                Clear
              </button>
            </div>
          </div>
          <p id="htr-hint" className="mt-1.5 text-xs text-slate-500">
            Accepts 3-digit shorthand (#ABC) or 6-digit codes, with or without the # symbol.
          </p>
          <ErrorNote>{result && !result.ok ? result.error : null}</ErrorNote>
          {!input.trim() ? (
            <p className="mt-3 text-sm text-slate-500">Type a hex colour above, or press “Random colour” to try one.</p>
          ) : null}
        </div>

        <div
          className="flex min-h-[140px] flex-col items-center justify-center gap-1 rounded-2xl border border-slate-200 p-4 text-center"
          style={previewHex ? { backgroundColor: previewHex, color: readable } : { backgroundColor: '#F8FAFC' }}
          role="img"
          aria-label={previewHex ? `Colour preview for ${previewHex}` : 'Colour preview appears here'}
        >
          {previewHex ? (
            <>
              <span className="text-3xl font-extrabold leading-none tracking-tight">Aa</span>
              <span className="mt-2 font-mono text-sm font-semibold">{previewHex}</span>
            </>
          ) : (
            <span className="text-sm text-slate-500">No colour yet</span>
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{card.label}</span>
              <CopyButton text={card.value} label={`Copy ${card.label}`} disabled={!ok} />
            </div>
            <p className="mt-2 break-all font-mono text-lg font-bold leading-snug text-slate-900">
              {card.value || <span className="font-sans text-base font-normal text-slate-500">—</span>}
            </p>
            <p className="mt-1 text-xs text-slate-500">{card.hint}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
