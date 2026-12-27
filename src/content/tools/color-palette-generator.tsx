'use client';

import { useMemo, useState } from 'react';
import {
  CopyButton,
  ErrorNote,
  Field,
  OutputBox,
  SegmentedControl,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import { formatHsl, formatRgb, hexToHsl, hexToRgb, normalizeHex, readableTextColor, rgbToHex } from '@/lib/color';
import {
  DEFAULT_PALETTE_BASE,
  PALETTE_EXPORT_OPTIONS,
  PALETTE_SCHEMES,
  buildPaletteExport,
  generatePalette,
  type PaletteExportFormat,
  type PaletteScheme,
} from '@/tools/generators/color-palette-generator';

export default function ColorPaletteGeneratorTool() {
  const [base, setBase] = useState(DEFAULT_PALETTE_BASE);
  const [hexInput, setHexInput] = useState(DEFAULT_PALETTE_BASE);
  const [scheme, setScheme] = useState<PaletteScheme>('analogous');
  const [format, setFormat] = useState<PaletteExportFormat>('css');

  const palette = useMemo(() => generatePalette(base, scheme), [base, scheme]);
  const exportData = useMemo(() => buildPaletteExport(palette, format), [palette, format]);
  const schemeLabel = PALETTE_SCHEMES.find((option) => option.value === scheme)?.label ?? scheme;
  const formatLabel = PALETTE_EXPORT_OPTIONS.find((option) => option.value === format)?.label ?? format;

  const liveSummary = useDebouncedValue(
    `${schemeLabel} palette: ${palette.map((color) => color.hex).join(', ')}`,
    500,
  );
  useToolUsed('color-palette-generator', palette.length === 5);

  const normalizedInput = normalizeHex(hexInput);
  const trimmedHex = hexInput.trim();
  const hexDigits = trimmedHex.replace(/^#/, '');
  const hasOnlyHexDigits = /^[0-9a-f]*$/i.test(hexDigits);
  // Only flag a hard error for non-hex characters; short codes are simply still being typed.
  const hexError =
    normalizedInput || hasOnlyHexDigits
      ? null
      : 'Use hex digits only (0–9 and A–F) in a 3- or 6-digit code, such as #26E or #2563EB. The palette stays on the last valid colour.';
  const hexIncomplete = !normalizedInput && !hexError;

  function applyHex(value: string) {
    setBase(value.toUpperCase());
    setHexInput(value.toUpperCase());
  }

  function handlePickerChange(value: string) {
    applyHex(value);
  }

  function handleHexInput(value: string) {
    setHexInput(value);
    const normalized = normalizeHex(value);
    if (normalized) setBase(normalized);
  }

  function randomizeBase() {
    const bytes = new Uint8Array(3);
    crypto.getRandomValues(bytes);
    applyHex(rgbToHex({ r: bytes[0], g: bytes[1], b: bytes[2] }));
  }

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
        <div>
          <label htmlFor="cp-picker" className="label">
            Base colour
          </label>
          <input
            id="cp-picker"
            type="color"
            value={base.toLowerCase()}
            onChange={(event) => handlePickerChange(event.target.value)}
            className="h-11 w-16 cursor-pointer rounded-xl border border-slate-300 bg-white p-1"
          />
        </div>
        <Field label="Hex value" htmlFor="cp-hex" className="w-36">
          <input
            id="cp-hex"
            type="text"
            value={hexInput}
            onChange={(event) => handleHexInput(event.target.value)}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="characters"
            maxLength={7}
            placeholder="#2563EB"
            aria-invalid={hexError ? true : undefined}
            aria-describedby="cp-hex-hint"
            className="input font-mono uppercase"
          />
        </Field>
        <button type="button" className="btn btn-secondary" onClick={randomizeBase}>
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" />
            <path d="M3 21v-5h5" />
            <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" />
            <path d="M21 3v5h-5" />
          </svg>
          Random base colour
        </button>
      </div>

      <div id="cp-hex-hint" className="mt-1.5 text-xs leading-relaxed">
        {hexError ? (
          <ErrorNote>{hexError}</ErrorNote>
        ) : hexIncomplete ? (
          <p className="text-slate-500">
            Hex codes use 3 digits (<span className="font-mono">#26E</span>) or 6 digits (
            <span className="font-mono">#2563EB</span>). Showing the last valid colour,{' '}
            <span className="font-mono font-medium text-slate-700">{base}</span>.
          </p>
        ) : (
          <p className="text-slate-500">
            Active base colour: <span className="font-mono font-medium text-slate-700">{base}</span>
          </p>
        )}
      </div>

      <div className="mt-4">
        <span className="label">Colour scheme</span>
        <SegmentedControl
          ariaLabel="Colour scheme"
          options={PALETTE_SCHEMES}
          value={scheme}
          onChange={setScheme}
        />
      </div>

      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" aria-label={`${schemeLabel} palette`}>
        {palette.map((color, index) => {
          const rgb = hexToRgb(color.hex) ?? { r: 0, g: 0, b: 0 };
          const hsl = hexToHsl(color.hex);
          const labelColor = readableTextColor(rgb);
          return (
            <li
              key={`${index}-${color.name}`}
              className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
            >
              <div
                className="flex min-h-[108px] flex-col justify-between gap-2 p-3"
                style={{ backgroundColor: color.hex, color: labelColor }}
              >
                <span className="text-[11px] font-semibold uppercase leading-tight tracking-wider opacity-85">
                  {color.name}
                </span>
                <span className="font-mono text-sm font-bold tracking-wide">{color.hex}</span>
              </div>
              <div className="flex flex-1 flex-col justify-between gap-2.5 p-3">
                <div className="space-y-0.5 text-[11px] leading-relaxed text-slate-500">
                  <p className="break-words font-mono">{formatRgb(rgb)}</p>
                  {hsl ? <p className="break-words font-mono">{formatHsl(hsl)}</p> : null}
                </div>
                <CopyButton text={color.hex} label="Copy hex" className="w-full" />
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-6 border-t border-slate-100 pt-5">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <span className="label">Export format</span>
            <SegmentedControl
              ariaLabel="Export format"
              options={PALETTE_EXPORT_OPTIONS}
              value={format}
              onChange={setFormat}
            />
          </div>
          <p className="text-xs leading-relaxed text-slate-500">
            All five swatches, ready for a stylesheet or design token file.
          </p>
        </div>
        <OutputBox
          className="mt-4"
          label={`Export · ${formatLabel}`}
          value={exportData.text}
          filename={exportData.filename}
          downloadMime={exportData.mime}
          minHeight="min-h-[200px]"
          copyLabel="Copy export"
        />
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {liveSummary}
      </p>

      <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">
        Harmonies are calculated on this device from the HSL colour wheel, so your brand experiments stay in the tab.
        Installed copies of Toolbox keep generating palettes without a network connection.
      </p>
    </div>
  );
}
