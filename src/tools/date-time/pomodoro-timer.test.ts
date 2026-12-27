import { describe, expect, it } from 'vitest';
import {
  DEFAULT_POMODORO_SETTINGS,
  clampPomodoroSettings,
  completedFocusCount,
  createInitialState,
  formatClock,
  nextPhase,
  phaseDurationSeconds,
  skipPhase,
  type PomodoroSettings,
  type PomodoroState,
} from './pomodoro-timer';

function settings(overrides: Partial<PomodoroSettings> = {}): PomodoroSettings {
  return { ...DEFAULT_POMODORO_SETTINGS, ...overrides };
}

describe('phaseDurationSeconds', () => {
  it('returns the default durations in seconds', () => {
    expect(phaseDurationSeconds('focus', DEFAULT_POMODORO_SETTINGS)).toBe(25 * 60);
    expect(phaseDurationSeconds('short', DEFAULT_POMODORO_SETTINGS)).toBe(5 * 60);
    expect(phaseDurationSeconds('long', DEFAULT_POMODORO_SETTINGS)).toBe(15 * 60);
  });

  it('uses custom settings', () => {
    const custom = settings({ focusMinutes: 50, shortBreakMinutes: 10, longBreakMinutes: 30 });
    expect(phaseDurationSeconds('focus', custom)).toBe(3000);
    expect(phaseDurationSeconds('short', custom)).toBe(600);
    expect(phaseDurationSeconds('long', custom)).toBe(1800);
  });

  it('clamps out-of-range or invalid settings to the supported limits', () => {
    expect(phaseDurationSeconds('focus', settings({ focusMinutes: 0 }))).toBe(60);
    expect(phaseDurationSeconds('focus', settings({ focusMinutes: 500 }))).toBe(90 * 60);
    expect(phaseDurationSeconds('short', settings({ shortBreakMinutes: -5 }))).toBe(60);
    expect(phaseDurationSeconds('short', settings({ shortBreakMinutes: 99 }))).toBe(30 * 60);
    expect(phaseDurationSeconds('long', settings({ longBreakMinutes: 1 }))).toBe(5 * 60);
    expect(phaseDurationSeconds('long', settings({ longBreakMinutes: 120 }))).toBe(60 * 60);
    expect(phaseDurationSeconds('focus', settings({ focusMinutes: Number.NaN }))).toBe(25 * 60);
    expect(phaseDurationSeconds('focus', settings({ focusMinutes: 24.6 }))).toBe(25 * 60);
  });
});

describe('clampPomodoroSettings', () => {
  it('fills missing values with defaults and clamps the rest', () => {
    expect(clampPomodoroSettings({})).toEqual(DEFAULT_POMODORO_SETTINGS);
    expect(clampPomodoroSettings({ focusMinutes: 1, longBreakEvery: 99 })).toEqual({
      focusMinutes: 1,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      longBreakEvery: 8,
    });
    expect(clampPomodoroSettings({ focusMinutes: -10, shortBreakMinutes: 30, longBreakMinutes: 60, longBreakEvery: 1 })).toEqual({
      focusMinutes: 1,
      shortBreakMinutes: 30,
      longBreakMinutes: 60,
      longBreakEvery: 2,
    });
  });
});

describe('nextPhase — full cycle with 4 focus sessions', () => {
  it('runs three short breaks, then a long break, then restarts the cycle', () => {
    let state = createInitialState();
    expect(state).toEqual({ phase: 'focus', completedFocus: 0, totalFocus: 0 });

    // Focus 1 → short break
    state = nextPhase(state, DEFAULT_POMODORO_SETTINGS);
    expect(state).toEqual({ phase: 'short', completedFocus: 1, totalFocus: 1 });
    // Short break → focus
    state = nextPhase(state, DEFAULT_POMODORO_SETTINGS);
    expect(state).toEqual({ phase: 'focus', completedFocus: 1, totalFocus: 1 });

    // Focus 2 → short break
    state = nextPhase(state, DEFAULT_POMODORO_SETTINGS);
    expect(state).toEqual({ phase: 'short', completedFocus: 2, totalFocus: 2 });
    state = nextPhase(state, DEFAULT_POMODORO_SETTINGS);
    expect(state.phase).toBe('focus');

    // Focus 3 → short break
    state = nextPhase(state, DEFAULT_POMODORO_SETTINGS);
    expect(state).toEqual({ phase: 'short', completedFocus: 3, totalFocus: 3 });
    state = nextPhase(state, DEFAULT_POMODORO_SETTINGS);
    expect(state.phase).toBe('focus');

    // Focus 4 → long break, count stays at 4 during the long break
    state = nextPhase(state, DEFAULT_POMODORO_SETTINGS);
    expect(state).toEqual({ phase: 'long', completedFocus: 4, totalFocus: 4 });
    expect(completedFocusCount(state)).toBe(4);

    // Long break → focus with the cycle reset, total kept
    state = nextPhase(state, DEFAULT_POMODORO_SETTINGS);
    expect(state).toEqual({ phase: 'focus', completedFocus: 0, totalFocus: 4 });
    expect(completedFocusCount(state)).toBe(0);

    // The next cycle behaves the same way again
    state = nextPhase(state, DEFAULT_POMODORO_SETTINGS);
    expect(state).toEqual({ phase: 'short', completedFocus: 1, totalFocus: 5 });
  });

  it('respects a custom long-break interval', () => {
    const two = settings({ longBreakEvery: 2 });
    let state: PomodoroState = createInitialState();
    state = nextPhase(state, two); // focus 1 done
    expect(state).toEqual({ phase: 'short', completedFocus: 1, totalFocus: 1 });
    state = nextPhase(state, two); // short done
    state = nextPhase(state, two); // focus 2 done
    expect(state).toEqual({ phase: 'long', completedFocus: 2, totalFocus: 2 });
    state = nextPhase(state, two);
    expect(state).toEqual({ phase: 'focus', completedFocus: 0, totalFocus: 2 });
  });

  it('does not mutate the input state', () => {
    const initial = createInitialState();
    const next = nextPhase(initial, DEFAULT_POMODORO_SETTINGS);
    expect(initial).toEqual({ phase: 'focus', completedFocus: 0, totalFocus: 0 });
    expect(next).not.toBe(initial);
  });
});

describe('skipPhase', () => {
  it('moves from focus to a short break without counting the skipped focus block', () => {
    const initial = createInitialState();
    const next = skipPhase(initial, DEFAULT_POMODORO_SETTINGS);
    expect(next).toEqual({ phase: 'short', completedFocus: 0, totalFocus: 0 });
    expect(initial.phase).toBe('focus');
  });

  it('keeps the current cycle count when a focus block is skipped midway through a cycle', () => {
    const midway: PomodoroState = { phase: 'focus', completedFocus: 3, totalFocus: 3 };
    expect(skipPhase(midway, DEFAULT_POMODORO_SETTINGS)).toEqual({ phase: 'short', completedFocus: 3, totalFocus: 3 });
  });

  it('moves from a short break back to focus with the count unchanged', () => {
    const state: PomodoroState = { phase: 'short', completedFocus: 2, totalFocus: 2 };
    expect(skipPhase(state, DEFAULT_POMODORO_SETTINGS)).toEqual({ phase: 'focus', completedFocus: 2, totalFocus: 2 });
  });

  it('resets the cycle when a long break is skipped', () => {
    const state: PomodoroState = { phase: 'long', completedFocus: 4, totalFocus: 4 };
    expect(skipPhase(state, DEFAULT_POMODORO_SETTINGS)).toEqual({ phase: 'focus', completedFocus: 0, totalFocus: 4 });
  });

  it('never counts skipped focus blocks even across a full skipped cycle', () => {
    let state = createInitialState();
    for (let i = 0; i < 8; i += 1) state = skipPhase(state, DEFAULT_POMODORO_SETTINGS);
    expect(state).toEqual({ phase: 'focus', completedFocus: 0, totalFocus: 0 });
  });
});

describe('formatClock', () => {
  it('formats seconds as zero-padded MM:SS', () => {
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(5)).toBe('00:05');
    expect(formatClock(59)).toBe('00:59');
    expect(formatClock(60)).toBe('01:00');
    expect(formatClock(65)).toBe('01:05');
    expect(formatClock(1500)).toBe('25:00');
    expect(formatClock(300)).toBe('05:00');
    expect(formatClock(900)).toBe('15:00');
  });

  it('lets minutes run past 59 for long focus blocks', () => {
    expect(formatClock(3600)).toBe('60:00');
    expect(formatClock(90 * 60)).toBe('90:00');
  });

  it('floors fractional seconds and guards negative or invalid input', () => {
    expect(formatClock(59.9)).toBe('00:59');
    expect(formatClock(-10)).toBe('00:00');
    expect(formatClock(Number.NaN)).toBe('00:00');
    expect(formatClock(Number.POSITIVE_INFINITY)).toBe('00:00');
  });
});

describe('completedFocusCount', () => {
  it('returns the cycle count and never goes negative', () => {
    expect(completedFocusCount({ phase: 'focus', completedFocus: 0, totalFocus: 0 })).toBe(0);
    expect(completedFocusCount({ phase: 'long', completedFocus: 4, totalFocus: 4 })).toBe(4);
    expect(completedFocusCount({ phase: 'focus', completedFocus: -2, totalFocus: 0 })).toBe(0);
  });
});
