import { useEffect, useMemo, useRef, useState } from 'react';
import { animate, motion, useMotionValue } from 'motion/react';
import { ChevronDown, Moon, MoonStar, Sun, Sunrise, Sunset } from 'lucide-react';
import { RollingTime } from './RollingTime';
import { WorldClockView } from './WorldClockView';

interface LocalTimeViewProps {
  selectedCityIds: string[];
  use24Hour: boolean;
  showSeconds: boolean;
  onChangeUse24Hour: (use24: boolean) => void;
  onToggleShowSeconds: () => void;
  onEnterBedside: () => void;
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
  onChangeUse24Hour,
  onToggleShowSeconds,
  onEnterBedside,
  onAddCity,
  onRemoveCity,
}: LocalTimeViewProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [smoothSweep, setSmoothSweep] = useState<boolean>(() => {
    const saved = localStorage.getItem('chronos17_smooth_sweep');
    return saved === null ? true : saved === 'true';
  });

  useEffect(() => {
    localStorage.setItem('chronos17_smooth_sweep', String(smoothSweep));
  }, [smoothSweep]);

  const regionalHubRef = useRef<HTMLDivElement | null>(null);
  const prevSecRef = useRef<number>(now.getSeconds());
  const cumulativeSecRef = useRef<number>(now.getSeconds());
  const secondRotate = useMotionValue(
    (now.getSeconds() + now.getMilliseconds() / 1000) * 6
  );

  useEffect(() => {
    let rafId: number;
    let activeAnimation: ReturnType<typeof animate> | null = null;

    if (!smoothSweep) {
      activeAnimation = animate(secondRotate, cumulativeSecRef.current * 6, {
        type: 'spring',
        stiffness: 460,
        damping: 24,
        mass: 0.6,
      });
    }

    const tick = () => {
      const d = new Date();
      const s = d.getSeconds();
      const ms = d.getMilliseconds();

      if (s !== prevSecRef.current) {
        const diff = (s - prevSecRef.current + 60) % 60;
        cumulativeSecRef.current += diff;
        prevSecRef.current = s;
        setNow(d);

        if (!smoothSweep) {
          activeAnimation?.stop();
          activeAnimation = animate(secondRotate, cumulativeSecRef.current * 6, {
            type: 'spring',
            stiffness: 500,
            damping: 19,
            mass: 0.55,
          });
        }
      }

      if (smoothSweep) {
        secondRotate.set((cumulativeSecRef.current + ms / 1000) * 6);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      activeAnimation?.stop();
    };
  }, [smoothSweep, secondRotate]);

  const hours24 = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();

  const minuteAngle = (minutes + seconds / 60) * 6;
  const hourAngle = ((hours24 % 12) + minutes / 60 + seconds / 3600) * 30;

  const displayHour = use24Hour ? hours24 : hours24 % 12 || 12;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const pad = (n: number) => String(n).padStart(2, '0');
  const timeString = showSeconds
    ? `${pad(displayHour)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(displayHour)}:${pad(minutes)}`;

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

  const scallopedPath = useMemo(() => createScallopedPath(140, 140, 122, 6.5, 12), []);

  const SolarIcon =
    solar.icon === 'sunrise'
      ? Sunrise
      : solar.icon === 'sunset'
        ? Sunset
        : solar.icon === 'moon'
          ? Moon
          : Sun;

  const scrollToRegionalHub = () => {
    regionalHubRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-10">
      {/* Initial Full-Viewport Local Clock Stage */}
      <div className="min-h-[calc(100dvh-7.5rem)] flex flex-col justify-center py-2 sm:py-4">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          className="relative overflow-hidden rounded-[28px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/85 p-6 sm:p-10"
        >
          {/* Ambient radial aura */}
          <div
            className="pointer-events-none absolute -top-28 -right-28 h-80 w-80 rounded-full opacity-15 blur-3xl transition-colors duration-500"
            style={{ background: 'radial-gradient(circle, var(--primary) 0%, transparent 70%)' }}
          />

          <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-[310px_1fr]">
            {/* Left: Expressive Animated Analog Clock */}
            <div className="flex flex-col items-center">
              <div className="relative flex h-[260px] w-[260px] sm:h-[296px] sm:w-[296px] items-center justify-center">
                <svg
                  viewBox="0 0 280 280"
                  className="h-full w-full overflow-visible"
                  role="img"
                  aria-label={`Analog clock showing ${timeString} ${use24Hour ? '' : period}`}
                >
                  {/* Outer rotating scalloped M3 bezel */}
                  <motion.path
                    d={scallopedPath}
                    fill="var(--surface-2)"
                    stroke="var(--outline)"
                    strokeWidth="1"
                    strokeOpacity="0.6"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 120, repeat: Infinity, ease: 'linear' }}
                    style={{ transformOrigin: '50% 50%', transformBox: 'fill-box' }}
                  />

                  {/* Inner dial */}
                  <circle
                    cx="140"
                    cy="140"
                    r="108"
                    fill="var(--surface-1)"
                    stroke="var(--outline)"
                    strokeWidth="0.75"
                    opacity="0.65"
                  />

                  {/* 12 Hour Markers */}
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
                        strokeWidth={isMajor ? 2.8 : 1.5}
                        strokeLinecap="round"
                        opacity={isMajor ? 0.95 : 0.4}
                      />
                    );
                  })}

                  {/* Hour Hand */}
                  <g transform={`rotate(${hourAngle} 140 140)`}>
                    <rect
                      x="135.2"
                      y="76"
                      width="9.6"
                      height="70"
                      rx="4.8"
                      fill="var(--text)"
                    />
                  </g>

                  {/* Minute Hand */}
                  <g transform={`rotate(${minuteAngle} 140 140)`}>
                    <rect
                      x="136.8"
                      y="48"
                      width="6.4"
                      height="98"
                      rx="3.2"
                      fill="var(--primary)"
                    />
                  </g>
                </svg>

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
                    />
                    <circle cx="140" cy="40" r="3.2" fill="var(--tertiary)" />
                    <circle cx="140" cy="140" r="6.5" fill="var(--primary)" />
                    <circle cx="140" cy="140" r="2.5" fill="var(--bg)" />
                  </svg>
                </motion.div>
              </div>

              {/* Second-hand motion toggle */}
              <div className="mt-4 inline-flex items-center rounded-full border border-[var(--outline)]/55 bg-[var(--surface-2)]/80 p-1">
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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)]">
                  <SolarIcon className="h-4 w-4 shrink-0 text-[var(--primary)]" />
                  <span className="text-[var(--text)]">Local Time</span>
                  <span aria-hidden="true">·</span>
                  <span>{solar.label}</span>
                </div>

                {/* Format & Bedside Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-full border border-[var(--outline)]/55 bg-[var(--surface-2)]/80 p-1">
                    <button
                      type="button"
                      onClick={() => onChangeUse24Hour(false)}
                      className={`min-h-[34px] rounded-full px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        !use24Hour
                          ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      12h
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeUse24Hour(true)}
                      className={`min-h-[34px] rounded-full px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        use24Hour
                          ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      24h
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={onToggleShowSeconds}
                    className={`min-h-[42px] rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      showSeconds
                        ? 'border-[var(--primary)]/50 bg-[var(--primary-container)]/80 text-[var(--on-primary-container)]'
                        : 'border-[var(--outline)]/55 bg-[var(--surface-2)]/80 text-[var(--text-muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {showSeconds ? 'Sec On' : 'Sec Off'}
                  </button>

                  <button
                    type="button"
                    onClick={onEnterBedside}
                    aria-label="Enter Bedside full-screen dim mode"
                    className="min-h-[42px] rounded-full border border-[var(--outline)]/55 bg-[var(--surface-2)]/80 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--primary)]/60 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    <MoonStar className="h-3.5 w-3.5 text-[var(--primary)]" />
                    <span>Bedside</span>
                  </button>
                </div>
              </div>

              {/* Giant Spring Odometer Readout */}
              <div>
                <div className="flex items-baseline gap-3 flex-wrap">
                  <RollingTime
                    value={timeString}
                    className="text-[clamp(3rem,7.5vw,4.9rem)] font-extrabold tracking-[-0.04em] leading-none text-[var(--text)]"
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

                <div className="relative h-2 w-full rounded-full bg-[var(--surface-3)] overflow-hidden">
                  <motion.div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(2, dayProgressPct)}%`,
                      background: 'linear-gradient(90deg, var(--primary-container), var(--primary))',
                    }}
                    transition={{ ease: 'linear', duration: 0.2 }}
                  />
                </div>

                <div className="flex justify-between text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
                  <span>00:00</span>
                  <span>12:00</span>
                  <span>24:00</span>
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Scroll Cue to Regional Hub */}
        <div className="mt-5 flex justify-center">
          <motion.button
            type="button"
            onClick={scrollToRegionalHub}
            whileHover={{ y: 2 }}
            whileTap={{ scale: 0.96 }}
            className="min-h-[44px] px-4 rounded-full inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--primary)] hover:bg-[var(--surface-1)]/70 transition-colors cursor-pointer"
          >
            <span>Regional Hub</span>
            <ChevronDown className="h-4 w-4" />
          </motion.button>
        </div>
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
