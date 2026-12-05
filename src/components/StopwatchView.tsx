import { AnimatePresence, motion } from 'motion/react';
import { Flag, Pause, Play, RotateCcw } from 'lucide-react';
import { LapRecord } from '../types/clock';
import { triggerInkRipple } from '../utils/ripple';

interface StopwatchViewProps {
  elapsedMs: number;
  isRunning: boolean;
  laps: LapRecord[];
  onToggleRun: () => void;
  onLap: () => void;
  onReset: () => void;
}

export function formatStopwatchMs(ms: number): string {
  const safe = Math.max(0, ms);
  const totalSec = Math.floor(safe / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const centis = Math.floor((safe % 1000) / 10);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(mins)}:${pad(secs)}.${pad(centis)}`;
}

export function StopwatchView({
  elapsedMs,
  isRunning,
  laps,
  onToggleRun,
  onLap,
  onReset,
}: StopwatchViewProps) {
  const radius = 114;
  const circumference = 2 * Math.PI * radius;
  const secondProgress = (elapsedMs % 60000) / 60000;
  const strokeDashoffset = circumference * (1 - secondProgress);

  const lapDurations = laps.map((l) => l.lapMs);
  const fastestMs = laps.length >= 2 ? Math.min(...lapDurations) : null;
  const slowestMs = laps.length >= 2 ? Math.max(...lapDurations) : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-6 items-start">
      {/* Orbital Stopwatch Card */}
      <motion.section
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 280, damping: 26 }}
        className="relative overflow-hidden rounded-[28px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/85 p-6 sm:p-9 flex flex-col items-center text-center"
      >
        <div
          className={`pointer-events-none absolute left-1/2 top-[38%] h-[260px] w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-opacity duration-500 ${
            isRunning ? 'animate-breathe-glow opacity-80' : 'opacity-15'
          }`}
          style={{
            background: 'radial-gradient(circle, var(--glow) 0%, transparent 70%)',
          }}
        />

        <div className="relative flex h-[248px] w-[248px] sm:h-[268px] sm:w-[268px] items-center justify-center mb-6">
          <svg viewBox="0 0 260 260" className="h-full w-full -rotate-90 overflow-visible">
            <circle
              cx="130"
              cy="130"
              r={radius}
              fill="none"
              stroke="var(--surface-3)"
              strokeWidth="8"
            />
            <circle
              cx="130"
              cy="130"
              r={radius}
              fill="none"
              stroke="var(--primary)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              style={{
                filter: isRunning ? 'drop-shadow(0 0 8px var(--glow))' : 'none',
              }}
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
            <span className="text-xs font-bold text-[var(--primary)] mb-1">
              {isRunning ? 'Measuring' : elapsedMs > 0 ? 'Paused' : 'Ready'}
            </span>
            <div className="font-mono-tabular text-[clamp(2.1rem,5.5vw,2.9rem)] font-bold tracking-tight text-[var(--text)]">
              {formatStopwatchMs(elapsedMs)}
            </div>
            <span className="mt-1.5 text-xs text-[var(--text-muted)] tabular-nums">
              {laps.length} {laps.length === 1 ? 'lap' : 'laps'} recorded
            </span>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap justify-center gap-3">
          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.93 }}
            type="button"
            onClick={(e) => {
              triggerInkRipple(e, isRunning ? 'surface' : 'primary');
              onToggleRun();
            }}
            animate={{ borderRadius: isRunning ? '999px' : '20px' }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            className={`relative overflow-hidden min-h-[48px] px-7 inline-flex items-center gap-2 text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer ${
              isRunning
                ? 'bg-[#fbbf24] text-[#1f1400]'
                : 'bg-[var(--primary)] text-[var(--on-primary)] shadow-[0_6px_20px_var(--glow)]'
            }`}
          >
            {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            <span>{isRunning ? 'Pause' : elapsedMs > 0 ? 'Resume' : 'Start'}</span>
          </motion.button>

          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.93 }}
            type="button"
            disabled={!isRunning && elapsedMs === 0}
            onClick={(e) => {
              triggerInkRipple(e, 'surface');
              onLap();
            }}
            className="relative overflow-hidden min-h-[48px] rounded-[20px] border border-[var(--outline)]/60 bg-[var(--surface-2)]/85 px-5 inline-flex items-center gap-2 text-sm font-bold text-[var(--text)] hover:border-[var(--primary)]/60 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Flag className="h-4 w-4 text-[var(--primary)]" />
            <span>Lap</span>
          </motion.button>

          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.93 }}
            type="button"
            disabled={elapsedMs === 0 && laps.length === 0}
            onClick={(e) => {
              triggerInkRipple(e, 'surface');
              onReset();
            }}
            className="relative overflow-hidden min-h-[48px] rounded-[20px] border border-[var(--outline)]/60 bg-[var(--surface-2)]/85 px-5 inline-flex items-center gap-2 text-sm font-bold text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset</span>
          </motion.button>
        </div>
      </motion.section>

      {/* Lap Splits Panel */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.06, type: 'spring', stiffness: 280, damping: 26 }}
        className="rounded-[28px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/85 p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-[var(--text)]">Lap Splits</h2>
          <span className="text-xs font-medium text-[var(--text-muted)]">Press L to record lap</span>
        </div>

        {laps.length === 0 ? (
          <div className="py-12 text-center text-sm text-[var(--text-muted)]">
            Start the stopwatch and tap Lap to track split intervals.
          </div>
        ) : (
          <div className="max-h-[340px] overflow-y-auto divide-y divide-[var(--outline)]/50 pr-1">
            <AnimatePresence initial={false}>
              {laps.map((lap) => {
                const isFastest = fastestMs !== null && lap.lapMs === fastestMs;
                const isSlowest = slowestMs !== null && lap.lapMs === slowestMs && fastestMs !== slowestMs;

                return (
                  <motion.div
                    key={lap.id}
                    layout
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 16 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className="flex items-center justify-between py-3 text-sm"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-tabular font-bold text-[var(--text-muted)]">
                        #{String(lap.lapNumber).padStart(2, '0')}
                      </span>
                      {isFastest && (
                        <span className="text-xs font-bold text-[var(--success)]">Fastest</span>
                      )}
                      {isSlowest && (
                        <span className="text-xs font-bold text-[var(--danger)]">Slowest</span>
                      )}
                    </div>

                    <div className="flex items-center gap-5 font-mono-tabular">
                      <span
                        className={`font-bold ${
                          isFastest
                            ? 'text-[var(--success)]'
                            : isSlowest
                              ? 'text-[var(--danger)]'
                              : 'text-[var(--text)]'
                        }`}
                      >
                        +{formatStopwatchMs(lap.lapMs)}
                      </span>
                      <span className="text-[var(--text-muted)] text-xs w-[72px] text-right">
                        {formatStopwatchMs(lap.totalMs)}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </motion.section>
    </div>
  );
}
