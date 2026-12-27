'use client';

import { useMemo, useState } from 'react';
import {
  OutputBox,
  RangeField,
  SegmentedControl,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import {
  DEFAULT_GRADIENT,
  GRADIENT_MAX_STOPS,
  GRADIENT_MIN_STOPS,
  GRADIENT_PRESETS,
  buildGradient,
  mixHex,
  normaliseAngle,
  normaliseStops,
  type GradientPreset,
  type GradientStop,
  type GradientType,
  type RadialShape,
} from '@/tools/developer/gradient-generator';

const TYPE_OPTIONS: Array<{ value: GradientType; label: string }> = [
  { value: 'linear', label: 'Linear' },
  { value: 'radial', label: 'Radial' },
];

const SHAPE_OPTIONS: Array<{ value: RadialShape; label: string }> = [
  { value: 'circle', label: 'Circle' },
  { value: 'ellipse', label: 'Ellipse' },
];

interface GradientState {
  type: GradientType;
  angle: number;
  shape: RadialShape;
  stops: GradientStop[];
}

function stateFromPreset(preset: GradientPreset): GradientState {
  return {
    type: preset.type,
    angle: preset.angle,
    shape: preset.shape ?? 'circle',
    stops: preset.stops.map((stop) => ({ ...stop })),
  };
}

export default function GradientGeneratorTool() {
  const [state, setState] = useState<GradientState>(() => stateFromPreset(DEFAULT_GRADIENT));
  const { type, angle, shape, stops } = state;

  const result = useMemo(() => buildGradient({ type, angle, shape, stops }), [type, angle, shape, stops]);
  const liveMessage = useDebouncedValue(result.css, 600);
  useToolUsed('gradient-generator', true);

  function applyPreset(preset: GradientPreset) {
    setState(stateFromPreset(preset));
  }

  function updateStop(index: number, patch: Partial<GradientStop>) {
    setState((prev) => ({
      ...prev,
      stops: prev.stops.map((stop, i) => (i === index ? { ...stop, ...patch } : stop)),
    }));
  }

  function addStop() {
    setState((prev) => {
      if (prev.stops.length >= GRADIENT_MAX_STOPS) return prev;
      const last = prev.stops[prev.stops.length - 1];
      const beforeLast = prev.stops[prev.stops.length - 2] ?? last;
      if (!last || !beforeLast) return prev;
      const inserted: GradientStop = {
        color: mixHex(beforeLast.color, last.color, 0.5),
        position: Math.round((beforeLast.position + last.position) / 2),
      };
      return { ...prev, stops: [...prev.stops.slice(0, -1), inserted, last] };
    });
  }

  function removeStop(index: number) {
    setState((prev) =>
      prev.stops.length <= GRADIENT_MIN_STOPS
        ? prev
        : { ...prev, stops: prev.stops.filter((_, i) => i !== index) },
    );
  }

  function matchesPreset(preset: GradientPreset): boolean {
    if (preset.type !== type) return false;
    if (preset.type === 'linear' && normaliseAngle(preset.angle) !== normaliseAngle(angle)) return false;
    if (preset.type === 'radial' && (preset.shape ?? 'circle') !== shape) return false;
    const expected = normaliseStops(preset.stops);
    if (expected.length !== result.stops.length) return false;
    return expected.every(
      (stop, index) =>
        stop.color === result.stops[index].color && stop.position === result.stops[index].position,
    );
  }

  const activePresetId = GRADIENT_PRESETS.find((preset) => matchesPreset(preset))?.id ?? null;
  const canAddStop = stops.length < GRADIENT_MAX_STOPS;
  const canRemoveStop = stops.length > GRADIENT_MIN_STOPS;

  return (
    <div className="tool-panel">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* ------------------------------------------------------------ */}
        {/* Controls                                                     */}
        {/* ------------------------------------------------------------ */}
        <div className="min-w-0 space-y-5">
          <div>
            <span className="label" id="gr-presets-label">
              Presets
            </span>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby="gr-presets-label">
              {GRADIENT_PRESETS.map((preset) => {
                const active = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => applyPreset(preset)}
                    className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
            <div>
              <span className="label" id="gr-type-label">
                Gradient type
              </span>
              <SegmentedControl
                ariaLabel="Gradient type"
                options={TYPE_OPTIONS}
                value={type}
                onChange={(next) => setState((prev) => ({ ...prev, type: next }))}
              />
            </div>
            {type === 'linear' ? (
              <RangeField
                id="gr-angle"
                label="Angle"
                value={angle}
                min={0}
                max={360}
                onChange={(next) => setState((prev) => ({ ...prev, angle: next }))}
                display={`${normaliseAngle(angle)}°`}
              />
            ) : (
              <div>
                <span className="label" id="gr-shape-label">
                  Radial shape
                </span>
                <SegmentedControl
                  ariaLabel="Radial shape"
                  options={SHAPE_OPTIONS}
                  value={shape}
                  onChange={(next) => setState((prev) => ({ ...prev, shape: next }))}
                />
              </div>
            )}
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="label mb-0">Colour stops</span>
              <span className="text-xs text-slate-500">
                {stops.length} of {GRADIENT_MAX_STOPS} stops · {GRADIENT_MIN_STOPS} minimum
              </span>
            </div>

            <ul className="space-y-3">
              {stops.map((stop, index) => (
                <li key={index} className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Stop {index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeStop(index)}
                      disabled={!canRemoveStop}
                      aria-label={`Remove colour stop ${index + 1}`}
                      className="btn btn-ghost btn-sm text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="mt-2 grid gap-3 sm:grid-cols-[auto_1fr] sm:items-end">
                    <div>
                      <label htmlFor={`gr-stop-${index}`} className="label">
                        Colour
                      </label>
                      <div className="flex items-center gap-2.5">
                        <input
                          id={`gr-stop-${index}`}
                          type="color"
                          value={stop.color.toLowerCase()}
                          onChange={(event) => updateStop(index, { color: event.target.value.toUpperCase() })}
                          className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
                        />
                        <span className="font-mono text-sm font-medium uppercase text-slate-700">{stop.color}</span>
                      </div>
                    </div>
                    <RangeField
                      id={`gr-stop-pos-${index}`}
                      label="Position"
                      value={stop.position}
                      min={0}
                      max={100}
                      onChange={(next) => updateStop(index, { position: next })}
                      display={`${stop.position}%`}
                    />
                  </div>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={addStop}
              disabled={!canAddStop}
              className="btn btn-secondary btn-sm mt-3"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-3.5 w-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
              Add colour stop
            </button>
            {!canAddStop ? (
              <p className="mt-1.5 text-xs text-slate-500">
                This generator supports up to {GRADIENT_MAX_STOPS} stops. Remove one to add a different colour.
              </p>
            ) : null}
          </div>
        </div>

        {/* ------------------------------------------------------------ */}
        {/* Preview and output                                           */}
        {/* ------------------------------------------------------------ */}
        <div className="min-w-0 space-y-5">
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className="label mb-0">Live preview</span>
              <span className="text-xs text-slate-500">
                {type === 'linear' ? `${normaliseAngle(angle)}° linear gradient` : `${shape} radial gradient`}
              </span>
            </div>
            <div className="flex min-h-[280px] items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 p-3 sm:p-4">
              <div
                role="img"
                aria-label={`Gradient preview: ${result.value}`}
                className="h-[240px] w-full rounded-xl"
                style={{ backgroundImage: result.value }}
              />
            </div>
          </div>

          <OutputBox
            label="CSS · background"
            value={result.css}
            copyLabel="Copy CSS"
            minHeight="min-h-[84px]"
          />
          <OutputBox
            label="CSS · background-image"
            value={result.backgroundImage}
            copyLabel="Copy background-image"
            minHeight="min-h-[84px]"
          />
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {liveMessage}
      </p>

      <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">
        Each gradient is composed from your stops as plain CSS inside this tab, with no library and no network request.
        Once the page is available offline, the generator keeps producing declarations for as long as you need them.
      </p>
    </div>
  );
}
