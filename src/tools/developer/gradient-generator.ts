/** Pure helpers for the CSS Gradient Generator. No DOM, no React. */
import { hexToRgb, normalizeHex, rgbToHex } from '@/lib/color';
import { clamp } from '@/lib/utils';

export type GradientType = 'linear' | 'radial';
export type RadialShape = 'circle' | 'ellipse';

export interface GradientStop {
  /** Stop colour as a hex string (#RGB or #RRGGBB). */
  color: string;
  /** Position along the gradient line, 0…100 %. */
  position: number;
}

export interface GradientInput {
  type: GradientType;
  /** Direction in degrees, 0…360, used by linear gradients only. */
  angle: number;
  stops: GradientStop[];
  /** Shape of a radial gradient; defaults to "circle". Ignored by linear gradients. */
  shape?: RadialShape;
}

export interface GradientResult {
  /** Gradient function usable as a CSS image, e.g. `linear-gradient(135deg, #FF7E5F 0%, #FEB47B 100%)`. */
  value: string;
  /** Full `background` declaration, ending with a semicolon. */
  css: string;
  /** Full `background-image` declaration, ending with a semicolon. */
  backgroundImage: string;
  /** Clamped, normalised stops in the same order they were supplied. */
  stops: GradientStop[];
  /** Gradient type actually used (unknown values fall back to "linear"). */
  type: GradientType;
  /** Angle actually used, wrapped to 0–359; 0 for radial gradients. */
  angle: number;
}

export interface GradientPreset {
  id: 'sunset' | 'ocean' | 'aurora' | 'gray' | 'spotlight';
  label: string;
  type: GradientType;
  angle: number;
  shape?: RadialShape;
  stops: GradientStop[];
}

export const GRADIENT_MIN_STOPS = 2;
export const GRADIENT_MAX_STOPS = 4;

export const GRADIENT_PRESETS: GradientPreset[] = [
  {
    id: 'sunset',
    label: 'Sunset',
    type: 'linear',
    angle: 135,
    stops: [
      { color: '#FF7E5F', position: 0 },
      { color: '#FEB47B', position: 100 },
    ],
  },
  {
    id: 'ocean',
    label: 'Ocean',
    type: 'linear',
    angle: 135,
    stops: [
      { color: '#2193B0', position: 0 },
      { color: '#6DD5ED', position: 100 },
    ],
  },
  {
    id: 'aurora',
    label: 'Aurora',
    type: 'linear',
    angle: 120,
    stops: [
      { color: '#00F5A0', position: 0 },
      { color: '#00D9F5', position: 50 },
      { color: '#7B2FF7', position: 100 },
    ],
  },
  {
    id: 'gray',
    label: 'Subtle gray',
    type: 'linear',
    angle: 180,
    stops: [
      { color: '#F8FAFC', position: 0 },
      { color: '#E2E8F0', position: 100 },
    ],
  },
  {
    id: 'spotlight',
    label: 'Spotlight',
    type: 'radial',
    angle: 0,
    shape: 'circle',
    stops: [
      { color: '#FFFFFF', position: 0 },
      { color: '#C7D2FE', position: 55 },
      { color: '#6366F1', position: 100 },
    ],
  },
];

export const DEFAULT_GRADIENT: GradientPreset = GRADIENT_PRESETS[0];

/**
 * Wrap any angle into 0–359 degrees, rounded to a whole degree.
 * 370 → 10, −20 → 340, 360 → 0, non-finite → 0.
 */
export function normaliseAngle(angle: number): number {
  if (!Number.isFinite(angle)) return 0;
  return ((Math.round(angle) % 360) + 360) % 360;
}

/**
 * Clamp stop positions to 0–100 %, round them to whole percentages and
 * normalise colours to uppercase #RRGGBB. Order is preserved; invalid colours
 * fall back to black.
 */
export function normaliseStops(stops: GradientStop[]): GradientStop[] {
  return stops.map((stop) => ({
    color: normalizeHex(stop.color) ?? '#000000',
    position: Number.isFinite(stop.position) ? Math.round(clamp(stop.position, 0, 100)) : 0,
  }));
}

/** Blend two hex colours; `t` of 0 returns `a`, 1 returns `b`. Invalid colours are treated as black. */
export function mixHex(a: string, b: string, t: number): string {
  const first = hexToRgb(a) ?? { r: 0, g: 0, b: 0 };
  const second = hexToRgb(b) ?? { r: 0, g: 0, b: 0 };
  const ratio = Number.isFinite(t) ? clamp(t, 0, 1) : 0;
  return rgbToHex({
    r: first.r + (second.r - first.r) * ratio,
    g: first.g + (second.g - first.g) * ratio,
    b: first.b + (second.b - first.b) * ratio,
  });
}

/**
 * Build the CSS gradient from a type, angle and 2+ colour stops.
 *
 * Linear gradients become `linear-gradient(<angle>deg, …)`; radial gradients
 * become `radial-gradient(<circle|ellipse> at center, …)`. Stops keep the
 * caller's order, with colours normalised and positions clamped to 0–100 %.
 * Throws a RangeError when fewer than two stops are supplied.
 */
export function buildGradient(input: GradientInput): GradientResult {
  const type: GradientType = input.type === 'radial' ? 'radial' : 'linear';
  const stops = normaliseStops(input.stops ?? []);
  if (stops.length < GRADIENT_MIN_STOPS) {
    throw new RangeError('A CSS gradient needs at least two colour stops.');
  }

  const stopList = stops.map((stop) => `${stop.color} ${stop.position}%`).join(', ');
  let value: string;
  let angle: number;

  if (type === 'radial') {
    const shape: RadialShape = input.shape === 'ellipse' ? 'ellipse' : 'circle';
    angle = 0;
    value = `radial-gradient(${shape} at center, ${stopList})`;
  } else {
    angle = normaliseAngle(input.angle);
    value = `linear-gradient(${angle}deg, ${stopList})`;
  }

  return {
    value,
    css: `background: ${value};`,
    backgroundImage: `background-image: ${value};`,
    stops,
    type,
    angle,
  };
}
