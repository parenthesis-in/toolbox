'use client';

import { useEffect, useMemo, useState } from 'react';
import { CopyButton, ErrorNote, OutputBox, useToolUsed } from '@/components/tool-ui';
import { cn } from '@/lib/utils';
import {
  CRON_BUILDER_FIELDS,
  CRON_PRESETS,
  DEFAULT_CRON,
  describeCron,
  formatRunParts,
  getNextRuns,
  parseCron,
} from '@/tools/developer/cron-expression-generator';

const DEFAULT_FIELDS = DEFAULT_CRON.split(' ');

export default function CronExpressionGeneratorTool() {
  const [input, setInput] = useState(DEFAULT_CRON);
  const [builder, setBuilder] = useState<string[]>(DEFAULT_FIELDS);
  const [now, setNow] = useState<Date | null>(null);

  // "Now" is only sampled after mount so server HTML and the first client
  // render agree; the next-run list appears once the effect runs.
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const timer = window.setInterval(tick, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const result = useMemo(() => parseCron(input), [input]);
  const ok = result.ok;
  useToolUsed('cron-expression-generator', ok);

  const error = result.ok ? null : { message: result.error, field: result.field };
  const normalized = result.ok ? result.cron.normalized : '';
  const description = result.ok ? describeCron(result.cron) : '';

  const nextRuns = useMemo(() => {
    if (!result.ok || !now) return null;
    return getNextRuns(result.cron, now, 8);
  }, [result, now]);

  function handleRawChange(value: string) {
    setInput(value);
    const trimmed = value.trim();
    const tokens = trimmed === '' ? [] : trimmed.split(/\s+/);
    if (tokens.length <= 5) {
      setBuilder([...tokens, ...Array.from({ length: 5 - tokens.length }, () => '')]);
    }
  }

  function handleFieldChange(index: number, value: string) {
    const next = builder.map((field, i) => (i === index ? value : field));
    setBuilder(next);
    setInput(next.join(' '));
  }

  function applyPreset(expression: string) {
    setInput(expression);
    setBuilder(expression.split(' '));
  }

  const collapsedInput = input.trim().replace(/\s+/g, ' ');

  return (
    <div className="tool-panel">
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="cron-expr" className="label mb-0">
              Cron expression
            </label>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => applyPreset(DEFAULT_CRON)}>
              Reset example
            </button>
          </div>
          <input
            id="cron-expr"
            type="text"
            value={input}
            onChange={(event) => handleRawChange(event.target.value)}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="characters"
            placeholder="*/15 * * * *"
            aria-describedby="cron-hint cron-error"
            aria-invalid={!ok ? true : undefined}
            className="input w-full font-mono text-base sm:text-sm"
          />
          <p id="cron-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Five fields: minute (0–59), hour (0–23), day of month (1–31), month (1–12 or JAN–DEC), day of week (0–7 or
            SUN–SAT, where 0 and 7 are Sunday). Lists, ranges, steps and <code className="font-mono">?</code> in the day
            fields are supported.
          </p>

          {error ? (
            <div id="cron-error">
              <ErrorNote>
                <span className="font-semibold">Invalid cron expression: </span>
                {error.message}
              </ErrorNote>
            </div>
          ) : (
            <div id="cron-error" />
          )}

          <div className="mt-5">
            <span className="label" id="cron-presets-label">
              Presets
            </span>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby="cron-presets-label">
              {CRON_PRESETS.map((preset) => {
                const active = collapsedInput === preset.expression;
                return (
                  <button
                    key={preset.expression}
                    type="button"
                    aria-pressed={active}
                    onClick={() => applyPreset(preset.expression)}
                    className={cn(
                      'inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-medium transition',
                      active
                        ? 'border-brand-600 bg-brand-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800',
                    )}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <OutputBox
            label="Normalized expression"
            value={normalized}
            placeholder={error ? 'Fix the expression to see the normalized cron.' : 'Normalized cron expression'}
            copyLabel="Copy expression"
            minHeight="min-h-[76px]"
          />

          <div>
            <div className="mb-1.5 flex min-h-[30px] flex-wrap items-center justify-between gap-2">
              <span className="label mb-0">Plain-English description</span>
              {description ? <CopyButton text={description} label="Copy description" /> : null}
            </div>
            <div className="min-h-[76px] rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-800">
              {description || (
                <span className="italic text-slate-500">
                  {error ? 'Fix the expression to see its description.' : 'Description will appear here.'}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <span className="label mb-0">Builder</span>
          <span className="text-xs text-slate-500">Edit a field to rebuild the expression; the raw input stays in sync.</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {CRON_BUILDER_FIELDS.map((field, index) => {
            const fieldInvalid = error?.field === field.name;
            return (
              <div key={field.name} className="min-w-0">
                <label htmlFor={`cron-${field.name}`} className="mb-1 block text-xs font-medium text-slate-700">
                  {field.label}
                  <span className="ml-1.5 font-normal text-slate-400">{field.hint}</span>
                </label>
                <input
                  id={`cron-${field.name}`}
                  type="text"
                  value={builder[index] ?? ''}
                  onChange={(event) => handleFieldChange(index, event.target.value)}
                  spellCheck={false}
                  autoComplete="off"
                  autoCapitalize="characters"
                  placeholder={field.placeholder}
                  aria-invalid={fieldInvalid || undefined}
                  className={cn(
                    'input w-full px-2.5 py-2 font-mono text-sm',
                    fieldInvalid && 'border-red-300 focus:border-red-500 focus:ring-red-500/25',
                  )}
                />
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          Day-of-month and day-of-week follow Vixie cron rules: when both are restricted (neither is{' '}
          <code className="font-mono">*</code>), a date matches if either field matches; when one is{' '}
          <code className="font-mono">*</code>, the other decides.
        </p>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <span className="label mb-0">Next 8 run times</span>
          <span className="text-xs text-slate-500">Shown in your local time zone</span>
        </div>

        {!ok ? (
          <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-600">
            Fix the expression above to see the next run times.
          </p>
        ) : !now || !nextRuns ? (
          <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-600">
            Calculating the next run times in your local time zone…
          </p>
        ) : nextRuns.impossible || nextRuns.runs.length === 0 ? (
          <div
            role="status"
            className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm leading-relaxed text-amber-900"
          >
            <p className="font-semibold">Never runs</p>
            <p className="mt-0.5 break-words">{nextRuns.reason ?? 'No upcoming run times were found.'}</p>
          </div>
        ) : (
          <ol className="space-y-2">
            {nextRuns.runs.map((run, index) => {
              const parts = formatRunParts(run.date);
              return (
                <li
                  key={run.date.getTime()}
                  className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm"
                >
                  <span
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-semibold text-slate-500 ring-1 ring-slate-200"
                    aria-hidden="true"
                  >
                    {index + 1}
                  </span>
                  <span className="font-semibold text-slate-900">{parts.weekday}</span>
                  <span className="text-slate-600">{parts.date}</span>
                  <span className="font-mono font-semibold text-brand-700">{parts.time}</span>
                  <span className="ml-auto whitespace-nowrap rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
                    {run.relative}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
