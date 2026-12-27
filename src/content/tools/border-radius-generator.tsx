'use client';

import { useMemo, useState } from 'react';
import {
  CheckboxField,
  OutputBox,
  RangeField,
  useDebouncedValue,
  useToolUsed,
} from '@/components/tool-ui';
import {
  BORDER_RADIUS_DEFAULT,
  BORDER_RADIUS_MAX,
  BORDER_RADIUS_MIN,
  BORDER_RADIUS_PRESETS,
  buildBorderRadius,
  type BorderRadiusInput,
  type BorderRadiusPreset,
} from '@/tools/developer/border-radius-generator';

const CORNERS: Array<{ key: keyof BorderRadiusInput; label: string }> = [
  { key: 'tl', label: 'Top-left' },
  { key: 'tr', label: 'Top-right' },
  { key: 'br', label: 'Bottom-right' },
  { key: 'bl', label: 'Bottom-left' },
];

export default function BorderRadiusGeneratorTool() {
  const [corners, setCorners] = useState<BorderRadiusInput>({ ...BORDER_RADIUS_DEFAULT });
  const [linked, setLinked] = useState(true);

  const result = useMemo(() => buildBorderRadius(corners), [corners]);
  const liveMessage = useDebouncedValue(result.css, 600);
  useToolUsed('border-radius-generator', true);

  function updateCorner(key: keyof BorderRadiusInput, value: number) {
    setCorners((prev) => {
      if (linked) return { tl: value, tr: value, br: value, bl: value };
      return { ...prev, [key]: value };
    });
  }

  function toggleLinked(next: boolean) {
    setLinked(next);
    if (next) {
      setCorners({ tl: corners.tl, tr: corners.tl, br: corners.tl, bl: corners.tl });
    }
  }

  function applyPreset(preset: BorderRadiusPreset) {
    const next: BorderRadiusInput = { tl: preset.tl, tr: preset.tr, br: preset.br, bl: preset.bl };
    setCorners(next);
    const uniform = next.tl === next.tr && next.tr === next.br && next.br === next.bl;
    if (!uniform) setLinked(false);
  }

  const activePreset = BORDER_RADIUS_PRESETS.find(
    (preset) =>
      preset.tl === corners.tl &&
      preset.tr === corners.tr &&
      preset.br === corners.br &&
      preset.bl === corners.bl,
  );

  return (
    <div className="tool-panel">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* ------------------------------------------------------------ */}
        {/* Controls                                                     */}
        {/* ------------------------------------------------------------ */}
        <div className="min-w-0 space-y-5">
          <div>
            <span className="label" id="br-presets-label">
              Presets
            </span>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby="br-presets-label">
              {BORDER_RADIUS_PRESETS.map((preset) => {
                const active = activePreset?.id === preset.id;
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

          <CheckboxField
            label="Link all corners"
            checked={linked}
            onChange={toggleLinked}
            hint={
              linked
                ? 'One slider value is copied to all four corners. Uncheck to round each corner separately.'
                : 'Each corner has its own value. Tick the box to copy the top-left value to every corner.'
            }
          />

          <div className="grid gap-4 sm:grid-cols-2">
            {CORNERS.map(({ key, label }) => (
              <RangeField
                key={key}
                id={`br-${key}`}
                label={label}
                value={corners[key]}
                min={BORDER_RADIUS_MIN}
                max={BORDER_RADIUS_MAX}
                onChange={(value) => updateCorner(key, value)}
                display={`${corners[key]} px`}
              />
            ))}
          </div>
        </div>

        {/* ------------------------------------------------------------ */}
        {/* Preview and output                                           */}
        {/* ------------------------------------------------------------ */}
        <div className="min-w-0 space-y-5">
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className="label mb-0">Live preview</span>
              <span className="text-xs text-slate-500">Rounded box driven by your corners</span>
            </div>
            <div className="flex min-h-[280px] items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 p-8 sm:p-10">
              <div
                aria-hidden="true"
                className="h-[112px] w-full max-w-[208px] bg-gradient-to-br from-brand-500 to-brand-700 shadow-sm"
                style={{ borderRadius: result.shorthand }}
              />
            </div>
          </div>

          <OutputBox label="CSS" value={result.css} copyLabel="Copy CSS" minHeight="min-h-[76px]" />
          <OutputBox
            label="Tailwind CSS"
            value={result.tailwind}
            copyLabel="Copy Tailwind"
            minHeight="min-h-[76px]"
          />
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {liveMessage}
      </p>

      <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">
        Corner values are clamped between {BORDER_RADIUS_MIN} and {BORDER_RADIUS_MAX} px and written into the shortest
        matching CSS shorthand right here in the tab. Nothing leaves your device, and the tool keeps working when you are
        offline.
      </p>
    </div>
  );
}
