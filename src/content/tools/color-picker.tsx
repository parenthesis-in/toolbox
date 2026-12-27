'use client';

import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { CopyButton, ErrorNote, Field, RangeField, StatCard, useToolUsed } from '@/components/tool-ui';
import {
  formatHsl,
  formatRgb,
  hexToRgb,
  hslToHex,
  normalizeHex,
  readableTextColor,
  rgbToHex,
  rgbToHsl,
  type RGB,
} from '@/lib/color';
import { contrastReport, parseColorInput, randomHex } from '@/tools/image/color-picker';

const DEFAULT_HEX = '#4F46E5';
const FALLBACK_RGB: RGB = { r: 79, g: 70, b: 229 };

interface EyeDropperInstance {
  open: () => Promise<{ sRGBHex: string }>;
}
type EyeDropperWindow = Window & { EyeDropper?: new () => EyeDropperInstance };

export default function ColorPickerTool() {
  const [hex, setHex] = useState(DEFAULT_HEX);
  const [hexInput, setHexInput] = useState(DEFAULT_HEX);
  const [hexError, setHexError] = useState<string | null>(null);
  const [hue, setHue] = useState(243);
  const [supportsEyeDropper, setSupportsEyeDropper] = useState(false);

  const rgb = useMemo(() => hexToRgb(hex) ?? FALLBACK_RGB, [hex]);
  const hsl = useMemo(() => rgbToHsl(rgb), [rgb]);
  const contrast = useMemo(() => contrastReport(hex), [hex]);
  const readable = useMemo(() => readableTextColor(rgb), [rgb]);

  // Remember the hue while the colour still has chroma, so grey values keep a usable hue slider.
  useEffect(() => {
    if (hsl.s > 0.01 && hsl.l > 0.01 && hsl.l < 99.99) setHue(Math.round(hsl.h) % 360);
  }, [hsl]);

  useEffect(() => {
    setSupportsEyeDropper(typeof window !== 'undefined' && 'EyeDropper' in window);
  }, []);

  useToolUsed('color-picker', contrast !== null);

  function commitHex(next: string) {
    setHex(next);
    setHexInput(next);
    setHexError(null);
  }

  function handleHexChange(raw: string) {
    setHexInput(raw);
    const parsed = parseColorInput(raw);
    if (parsed) {
      setHex(parsed.hex);
      setHexError(null);
    }
  }

  function handleHexBlur() {
    const parsed = parseColorInput(hexInput);
    if (parsed) {
      setHex(parsed.hex);
      setHexInput(parsed.hex);
      setHexError(null);
    } else if (!hexInput.trim()) {
      setHexInput(hex);
      setHexError(null);
    } else {
      setHexError(
        'That value is not a recognised colour. Try a hex code such as #4F46E5, an rgb(79, 70, 229) triplet or hsl(243, 75%, 59%).',
      );
    }
  }

  function handleHexKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.currentTarget.blur();
    }
  }

  function setChannel(channel: 'r' | 'g' | 'b', value: number) {
    const next: RGB = { r: rgb.r, g: rgb.g, b: rgb.b };
    next[channel] = Math.round(value);
    commitHex(rgbToHex(next));
  }

  function handleHue(value: number) {
    const next = Math.round(value);
    setHue(next);
    commitHex(hslToHex({ h: next, s: hsl.s, l: hsl.l }));
  }

  function handleSaturation(value: number) {
    commitHex(hslToHex({ h: hue, s: value, l: hsl.l }));
  }

  function handleLightness(value: number) {
    commitHex(hslToHex({ h: hue, s: hsl.s, l: value }));
  }

  async function pickFromScreen() {
    const Ctor = (window as EyeDropperWindow).EyeDropper;
    if (!Ctor) return;
    try {
      const picked = await new Ctor().open();
      const next = normalizeHex(picked.sRGBHex);
      if (next) commitHex(next);
    } catch {
      /* The eyedropper was cancelled or permission was denied — nothing to report. */
    }
  }

  return (
    <div className="tool-panel">
      <div className="flex flex-wrap items-end gap-x-5 gap-y-4">
        <Field
          label="HEX value"
          htmlFor="cp-hex"
          className="w-full sm:w-64"
          hint="Accepts hex codes, rgb() and hsl() values."
        >
          <input
            id="cp-hex"
            type="text"
            value={hexInput}
            onChange={(event) => handleHexChange(event.target.value)}
            onBlur={handleHexBlur}
            onKeyDown={handleHexKeyDown}
            placeholder="#4F46E5"
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="characters"
            aria-invalid={hexError ? true : undefined}
            className="input font-mono uppercase"
          />
        </Field>
        <div>
          <label htmlFor="cp-native" className="label">
            System picker
          </label>
          <input
            id="cp-native"
            type="color"
            value={hex.toLowerCase()}
            onChange={(event) => {
              const next = normalizeHex(event.target.value);
              if (next) commitHex(next);
            }}
            className="h-[46px] w-24 cursor-pointer rounded-xl border border-slate-300 bg-white p-1 shadow-sm"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {supportsEyeDropper ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={pickFromScreen}
              title="Sample a colour from anywhere on your screen"
            >
              Pick from screen
            </button>
          ) : null}
          <button type="button" className="btn btn-primary" onClick={() => commitHex(randomHex())}>
            Random colour
          </button>
        </div>
      </div>
      <ErrorNote>{hexError}</ErrorNote>

      <div
        className="mt-4 flex min-h-[140px] flex-col items-center justify-center gap-1 rounded-2xl border border-slate-200 p-5 text-center shadow-inner transition-colors"
        style={{ backgroundColor: hex, color: readable }}
        role="img"
        aria-label={`Colour preview for ${hex} with ${readable === '#FFFFFF' ? 'white' : 'dark navy'} sample text`}
      >
        <span className="text-4xl font-extrabold leading-none tracking-tight">Aa</span>
        <span className="mt-2 font-mono text-base font-semibold">{hex}</span>
        <span className="text-xs opacity-80">Sample text on {hex}</span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {[
          { label: 'HEX', value: hex },
          { label: 'RGB', value: formatRgb(rgb) },
          { label: 'HSL', value: formatHsl(hsl) },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{item.label}</span>
              <CopyButton text={item.value} label={`Copy ${item.label}`} />
            </div>
            <p className="mt-2 break-all font-mono text-base font-semibold text-slate-900">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-x-8 gap-y-5 border-t border-slate-100 pt-5 sm:grid-cols-2">
        <fieldset className="min-w-0">
          <legend className="text-sm font-semibold text-slate-900">RGB channels</legend>
          <div className="mt-3 space-y-3">
            <RangeField
              id="cp-r"
              label="Red"
              value={rgb.r}
              min={0}
              max={255}
              step={1}
              onChange={(value) => setChannel('r', value)}
            />
            <RangeField
              id="cp-g"
              label="Green"
              value={rgb.g}
              min={0}
              max={255}
              step={1}
              onChange={(value) => setChannel('g', value)}
            />
            <RangeField
              id="cp-b"
              label="Blue"
              value={rgb.b}
              min={0}
              max={255}
              step={1}
              onChange={(value) => setChannel('b', value)}
            />
          </div>
        </fieldset>
        <fieldset className="min-w-0">
          <legend className="text-sm font-semibold text-slate-900">HSL channels</legend>
          <div className="mt-3 space-y-3">
            <RangeField
              id="cp-h"
              label="Hue"
              value={hue}
              min={0}
              max={360}
              step={1}
              onChange={handleHue}
              display={`${hue}°`}
            />
            <RangeField
              id="cp-s"
              label="Saturation"
              value={Math.round(hsl.s)}
              min={0}
              max={100}
              step={1}
              onChange={handleSaturation}
              display={`${Math.round(hsl.s)}%`}
            />
            <RangeField
              id="cp-l"
              label="Lightness"
              value={Math.round(hsl.l)}
              min={0}
              max={100}
              step={1}
              onChange={handleLightness}
              display={`${Math.round(hsl.l)}%`}
            />
          </div>
        </fieldset>
      </div>

      {contrast ? (
        <div className="mt-5 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3">
          <StatCard
            label="Contrast vs white"
            value={`${contrast.againstWhite.toFixed(2)} : 1`}
            hint={`White text on this colour is graded ${contrast.levelOnWhite}`}
          />
          <StatCard
            label="Contrast vs black"
            value={`${contrast.againstBlack.toFixed(2)} : 1`}
            hint={`Black text on this colour is graded ${contrast.levelOnBlack}`}
          />
          <StatCard
            label="Best text colour"
            value={<span className="font-mono text-lg sm:text-xl">{readable}</span>}
            hint="WCAG AA needs 4.5:1 for body text and 3:1 for large text."
          />
        </div>
      ) : null}
    </div>
  );
}
