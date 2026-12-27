/**
 * Pure Pomodoro phase state machine (no React, no DOM, no timers).
 *
 * Phases
 * ------
 * - 'focus': a focus block (default 25 minutes).
 * - 'short': a short break after a focus block (default 5 minutes).
 * - 'long':  a long break once `longBreakEvery` focus blocks are finished
 *            (default after 4 focus blocks, 15 minutes).
 *
 * State
 * -----
 * - `phase` is the phase currently on the clock.
 * - `completedFocus` counts focus blocks finished in the current cycle. It
 *   reaches `longBreakEvery` during the long break (so the session dots show
 *   "4 of 4") and resets to 0 when the long break finishes or is skipped.
 * - `totalFocus` counts every focus block finished since the session started;
 *   it never resets during a session.
 *
 * Transitions
 * -----------
 * - `nextPhase` is called when a phase runs to zero:
 *     focus → short break, or focus → long break when the count reaches
 *             `longBreakEvery`;
 *     short → focus;
 *     long  → focus and the cycle restarts from 0.
 * - `skipPhase` is called when the user presses Skip. Skipping moves to the
 *   next phase without counting the skipped phase as a finished focus block:
 *     focus → short break (completedFocus and totalFocus stay unchanged);
 *     short → focus;
 *     long  → focus with the cycle reset to 0.
 */

export type PomodoroPhase = 'focus' | 'short' | 'long';

export interface PomodoroSettings {
  /** Length of a focus block in minutes (1–90). */
  focusMinutes: number;
  /** Length of a short break in minutes (1–30). */
  shortBreakMinutes: number;
  /** Length of a long break in minutes (5–60). */
  longBreakMinutes: number;
  /** Number of focus blocks that earn a long break (2–8). */
  longBreakEvery: number;
}

export interface PomodoroState {
  phase: PomodoroPhase;
  /** Focus blocks finished in the current cycle, 0…longBreakEvery. */
  completedFocus: number;
  /** Focus blocks finished since the session started. */
  totalFocus: number;
}

export const POMODORO_LIMITS = {
  focusMinutes: { min: 1, max: 90 },
  shortBreakMinutes: { min: 1, max: 30 },
  longBreakMinutes: { min: 5, max: 60 },
  longBreakEvery: { min: 2, max: 8 },
} as const;

export const DEFAULT_POMODORO_SETTINGS: PomodoroSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakEvery: 4,
};

function clampWhole(value: number | undefined, fallback: number, min: number, max: number): number {
  if (value === undefined || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

/** Clamp every setting to its supported range and round it to a whole number. */
export function clampPomodoroSettings(settings: Partial<PomodoroSettings>): PomodoroSettings {
  return {
    focusMinutes: clampWhole(settings.focusMinutes, DEFAULT_POMODORO_SETTINGS.focusMinutes, 1, 90),
    shortBreakMinutes: clampWhole(settings.shortBreakMinutes, DEFAULT_POMODORO_SETTINGS.shortBreakMinutes, 1, 30),
    longBreakMinutes: clampWhole(settings.longBreakMinutes, DEFAULT_POMODORO_SETTINGS.longBreakMinutes, 5, 60),
    longBreakEvery: clampWhole(settings.longBreakEvery, DEFAULT_POMODORO_SETTINGS.longBreakEvery, 2, 8),
  };
}

/** A fresh session: focus phase, no focus blocks finished, cycle at zero. */
export function createInitialState(): PomodoroState {
  return { phase: 'focus', completedFocus: 0, totalFocus: 0 };
}

/** Length of a phase in whole seconds for the given settings. */
export function phaseDurationSeconds(
  phase: PomodoroPhase,
  settings: PomodoroSettings = DEFAULT_POMODORO_SETTINGS,
): number {
  const safe = clampPomodoroSettings(settings);
  if (phase === 'short') return safe.shortBreakMinutes * 60;
  if (phase === 'long') return safe.longBreakMinutes * 60;
  return safe.focusMinutes * 60;
}

/**
 * Advance the state machine because the current phase ran to zero.
 * Returns a new state; the input is never mutated.
 */
export function nextPhase(
  state: PomodoroState,
  settings: PomodoroSettings = DEFAULT_POMODORO_SETTINGS,
): PomodoroState {
  const every = clampPomodoroSettings(settings).longBreakEvery;

  if (state.phase === 'focus') {
    const completed = state.completedFocus + 1;
    return {
      phase: completed >= every ? 'long' : 'short',
      completedFocus: completed,
      totalFocus: state.totalFocus + 1,
    };
  }
  if (state.phase === 'long') {
    return { phase: 'focus', completedFocus: 0, totalFocus: state.totalFocus };
  }
  // Short break finished: back to focus, cycle count unchanged.
  return { phase: 'focus', completedFocus: state.completedFocus, totalFocus: state.totalFocus };
}

/**
 * Advance the state machine because the user pressed Skip. The skipped phase
 * is not counted as a finished focus block, and a skipped long break still
 * starts a fresh cycle.
 */
export function skipPhase(
  state: PomodoroState,
  _settings: PomodoroSettings = DEFAULT_POMODORO_SETTINGS,
): PomodoroState {
  if (state.phase === 'focus') {
    return { phase: 'short', completedFocus: state.completedFocus, totalFocus: state.totalFocus };
  }
  if (state.phase === 'long') {
    return { phase: 'focus', completedFocus: 0, totalFocus: state.totalFocus };
  }
  return { phase: 'focus', completedFocus: state.completedFocus, totalFocus: state.totalFocus };
}

/**
 * Format a number of seconds as MM:SS. Minutes are zero-padded to two digits
 * and may exceed 59 for long focus blocks (5400 s → "90:00").
 */
export function formatClock(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) && totalSeconds > 0 ? Math.floor(totalSeconds) : 0;
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/** Focus blocks finished in the current cycle (never negative). */
export function completedFocusCount(state: PomodoroState): number {
  return Math.max(0, state.completedFocus);
}
