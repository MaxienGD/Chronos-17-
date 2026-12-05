import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

interface PixelMinimalClockProps {
  hoursDisplay: string;
  minutesDisplay: string;
  secondsDisplay: string;
  period: string;
  use24Hour: boolean;
  showSeconds: boolean;
}

export function PixelMinimalClock({
  hoursDisplay,
  minutesDisplay,
  secondsDisplay,
  period,
  use24Hour,
  showSeconds,
}: PixelMinimalClockProps) {
  const [shape, setShape] = useState<'squircle' | 'pill'>('squircle');

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const [introDone, setIntroDone] = useState<boolean>(prefersReducedMotion);
  const hoursRef = useRef<HTMLSpanElement | null>(null);
  const minutesRef = useRef<HTMLSpanElement | null>(null);
  const targetHoursRef = useRef<number>(parseInt(hoursDisplay, 10) || 0);
  const targetMinutesRef = useRef<number>(parseInt(minutesDisplay, 10) || 0);
  const latestHoursStrRef = useRef<string>(hoursDisplay);
  const latestMinutesStrRef = useRef<string>(minutesDisplay);

  targetHoursRef.current = parseInt(hoursDisplay, 10) || 0;
  targetMinutesRef.current = parseInt(minutesDisplay, 10) || 0;
  latestHoursStrRef.current = hoursDisplay;
  latestMinutesStrRef.current = minutesDisplay;

  useEffect(() => {
    if (prefersReducedMotion) {
      setIntroDone(true);
      return;
    }

    const duration = 860;
    const start = performance.now();
    let lastH = -1;
    let lastM = -1;
    let rafId: number;

    const tick = (nowTs: number) => {
      const t = Math.min(1, (nowTs - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);

      const nextH = Math.round(targetHoursRef.current * eased);
      const nextM = Math.round(targetMinutesRef.current * eased);

      if (nextH !== lastH && hoursRef.current) {
        lastH = nextH;
        hoursRef.current.textContent = String(nextH).padStart(2, '0');
      }
      if (nextM !== lastM && minutesRef.current) {
        lastM = nextM;
        minutesRef.current.textContent = String(nextM).padStart(2, '0');
      }

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        if (hoursRef.current) hoursRef.current.textContent = latestHoursStrRef.current;
        if (minutesRef.current) minutesRef.current.textContent = latestMinutesStrRef.current;
        setIntroDone(true);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [prefersReducedMotion]);

  const isPill = shape === 'pill';

  return (
    <div className="flex flex-col items-center gap-4 py-1">
      {/* Expressive Material You Squircle / Pill Clock Face */}
      <div
        className={`relative overflow-hidden border border-[var(--outline)]/45 bg-[var(--primary-container)]/50 shadow-[0_20px_46px_rgba(0,0,0,0.14)] flex flex-col items-center justify-center select-none transition-[border-radius,width,height,padding] duration-300 ease-out ${
          isPill
            ? 'w-[248px] sm:w-[276px] py-10 sm:py-12 px-8 rounded-full'
            : 'w-[258px] h-[258px] sm:w-[292px] sm:h-[292px] p-6 rounded-[52px]'
        }`}
        role="img"
        aria-label={`Pixel Minimal clock showing ${hoursDisplay}:${minutesDisplay}${showSeconds ? `:${secondsDisplay}` : ''} ${use24Hour ? '' : period}`}
      >
        {/* Lightweight Ambient Color-Shifting Backdrop (no heavy blur filter) */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-10 opacity-75"
          style={{
            background:
              'radial-gradient(circle at 26% 24%, var(--primary) 0%, transparent 56%), radial-gradient(circle at 76% 78%, var(--tertiary) 0%, transparent 58%)',
            willChange: 'transform',
          }}
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  rotate: [0, 360],
                }
          }
          transition={{
            duration: 28,
            repeat: Infinity,
            ease: 'linear',
          }}
        />

        {/* Inner Tonal Surface */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-[6px] bg-[var(--surface-1)]/82 transition-[border-radius] duration-300 ${
            isPill ? 'rounded-full' : 'rounded-[46px]'
          }`}
        />

        {/* Oversized Stacked Typography (counts smoothly from 00 on mount without React re-renders) */}
        <div className="relative z-10 flex flex-col items-center justify-center">
          <span
            ref={hoursRef}
            className="text-[clamp(4.4rem,13vw,6.4rem)] font-extrabold leading-[0.84] tracking-[-0.06em] tabular-nums text-[var(--text)]"
          >
            {introDone ? hoursDisplay : '00'}
          </span>

          {/* Subtle Animated Dual-Dot Colon */}
          <div className="my-2.5 flex items-center gap-2.5" aria-hidden="true">
            <motion.span
              className="h-2 w-2 rounded-full bg-[var(--primary)]"
              animate={
                prefersReducedMotion
                  ? undefined
                  : { opacity: [0.35, 1, 0.35], scale: [0.85, 1.15, 0.85] }
              }
              transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.span
              className="h-2 w-2 rounded-full bg-[var(--tertiary)]"
              animate={
                prefersReducedMotion
                  ? undefined
                  : { opacity: [1, 0.35, 1], scale: [1.15, 0.85, 1.15] }
              }
              transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            />
          </div>

          <span
            ref={minutesRef}
            className="text-[clamp(4.4rem,13vw,6.4rem)] font-extrabold leading-[0.84] tracking-[-0.06em] tabular-nums text-[var(--primary)]"
          >
            {introDone ? minutesDisplay : '00'}
          </span>

          {(showSeconds || !use24Hour) && (
            <div className="mt-3 flex items-center gap-2 text-xs font-extrabold tracking-[0.14em] tabular-nums text-[var(--text-muted)]">
              {showSeconds && <span>{secondsDisplay}s</span>}
              {showSeconds && !use24Hour && <span aria-hidden="true">·</span>}
              {!use24Hour && <span className="text-[var(--primary)]">{period}</span>}
            </div>
          )}
        </div>
      </div>

      {/* Shape Toggle (Squircle / Pill) */}
      <div className="inline-flex items-center rounded-full border border-[var(--outline)]/55 bg-[var(--surface-2)]/85 p-1">
        <button
          type="button"
          onClick={() => setShape('squircle')}
          className={`min-h-[36px] rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
            shape === 'squircle'
              ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text)]'
          }`}
        >
          Squircle
        </button>
        <button
          type="button"
          onClick={() => setShape('pill')}
          className={`min-h-[36px] rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
            shape === 'pill'
              ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text)]'
          }`}
        >
          Pill
        </button>
      </div>
    </div>
  );
}
