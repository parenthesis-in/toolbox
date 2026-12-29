'use client';

import { useMemo, useState, type KeyboardEvent } from 'react';
import { CopyButton, ErrorNote, StatCard, useDebouncedValue, useToolUsed } from '@/components/tool-ui';
import {
  CONTRAST_MINIMUMS,
  DEFAULT_BG_HEX,
  DEFAULT_TEXT_HEX,
  SUGGESTION_TARGET,
  evaluateContrast,
  formatRatio,
  normalizeHex,
  suggestTextColor,
  summarizeContrast,
  type ContrastSuggestion,
} from '@/tools/developer/color-contrast-checker';

const INVALID_HEX_MESSAGE = 'Enter a 3- or 6-digit hex colour, for example #777777 or #fff.';

interface HexFieldState {
  /** Raw text shown in the hex input, including any invalid draft. */
  input: string;
  /** Last valid, normalised uppercase colour used for the preview and results. */
  hex: string;
  /** Validation message for the current draft, or null. */
  error: string | null;
}

function editHexField(field: HexFieldState, raw: string): HexFieldState {
  const normalized = normalizeHex(raw);
  if (normalized) {
    return { input: raw, hex: normalized, error: null };
  }
  return {
    input: raw,
    hex: field.hex,
    error: raw.trim() === '' ? null : INVALID_HEX_MESSAGE,
  };
}

function blurHexField(field: HexFieldState): HexFieldState {
  const normalized = normalizeHex(field.input);
  if (normalized) {
    return { input: normalized, hex: normalized, error: null };
  }
  if (!field.input.trim()) {
    // An empty field falls back to the last valid colour instead of leaving a blank control.
    return { input: field.hex, hex: field.hex, error: null };
  }
  return field;
}

function setHexField(field: HexFieldState, value: string): HexFieldState {
  const normalized = normalizeHex(value) ?? field.hex;
  return { input: normalized, hex: normalized, error: null };
}

function SuggestionRow({
  direction,
  suggestion,
  bgHex,
  onApply,
}: {
  direction: 'Lighter' | 'Darker';
  suggestion: ContrastSuggestion;
  bgHex: string;
  onApply: (suggestion: ContrastSuggestion) => void;
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-300 text-sm font-bold"
          style={{ backgroundColor: bgHex, color: suggestion.hex }}
        >
          Aa
        </span>
        <span className="min-w-0">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {direction} · {suggestion.ratio.toFixed(2)} : 1
          </span>
          <span className="block font-mono text-base font-bold uppercase text-slate-900">{suggestion.hex}</span>
        </span>
      </div>
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        onClick={() => onApply(suggestion)}
        aria-label={`Apply ${direction.toLowerCase()} suggestion ${suggestion.hex} with ${suggestion.ratio.toFixed(2)} to 1 contrast`}
      >
        Apply
      </button>
    </div>
  );
}

export default function ColorContrastCheckerTool() {
  const [textColor, setTextColor] = useState<HexFieldState>({
    input: DEFAULT_TEXT_HEX,
    hex: DEFAULT_TEXT_HEX,
    error: null,
  });
  const [bgColor, setBgColor] = useState<HexFieldState>({
    input: DEFAULT_BG_HEX,
    hex: DEFAULT_BG_HEX,
    error: null,
  });

  const evaluation = useMemo(() => evaluateContrast(textColor.hex, bgColor.hex), [textColor.hex, bgColor.hex]);
  const suggestions = useMemo(() => {
    if (!evaluation || evaluation.checks.normalAA) return null;
    return suggestTextColor(bgColor.hex, textColor.hex, SUGGESTION_TARGET);
  }, [evaluation, bgColor.hex, textColor.hex]);
  const summary = useMemo(() => (evaluation ? summarizeContrast(evaluation) : ''), [evaluation]);
  const liveAnnouncement = useDebouncedValue(summary, 700);

  const valid = evaluation !== null && textColor.error === null && bgColor.error === null;
  useToolUsed('color-contrast-checker', valid);

  function handleTextInput(raw: string) {
    setTextColor((prev) => editHexField(prev, raw));
  }

  function handleTextBlur() {
    setTextColor((prev) => blurHexField(prev));
  }

  function handleTextPicker(value: string) {
    setTextColor((prev) => setHexField(prev, value));
  }

  function handleBgInput(raw: string) {
    setBgColor((prev) => editHexField(prev, raw));
  }

  function handleBgBlur() {
    setBgColor((prev) => blurHexField(prev));
  }

  function handleBgPicker(value: string) {
    setBgColor((prev) => setHexField(prev, value));
  }

  function handleHexKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.currentTarget.blur();
    }
  }

  function swapColours() {
    const nextText = bgColor.hex;
    const nextBg = textColor.hex;
    setTextColor({ input: nextText, hex: nextText, error: null });
    setBgColor({ input: nextBg, hex: nextBg, error: null });
  }

  function applySuggestion(suggestion: ContrastSuggestion) {
    setTextColor((prev) => setHexField(prev, suggestion.hex));
  }

  if (!evaluation) {
    return (
      <div className="tool-panel">
        <p className="text-sm text-slate-600">Enter a valid text colour and background colour to check their contrast.</p>
      </div>
    );
  }

  const previewStyle = { backgroundColor: evaluation.bgHex, color: evaluation.textHex };

  return (
    <div className="tool-panel">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start">
        {/* ------------------------------------------------------------ */}
        {/* Controls, result and statistics                              */}
        {/* ------------------------------------------------------------ */}
        <div className="min-w-0 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label htmlFor="cc-text" className="label">
                Text colour
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="cc-text"
                  type="text"
                  value={textColor.input}
                  onChange={(event) => handleTextInput(event.target.value)}
                  onBlur={handleTextBlur}
                  onKeyDown={handleHexKeyDown}
                  placeholder="#777777"
                  spellCheck={false}
                  autoComplete="off"
                  autoCapitalize="characters"
                  aria-invalid={textColor.error ? true : undefined}
                  aria-describedby={textColor.error ? 'cc-text-error' : 'cc-text-hint'}
                  className="input min-w-0 flex-1 font-mono uppercase"
                />
                <input
                  id="cc-text-picker"
                  type="color"
                  value={textColor.hex.toLowerCase()}
                  onChange={(event) => handleTextPicker(event.target.value)}
                  aria-label="Pick text colour"
                  title="Open the system colour picker for text"
                  className="h-[46px] w-12 shrink-0 cursor-pointer rounded-xl border border-slate-300 bg-white p-1 shadow-sm"
                />
              </div>
              <p id="cc-text-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
                3- or 6-digit hex, with or without #.
              </p>
              <div id={textColor.error ? 'cc-text-error' : undefined}>
                <ErrorNote>{textColor.error}</ErrorNote>
              </div>
            </div>

            <div className="min-w-0">
              <label htmlFor="cc-bg" className="label">
                Background colour
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="cc-bg"
                  type="text"
                  value={bgColor.input}
                  onChange={(event) => handleBgInput(event.target.value)}
                  onBlur={handleBgBlur}
                  onKeyDown={handleHexKeyDown}
                  placeholder="#FFFFFF"
                  spellCheck={false}
                  autoComplete="off"
                  autoCapitalize="characters"
                  aria-invalid={bgColor.error ? true : undefined}
                  aria-describedby={bgColor.error ? 'cc-bg-error' : 'cc-bg-hint'}
                  className="input min-w-0 flex-1 font-mono uppercase"
                />
                <input
                  id="cc-bg-picker"
                  type="color"
                  value={bgColor.hex.toLowerCase()}
                  onChange={(event) => handleBgPicker(event.target.value)}
                  aria-label="Pick background colour"
                  title="Open the system colour picker for the background"
                  className="h-[46px] w-12 shrink-0 cursor-pointer rounded-xl border border-slate-300 bg-white p-1 shadow-sm"
                />
              </div>
              <p id="cc-bg-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
                3- or 6-digit hex, with or without #.
              </p>
              <div id={bgColor.error ? 'cc-bg-error' : undefined}>
                <ErrorNote>{bgColor.error}</ErrorNote>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <button type="button" className="btn btn-secondary btn-sm" onClick={swapColours}>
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
                <path d="M7 4 3 8l4 4" />
                <path d="M3 8h14" />
                <path d="m17 20 4-4-4-4" />
                <path d="M21 16H7" />
              </svg>
              Swap colours
            </button>
            <span className="text-xs text-slate-500">Exchanges the last valid text and background colours.</span>
          </div>

          <section
            aria-label="Contrast result"
            className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Contrast ratio</div>
                <p className="mt-1 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
                  {formatRatio(evaluation.ratio)}
                </p>
                <p className="mt-1.5 break-words text-sm text-slate-500">
                  <span className="font-mono font-semibold text-slate-700">{evaluation.textHex}</span> text on{' '}
                  <span className="font-mono font-semibold text-slate-700">{evaluation.bgHex}</span> background
                </p>
              </div>
              <CopyButton text={summary} label="Copy summary" className="shrink-0" />
            </div>

            <ul className="mt-4 grid gap-2 sm:grid-cols-2" aria-label="WCAG 2.2 pass or fail results">
              {evaluation.criteria.map((criterion) => {
                const verdict = criterion.passes ? 'Pass' : 'Fail';
                return (
                  <li
                    key={criterion.id}
                    title={criterion.description}
                    className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2"
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-slate-800">{criterion.label}</span>
                      <span className="block text-xs text-slate-500">Needs {criterion.threshold}:1 or more</span>
                    </span>
                    <span
                      aria-label={`${criterion.label} at ${criterion.threshold} to 1: ${verdict}`}
                      className={
                        criterion.passes
                          ? 'badge shrink-0 border border-emerald-200 bg-emerald-50 font-semibold text-emerald-700'
                          : 'badge shrink-0 border border-red-200 bg-red-50 font-semibold text-red-700'
                      }
                    >
                      {criterion.passes ? (
                        <svg
                          viewBox="0 0 24 24"
                          className="h-3.5 w-3.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M20 6 9 17l-5-5" />
                        </svg>
                      ) : (
                        <svg
                          viewBox="0 0 24 24"
                          className="h-3.5 w-3.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M18 6 6 18" />
                          <path d="m6 6 12 12" />
                        </svg>
                      )}
                      {verdict}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard
              label="Contrast ratio"
              value={formatRatio(evaluation.ratio)}
              hint="Rounded to 2 decimals; badges use the unrounded ratio."
            />
            <StatCard
              label="Text luminance"
              value={evaluation.textLuminance.toFixed(4)}
              hint={`${evaluation.textHex} relative luminance (0–1).`}
            />
            <StatCard
              label="Background luminance"
              value={evaluation.bgLuminance.toFixed(4)}
              hint={`${evaluation.bgHex} relative luminance (0–1).`}
            />
          </div>
        </div>

        {/* ------------------------------------------------------------ */}
        {/* Live preview and accessible suggestions                     */}
        {/* ------------------------------------------------------------ */}
        <div className="min-w-0 space-y-4">
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className="label mb-0" id="cc-preview-label">
                Live preview
              </span>
              <span className="text-xs text-slate-500">Your exact colours, applied to sample text</span>
            </div>
            <div
              role="group"
              aria-labelledby="cc-preview-label"
              className="min-h-[200px] rounded-2xl border border-slate-200 p-4 shadow-inner transition-colors sm:p-5"
              style={previewStyle}
            >
              <p className="text-base leading-relaxed">Normal text — 16px</p>
              <p className="mt-1 text-sm font-bold leading-relaxed">Bold text — 14px bold</p>
              <p className="mt-2 text-2xl leading-tight">Large text — 24px</p>
              <p className="text-[19px] font-bold leading-tight">Large bold — 19px bold</p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <span
                  className="inline-flex items-center rounded-lg border px-3 py-1.5 text-sm font-semibold"
                  style={{ borderColor: evaluation.textHex, color: evaluation.textHex, backgroundColor: evaluation.bgHex }}
                >
                  Example button
                </span>
                <span
                  className="inline-flex items-center rounded-lg border-2 px-3 py-1.5 text-sm font-semibold"
                  style={{ borderColor: evaluation.textHex, color: evaluation.textHex, backgroundColor: evaluation.bgHex }}
                >
                  Outlined
                </span>
                <span className="text-sm underline underline-offset-2">Example link</span>
              </div>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              The preview uses your chosen pair faithfully, so low-contrast combinations look difficult to read here
              too. The controls and results around it stay in the standard interface palette.
            </p>
          </div>

          {suggestions ? (
            <section
              aria-label="Suggested accessible text colours"
              className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
            >
              <h3 className="text-sm font-semibold text-slate-900">Suggested accessible text colours</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Closest lighter and darker alternatives to {evaluation.textHex} that reach {SUGGESTION_TARGET}:1 against{' '}
                {evaluation.bgHex}. Colours are mixed in small steps toward white or black; apply one to update the text
                colour.
              </p>
              <div className="mt-3 grid gap-2.5">
                {suggestions.lighter ? (
                  <SuggestionRow
                    direction="Lighter"
                    suggestion={suggestions.lighter}
                    bgHex={evaluation.bgHex}
                    onApply={applySuggestion}
                  />
                ) : null}
                {suggestions.darker ? (
                  <SuggestionRow
                    direction="Darker"
                    suggestion={suggestions.darker}
                    bgHex={evaluation.bgHex}
                    onApply={applySuggestion}
                  />
                ) : null}
              </div>
              {!suggestions.lighter && !suggestions.darker ? (
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  No lighter or darker mix of {evaluation.textHex} reaches {SUGGESTION_TARGET}:1 against{' '}
                  {evaluation.bgHex}. Try a different background colour.
                </p>
              ) : null}
              {suggestions.lighter === null || suggestions.darker === null ? (
                <p className="mt-3 text-xs leading-relaxed text-slate-500">
                  {suggestions.lighter === null
                    ? 'No lighter shade can reach the target against this background.'
                    : null}
                  {suggestions.lighter === null && suggestions.darker === null ? ' ' : null}
                  {suggestions.darker === null ? 'No darker shade can reach the target against this background.' : null}
                </p>
              ) : null}
            </section>
          ) : (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm leading-relaxed text-emerald-800">
              <span className="font-semibold">AA normal text passed.</span> {evaluation.textHex} on {evaluation.bgHex}{' '}
              already reaches {CONTRAST_MINIMUMS.normalAA}:1, so no text-colour change is suggested.
            </div>
          )}
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {liveAnnouncement}
      </p>

      <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">
        Ratios use the WCAG 2.1/2.2 relative luminance formula with 8-bit sRGB channels and the 0.03928 linearisation
        threshold. Large text means 18pt (24px) or larger, or 14pt (about 18.66px) bold. All calculations run on this
        device, so the checker keeps working offline.
      </p>
    </div>
  );
}
