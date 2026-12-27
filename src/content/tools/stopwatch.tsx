'use client';

import { useEffect, useRef, useState } from 'react';
import { StatCard, useToolUsed } from '@/components/tool-ui';
import { cn } from '@/lib/utils';
import { formatLapTime, formatStopwatch, lapDelta } from '@/tools/date-time/stopwatch';

type StopwatchStatus = 'idle' | 'running' | 'paused';

interface Lap {
  /** 1-based lap number in the order it was recorded. */
  number: number;
  /** Duration of this lap alone. */
  lapMs: number;
  /** Running total when this lap was recorded. */
  totalMs: number;
}

const STATUS_BADGE: Record<StopwatchStatus, { label: string; className: string }> = {
  idle: { label: 'Ready', className: 'bg-slate-100 text-slate-600 ring-slate-200' },
  running: { label: 'Running', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  paused: { label: 'Paused', className: 'bg-amber-50 text-amber-800 ring-amber-200' },
};

export default function StopwatchTool() {
  const [status, setStatus] = useState<StopwatchStatus>('idle');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [laps, setLaps] = useState<Lap[]>([]);
  const [announcement, setAnnouncement] = useState('');

  /** Milliseconds banked from earlier run segments. */
  const accumulatedRef = useRef(0);
  /** performance.now() reading when the current run segment began, or null while paused. */
  const segmentStartRef = useRef<number | null>(null);

  function readElapsed(): number {
    const segmentStart = segmentStartRef.current;
    const runningPart = segmentStart === null ? 0 : Math.max(0, performance.now() - segmentStart);
    return accumulatedRef.current + runningPart;
  }

  // Refresh the display while running. Elapsed time is always recomputed from the
  // timestamps, so a slow or throttled tick can never drift the stopwatch.
  useEffect(() => {
    if (status !== 'running') return;
    const timer = window.setInterval(() => {
      setElapsedMs(readElapsed());
    }, 33);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  useToolUsed('stopwatch', status !== 'idle' || elapsedMs > 0 || laps.length > 0);

  function handleStart() {
    if (status === 'running') return;
    segmentStartRef.current = performance.now();
    setStatus('running');
    setAnnouncement(status === 'paused' ? 'Stopwatch resumed.' : 'Stopwatch started.');
  }

  function handlePause() {
    if (status !== 'running') return;
    const total = readElapsed();
    accumulatedRef.current = total;
    segmentStartRef.current = null;
    setElapsedMs(total);
    setStatus('paused');
    setAnnouncement(`Stopwatch paused at ${formatStopwatch(total)}.`);
  }

  function handleLap() {
    if (status !== 'running') return;
    const total = readElapsed();
    const previousTotal = laps.length > 0 ? laps[laps.length - 1].totalMs : 0;
    const lap: Lap = {
      number: laps.length + 1,
      lapMs: lapDelta(total, previousTotal),
      totalMs: total,
    };
    setElapsedMs(total);
    setLaps((current) => [...current, lap]);
    setAnnouncement(`Lap ${lap.number} recorded: ${formatLapTime(lap.lapMs)}, total ${formatLapTime(lap.totalMs)}.`);
  }

  function handleReset() {
    accumulatedRef.current = 0;
    segmentStartRef.current = null;
    setElapsedMs(0);
    setLaps([]);
    setStatus('idle');
    setAnnouncement('Stopwatch reset.');
  }

  const badge = STATUS_BADGE[status];
  const startLabel = status === 'paused' ? 'Resume' : 'Start';
  const nothingRecorded = status === 'idle' && elapsedMs === 0 && laps.length === 0;

  const orderedLaps = [...laps].reverse();
  const lapCount = laps.length;
  const fastestLap = lapCount > 0 ? laps.reduce((best, lap) => (lap.lapMs < best.lapMs ? lap : best), laps[0]) : null;
  const slowestLap = lapCount > 0 ? laps.reduce((worst, lap) => (lap.lapMs > worst.lapMs ? lap : worst), laps[0]) : null;
  const averageLapMs = lapCount > 0 ? laps.reduce((sum, lap) => sum + lap.lapMs, 0) / lapCount : 0;

  return (
    <div className="tool-panel">
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-5 text-center sm:py-7">
        <div className="flex items-center justify-center gap-2">
          <span className={cn('badge ring-1', badge.className)}>{badge.label}</span>
          {lapCount > 0 ? (
            <span className="text-xs tabular-nums text-slate-500">
              {lapCount} {lapCount === 1 ? 'lap' : 'laps'}
            </span>
          ) : null}
        </div>

        <div
          role="timer"
          aria-live="off"
          aria-label="Elapsed time"
          className="mt-2 break-words font-mono text-4xl font-bold leading-tight tabular-nums tracking-tight text-slate-900 sm:text-6xl"
        >
          {formatStopwatch(elapsedMs)}
        </div>

        <p className="mt-1.5 text-xs text-slate-500">
          {status === 'running'
            ? 'Timing now — press Lap to record a split.'
            : status === 'paused'
              ? 'Paused. Resume to continue from this exact moment.'
              : 'Press Start to begin. Hundredths of a second are shown.'}
        </p>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          className="btn btn-primary min-w-[104px]"
          onClick={handleStart}
          disabled={status === 'running'}
        >
          {startLabel}
        </button>
        <button
          type="button"
          className="btn btn-secondary min-w-[104px]"
          onClick={handlePause}
          disabled={status !== 'running'}
        >
          Pause
        </button>
        <button
          type="button"
          className="btn btn-secondary min-w-[104px]"
          onClick={handleLap}
          disabled={status !== 'running'}
        >
          Lap
        </button>
        <button
          type="button"
          className="btn btn-ghost min-w-[104px]"
          onClick={handleReset}
          disabled={nothingRecorded}
        >
          Reset
        </button>
      </div>

      {lapCount > 0 ? (
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Laps" value={lapCount} hint="splits recorded" />
          <StatCard
            label="Fastest lap"
            value={fastestLap ? formatLapTime(fastestLap.lapMs) : '—'}
            hint={fastestLap ? `Lap ${fastestLap.number}` : undefined}
          />
          <StatCard
            label="Slowest lap"
            value={slowestLap ? formatLapTime(slowestLap.lapMs) : '—'}
            hint={slowestLap ? `Lap ${slowestLap.number}` : undefined}
          />
          <StatCard label="Average lap" value={formatLapTime(averageLapMs)} hint="mean of all recorded laps" />
        </div>
      ) : null}

      <div className="mt-4">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">Laps</h3>
          {lapCount > 0 ? (
            <span className="text-xs text-slate-500">
              Newest first · {lapCount} {lapCount === 1 ? 'split' : 'splits'}
            </span>
          ) : null}
        </div>

        {lapCount === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 px-4 py-4 text-sm text-slate-500">
            No laps yet. Start the stopwatch, then press Lap to save a split. Each row shows the lap on its own and the
            running total at the moment you pressed Lap.
          </p>
        ) : (
          <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200">
            <table className="w-full border-collapse text-left text-sm" aria-label="Lap times">
              <thead className="sticky top-0 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th scope="col" className="px-3 py-2 sm:px-4">
                    Lap
                  </th>
                  <th scope="col" className="px-3 py-2 text-right sm:px-4">
                    Lap time
                  </th>
                  <th scope="col" className="px-3 py-2 text-right sm:px-4">
                    Total time
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orderedLaps.map((lap) => (
                  <tr key={lap.number} className="bg-white">
                    <td className="px-3 py-2 font-semibold tabular-nums text-slate-800 sm:px-4">{lap.number}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-900 sm:px-4">
                      {formatLapTime(lap.lapMs)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-600 sm:px-4">
                      {formatLapTime(lap.totalMs)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        Method: the stopwatch stores the performance.now() reading at each Start or Resume and adds the time banked
        from earlier segments, so the digits come from timestamps rather than from counting timer callbacks. Pausing
        freezes the accumulated total; Lap subtracts the previous lap total from the current total to isolate that
        split. Centiseconds are truncated, so a hundredth appears only once it has fully elapsed. Everything runs in
        this tab and keeps working without a connection.
      </p>
    </div>
  );
}
