/**
 * Pure colour-contrast helpers for the Color Contrast Checker.
 *
 * Implements the WCAG 2.1/2.2 relative luminance and contrast-ratio formulas
 * with no DOM or React dependencies. Every channel is linearised from 8-bit
 * sRGB using the WCAG 2.x threshold of 0.03928 (sRGB uses 0.04045; for 8-bit
 * input the two thresholds agree because 10/255 = 0.0392 and 11/255 = 0.0431).
 */

export interface RGB {
  /** 0–255 */
  r: number;
  /** 0–255 */
  g: number;
  /** 0–255 */
  b: number;
}

/** Threshold from the WCAG 2.x relative-luminance definition. */
export const WCAG_LUMINANCE_THRESHOLD = 0.03928;

/** Minimum contrast ratios required by each WCAG success criterion. */
export const CONTRAST_MINIMUMS = {
  /** 1.4.3 Contrast (Minimum) — normal text. */
  normalAA: 4.5,
  /** 1.4.6 Contrast (Enhanced) — normal text. */
  normalAAA: 7,
  /** 1.4.3 Contrast (Minimum) — large text. */
  largeAA: 3,
  /** 1.4.6 Contrast (Enhanced) — large text. */
  largeAAA: 4.5,
  /** 1.4.11 Non-text Contrast — UI components and graphical objects. */
  uiAA: 3,
} as const;

export type ContrastCheckId = keyof typeof CONTRAST_MINIMUMS;

export interface CriterionDefinition {
  id: ContrastCheckId;
  /** Full display label, e.g. "Normal text — AA". */
  label: string;
  /** Compact label used in copied summaries, e.g. "AA normal". */
  shortLabel: string;
  threshold: number;
  description: string;
}

/** The five criteria shown in the UI, in display order. */
export const CONTRAST_CRITERIA: readonly CriterionDefinition[] = [
  {
    id: 'normalAA',
    label: 'Normal text — AA',
    shortLabel: 'AA normal',
    threshold: CONTRAST_MINIMUMS.normalAA,
    description: 'Body copy below 18pt (24px), or below 14pt (18.66px) when bold.',
  },
  {
    id: 'normalAAA',
    label: 'Normal text — AAA',
    shortLabel: 'AAA normal',
    threshold: CONTRAST_MINIMUMS.normalAAA,
    description: 'Enhanced readability for long-form body copy.',
  },
  {
    id: 'largeAA',
    label: 'Large text — AA',
    shortLabel: 'AA large',
    threshold: CONTRAST_MINIMUMS.largeAA,
    description: 'Headings and large copy at 18pt (24px)+, or 14pt (18.66px)+ bold.',
  },
  {
    id: 'largeAAA',
    label: 'Large text — AAA',
    shortLabel: 'AAA large',
    threshold: CONTRAST_MINIMUMS.largeAAA,
    description: 'Enhanced readability for large headings and display copy.',
  },
  {
    id: 'uiAA',
    label: 'UI components — AA',
    shortLabel: 'UI',
    threshold: CONTRAST_MINIMUMS.uiAA,
    description: 'Icons, form borders, focus rings and other graphical objects.',
  },
];

/** Summary order matches the copied text: AA normal, AA large, AAA normal, AAA large, UI. */
const SUMMARY_ORDER: readonly ContrastCheckId[] = ['normalAA', 'largeAA', 'normalAAA', 'largeAAA', 'uiAA'];

export const DEFAULT_TEXT_HEX = '#777777';
export const DEFAULT_BG_HEX = '#FFFFFF';

/** Suggested starting point for accessible body text. */
export const SUGGESTION_TARGET = CONTRAST_MINIMUMS.normalAA;

export interface ContrastChecks {
  normalAA: boolean;
  normalAAA: boolean;
  largeAA: boolean;
  largeAAA: boolean;
  uiAA: boolean;
}

export interface ContrastCriterionResult extends CriterionDefinition {
  passes: boolean;
}

export interface ContrastEvaluation {
  /** Normalised uppercase text colour. */
  textHex: string;
  /** Normalised uppercase background colour. */
  bgHex: string;
  /** Contrast ratio rounded to two decimals for display. */
  ratio: number;
  /** Unrounded contrast ratio used for every threshold comparison. */
  rawRatio: number;
  /** Relative luminance of the text colour, 0–1. */
  textLuminance: number;
  /** Relative luminance of the background colour, 0–1. */
  bgLuminance: number;
  /** Pass/fail flag per WCAG criterion, keyed by criterion id. */
  checks: ContrastChecks;
  /** Pass/fail results in UI display order. */
  criteria: ContrastCriterionResult[];
}

export type SuggestionDirection = 'preferred' | 'lighter' | 'darker';

export interface ContrastSuggestion {
  /** Normalised uppercase hex colour. */
  hex: string;
  /** Contrast ratio against the background, rounded to two decimals for display. */
  ratio: number;
  /** Unrounded contrast ratio used to check the target. */
  rawRatio: number;
  /** Relative luminance of the suggested colour. */
  luminance: number;
  direction: SuggestionDirection;
  /** Fraction of the linear RGB mix toward white or black, 1–255 for search results. */
  step: number;
}

export interface ContrastSuggestions {
  target: number;
  /** True when the preferred colour already meets the target (and is returned unchanged). */
  preferredPasses: boolean;
  /** The unchanged preferred colour when it meets the target, otherwise null. */
  preferred: ContrastSuggestion | null;
  /** Nearest colour mixed toward white that meets the target, or null if unreachable. */
  lighter: ContrastSuggestion | null;
  /** Nearest colour mixed toward black that meets the target, or null if unreachable. */
  darker: ContrastSuggestion | null;
}

const HEX_PATTERN = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * Accepts "#abc", "abc", "#AABBCC" or "aabbcc" (trimmed, case-insensitive)
 * and returns an uppercase "#RRGGBB" string. Anything else returns null.
 */
export function normalizeHex(input: string): string | null {
  const match = HEX_PATTERN.exec(input.trim());
  if (!match) return null;
  const digits = match[1].toLowerCase();
  const expanded =
    digits.length === 3
      ? digits
          .split('')
          .map((digit) => digit + digit)
          .join('')
      : digits;
  return `#${expanded.toUpperCase()}`;
}

/** Parse a 3- or 6-digit hex colour into 0–255 channels; returns null for invalid input. */
export function hexToRgb(hex: string): RGB | null {
  const normalized = normalizeHex(hex);
  if (!normalized) return null;
  return {
    r: parseInt(normalized.slice(1, 3), 16),
    g: parseInt(normalized.slice(3, 5), 16),
    b: parseInt(normalized.slice(5, 7), 16),
  };
}

function rgbToHex(rgb: RGB): string {
  const byte = (value: number) =>
    Math.min(255, Math.max(0, Math.round(value)))
      .toString(16)
      .padStart(2, '0');
  return `#${byte(rgb.r)}${byte(rgb.g)}${byte(rgb.b)}`.toUpperCase();
}

function linearizeChannel(value: number): number {
  const channel = value / 255;
  return channel <= WCAG_LUMINANCE_THRESHOLD
    ? channel / 12.92
    : Math.pow((channel + 0.055) / 1.055, 2.4);
}

function luminanceFromRgb(rgb: RGB): number {
  return (
    0.2126 * linearizeChannel(rgb.r) +
    0.7152 * linearizeChannel(rgb.g) +
    0.0722 * linearizeChannel(rgb.b)
  );
}

function ratioFromLuminance(lumA: number, lumB: number): number {
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

function roundRatio(ratio: number): number {
  return Math.round(ratio * 100) / 100;
}

/** WCAG relative luminance (0 = black, 1 = white); returns null for invalid hex input. */
export function relativeLuminance(hex: string): number | null {
  const rgb = hexToRgb(hex);
  return rgb ? luminanceFromRgb(rgb) : null;
}

/**
 * WCAG contrast ratio between two hex colours, from 1 to 21 (unrounded).
 * The result is symmetric: contrastRatio(a, b) === contrastRatio(b, a).
 */
export function contrastRatio(hexA: string, hexB: string): number | null {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  if (lumA === null || lumB === null) return null;
  return ratioFromLuminance(lumA, lumB);
}

/**
 * Evaluate text colour against background colour for all five WCAG criteria.
 * Pass/fail is decided from the unrounded ratio; `ratio` is rounded to two
 * decimals for display so threshold checks never flip because of rounding.
 */
export function evaluateContrast(textHex: string, bgHex: string): ContrastEvaluation | null {
  const text = normalizeHex(textHex);
  const bg = normalizeHex(bgHex);
  if (!text || !bg) return null;
  const textRgb = hexToRgb(text);
  const bgRgb = hexToRgb(bg);
  if (!textRgb || !bgRgb) return null;

  const textLuminance = luminanceFromRgb(textRgb);
  const bgLuminance = luminanceFromRgb(bgRgb);
  const rawRatio = ratioFromLuminance(textLuminance, bgLuminance);

  const checks: ContrastChecks = {
    normalAA: rawRatio >= CONTRAST_MINIMUMS.normalAA,
    normalAAA: rawRatio >= CONTRAST_MINIMUMS.normalAAA,
    largeAA: rawRatio >= CONTRAST_MINIMUMS.largeAA,
    largeAAA: rawRatio >= CONTRAST_MINIMUMS.largeAAA,
    uiAA: rawRatio >= CONTRAST_MINIMUMS.uiAA,
  };

  return {
    textHex: text,
    bgHex: bg,
    ratio: roundRatio(rawRatio),
    rawRatio,
    textLuminance,
    bgLuminance,
    checks,
    criteria: CONTRAST_CRITERIA.map((criterion) => ({
      ...criterion,
      passes: checks[criterion.id],
    })),
  };
}

function findNearestSuggestion(
  start: RGB,
  targetChannel: 0 | 255,
  bgLuminance: number,
  target: number,
  direction: 'lighter' | 'darker',
): ContrastSuggestion | null {
  // Search 255 equal steps of linear RGB mixing toward white (255) or black (0).
  // The first step that reaches the target is the closest passing colour along
  // that path, so the result is always nearer than the pure endpoint when the
  // preferred colour itself failed.
  for (let step = 1; step <= 255; step += 1) {
    const amount = step / 255;
    const candidate: RGB = {
      r: Math.round(start.r + (targetChannel - start.r) * amount),
      g: Math.round(start.g + (targetChannel - start.g) * amount),
      b: Math.round(start.b + (targetChannel - start.b) * amount),
    };
    const luminance = luminanceFromRgb(candidate);
    const rawRatio = ratioFromLuminance(luminance, bgLuminance);
    if (rawRatio >= target) {
      return {
        hex: rgbToHex(candidate),
        ratio: roundRatio(rawRatio),
        rawRatio,
        luminance,
        direction,
        step,
      };
    }
  }
  return null;
}

/**
 * Find accessible text colours against `bgHex`.
 *
 * If `preferredHex` already meets `target` it is returned unchanged in
 * `preferred`. Otherwise the function searches in 255 small steps for the
 * nearest lighter colour (mixed toward white) and nearest darker colour
 * (mixed toward black) that reach `target`, returning each with its ratio.
 * Either direction is null when even pure white/black cannot reach the target
 * (for example, pure white text on a white background).
 */
export function suggestTextColor(
  bgHex: string,
  preferredHex: string,
  target: number = SUGGESTION_TARGET,
): ContrastSuggestions | null {
  const bg = normalizeHex(bgHex);
  const preferred = normalizeHex(preferredHex);
  if (!bg || !preferred || !Number.isFinite(target)) return null;
  const bgRgb = hexToRgb(bg);
  const preferredRgb = hexToRgb(preferred);
  if (!bgRgb || !preferredRgb) return null;

  const bgLuminance = luminanceFromRgb(bgRgb);
  const preferredLuminance = luminanceFromRgb(preferredRgb);
  const preferredRaw = ratioFromLuminance(preferredLuminance, bgLuminance);

  if (preferredRaw >= target) {
    return {
      target,
      preferredPasses: true,
      preferred: {
        hex: preferred,
        ratio: roundRatio(preferredRaw),
        rawRatio: preferredRaw,
        luminance: preferredLuminance,
        direction: 'preferred',
        step: 0,
      },
      lighter: null,
      darker: null,
    };
  }

  return {
    target,
    preferredPasses: false,
    preferred: null,
    lighter: findNearestSuggestion(preferredRgb, 255, bgLuminance, target, 'lighter'),
    darker: findNearestSuggestion(preferredRgb, 0, bgLuminance, target, 'darker'),
  };
}

/** Format a ratio for the large result readout, e.g. "4.48 : 1". */
export function formatRatio(ratio: number): string {
  return `${ratio.toFixed(2)} : 1`;
}

const CRITERIA_BY_ID = new Map<ContrastCheckId, CriterionDefinition>(
  CONTRAST_CRITERIA.map((criterion) => [criterion.id, criterion]),
);

/** Plain-text summary suitable for clipboard copy. */
export function summarizeContrast(result: ContrastEvaluation): string {
  const parts = SUMMARY_ORDER.map((id) => {
    const label = CRITERIA_BY_ID.get(id)?.shortLabel ?? id;
    return `${label}: ${result.checks[id] ? 'pass' : 'fail'}`;
  });
  return `Text ${result.textHex} on ${result.bgHex} — contrast ${result.ratio.toFixed(2)}:1 — ${parts.join(', ')}`;
}
