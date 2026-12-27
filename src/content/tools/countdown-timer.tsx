'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckboxField, ErrorNote, Field, OutputBox, useToolUsed } from '@/components/tool-ui';
import { cn } from '@/lib/utils';
import {
  formatCountdown,
  getRemaining,
  nextNewYear,
  parseTarget,
  progressFraction,
  splitLocalDateTime,
  tomorrowAtNine,
  type CountdownRemaining,
} from '@/tools/date-time/countdown-timer';

type Preset = 'ten-minutes' | 'one-hour' | 'tomorrow-nine' | 'next-new-year';

const PRESETS: Array<{ id: Preset; label: string }> = [
  { id: 'ten-minutes', label: '+ 10 minutes' },
  { id: 'one-hour', label: '+ 1 hour' },
  { id: 'tomorrow-nine', label: 'Tomorrow 9:00' },
  { id: 'next-new-year', label: 'Next New Year' },
];

const TARGET_FORMAT = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function twoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

function describeRemaining(remaining: CountdownRemaining): string {
  const parts: string[] = [];
  if (remaining.days > 0) parts.push(`${remaining.days} ${remaining.days === 1 ? 'day' : 'days'}`);
  if (remaining.hours > 0) parts.push(`${remaining.hours} ${remaining.hours === 1 ? 'hour' : 'hours'}`);
  if (remaining.minutes > 0) parts.push(`${remaining.minutes} ${remaining.minutes === 1 ? 'minute' : 'minutes'}`);
  parts.push(`${remaining.seconds} ${remaining.seconds === 1 ? 'second' : 'seconds'}`);
  return parts.join(', ');
}

/** Short two-pulse tone. Every call is guarded so audio problems never stop the timer. */
function playTone(ctx: AudioContext): void {
  const start = ctx.currentTime + 0.02;
  [
    { offset: 0, frequency: 880 },
    { offset: 0.3, frequency: 1174.66 },
  ].forEach(({ offset, frequency }) => {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, start + offset);
    gain.gain.setValueAtTime(0.0001, start + offset);
    gain.gain.exponentialRampToValueAtTime(0.2, start + offset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.28);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(start + offset);
    oscillator.stop(start + offset + 0.32);
  });
}

export default function CountdownTimerTool() {
  const [dateStr, setDateStr] = useState('');
  const [timeStr, setTimeStr] = useState('');
  const [label, setLabel] = useState('');
  const [beep, setBeep] = useState(true);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [startMs, setStartMs] = useState<number | null>(null);

  const audioRef = useRef<AudioContext | null>(null);
  const beepRef = useRef(beep);
  const prevDoneRef = useRef<boolean | null>(null);

  const targetMs = useMemo(
    () => (dateStr !== '' && timeStr !== '' ? parseTarget(dateStr, timeStr) : null),
    [dateStr, timeStr],
  );
  const targetInvalid = dateStr !== '' && timeStr !== '' && targetMs === null;

  const remaining = useMemo(
    () => (targetMs !== null && nowMs !== null ? getRemaining(targetMs, nowMs) : null),
    [targetMs, nowMs],
  );
  const done = remaining?.done === true;
  const progress =
    targetMs !== null && nowMs !== null && startMs !== null ? progressFraction(startMs, targetMs, nowMs) : 0;
  const progressPercent = Math.round(progress * 100);

  const targetLabel = useMemo(() => (targetMs === null ? '' : TARGET_FORMAT.format(new Date(targetMs))), [targetMs]);

  useToolUsed('countdown-timer', targetMs !== null);

  function getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!audioRef.current) {
        const Ctor: typeof AudioContext | undefined =
          window.AudioContext ??
          (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return null;
        audioRef.current = new Ctor();
      }
      if (audioRef.current.state === 'suspended') {
        void audioRef.current.resume().catch(() => {});
      }
      return audioRef.current;
    } catch {
      return null;
    }
  }

  function beepNow() {
    try {
      const ctx = getAudioContext();
      if (ctx) playTone(ctx);
    } catch {
      /* audio is optional — ignore blocked or unsupported AudioContext */
    }
  }

  // Keep the ref the interval reads in sync with the checkbox.
  useEffect(() => {
    beepRef.current = beep;
  }, [beep]);

  // Progress is measured from the moment the current target was chosen.
  useEffect(() => {
    if (targetMs === null) {
      setStartMs(null);
      return;
    }
    setStartMs(Date.now());
  }, [targetMs]);

  // Tick while a target is set; stop once it is reached and restart on a new target.
  useEffect(() => {
    prevDoneRef.current = null;
    if (targetMs === null) {
      setNowMs(null);
      return;
    }

    const tick = () => {
      const now = Date.now();
      setNowMs(now);
      const current = getRemaining(targetMs, now);
      if (current.done) {
        if (prevDoneRef.current === false && beepRef.current) beepNow();
        prevDoneRef.current = true;
        window.clearInterval(timer);
      } else {
        prevDoneRef.current = false;
      }
    };

    const timer = window.setInterval(tick, 250);
    tick();
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetMs]);

  // Release the AudioContext when the tool unmounts.
  useEffect(
    () => () => {
      try {
        void audioRef.current?.close();
      } catch {
        /* already closed */
      }
      audioRef.current = null;
    },
    [],
  );

  /** Create or resume the AudioContext during a click or keystroke so the tone can play later. */
  function unlockAudio() {
    if (beepRef.current) void getAudioContext();
  }

  function applyPreset(preset: Preset) {
    unlockAudio();
    const now = Date.now();
    let target: number;
    if (preset === 'ten-minutes') target = now + 10 * 60_000;
    else if (preset === 'one-hour') target = now + 60 * 60_000;
    else if (preset === 'tomorrow-nine') target = tomorrowAtNine(now);
    else target = nextNewYear(now);

    const parts = splitLocalDateTime(target);
    if (!parts.date || !parts.time) return;
    setDateStr(parts.date);
    setTimeStr(parts.time);
  }

  function clearTarget() {
    setDateStr('');
    setTimeStr('');
    setLabel('');
  }

  const partialNote =
    targetMs === null && !targetInvalid && (dateStr !== '' || timeStr !== '')
      ? dateStr === ''
        ? 'Choose a date to finish setting the target.'
        : 'Choose a time to finish setting the target.'
      : null;

  const trimmedLabel = label.trim();
  const clockTitle = trimmedLabel !== '' ? trimmedLabel : 'Time remaining';

  const summary =
    targetMs !== null && targetLabel !== '' && remaining
      ? done
        ? `Time's up! ${trimmedLabel !== '' ? `"${trimmedLabel}" ` : ''}Countdown finished at ${targetLabel}.`
        : `Countdown${trimmedLabel !== '' ? ` "${trimmedLabel}"` : ''}: ${formatCountdown(remaining)} remaining — ${
            describeRemaining(remaining)
          } until ${targetLabel}.`
      : '';

  // Only text that changes on meaningful transitions (target chosen / finished) goes here,
  // never the once-per-second clock.
  const statusText =
    targetMs === null
      ? ''
      : done
        ? "Time's up! The countdown has finished."
        : `Countdown running until ${targetLabel}.`;

  const hasInput = dateStr !== '' || timeStr !== '' || label !== '';
  const tiles: Array<{ label: string; value: string }> = [
    { label: 'Days', value: remaining ? twoDigits(remaining.days) : '—' },
    { label: 'Hours', value: remaining ? twoDigits(remaining.hours) : '—' },
    { label: 'Minutes', value: remaining ? twoDigits(remaining.minutes) : '—' },
    { label: 'Seconds', value: remaining ? twoDigits(remaining.seconds) : '—' },
  ];

  return (
    <div className="tool-panel">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Target date" htmlFor="cd-date" hint="The day the countdown should reach zero.">
          <input
            id="cd-date"
            type="date"
            className="input tabular-nums"
            value={dateStr}
            onChange={(event) => {
              unlockAudio();
              setDateStr(event.target.value);
            }}
            aria-invalid={targetInvalid ? true : undefined}
          />
        </Field>
        <Field label="Target time" htmlFor="cd-time" hint="Uses your device’s local time zone, in 24-hour format.">
          <input
            id="cd-time"
            type="time"
            className="input tabular-nums"
            value={timeStr}
            onChange={(event) => {
              unlockAudio();
              setTimeStr(event.target.value);
            }}
            aria-invalid={targetInvalid ? true : undefined}
          />
        </Field>
      </div>

      <div className="mt-4">
        <span id="cd-presets-label" className="label">
          Quick presets
        </span>
        <div className="flex flex-wrap gap-1.5" role="group" aria-labelledby="cd-presets-label">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => applyPreset(preset.id)}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
          Presets fill in the date and time fields from the clock on your device at the moment you click. You can
          still edit either field afterwards.
        </p>
      </div>

      <div className="mt-4">
        <Field
          label="Countdown label"
          htmlFor="cd-label"
          optional
          hint="Shown above the clock and included in the copyable summary."
        >
          <input
            id="cd-label"
            type="text"
            className="input"
            maxLength={60}
            placeholder="For example: Cake in the oven"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
          />
        </Field>
      </div>

      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
        <CheckboxField
          label="Beep when done"
          checked={beep}
          onChange={(checked) => {
            setBeep(checked);
            if (checked) {
              // Touching the checkbox counts as a user gesture, which unlocks audio for later.
              void getAudioContext();
            }
          }}
          hint="Plays two short synthesised tones at zero using the Web Audio API. Nothing is downloaded and no notification permission is requested."
        />
      </div>

      {targetInvalid ? (
        <ErrorNote className="mt-3">That date or time is not valid. Check both fields and try again.</ErrorNote>
      ) : partialNote ? (
        <p className="mt-3 rounded-xl border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-500">
          {partialNote}
        </p>
      ) : null}

      <p className="sr-only" role="status" aria-live="polite">
        {statusText}
      </p>

      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900" title={clockTitle}>
              {clockTitle}
            </p>
            <p className="text-xs text-slate-500">
              {targetMs !== null && targetLabel !== '' ? `Target: ${targetLabel}` : 'Choose a date and time to begin.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {done ? (
              <span className="badge bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">Time&apos;s up!</span>
            ) : targetMs !== null ? (
              <span className="badge bg-brand-50 text-brand-700 ring-1 ring-brand-200">Counting down</span>
            ) : (
              <span className="badge bg-slate-100 text-slate-600 ring-1 ring-slate-200">Not set</span>
            )}
            {hasInput ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={clearTarget}>
                Clear target
              </button>
            ) : null}
          </div>
        </div>

        <div
          role="timer"
          aria-live="off"
          aria-label={
            remaining
              ? done
                ? 'Countdown remaining: finished'
                : `Countdown remaining: ${describeRemaining(remaining)}`
              : 'Countdown remaining: not started'
          }
          className="mt-4 grid grid-cols-4 gap-2 sm:gap-3"
        >
          {tiles.map((tile) => (
            <div
              key={tile.label}
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-1.5 py-3 text-center sm:px-3 sm:py-4"
            >
              <div className="font-mono text-3xl font-bold leading-none tabular-nums text-slate-900 sm:text-5xl">
                {tile.value}
              </div>
              <div className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:text-xs">
                {tile.label}
              </div>
            </div>
          ))}
        </div>

        <div
          className="mt-4"
          role="progressbar"
          aria-label="Countdown progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPercent}
          aria-valuetext={`${progressPercent}% elapsed`}
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Elapsed since the target was set</span>
            <span className="tabular-nums">{progressPercent}%</span>
          </div>
          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
            <div
              className={cn('h-full rounded-full transition-[width] duration-300', done ? 'bg-emerald-500' : 'bg-brand-600')}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {done ? (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
            <p className="text-lg font-bold text-emerald-800">Time&apos;s up!</p>
            <p className="mt-0.5 text-sm leading-relaxed text-emerald-900">
              {trimmedLabel !== '' ? `“${trimmedLabel}” ` : 'The countdown '}
              reached zero{targetLabel !== '' ? ` at ${targetLabel}` : ''}. Choose a later time or a preset to start
              another one.
            </p>
          </div>
        ) : null}

        <OutputBox
          className="mt-4"
          label="Countdown summary"
          value={summary}
          placeholder="Set a target date and time to see a copyable summary."
          minHeight="min-h-[64px]"
          live={false}
        />
      </div>

      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        Method: the target is converted from your local date and time into a single timestamp. Every tick reads
        Date.now() again and subtracts it from that fixed target, so the clock stays correct even when the browser
        slows timers in a background tab. The progress bar measures elapsed time from the moment the current target
        was chosen. Dates and labels stay on this device; closing or reloading the page clears the countdown.
      </p>
    </div>
  );
}
