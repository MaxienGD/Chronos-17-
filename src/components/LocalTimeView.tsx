import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { animate, AnimatePresence, motion, useMotionValue } from 'motion/react';
import { ArrowDown, Moon, MoonStar, Sun, Sunrise, Sunset } from 'lucide-react';
import { ClockFaceStyle, InterfaceSettings, UiStyle } from '../types/clock';
import { triggerHaptic } from '../utils/haptics';
import { computeSolarState } from '../utils/solar';
import { playGlassTap } from '../utils/sound';
import { DigitalLcdClock } from './CasioLcdClock';
import { ChronographClock } from './ChronographClock';
import { KineticHorizonCanvas } from './KineticHorizonCanvas';
import { PixelMinimalClock } from './PixelMinimalClock';
import { RollingTime } from './RollingTime';
import { SplitFlapBoardClock } from './SplitFlapBoardClock';
import { WorldClockView } from './WorldClockView';

interface LocalTimeViewProps {
  selectedCityIds: string[];
  use24Hour: boolean;
  showSeconds: boolean;
  clockFaceStyle: ClockFaceStyle;
  uiStyle: UiStyle;
  interfaceSettings: InterfaceSettings;
  resolvedTheme: 'dark' | 'light';
  liquidGlassUnlocked: boolean;
  hasActiveAlarm: boolean;
  onToggleShowSeconds: () => void;
  onEnterBedside: () => void;
  onUnlockLiquidGlass: () => void;
  onToggleLiquidGlass: () => void;
  onAddCity: (cityId: string) => void;
  onRemoveCity: (cityId: string) => void;
}

function getDayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  return Math.floor(diff / 86400000);
}

function getIsoWeek(date: Date): number {
  const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  return Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

function formatUtcOffset(date: Date): string {
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const hrs = String(Math.floor(abs / 60)).padStart(2, '0');
  const mins = String(abs % 60).padStart(2, '0');
  return `UTC${sign}${hrs}:${mins}`;
}

function getSolarPhase(hour: number): { label: string; icon: 'sunrise' | 'sun' | 'sunset' | 'moon' } {
  if (hour >= 5 && hour < 8) return { label: 'Morning Dawn', icon: 'sunrise' };
  if (hour >= 8 && hour < 12) return { label: 'Morning Light', icon: 'sun' };
  if (hour >= 12 && hour < 17) return { label: 'Afternoon Sun', icon: 'sun' };
  if (hour >= 17 && hour < 20) return { label: 'Golden Dusk', icon: 'sunset' };
  return { label: 'Night Sky', icon: 'moon' };
}

/** Generate a smooth 12-lobe Material 3 Expressive scalloped SVG path */
function createScallopedPath(cx: number, cy: number, baseR: number, amplitude: number, lobes = 12): string {
  const steps = 180;
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * Math.PI * 2;
    const r = baseR + amplitude * Math.cos(lobes * theta);
    const x = cx + r * Math.cos(theta);
    const y = cy + r * Math.sin(theta);
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return `${pts.join(' ')} Z`;
}

export function LocalTimeView({
  selectedCityIds,
  use24Hour,
  showSeconds,
  clockFaceStyle,
  uiStyle,
  interfaceSettings,
  resolvedTheme,
  liquidGlassUnlocked,
  hasActiveAlarm,
  onToggleShowSeconds,
  onEnterBedside,
  onUnlockLiquidGlass,
  onToggleLiquidGlass,
  onAddCity,
  onRemoveCity,
}: LocalTimeViewProps) {
  const isLiquidGlass = uiStyle === 'liquid-glass';
  const isNeumorphic = uiStyle === 'neumorphic';
  const isKineticHorizon = uiStyle === 'kinetic-horizon';
  const uid = useId().replace(/:/g, '');
  const [now, setNow] = useState<Date>(() => new Date());
  const [smoothSweep, setSmoothSweep] = useState<boolean>(() => {
    const saved = localStorage.getItem('chronos17_smooth_sweep');
    return saved === null ? true : saved === 'true';
  });

  useEffect(() => {
    localStorage.setItem('chronos17_smooth_sweep', String(smoothSweep));
  }, [smoothSweep]);

  // 3-Tap Analog Center Unlock State
  const centerTapCountRef = useRef<number>(0);
  const centerTapTimerRef = useRef<number | null>(null);
  const [centerRipples, setCenterRipples] = useState<{ id: number; step: number }[]>([]);
  const [centerHint, setCenterHint] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (centerTapTimerRef.current !== null) {
        window.clearTimeout(centerTapTimerRef.current);
      }
    };
  }, []);

  const handleAnalogCenterTap = useCallback(() => {
    if (centerTapTimerRef.current !== null) {
      window.clearTimeout(centerTapTimerRef.current);
    }

    const nextCount = centerTapCountRef.current + 1;
    centerTapCountRef.current = nextCount;

    const rippleId = Date.now() + Math.random();
    setCenterRipples((prev) => [...prev.slice(-3), { id: rippleId, step: nextCount }]);
    window.setTimeout(() => {
      setCenterRipples((prev) => prev.filter((r) => r.id !== rippleId));
    }, 850);

    if (nextCount === 1) {
      playGlassTap(1);
      triggerHaptic(10);
      setCenterHint(null);
    } else if (nextCount === 2) {
      playGlassTap(2);
      triggerHaptic(14);
      setCenterHint(liquidGlassUnlocked ? 'One more tap to switch style…' : 'One more tap…');
    } else if (nextCount >= 3) {
      centerTapCountRef.current = 0;
      setCenterHint(null);
      if (!liquidGlassUnlocked) {
        onUnlockLiquidGlass();
      } else {
        playGlassTap(3);
        onToggleLiquidGlass();
      }
      return;
    }

    centerTapTimerRef.current = window.setTimeout(() => {
      centerTapCountRef.current = 0;
      setCenterHint(null);
    }, 2200);
  }, [liquidGlassUnlocked, onUnlockLiquidGlass, onToggleLiquidGlass]);

  const regionalHubRef = useRef<HTMLDivElement | null>(null);
  const prevSecRef = useRef<number>(now.getSeconds());
  const cumulativeSecRef = useRef<number>(now.getSeconds());

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const introProgress = useMotionValue(prefersReducedMotion ? 1 : 0);
  const hourRotate = useMotionValue(0);
  const minuteRotate = useMotionValue(0);
  const secondRotate = useMotionValue(0);

  useEffect(() => {
    const d = new Date();
    prevSecRef.current = d.getSeconds();
    setNow(d);

    if (clockFaceStyle !== 'analog' || prefersReducedMotion) {
      introProgress.set(1);
      return;
    }

    introProgress.set(0);
    hourRotate.set(0);
    minuteRotate.set(0);
    secondRotate.set(0);

    const introControls = animate(introProgress, 1, {
      duration: 1.05,
      ease: [0.22, 1.06, 0.36, 1],
    });

    return () => introControls.stop();
  }, [clockFaceStyle, introProgress, hourRotate, minuteRotate, secondRotate, prefersReducedMotion]);

  useEffect(() => {
    let rafId: number;
    let activeSecondAnim: ReturnType<typeof animate> | null = null;
    let wasSpringReady = false;

    const tick = () => {
      const d = new Date();
      const h24 = d.getHours();
      const m = d.getMinutes();
      const s = d.getSeconds();
      const ms = d.getMilliseconds();
      const p = introProgress.get();

      if (s !== prevSecRef.current) {
        const diff = (s - prevSecRef.current + 60) % 60;
        cumulativeSecRef.current += diff;
        prevSecRef.current = s;
        setNow(d);

        if (!smoothSweep && clockFaceStyle === 'analog' && p >= 0.999) {
          activeSecondAnim?.stop();
          activeSecondAnim = animate(secondRotate, cumulativeSecRef.current * 6, {
            type: 'spring',
            stiffness: 500,
            damping: 19,
            mass: 0.55,
          });
        }
      }

      if (clockFaceStyle === 'analog') {
        const targetHour = ((h24 % 12) + m / 60 + s / 3600) * 30;
        const targetMinute = (m + s / 60) * 6;
        hourRotate.set(targetHour * p);
        minuteRotate.set(targetMinute * p);

        if (p < 0.999 || smoothSweep) {
          wasSpringReady = false;
          secondRotate.set((cumulativeSecRef.current + ms / 1000) * 6 * p);
        } else if (!wasSpringReady) {
          wasSpringReady = true;
          activeSecondAnim = animate(secondRotate, cumulativeSecRef.current * 6, {
            type: 'spring',
            stiffness: 460,
            damping: 24,
            mass: 0.6,
          });
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      activeSecondAnim?.stop();
    };
  }, [smoothSweep, introProgress, hourRotate, minuteRotate, secondRotate, clockFaceStyle]);

  const hours24 = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();

  const displayHour = use24Hour ? hours24 : hours24 % 12 || 12;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const pad = (n: number) => String(n).padStart(2, '0');
  const hoursStr = pad(displayHour);
  const minutesStr = pad(minutes);
  const secondsStr = pad(seconds);
  const timeString = showSeconds
    ? `${hoursStr}:${minutesStr}:${secondsStr}`
    : `${hoursStr}:${minutesStr}`;

  const timeZoneName = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local System';
    } catch {
      return 'Local System';
    }
  }, []);

  const longDate = useMemo(
    () =>
      now.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
    [now]
  );

  const utcOffset = formatUtcOffset(now);
  const dayOfYear = getDayOfYear(now);
  const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const daysInYear = isLeap(now.getFullYear()) ? 366 : 365;
  const isoWeek = getIsoWeek(now);
  const dayProgressPct = ((hours24 * 3600 + minutes * 60 + seconds) / 86400) * 100;
  const solar = getSolarPhase(hours24);

  const horizonSolar = useMemo(
    () =>
      computeSolarState(now, {
        overrideHourDecimal:
          interfaceSettings.horizonTimeMode === 'custom'
            ? interfaceSettings.horizonCustomHour
            : null,
        warmthPct: interfaceSettings.horizonWarmth,
        resolvedTheme,
      }),
    [
      now,
      interfaceSettings.horizonTimeMode,
      interfaceSettings.horizonCustomHour,
      interfaceSettings.horizonWarmth,
      resolvedTheme,
    ]
  );

  const scallopedPath = useMemo(() => createScallopedPath(140, 140, 122, 6.5, 12), []);

  const solarPhaseHour = isKineticHorizon ? horizonSolar.hourDecimal : hours24;
  const SolarIcon =
    solarPhaseHour >= 5 && solarPhaseHour < 8
      ? Sunrise
      : solarPhaseHour >= 17 && solarPhaseHour < 20
        ? Sunset
        : solarPhaseHour >= 20 || solarPhaseHour < 5
          ? Moon
          : Sun;

  const scrollToRegionalHub = () => {
    regionalHubRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const kineticCardStyle = isKineticHorizon
    ? ({
        '--text': horizonSolar.palette.inkPrimary,
        '--text-muted': horizonSolar.palette.inkMuted,
        '--surface-2': horizonSolar.palette.cardSurface,
        '--outline': horizonSolar.palette.cardBorder,
        borderColor: horizonSolar.palette.cardBorder,
      } as React.CSSProperties)
    : undefined;

  return (
    <div className="space-y-10">
      {/* Initial Full-Viewport Local Clock Stage */}
      <div className="min-h-[calc(100dvh-7.5rem)] flex flex-col justify-center py-2 sm:py-4">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          style={kineticCardStyle}
          className="relative overflow-hidden rounded-[28px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/85 p-5 sm:p-9 space-y-7"
        >
          {/* Real-Time Kinetic Sand / Horizon Solar Background */}
          {isKineticHorizon ? (
            <KineticHorizonCanvas
              variant="card"
              solarStateOverride={horizonSolar}
              drift={interfaceSettings.horizonDrift}
              grain={interfaceSettings.horizonGrain}
              resolvedTheme={resolvedTheme}
            />
          ) : (
            <div
              className="pointer-events-none absolute -top-28 -right-28 h-80 w-80 rounded-full opacity-15 blur-3xl transition-colors duration-500"
              style={{ background: 'radial-gradient(circle, var(--primary) 0%, transparent 70%)' }}
            />
          )}

          {/* Top Bar inside Card: Context + Clock Face Picker + Format/Bedside */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)]">
              <SolarIcon className="h-4 w-4 shrink-0 text-[var(--primary)]" />
              <span className="text-[var(--text)]">Local Time</span>
              <span aria-hidden="true">·</span>
              <span>{isKineticHorizon ? horizonSolar.phaseLabel : solar.label}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onToggleShowSeconds}
                className={`min-h-[42px] rounded-full border px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  showSeconds
                    ? 'border-[var(--primary)]/50 bg-[var(--primary-container)]/80 text-[var(--on-primary-container)]'
                    : 'border-[var(--outline)]/55 bg-[var(--surface-2)]/85 text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                {showSeconds ? 'Sec On' : 'Sec Off'}
              </button>

              <button
                type="button"
                onClick={onEnterBedside}
                aria-label="Enter Bedside full-screen dim mode"
                className="min-h-[42px] rounded-full border border-[var(--outline)]/55 bg-[var(--surface-2)]/85 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--primary)]/60 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <MoonStar className="h-3.5 w-3.5 text-[var(--primary)]" />
                <span>Bedside</span>
              </button>
            </div>
          </div>

          {/* Clock Face Body */}
          <AnimatePresence mode="wait">
            {clockFaceStyle === 'analog' && (
              <motion.div
                key="face-analog"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-[300px_1fr]"
              >
                {/* Left: Expressive Animated Analog Clock */}
                <div className="flex flex-col items-center">
                  <div className="relative flex h-[252px] w-[252px] sm:h-[288px] sm:w-[288px] items-center justify-center">
                    {/* Neumorphic Recessed Concave Watch Well */}
                    {isNeumorphic && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-[11.5%] rounded-full"
                        style={{
                          background: 'var(--surface-1)',
                          boxShadow: 'var(--neu-shadow-in-deep)',
                        }}
                      />
                    )}

                    <svg
                      viewBox="0 0 280 280"
                      className="h-full w-full overflow-visible"
                      role="img"
                      aria-label={`Analog clock showing ${timeString} ${use24Hour ? '' : period}`}
                    >
                      <defs>
                        <linearGradient id={`${uid}-lg-bezel`} x1="15%" y1="10%" x2="88%" y2="92%">
                          <stop offset="0%" stopColor="rgba(255,255,255,0.34)" />
                          <stop offset="48%" stopColor="rgba(255,255,255,0.08)" />
                          <stop offset="100%" stopColor="rgba(255,255,255,0.2)" />
                        </linearGradient>
                        <radialGradient id={`${uid}-lg-lens`} cx="36%" cy="30%" r="72%">
                          <stop offset="0%" stopColor="rgba(255,255,255,0.26)" />
                          <stop offset="55%" stopColor="rgba(255,255,255,0.06)" />
                          <stop offset="100%" stopColor="rgba(0,0,0,0.08)" />
                        </radialGradient>
                        <linearGradient id={`${uid}-lg-glare`} x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="rgba(255,255,255,0.52)" />
                          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
                        </linearGradient>
                        <filter id={`${uid}-neu-bezel`} x="-20%" y="-20%" width="140%" height="140%">
                          <feDropShadow dx="5" dy="5" stdDeviation="4.5" floodColor="rgba(0,0,0,0.24)" />
                          <feDropShadow dx="-4" dy="-4" stdDeviation="4" floodColor="rgba(255,255,255,0.18)" />
                        </filter>
                        <filter id={`${uid}-neu-hand`} x="-35%" y="-20%" width="170%" height="140%">
                          <feDropShadow dx="2.2" dy="3.2" stdDeviation="2.2" floodColor="rgba(0,0,0,0.3)" />
                        </filter>
                      </defs>

                      <motion.path
                        d={scallopedPath}
                        fill={
                          isNeumorphic
                            ? 'var(--surface-1)'
                            : isLiquidGlass
                              ? `url(#${uid}-lg-bezel)`
                              : isKineticHorizon
                                ? horizonSolar.palette.cardSurface
                                : 'var(--surface-2)'
                        }
                        stroke={
                          isNeumorphic
                            ? 'rgba(255,255,255,0.12)'
                            : isLiquidGlass
                              ? 'rgba(255,255,255,0.38)'
                              : isKineticHorizon
                                ? horizonSolar.palette.cardBorder
                                : 'var(--outline)'
                        }
                        strokeWidth={isLiquidGlass || isKineticHorizon ? '1.35' : '1'}
                        strokeOpacity={isNeumorphic ? '0.45' : isLiquidGlass || isKineticHorizon ? '0.85' : '0.6'}
                        filter={isNeumorphic ? `url(#${uid}-neu-bezel)` : undefined}
                        animate={{ rotate: 360 }}
                        transition={{ duration: 120, repeat: Infinity, ease: 'linear' }}
                        style={{ transformOrigin: '50% 50%', transformBox: 'fill-box' }}
                      />

                      <circle
                        cx="140"
                        cy="140"
                        r="108"
                        fill={
                          isNeumorphic
                            ? 'transparent'
                            : isLiquidGlass
                              ? `url(#${uid}-lg-lens)`
                              : isKineticHorizon
                                ? horizonSolar.palette.isNightSky
                                  ? 'rgba(8, 12, 30, 0.34)'
                                  : 'rgba(255, 252, 245, 0.24)'
                                : 'var(--surface-1)'
                        }
                        stroke={
                          isNeumorphic
                            ? 'transparent'
                            : isLiquidGlass
                              ? 'rgba(255,255,255,0.44)'
                              : isKineticHorizon
                                ? horizonSolar.palette.cardBorder
                                : 'var(--outline)'
                        }
                        strokeWidth={isLiquidGlass ? '1.2' : '0.75'}
                        opacity={isLiquidGlass ? '0.92' : isKineticHorizon ? '0.88' : '0.65'}
                      />

                      {isLiquidGlass && (
                        <>
                          <path
                            d="M 55 112 A 92 92 0 0 1 196 54"
                            fill="none"
                            stroke={`url(#${uid}-lg-glare)`}
                            strokeWidth="6"
                            strokeLinecap="round"
                            opacity="0.7"
                          />
                          <circle
                            cx="140"
                            cy="140"
                            r="103"
                            fill="none"
                            stroke="rgba(255,255,255,0.16)"
                            strokeWidth="0.75"
                          />
                        </>
                      )}

                      {Array.from({ length: 12 }).map((_, idx) => {
                        const angle = (idx * 30 * Math.PI) / 180;
                        const isMajor = idx % 3 === 0;
                        const rOuter = 99;
                        const rInner = isMajor ? 87 : 93;
                        const x1 = 140 + rInner * Math.sin(angle);
                        const y1 = 140 - rInner * Math.cos(angle);
                        const x2 = 140 + rOuter * Math.sin(angle);
                        const y2 = 140 - rOuter * Math.cos(angle);
                        return (
                          <line
                            key={idx}
                            x1={x1}
                            y1={y1}
                            x2={x2}
                            y2={y2}
                            stroke={isMajor ? 'var(--primary)' : 'var(--text-muted)'}
                            strokeWidth={
                              isNeumorphic
                                ? isMajor
                                  ? 3.4
                                  : 1.9
                                : isMajor
                                  ? 2.8
                                  : 1.5
                            }
                            strokeLinecap="round"
                            opacity={isMajor ? 0.95 : isLiquidGlass || isNeumorphic ? 0.55 : 0.4}
                          />
                        );
                      })}
                    </svg>

                    {/* Hour Hand Overlay */}
                    <motion.div
                      style={{ rotate: hourRotate }}
                      className="pointer-events-none absolute inset-0"
                    >
                      <svg viewBox="0 0 280 280" className="h-full w-full overflow-visible">
                        <rect
                          x="135.2"
                          y="76"
                          width="9.6"
                          height="70"
                          rx="4.8"
                          fill={isLiquidGlass ? 'rgba(255,255,255,0.22)' : 'var(--text)'}
                          stroke={isLiquidGlass ? 'var(--text)' : 'none'}
                          strokeWidth={isLiquidGlass ? '1.5' : '0'}
                          strokeOpacity={isLiquidGlass ? '0.88' : '0'}
                          filter={isNeumorphic ? `url(#${uid}-neu-hand)` : undefined}
                        />
                        {isLiquidGlass && (
                          <line
                            x1="140"
                            y1="82"
                            x2="140"
                            y2="136"
                            stroke="rgba(255,255,255,0.62)"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                          />
                        )}
                      </svg>
                    </motion.div>

                    {/* Minute Hand Overlay */}
                    <motion.div
                      style={{ rotate: minuteRotate }}
                      className="pointer-events-none absolute inset-0"
                    >
                      <svg viewBox="0 0 280 280" className="h-full w-full overflow-visible">
                        <rect
                          x="136.8"
                          y="48"
                          width="6.4"
                          height="98"
                          rx="3.2"
                          fill="var(--primary)"
                          fillOpacity={isLiquidGlass ? '0.78' : '1'}
                          stroke={isLiquidGlass ? 'rgba(255,255,255,0.7)' : 'none'}
                          strokeWidth={isLiquidGlass ? '0.9' : '0'}
                          filter={isNeumorphic ? `url(#${uid}-neu-hand)` : undefined}
                        />
                      </svg>
                    </motion.div>

                    {/* Second Hand Overlay */}
                    <motion.div
                      style={{ rotate: secondRotate }}
                      className="pointer-events-none absolute inset-0"
                    >
                      <svg viewBox="0 0 280 280" className="h-full w-full overflow-visible">
                        <line
                          x1="140"
                          y1="162"
                          x2="140"
                          y2="40"
                          stroke="var(--tertiary)"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          filter={isNeumorphic ? `url(#${uid}-neu-hand)` : undefined}
                        />
                        <circle
                          cx="140"
                          cy="40"
                          r={isLiquidGlass || isNeumorphic ? '4' : '3.2'}
                          fill="var(--tertiary)"
                          stroke={isLiquidGlass ? 'rgba(255,255,255,0.85)' : 'none'}
                          strokeWidth={isLiquidGlass ? '1' : '0'}
                        />
                      </svg>
                    </motion.div>

                    {/* Interactive Center Cap Hitbox (Tap 3x to Unlock / Toggle Liquid Glass) */}
                    <button
                      type="button"
                      onClick={handleAnalogCenterTap}
                      aria-label="Analog clock center"
                      className="absolute left-1/2 top-1/2 z-30 h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                    >
                      {centerRipples.map((r) => (
                        <motion.span
                          key={r.id}
                          initial={{ scale: 0.4, opacity: 0.9 }}
                          animate={{ scale: r.step >= 3 ? 4.4 : 2.8, opacity: 0 }}
                          transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
                          className="pointer-events-none absolute inset-0 rounded-full border-2 border-[var(--primary)]"
                          style={{
                            boxShadow: '0 0 14px var(--glow)',
                          }}
                        />
                      ))}

                      <span
                        className={`relative flex items-center justify-center rounded-full transition-transform duration-150 active:scale-85 ${
                          isNeumorphic
                            ? 'h-5 w-5'
                            : isLiquidGlass
                              ? 'h-4 w-4 border border-white/80 shadow-[0_0_12px_var(--glow)]'
                              : 'h-3.5 w-3.5 bg-[var(--primary)]'
                        }`}
                        style={
                          isNeumorphic
                            ? {
                                background: 'var(--surface-1)',
                                boxShadow: 'var(--neu-shadow-btn)',
                              }
                            : isLiquidGlass
                              ? {
                                  background:
                                    'radial-gradient(circle at 32% 30%, rgba(255,255,255,0.95) 0%, var(--primary) 55%, rgba(255,255,255,0.4) 100%)',
                                }
                              : undefined
                        }
                      >
                        <span
                          className={`rounded-full ${
                            isNeumorphic
                              ? 'h-2 w-2 bg-[var(--primary)]'
                              : isLiquidGlass
                                ? 'h-1.5 w-1.5 bg-white/90'
                                : 'h-1.5 w-1.5 bg-[var(--bg)]'
                          }`}
                        />
                      </span>
                    </button>
                  </div>

                  {/* Subtle center-tap hint (appears only after tap 2) */}
                  <div className="mt-1.5 h-4 flex items-center justify-center">
                    <AnimatePresence>
                      {centerHint && (
                        <motion.span
                          initial={{ opacity: 0, y: 2 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="text-[11px] font-semibold text-[var(--primary)]"
                        >
                          {centerHint}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Second-hand motion toggle */}
                  <div className="mt-2 inline-flex items-center rounded-full border border-[var(--outline)]/55 bg-[var(--surface-2)]/80 p-1">
                    <button
                      type="button"
                      onClick={() => setSmoothSweep(true)}
                      className={`min-h-[36px] rounded-full px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        smoothSweep
                          ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      Sweep
                    </button>
                    <button
                      type="button"
                      onClick={() => setSmoothSweep(false)}
                      className={`min-h-[36px] rounded-full px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        !smoothSweep
                          ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      Spring Tick
                    </button>
                  </div>
                </div>

                {/* Right: Digital Odometer & Context */}
                <div className="flex flex-col justify-between gap-7">
                  <div>
                    <div className="flex items-baseline gap-3 flex-wrap">
                      <RollingTime
                        value={timeString}
                        className="text-[clamp(2.9rem,7.2vw,4.7rem)] font-extrabold tracking-[-0.04em] leading-none text-[var(--text)]"
                      />
                      {!use24Hour && (
                        <motion.span
                          key={period}
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="text-xl sm:text-2xl font-bold text-[var(--primary)] tracking-tight"
                        >
                          {period}
                        </motion.span>
                      )}
                    </div>

                    <p className="mt-3 text-lg font-semibold text-[var(--text)]">
                      {longDate}
                    </p>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[var(--text-muted)]">
                      <span>{timeZoneName.replace(/_/g, ' ')}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular text-[var(--primary)]">{utcOffset}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Day {dayOfYear}/{daysInYear}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Week {isoWeek}</span>
                    </div>
                  </div>

                  {/* 24-Hour Daylight Progress */}
                  <div className="space-y-2.5 pt-4 border-t border-[var(--outline)]/40">
                    <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
                      <span>Daylight progress</span>
                      <span className="tabular-nums font-bold text-[var(--text)]">
                        {dayProgressPct.toFixed(1)}%
                      </span>
                    </div>

                    <div
                      className={`relative w-full rounded-full overflow-hidden ${
                        isNeumorphic
                          ? 'h-3.5 p-[2px]'
                          : isLiquidGlass
                            ? 'h-3 bg-white/15 border border-white/25 shadow-[inset_0_1px_3px_rgba(0,0,0,0.22)]'
                            : 'h-2 bg-[var(--surface-3)]'
                      }`}
                      style={
                        isNeumorphic
                          ? {
                              background: 'var(--surface-1)',
                              boxShadow: 'var(--neu-shadow-in)',
                            }
                          : undefined
                      }
                    >
                      <motion.div
                        className="relative h-full rounded-full"
                        style={{
                          width: `${Math.max(2, dayProgressPct)}%`,
                          background: isLiquidGlass
                            ? 'linear-gradient(90deg, color-mix(in srgb, var(--primary-container) 80%, white 20%), var(--primary))'
                            : 'linear-gradient(90deg, var(--primary-container), var(--primary))',
                          boxShadow:
                            isNeumorphic || isLiquidGlass ? '0 0 12px var(--glow)' : undefined,
                        }}
                        transition={{ ease: 'linear', duration: 0.2 }}
                      >
                        {(isLiquidGlass || isNeumorphic) && (
                          <span className="pointer-events-none absolute inset-x-1 top-[1px] h-[35%] rounded-full bg-white/40" />
                        )}
                      </motion.div>
                    </div>

                    <div className="flex justify-between text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
                      <span>00:00</span>
                      <span>12:00</span>
                      <span>24:00</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {clockFaceStyle === 'split-flap' && (
              <motion.div
                key="face-split-flap"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="relative z-10 space-y-6 py-2"
              >
                <SplitFlapBoardClock
                  timeString={timeString}
                  period={period}
                  use24Hour={use24Hour}
                  date={now}
                  timeZoneName={timeZoneName}
                  utcOffset={utcOffset}
                />

                <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs font-medium text-[var(--text-muted)]">
                  <span className="text-[var(--text)] font-semibold">{longDate}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Day {dayOfYear}/{daysInYear}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Week {isoWeek}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{dayProgressPct.toFixed(1)}% daylight</span>
                </div>
              </motion.div>
            )}

            {clockFaceStyle === 'digital' && (
              <motion.div
                key="face-digital"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="relative z-10 space-y-6 py-2"
              >
                <DigitalLcdClock
                  hoursDisplay={hoursStr}
                  minutesDisplay={minutesStr}
                  secondsDisplay={secondsStr}
                  period={period}
                  use24Hour={use24Hour}
                  showSeconds={showSeconds}
                  date={now}
                  hasActiveAlarm={hasActiveAlarm}
                />

                <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs font-medium text-[var(--text-muted)]">
                  <span className="text-[var(--text)] font-semibold">{longDate}</span>
                  <span aria-hidden="true">·</span>
                  <span>{timeZoneName.replace(/_/g, ' ')}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-[var(--primary)]">{utcOffset}</span>
                </div>
              </motion.div>
            )}

            {clockFaceStyle === 'pixel-minimal' && (
              <motion.div
                key="face-pixel-minimal"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="relative z-10 space-y-6 py-2"
              >
                <PixelMinimalClock
                  hoursDisplay={hoursStr}
                  minutesDisplay={minutesStr}
                  secondsDisplay={secondsStr}
                  period={period}
                  use24Hour={use24Hour}
                  showSeconds={showSeconds}
                />

                <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs font-medium text-[var(--text-muted)]">
                  <span className="text-[var(--text)] font-semibold">{longDate}</span>
                  <span aria-hidden="true">·</span>
                  <span>{timeZoneName.replace(/_/g, ' ')}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-[var(--primary)]">{utcOffset}</span>
                </div>
              </motion.div>
            )}

            {clockFaceStyle === 'chronograph' && (
              <motion.div
                key="face-chronograph"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="relative z-10 space-y-6 py-2"
              >
                <ChronographClock use24Hour={use24Hour} showSeconds={showSeconds} />

                <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs font-medium text-[var(--text-muted)]">
                  <span className="text-[var(--text)] font-semibold">{longDate}</span>
                  <span aria-hidden="true">·</span>
                  <span>{timeZoneName.replace(/_/g, ' ')}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-[var(--primary)]">{utcOffset}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Animated "World Clock ↓" Scroll Cue Pill at Bottom of Card */}
          <div className="relative z-10 pt-2 flex justify-center">
            <motion.button
              type="button"
              onClick={scrollToRegionalHub}
              whileHover={{ y: 1 }}
              whileTap={{ scale: 0.96 }}
              className="min-h-[40px] rounded-full border border-[var(--outline)]/55 bg-[var(--surface-2)]/85 px-4 inline-flex items-center gap-2 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--primary)] hover:border-[var(--primary)]/50 transition-colors cursor-pointer"
            >
              <span>World Clock</span>
              <motion.span
                animate={{ y: [0, 3, 0] }}
                transition={{ duration: 1.7, repeat: Infinity, ease: 'easeInOut' }}
                className="inline-flex text-[var(--primary)]"
                aria-hidden="true"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </motion.span>
            </motion.button>
          </div>
        </motion.section>
      </div>

      {/* Scrollable Regional World Clock Hub */}
      <div ref={regionalHubRef} className="scroll-mt-6 pt-2">
        <WorldClockView
          selectedCityIds={selectedCityIds}
          use24Hour={use24Hour}
          onAddCity={onAddCity}
          onRemoveCity={onRemoveCity}
        />
      </div>
    </div>
  );
}
