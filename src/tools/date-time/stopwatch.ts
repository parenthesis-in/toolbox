/**
 * Pure stopwatch formatting helpers (no React, no DOM, no timers).
 *
 * The stopwatch UI keeps elapsed time as milliseconds measured from
 * `performance.now()` timestamps; these helpers only turn those millisecond
 * totals into fixed-width display strings and lap splits.
 *
 * Formatting rules
 * ----------------
 * - Under one hour: "MM:SS.cc" (for example "00:59.99").
 * - One hour or more: "H:MM:SS.cc" (for example "1:02:03.45"); the hour field
 *   grows as needed ("12:00:00.00").
 * - Centiseconds are truncated, never rounded up, so the display only shows a
 *   hundredth of a second once it has fully elapsed.
 * - Negative, NaN or infinite values are treated as zero.
 */

const MS_PER_CENTISECOND = 10;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Format an elapsed millisecond count as MM:SS.cc, switching to H:MM:SS.cc
 * once the total reaches one hour.
 *
 *   formatStopwatch(0)        → "00:00.00"
 *   formatStopwatch(59_999)   → "00:59.99"
 *   formatStopwatch(3_600_000) → "1:00:00.00"
 */
export function formatStopwatch(ms: number): string {
  const safe = Number.isFinite(ms) && ms > 0 ? ms : 0;
  const totalCentiseconds = Math.floor(safe / MS_PER_CENTISECOND);
  const centiseconds = totalCentiseconds % 100;
  const totalSeconds = Math.floor(totalCentiseconds / 100);
  const seconds = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const minutes = totalMinutes % 60;
  const hours = Math.floor(totalMinutes / 60);

  const tail = `${pad2(minutes)}:${pad2(seconds)}.${pad2(centiseconds)}`;
  return hours > 0 ? `${hours}:${tail}` : tail;
}

/**
 * Milliseconds between the previous lap total and the current total.
 * Returns 0 for negative or non-finite differences.
 *
 *   lapDelta(12_500, 10_000) → 2_500
 */
export function lapDelta(currentTotalMs: number, previousTotalMs: number): number {
  if (!Number.isFinite(currentTotalMs) || !Number.isFinite(previousTotalMs)) return 0;
  const delta = currentTotalMs - previousTotalMs;
  return delta > 0 ? delta : 0;
}

/**
 * Format a single lap duration (or total) for the lap table.
 * Uses the same MM:SS.cc / H:MM:SS.cc layout as the main stopwatch display.
 */
export function formatLapTime(ms: number): string {
  return formatStopwatch(ms);
}
