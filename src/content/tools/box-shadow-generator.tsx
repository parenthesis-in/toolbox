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
  BOX_SHADOW_DEFAULT,
  BOX_SHADOW_LIMITS,
  BOX_SHADOW_PRESETS,
  buildBoxShadow,
  type BoxShadowInput,
  type BoxShadowPreset,
} from '@/tools/developer/box-shadow-generator';

export default function BoxShadowGeneratorTool() {
  const [shadow, setShadow] = useState<BoxShadowInput>({ ...BOX_SHADOW_DEFAULT });

  const result = useMemo(() => buildBoxShadow(shadow), [shadow]);
  const liveMessage = useDebouncedValue(result.css, 600);
  useToolUsed('box-shadow-generator', true);

  function update<K extends keyof BoxShadowInput>(key: K, value: BoxShadowInput[K]) {
    setShadow((prev) => ({ ...prev, [key]: value }));
  }

  function applyPreset(preset: BoxShadowPreset) {
    setShadow({
      x: preset.x,
      y: preset.y,
      blur: preset.blur,
      spread: preset.spread,
      color: preset.color,
      opacity: preset.opacity,
      inset: preset.inset,
    });
  }

  const activePreset = BOX_SHADOW_PRESETS.find(
    (preset) =>
      preset.x === shadow.x &&
      preset.y === shadow.y &&
      preset.blur === shadow.blur &&
      preset.spread === shadow.spread &&
      preset.color.toUpperCase() === shadow.color.toUpperCase() &&
      preset.opacity === shadow.opacity &&
      preset.inset === shadow.inset,
  );

  return (
    <div className="tool-panel">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* ------------------------------------------------------------ */}
        {/* Controls                                                     */}
        {/* ------------------------------------------------------------ */}
        <div className="min-w-0 space-y-5">
          <div>
            <span className="label" id="bs-presets-label">
              Presets
            </span>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby="bs-presets-label">
              {BOX_SHADOW_PRESETS.map((preset) => {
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

          <div className="grid gap-4 sm:grid-cols-2">
            <RangeField
              id="bs-x"
              label="Horizontal offset"
              value={shadow.x}
              min={BOX_SHADOW_LIMITS.x.min}
              max={BOX_SHADOW_LIMITS.x.max}
              onChange={(value) => update('x', value)}
              display={`${shadow.x} px`}
            />
            <RangeField
              id="bs-y"
              label="Vertical offset"
              value={shadow.y}
              min={BOX_SHADOW_LIMITS.y.min}
              max={BOX_SHADOW_LIMITS.y.max}
              onChange={(value) => update('y', value)}
              display={`${shadow.y} px`}
            />
            <RangeField
              id="bs-blur"
              label="Blur radius"
              value={shadow.blur}
              min={BOX_SHADOW_LIMITS.blur.min}
              max={BOX_SHADOW_LIMITS.blur.max}
              onChange={(value) => update('blur', value)}
              display={`${shadow.blur} px`}
            />
            <RangeField
              id="bs-spread"
              label="Spread radius"
              value={shadow.spread}
              min={BOX_SHADOW_LIMITS.spread.min}
              max={BOX_SHADOW_LIMITS.spread.max}
              onChange={(value) => update('spread', value)}
              display={`${shadow.spread} px`}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
            <div>
              <label htmlFor="bs-color" className="label">
                Shadow colour
              </label>
              <div className="flex items-center gap-2.5">
                <input
                  id="bs-color"
                  type="color"
                  value={shadow.color.toLowerCase()}
                  onChange={(event) => update('color', event.target.value.toUpperCase())}
                  className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
                />
                <span className="font-mono text-sm font-medium uppercase text-slate-700">{shadow.color}</span>
              </div>
            </div>
            <RangeField
              id="bs-opacity"
              label="Opacity"
              value={shadow.opacity}
              min={BOX_SHADOW_LIMITS.opacity.min}
              max={BOX_SHADOW_LIMITS.opacity.max}
              onChange={(value) => update('opacity', value)}
              display={`${shadow.opacity}%`}
            />
          </div>

          <CheckboxField
            label="Inset shadow"
            checked={shadow.inset}
            onChange={(checked) => update('inset', checked)}
            hint="Draws the shadow inside the tile for a pressed or recessed look."
          />
        </div>

        {/* ------------------------------------------------------------ */}
        {/* Preview and output                                           */}
        {/* ------------------------------------------------------------ */}
        <div className="min-w-0 space-y-5">
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className="label mb-0">Live preview</span>
              <span className="text-xs text-slate-500">Shadow applied to a white card</span>
            </div>
            <div className="flex min-h-[280px] items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 p-10 sm:p-12">
              <div
                aria-hidden="true"
                className="h-24 w-36 max-w-full shrink-0 rounded-2xl bg-white"
                style={{ boxShadow: result.value }}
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
        The declaration is assembled from your slider values on this device, so nothing is transmitted. The generator is
        plain arithmetic with no external library, so it also keeps working offline once the page has loaded.
      </p>
    </div>
  );
}
