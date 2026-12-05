import { AnimatePresence, motion } from 'motion/react';
import { BellRing, Pause, Play, Plus, RotateCcw, Volume2 } from 'lucide-react';
import { triggerInkRipple } from '../utils/ripple';
import { RollingTime } from './RollingTime';

interface Particle {
  id: number;
  tx: number;
  ty: number;
  color: string;
  size: number;
}

interface TimerViewProps {
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
  remainingMs: number;
  isRunning: boolean;
  isAlarmActive: boolean;
  celebrationKey: number;
  particles: Particle[];
  onSetDuration: (h: number, m: number, s: number) => void;
  onAddSeconds: (deltaSec: number) => void;
  onToggleRun: () => void;
  onReset: () => void;
  onDismissAlarm: () => void;
}

function formatTimerMs(ms: number): string {
  const totalSec = Math.ceil(Math.max(0, ms) / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (h > 0) {
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
  }
  return `${pad(m)}:${pad(s)}`;
}

export function TimerView({
  hours,
  minutes,
  seconds,
  totalMs,
  remainingMs,
  isRunning,
  isAlarmActive,
  celebrationKey,
  particles,
  onSetDuration,
  onAddSeconds,
  onToggleRun,
  onReset,
  onDismissAlarm,
}: TimerViewProps) {
  const radius = 122;
  const circumference = 2 * Math.PI * radius;
  const progress = totalMs > 0 ? Math.max(0, Math.min(1, remainingMs / totalMs)) : 0;
  const strokeDashoffset = circumference * (1 - progress);
  const formattedTime = formatTimerMs(remainingMs);
  const hasDuration = totalMs > 0 || remainingMs > 0;

  return (
    <motion.section
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 280, damping: 26 }}
      className="relative overflow-hidden rounded-[28px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/85 px-5 py-8 sm:p-10 flex flex-col items-center text-center"
    >
      {/* Ambient Breathing Glow */}
      <div
        className={`pointer-events-none absolute left-1/2 top-[38%] h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-opacity duration-500 ${
          isRunning ? 'animate-breathe-glow opacity-90' : 'opacity-20'
        }`}
        style={{
          background: isAlarmActive
            ? 'radial-gradient(circle, rgba(225,29,72,0.32) 0%, transparent 70%)'
            : 'radial-gradient(circle, var(--glow) 0%, transparent 70%)',
        }}
      />

      {/* Expressive Concentric Celebration Ripples & Particle Burst */}
      <AnimatePresence>
        {celebrationKey > 0 && isAlarmActive && (
          <div
            key={`burst-${celebrationKey}`}
            className="pointer-events-none absolute left-1/2 top-[36%] -translate-x-1/2 -translate-y-1/2 z-20"
          >
            {[0, 1, 2].map((ringIdx) => (
              <motion.div
                key={ringIdx}
                initial={{ scale: 0.7, opacity: 0.85 }}
                animate={{ scale: 2.35, opacity: 0 }}
                transition={{
                  duration: 1.25,
                  delay: ringIdx * 0.16,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="absolute left-1/2 top-1/2 h-[220px] w-[220px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--primary)]"
              />
            ))}

            {particles.map((p) => (
              <motion.span
                key={p.id}
                initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                animate={{ x: p.tx, y: p.ty, scale: 0, opacity: 0 }}
                transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
                className="absolute rounded-full"
                style={{
                  width: p.size,
                  height: p.size,
                  backgroundColor: p.color,
                }}
              />
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* Circular SVG Progress Ring */}
      <div className="relative flex h-[264px] w-[264px] sm:h-[296px] sm:w-[296px] items-center justify-center mb-6">
        <svg viewBox="0 0 280 280" className="h-full w-full -rotate-90 overflow-visible">
          <circle
            cx="140"
            cy="140"
            r={radius}
            fill="none"
            stroke="var(--surface-3)"
            strokeWidth="10"
          />
          <motion.circle
            cx="140"
            cy="140"
            r={radius}
            fill="none"
            stroke={isAlarmActive ? 'var(--danger)' : 'var(--primary)'}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            animate={
              isAlarmActive
                ? { opacity: [1, 0.45, 1] }
                : { opacity: 1 }
            }
            transition={
              isAlarmActive
                ? { duration: 0.7, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0.25 }
            }
            style={{
              filter: isRunning
                ? 'drop-shadow(0 0 10px var(--glow))'
                : 'none',
            }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center z-10 px-4">
          <span className="text-xs font-bold tracking-wide text-[var(--primary)] mb-1.5">
            {isAlarmActive ? 'Time Complete' : isRunning ? 'Running' : remainingMs < totalMs && remainingMs > 0 ? 'Paused' : 'Countdown Timer'}
          </span>
          <RollingTime
            value={formattedTime}
            className="text-[clamp(2.5rem,7vw,3.65rem)] font-extrabold tracking-[-0.04em] leading-none text-[var(--text)]"
          />
          {totalMs > 0 && (
            <span className="mt-2 text-xs font-medium text-[var(--text-muted)] tabular-nums">
              {Math.round(progress * 100)}% remaining
            </span>
          )}
        </div>
      </div>

      {/* Custom Numeric H / M / S Inputs */}
      <div className="relative z-10 flex flex-wrap justify-center gap-3 mb-6">
        {[
          { label: 'Hours', value: hours, max: 23, onChange: (v: number) => onSetDuration(v, minutes, seconds) },
          { label: 'Minutes', value: minutes, max: 59, onChange: (v: number) => onSetDuration(hours, v, seconds) },
          { label: 'Seconds', value: seconds, max: 59, onChange: (v: number) => onSetDuration(hours, minutes, v) },
        ].map((field) => (
          <div key={field.label} className="flex flex-col items-center gap-1.5">
            <label
              htmlFor={`timer-${field.label.toLowerCase()}`}
              className="text-xs font-semibold text-[var(--text-muted)]"
            >
              {field.label}
            </label>
            <input
              id={`timer-${field.label.toLowerCase()}`}
              type="number"
              min={0}
              max={field.max}
              disabled={isRunning || isAlarmActive}
              value={field.value}
              onChange={(e) => {
                const parsed = Math.max(0, Math.min(field.max, Number(e.target.value) || 0));
                field.onChange(parsed);
              }}
              className="w-[80px] min-h-[46px] rounded-[14px] border border-[var(--outline)] bg-[var(--surface-2)] py-2 text-center text-lg font-bold tabular-nums text-[var(--text)] disabled:opacity-45 focus:border-[var(--primary)]"
            />
          </div>
        ))}
      </div>

      {/* Primary Morphing Controls */}
      <div className="relative z-10 flex flex-wrap items-center justify-center gap-3">
        <motion.button
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.93 }}
          type="button"
          disabled={!hasDuration && !isRunning && !isAlarmActive}
          onClick={(e) => {
            triggerInkRipple(e, isRunning ? 'surface' : 'primary');
            onToggleRun();
          }}
          animate={{
            borderRadius: isRunning ? '999px' : '20px',
          }}
          transition={{ type: 'spring', stiffness: 420, damping: 24 }}
          className={`relative overflow-hidden min-h-[48px] px-7 inline-flex items-center justify-center gap-2 text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
            isRunning
              ? 'bg-[#fbbf24] text-[#1f1400]'
              : 'bg-[var(--primary)] text-[var(--on-primary)] shadow-[0_6px_20px_var(--glow)]'
          }`}
        >
          {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          <span>
            {isAlarmActive
              ? 'Stop Chime'
              : isRunning
                ? 'Pause'
                : remainingMs > 0 && remainingMs < totalMs
                  ? 'Resume'
                  : 'Start Timer'}
          </span>
        </motion.button>

        <motion.button
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.93 }}
          type="button"
          onClick={(e) => {
            triggerInkRipple(e, 'surface');
            onAddSeconds(60);
          }}
          className="relative overflow-hidden min-h-[48px] rounded-[20px] border border-[var(--outline)] bg-[var(--surface-2)] px-4 inline-flex items-center justify-center gap-1.5 text-sm font-bold text-[var(--text)] hover:border-[var(--primary)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4 text-[var(--primary)]" />
          <span>1m</span>
        </motion.button>

        <motion.button
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.93 }}
          type="button"
          onClick={(e) => {
            triggerInkRipple(e, 'surface');
            onAddSeconds(300);
          }}
          className="relative overflow-hidden min-h-[48px] rounded-[20px] border border-[var(--outline)] bg-[var(--surface-2)] px-4 inline-flex items-center justify-center gap-1.5 text-sm font-bold text-[var(--text)] hover:border-[var(--primary)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4 text-[var(--primary)]" />
          <span>5m</span>
        </motion.button>

        <motion.button
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.93 }}
          type="button"
          onClick={(e) => {
            triggerInkRipple(e, 'surface');
            onReset();
          }}
          className="relative overflow-hidden min-h-[48px] rounded-[20px] border border-[var(--outline)] bg-[var(--surface-2)] px-5 inline-flex items-center justify-center gap-2 text-sm font-bold text-[var(--text-muted)] hover:text-[var(--text)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Reset</span>
        </motion.button>
      </div>

      {/* Alarm Banner */}
      <AnimatePresence>
        {isAlarmActive && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            role="alert"
            className="relative z-10 mt-6 flex w-full max-w-md items-center justify-between gap-4 rounded-[20px] border border-[var(--danger)]/45 bg-[var(--danger)]/15 px-4 py-3 text-left"
          >
            <div className="flex items-center gap-3">
              <motion.div
                animate={{ rotate: [-12, 12, -12] }}
                transition={{ repeat: Infinity, duration: 0.45 }}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--danger)]/20 text-[var(--danger)]"
              >
                <BellRing className="h-5 w-5" />
              </motion.div>
              <div>
                <div className="text-sm font-bold text-[var(--text)]">Timer Complete</div>
                <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Harmonic chime active</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                triggerInkRipple(e, 'primary');
                onDismissAlarm();
              }}
              className="relative overflow-hidden min-h-[44px] rounded-full bg-[var(--danger)] px-4 text-xs font-bold text-[var(--on-primary)] whitespace-nowrap shrink-0 cursor-pointer hover:brightness-105"
            >
              Dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
