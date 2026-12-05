import { useEffect, useRef, useState } from 'react';

interface ChronographClockProps {
  use24Hour: boolean;
  showSeconds: boolean;
}

function describeRingArc(r: number, fraction: number): { circumference: number; offset: number } {
  const circumference = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, fraction));
  return {
    circumference,
    offset: circumference * (1 - clamped),
  };
}

function getMarkerXY(r: number, fraction: number): { x: number; y: number } {
  const angle = fraction * Math.PI * 2 - Math.PI / 2;
  return {
    x: 140 + r * Math.cos(angle),
    y: 140 + r * Math.sin(angle),
  };
}

export function ChronographClock({ use24Hour, showSeconds }: ChronographClockProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const mountTimeRef = useRef<number>(typeof performance !== 'undefined' ? performance.now() : 0);
  const [introProgress, setIntroProgress] = useState<number>(prefersReducedMotion ? 1 : 0);

  useEffect(() => {
    if (prefersReducedMotion) {
      const id = window.setInterval(() => setNow(new Date()), 1000);
      return () => window.clearInterval(id);
    }

    mountTimeRef.current = performance.now();
    let rafId: number;
    const INTRO_DURATION = 1050;

    const loop = (ts: number) => {
      setNow(new Date());
      const elapsed = ts - mountTimeRef.current;
      if (elapsed < INTRO_DURATION) {
        const t = Math.max(0, Math.min(1, elapsed / INTRO_DURATION));
        const eased = 1 - Math.pow(1 - t, 3);
        setIntroProgress(eased);
      } else {
        setIntroProgress(1);
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [prefersReducedMotion]);

  const h24 = now.getHours();
  const m = now.getMinutes();
  const s = now.getSeconds();
  const ms = prefersReducedMotion ? 0 : now.getMilliseconds();

  const secFraction = ((s + ms / 1000) / 60) * introProgress;
  const minFraction = ((m + s / 60) / 60) * introProgress;
  const hourFraction =
    (use24Hour
      ? (h24 + m / 60 + s / 3600) / 24
      : ((h24 % 12) + m / 60 + s / 3600) / 12) * introProgress;

  const secArc = describeRingArc(120, secFraction);
  const minArc = describeRingArc(94, minFraction);
  const hourArc = describeRingArc(68, hourFraction);

  const secPos = getMarkerXY(120, secFraction);
  const minPos = getMarkerXY(94, minFraction);
  const hourPos = getMarkerXY(68, hourFraction);

  const displayHour = use24Hour ? h24 : h24 % 12 || 12;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const pad = (n: number) => String(n).padStart(2, '0');
  const hh = pad(displayHour);
  const mm = pad(m);
  const ss = pad(s);

  const radarAngleDeg = secFraction * 360;

  return (
    <div className="flex flex-col items-center gap-4 py-1">
      <div className="relative h-[268px] w-[268px] sm:h-[304px] sm:w-[304px] flex items-center justify-center select-none">
        <svg
          viewBox="0 0 280 280"
          className="h-full w-full overflow-visible"
          role="img"
          aria-label={`Chronograph radar clock showing ${hh}:${mm}${showSeconds ? `:${ss}` : ''} ${use24Hour ? '24-hour' : period}`}
        >
          <defs>
            <linearGradient id="radarConeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.24" />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Radar Background Disc */}
          <circle
            cx="140"
            cy="140"
            r="132"
            fill="var(--surface-2)"
            stroke="var(--outline)"
            strokeOpacity="0.45"
            strokeWidth="1"
          />

          {/* Crosshair Axes */}
          <line x1="140" y1="12" x2="140" y2="268" stroke="var(--outline)" strokeOpacity="0.28" strokeDasharray="3 4" />
          <line x1="12" y1="140" x2="268" y2="140" stroke="var(--outline)" strokeOpacity="0.28" strokeDasharray="3 4" />

          {/* Sweeping Radar Reticle Beam */}
          <g transform={`rotate(${radarAngleDeg} 140 140)`}>
            <path
              d="M 140 140 L 140 18 A 122 122 0 0 0 79 34 Z"
              fill="url(#radarConeGrad)"
            />
            <line
              x1="140"
              y1="140"
              x2="140"
              y2="16"
              stroke="var(--primary)"
              strokeOpacity="0.35"
              strokeWidth="1.2"
            />
          </g>

          {/* 60 Perimeter Radar Ticks */}
          {Array.from({ length: 60 }).map((_, idx) => {
            const angle = (idx * 6 * Math.PI) / 180;
            const isMajor = idx % 5 === 0;
            const rOuter = 131;
            const rInner = isMajor ? 124.5 : 127.5;
            return (
              <line
                key={idx}
                x1={140 + rInner * Math.sin(angle)}
                y1={140 - rInner * Math.cos(angle)}
                x2={140 + rOuter * Math.sin(angle)}
                y2={140 - rOuter * Math.cos(angle)}
                stroke={isMajor ? 'var(--text-muted)' : 'var(--outline)'}
                strokeWidth={isMajor ? 1.5 : 1}
                strokeOpacity={isMajor ? 0.7 : 0.4}
              />
            );
          })}

          {/* Track Rings */}
          <circle cx="140" cy="140" r="120" fill="none" stroke="var(--surface-3)" strokeWidth="7" />
          <circle cx="140" cy="140" r="94" fill="none" stroke="var(--surface-3)" strokeWidth="7" />
          <circle cx="140" cy="140" r="68" fill="none" stroke="var(--surface-3)" strokeWidth="7" />

          {/* Outer Ring: Seconds */}
          <circle
            cx="140"
            cy="140"
            r="120"
            fill="none"
            stroke="var(--tertiary)"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={secArc.circumference}
            strokeDashoffset={secArc.offset}
            transform="rotate(-90 140 140)"
          />
          <circle cx={secPos.x} cy={secPos.y} r="5" fill="var(--tertiary)" />

          {/* Middle Ring: Minutes */}
          <circle
            cx="140"
            cy="140"
            r="94"
            fill="none"
            stroke="var(--primary)"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={minArc.circumference}
            strokeDashoffset={minArc.offset}
            transform="rotate(-90 140 140)"
          />
          <circle cx={minPos.x} cy={minPos.y} r="5" fill="var(--primary)" />

          {/* Inner Ring: Hours */}
          <circle
            cx="140"
            cy="140"
            r="68"
            fill="none"
            stroke="var(--success)"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={hourArc.circumference}
            strokeDashoffset={hourArc.offset}
            transform="rotate(-90 140 140)"
          />
          <circle cx={hourPos.x} cy={hourPos.y} r="4.5" fill="var(--success)" />

          {/* Center Hub */}
          <circle
            cx="140"
            cy="140"
            r="49"
            fill="var(--surface-1)"
            stroke="var(--outline)"
            strokeOpacity="0.6"
            strokeWidth="1"
          />
        </svg>

        {/* Center Digital Telemetry */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <div className="font-mono-tabular text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text)] leading-none">
            {hh}:{mm}
          </div>
          <div className="mt-1 flex items-center gap-1.5 font-mono-tabular text-[11px] font-bold text-[var(--text-muted)]">
            {showSeconds && <span>{ss}s</span>}
            {!use24Hour && <span className="text-[var(--primary)]">{period}</span>}
          </div>
        </div>
      </div>

      {/* Concentric Ring Legend */}
      <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-bold text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--success)]" />
          <span>Inner · Hours</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--primary)]" />
          <span>Mid · Minutes</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--tertiary)]" />
          <span>Outer · Seconds</span>
        </span>
      </div>
    </div>
  );
}
