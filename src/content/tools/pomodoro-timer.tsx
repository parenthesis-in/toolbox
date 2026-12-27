'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckboxField, RangeField, useToolUsed } from '@/components/tool-ui';
import { cn } from '@/lib/utils';
import {
  DEFAULT_POMODORO_SETTINGS,
  POMODORO_LIMITS,
  clampPomodoroSettings,
  createInitialState,
  formatClock,
  nextPhase,
  phaseDurationSeconds,
  skipPhase,
  type PomodoroPhase,
  type PomodoroSettings,
  type PomodoroState,
} from '@/tools/date-time/pomodoro-timer';

type TimerStatus = 'idle' | 'running' | 'paused';

const PHASE_META: Record<PomodoroPhase, { label: string; badge: string; bar: string }> = {
  focus: {
    label: 'Focus',
    badge: 'bg-brand-50 text-brand-700 ring-brand-200',
    bar: 'bg-brand-600',
  },
  short: {
    label: 'Short break',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    bar: 'bg-emerald-500',
  },
  long: {
    label: 'Long break',
    badge: 'bg-amber-50 text-amber-800 ring-amber-200',
    bar: 'bg-amber-500',
  },
};

function phaseLabel(phase: PomodoroPhase): string {
  return PHASE_META[phase].label;
}

/** Three rising tones with a short gap between them; never throws. */
function playChime(ctx: AudioContext): void {
  const start = ctx.currentTime + 0.02;
  [
    { offset: 0, frequency: 659.25 },
    { offset: 0.22, frequency: 783.99 },
    { offset: 0.44, frequency: 1046.5 },
  ].forEach(({ offset, frequency }) => {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(frequency, start + offset);
    gain.gain.setValueAtTime(0.0001, start + offset);
    gain.gain.exponentialRampToValueAtTime(0.18, start + offset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.2);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(start + offset);
    oscillator.stop(start + offset + 0.22);
  });
}

export default function PomodoroTimerTool() {
  const [rawSettings, setRawSettings] = useState<PomodoroSettings>(DEFAULT_POMODORO_SETTINGS);
  const [autoStart, setAutoStart] = useState(false);
  const [beep, setBeep] = useState(true);
  const [pomo, setPomo] = useState<PomodoroState>(() => createInitialState());
  const [status, setStatus] = useState<TimerStatus>('idle');
  const [remainingMs, setRemainingMs] = useState(DEFAULT_POMODORO_SETTINGS.focusMinutes * 60 * 1000);
  const [announcement, setAnnouncement] = useState('');

  const settings = useMemo(() => clampPomodoroSettings(rawSettings), [rawSettings]);

  const audioRef = useRef<AudioContext | null>(null);
  const stateRef = useRef<PomodoroState>(pomo);
  const settingsRef = useRef<PomodoroSettings>(settings);
  const autoStartRef = useRef(autoStart);
  const beepRef = useRef(beep);
  const deadlineRef = useRef<number | null>(null);
  const remainingRef = useRef(remainingMs);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    autoStartRef.current = autoStart;
  }, [autoStart]);

  useEffect(() => {
    beepRef.current = beep;
  }, [beep]);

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

  function chimeNow() {
    try {
      const ctx = getAudioContext();
      if (ctx) playChime(ctx);
    } catch {
      /* sound is optional — ignore blocked or unsupported AudioContext */
    }
  }

  // Run the timer while a phase is in progress. The deadline is an absolute
  // Date.now() timestamp, so throttled or missed ticks never lose real time.
  useEffect(() => {
    if (status !== 'running') return;

    const tick = () => {
      const deadline = deadlineRef.current;
      if (deadline === null) return;
      const now = Date.now();

      if (now < deadline) {
        const left = deadline - now;
        remainingRef.current = left;
        setRemainingMs(left);
        return;
      }

      const cfg = settingsRef.current;
      const finishedPhase = stateRef.current.phase;

      if (!autoStartRef.current) {
        const next = nextPhase(stateRef.current, cfg);
        const nextMs = phaseDurationSeconds(next.phase, cfg) * 1000;
        stateRef.current = next;
        setPomo(next);
        deadlineRef.current = null;
        remainingRef.current = nextMs;
        setRemainingMs(nextMs);
        setStatus('paused');
        setAnnouncement(
          `${phaseLabel(finishedPhase)} complete. ${phaseLabel(next.phase)} is ready — press Resume to start it.`,
        );
        if (beepRef.current) chimeNow();
        return;
      }

      // Auto-start is on: advance through as many phases as needed to land in the
      // future, which catches up correctly after a sleeping laptop or hidden tab.
      let next = nextPhase(stateRef.current, cfg);
      let nextDeadline = deadline + phaseDurationSeconds(next.phase, cfg) * 1000;
      let guard = 0;
      while (now >= nextDeadline && guard < 500) {
        next = nextPhase(next, cfg);
        nextDeadline += phaseDurationSeconds(next.phase, cfg) * 1000;
        guard += 1;
      }
      const left = Math.max(0, nextDeadline - now);
      stateRef.current = next;
      setPomo(next);
      deadlineRef.current = nextDeadline;
      remainingRef.current = left;
      setRemainingMs(left);
      setAnnouncement(`${phaseLabel(finishedPhase)} complete. ${phaseLabel(next.phase)} started automatically.`);
      if (beepRef.current) chimeNow();
    };

    const timer = window.setInterval(tick, 200);
    tick();
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // While the timer is idle, the clock simply shows the current phase's full length.
  useEffect(() => {
    if (status !== 'idle') return;
    const ms = phaseDurationSeconds(pomo.phase, settings) * 1000;
    remainingRef.current = ms;
    setRemainingMs(ms);
  }, [status, pomo.phase, settings]);

  // Release the AudioContext on unmount.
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

  useToolUsed('pomodoro-timer', status !== 'idle' || pomo.totalFocus > 0 || pomo.completedFocus > 0);

  function applyState(next: PomodoroState) {
    stateRef.current = next;
    setPomo(next);
  }

  function toggleRun() {
    if (status === 'running') {
      const left =
        deadlineRef.current === null ? remainingRef.current : Math.max(0, deadlineRef.current - Date.now());
      deadlineRef.current = null;
      remainingRef.current = left;
      setRemainingMs(left);
      setStatus('paused');
      setAnnouncement(
        `Timer paused with ${formatClock(Math.ceil(left / 1000))} left in the ${phaseLabel(pomo.phase).toLowerCase()} phase.`,
      );
      return;
    }

    // Pressing Start or Resume is a user gesture, so unlock audio now for the end-of-phase chime.
    if (beep) void getAudioContext();
    const currentMs =
      remainingRef.current > 0 ? remainingRef.current : phaseDurationSeconds(pomo.phase, settings) * 1000;
    remainingRef.current = currentMs;
    deadlineRef.current = Date.now() + currentMs;
    setStatus('running');
    setAnnouncement(status === 'paused' ? `${phaseLabel(pomo.phase)} resumed.` : `${phaseLabel(pomo.phase)} started.`);
  }

  function handleSkip() {
    const next = skipPhase(pomo, settings);
    applyState(next);
    const nextMs = phaseDurationSeconds(next.phase, settings) * 1000;
    remainingRef.current = nextMs;
    setRemainingMs(nextMs);
    if (status === 'running') {
      deadlineRef.current = Date.now() + nextMs;
      setAnnouncement(`Skipped ${phaseLabel(pomo.phase).toLowerCase()}. ${phaseLabel(next.phase)} started.`);
    } else {
      deadlineRef.current = null;
      setAnnouncement(`Skipped ${phaseLabel(pomo.phase).toLowerCase()}. ${phaseLabel(next.phase)} is ready.`);
    }
  }

  function handleReset() {
    const initial = createInitialState();
    applyState(initial);
    deadlineRef.current = null;
    const ms = phaseDurationSeconds(initial.phase, settings) * 1000;
    remainingRef.current = ms;
    setRemainingMs(ms);
    setStatus('idle');
    setAnnouncement('Session reset. A fresh focus session is ready.');
  }

  function updateSetting(key: keyof PomodoroSettings, value: number) {
    setRawSettings((current) => ({ ...current, [key]: value }));
  }

  const meta = PHASE_META[pomo.phase];
  const remainingSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const display = formatClock(remainingSeconds);
  const isRunning = status === 'running';
  const primaryLabel = isRunning ? 'Pause' : status === 'paused' ? 'Resume' : 'Start';
  const statusLabel = isRunning ? 'Running' : status === 'paused' ? 'Paused' : 'Ready';
  const phaseTotalMs = phaseDurationSeconds(pomo.phase, settings) * 1000;
  const progress = phaseTotalMs > 0 ? Math.min(1, Math.max(0, 1 - remainingMs / phaseTotalMs)) : 0;
  const progressPercent = Math.round(progress * 100);

  const cycleLength = settings.longBreakEvery;
  const doneInCycle = Math.min(pomo.completedFocus, cycleLength);
  const remainingInCycle = Math.max(0, cycleLength - doneInCycle);

  const resetDisabled =
    status === 'idle' && pomo.phase === 'focus' && pomo.completedFocus === 0 && pomo.totalFocus === 0;

  const cycleHint =
    pomo.phase === 'long'
      ? 'Long break earned. The dots stay full during the break and the cycle restarts from zero once it ends or is skipped.'
      : remainingInCycle === 1
        ? `One more focus session earns a long break of ${settings.longBreakMinutes} minutes. Skipped focus sessions are not counted.`
        : `${remainingInCycle} more focus sessions earn a long break of ${settings.longBreakMinutes} minutes. Skipped focus sessions are not counted.`;

  return (
    <div className="tool-panel">
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-5 sm:px-6 sm:py-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={cn('badge px-3 py-1 text-sm ring-1', meta.badge)}>{meta.label}</span>
          <span className="text-xs font-medium text-slate-500">{statusLabel}</span>
        </div>

        <div
          role="timer"
          aria-live="off"
          aria-label={`${meta.label} time remaining ${display}`}
          className="mt-2 text-center font-mono text-6xl font-bold leading-none tabular-nums tracking-tight text-slate-900 sm:text-8xl"
        >
          {display}
        </div>

        <p className="mt-2 text-center text-xs leading-relaxed text-slate-500">
          {isRunning
            ? `${meta.label} in progress — the deadline is a real timestamp, so hidden tabs do not slow it down.`
            : status === 'paused'
              ? 'Paused. Press Resume to carry on from this exact moment.'
              : pomo.phase === 'focus'
                ? 'Press Start to begin a focus session.'
                : `${meta.label} is ready. Press Start whenever you are.`}
        </p>

        <div
          className="mt-4"
          role="progressbar"
          aria-label={`${meta.label} progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPercent}
          aria-valuetext={`${progressPercent}% of this phase elapsed`}
        >
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
            <div
              className={cn('h-full rounded-full transition-[width] duration-300', meta.bar)}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="mt-1 flex items-center justify-between text-xs tabular-nums text-slate-500">
            <span>{progressPercent}% elapsed</span>
            <span>
              {phaseDurationSeconds(pomo.phase, settings) / 60} min {meta.label.toLowerCase()}
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button type="button" className="btn btn-primary min-w-[104px]" onClick={toggleRun}>
            {primaryLabel}
          </button>
          <button type="button" className="btn btn-secondary min-w-[104px]" onClick={handleSkip}>
            Skip
          </button>
          <button type="button" className="btn btn-ghost min-w-[104px]" onClick={handleReset} disabled={resetDisabled}>
            Reset session
          </button>
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      <div className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="text-sm font-medium text-slate-700">
            Focus sessions completed:{' '}
            <span className="font-bold tabular-nums text-slate-900">
              {doneInCycle} of {cycleLength}
            </span>
          </p>
          <div
            className="flex items-center gap-1.5"
            role="img"
            aria-label={`${doneInCycle} of ${cycleLength} focus sessions completed in this cycle`}
          >
            {Array.from({ length: cycleLength }, (_, index) => (
              <span
                key={index}
                className={cn('h-2.5 w-2.5 rounded-full', index < doneInCycle ? 'bg-brand-600' : 'bg-slate-200')}
              />
            ))}
          </div>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">{cycleHint}</p>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-5">
        <h3 className="text-sm font-semibold text-slate-900">Timer settings</h3>
        <div className="mt-3 grid gap-x-6 gap-y-4 sm:grid-cols-2">
          <RangeField
            label="Focus length"
            value={settings.focusMinutes}
            min={POMODORO_LIMITS.focusMinutes.min}
            max={POMODORO_LIMITS.focusMinutes.max}
            onChange={(value) => updateSetting('focusMinutes', value)}
            display={`${settings.focusMinutes} min`}
          />
          <RangeField
            label="Short break"
            value={settings.shortBreakMinutes}
            min={POMODORO_LIMITS.shortBreakMinutes.min}
            max={POMODORO_LIMITS.shortBreakMinutes.max}
            onChange={(value) => updateSetting('shortBreakMinutes', value)}
            display={`${settings.shortBreakMinutes} min`}
          />
          <RangeField
            label="Long break"
            value={settings.longBreakMinutes}
            min={POMODORO_LIMITS.longBreakMinutes.min}
            max={POMODORO_LIMITS.longBreakMinutes.max}
            onChange={(value) => updateSetting('longBreakMinutes', value)}
            display={`${settings.longBreakMinutes} min`}
          />
          <RangeField
            label="Long break after"
            value={settings.longBreakEvery}
            min={POMODORO_LIMITS.longBreakEvery.min}
            max={POMODORO_LIMITS.longBreakEvery.max}
            onChange={(value) => updateSetting('longBreakEvery', value)}
            display={`${settings.longBreakEvery} focus sessions`}
          />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
            <CheckboxField
              label="Auto-start next phase"
              checked={autoStart}
              onChange={setAutoStart}
              hint="When a phase ends, begin the next one straight away. Leave it off to stop at the start of each new phase until you press Resume."
            />
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
            <CheckboxField
              label="Beep when a phase ends"
              checked={beep}
              onChange={(checked) => {
                setBeep(checked);
                if (checked) {
                  // A click is a user gesture, which unlocks audio for later phases.
                  void getAudioContext();
                }
              }}
              hint="Plays three short synthesised tones with the Web Audio API. Sound is generated in this tab after you press a button — no file is fetched."
            />
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          While the timer is idle, moving a slider updates the clock straight away. Once a phase is under way, new
          lengths apply from the next phase onward so the running phase is never cut short unexpectedly.
        </p>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        Method: a classic Pomodoro cycle pairs focused work blocks with short breaks and a longer rest after every
        fourth block. When you press Start, the timer stores an absolute deadline of Date.now() plus the phase length
        and compares the clock to that deadline on every tick; because the elapsed time is read from the clock instead
        of counted from callbacks, a throttled background tab or a sleeping laptop is caught up automatically. Skip
        moves to the next phase without crediting an unfinished focus block, and a finished or skipped long break
        resets the cycle counter. Everything stays in this browser tab.
      </p>
    </div>
  );
}
