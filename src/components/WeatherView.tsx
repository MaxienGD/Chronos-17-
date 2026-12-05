import { FormEvent, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Cloud,
  Compass,
  Eye,
  Gauge,
  LocateFixed,
  MapPin,
  RefreshCw,
  Search,
  SunMedium,
  Sunrise,
  Sunset,
  Thermometer,
} from 'lucide-react';
import { AVAILABLE_WORLD_CITIES } from '../data/presets';
import { triggerHaptic } from '../utils/haptics';
import { triggerInkRipple } from '../utils/ripple';
import { playSoftTap } from '../utils/sound';

interface WeatherViewProps {
  use24Hour: boolean;
}

type WeatherTab = 'temperature' | 'wind';
type TempUnit = 'C' | 'F';

interface WeatherLocation {
  id: string;
  name: string;
  subtitle: string;
  lat: number;
  lon: number;
  timezone: string;
}

interface HourlySlot {
  isoTime: string;
  hour24: number;
  label: string;
  tempC: number;
  windKmh: number;
  windDir: number;
  isDay: boolean;
  weatherCode: number;
  uvIndex: number;
  visibilityKm: number;
}

interface DailyForecast {
  dateStr: string;
  dayShort: string;
  dayLong: string;
  maxC: number;
  minC: number;
  weatherCode: number;
  sunriseIso: string;
  sunsetIso: string;
  uvMax: number;
  windMaxKmh: number;
  slots: HourlySlot[];
}

interface WeatherPayload {
  locationName: string;
  timezone: string;
  current: {
    tempC: number;
    feelsLikeC: number;
    humidity: number;
    windKmh: number;
    windDir: number;
    pressureHpa: number;
    cloudCover: number;
    visibilityKm: number;
    uvIndex: number;
    isDay: boolean;
    weatherCode: number;
    hour24: number;
  };
  todaySlots: HourlySlot[];
  days: DailyForecast[];
}

interface GeoResult {
  id: number;
  name: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

const DEFAULT_LOCATION: WeatherLocation = {
  id: 'mumbai',
  name: 'Mumbai',
  subtitle: 'India',
  lat: 19.076,
  lon: 72.8777,
  timezone: 'Asia/Kolkata',
};

function describeWmoCode(code: number, isDay: boolean): string {
  if (code === 0) return isDay ? 'Sunny & Clear' : 'Clear';
  if (code === 1) return isDay ? 'Mostly Sunny' : 'Mostly Clear';
  if (code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Misty Haze';
  if (code >= 51 && code <= 67) return 'Light Breeze & Showers';
  if (code >= 71 && code <= 77) return 'Snow Flurries';
  if (code >= 80 && code <= 82) return 'Passing Showers';
  if (code >= 95) return 'Thunderstorm';
  return isDay ? 'Clear' : 'Clear Night';
}

function describeUvLevel(uv: number): string {
  if (uv < 3) return 'Low';
  if (uv < 6) return 'Moderate';
  if (uv < 8) return 'High';
  if (uv < 11) return 'Very High';
  return 'Extreme';
}

function describeCompassDirection(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

function formatClockIso(iso: string, use24Hour: boolean): string {
  const match = iso.match(/T(\d{2}):(\d{2})/);
  if (!match) return '--:--';
  const h24 = parseInt(match[1], 10);
  const mins = match[2];
  if (use24Hour) {
    return `${String(h24).padStart(2, '0')}:${mins}`;
  }
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${h12}:${mins} ${period}`;
}

function getDaylightDurationLabel(sunriseIso: string, sunsetIso: string): string {
  const r = sunriseIso.match(/T(\d{2}):(\d{2})/);
  const s = sunsetIso.match(/T(\d{2}):(\d{2})/);
  if (!r || !s) return '';
  const startMin = parseInt(r[1], 10) * 60 + parseInt(r[2], 10);
  const endMin = parseInt(s[1], 10) * 60 + parseInt(s[2], 10);
  const diff = endMin - startMin;
  if (diff <= 0) return '';
  const hrs = Math.floor(diff / 60);
  const mins = diff % 60;
  return `${hrs}h ${mins}m daylight`;
}

function toDisplayTemp(tempC: number, unit: TempUnit): number {
  if (unit === 'F') {
    return Math.round((tempC * 9) / 5 + 32);
  }
  return Math.round(tempC);
}

function formatSlotHourLabel(hour24: number, use24Hour: boolean): string {
  const h = ((hour24 % 24) + 24) % 24;
  if (use24Hour) {
    return `${String(h).padStart(2, '0')}:00`;
  }
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12} ${period}`;
}

function formatTimeInZone(date: Date, timezone: string, use24Hour: boolean): string {
  try {
    return date.toLocaleTimeString('en-US', {
      timeZone: timezone,
      weekday: 'long',
      hour: 'numeric',
      minute: '2-digit',
      hour12: !use24Hour,
    });
  } catch {
    return date.toLocaleTimeString('en-US', {
      weekday: 'long',
      hour: 'numeric',
      minute: '2-digit',
      hour12: !use24Hour,
    });
  }
}

function getHourInZone(date: Date, timezone: string): number {
  try {
    const str = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: 'numeric',
      hourCycle: 'h23',
    }).format(date);
    const parsed = parseInt(str, 10);
    return Number.isNaN(parsed) ? date.getHours() : parsed % 24;
  } catch {
    return date.getHours();
  }
}

function parseIsoHour(isoStr: string): number {
  const match = isoStr.match(/T(\d{2}):/);
  return match ? parseInt(match[1], 10) : 12;
}

function buildFallbackPayload(loc: WeatherLocation, use24Hour: boolean): WeatherPayload {
  const now = new Date();
  const baseHour = getHourInZone(now, loc.timezone);
  const isDayNow = baseHour >= 6 && baseHour < 19;
  const temps = [28, 27, 25, 24, 26, 31, 32, 30];
  const winds = [10, 6, 6, 8, 6, 8, 16, 16];
  const dirs = [180, 175, 185, 195, 190, 205, 315, 325];

  const todaySlots: HourlySlot[] = temps.map((t, idx) => {
    const h = (baseHour + 1 + idx * 3) % 24;
    return {
      isoTime: `slot-${idx}`,
      hour24: h,
      label: formatSlotHourLabel(h, use24Hour),
      tempC: t,
      windKmh: winds[idx],
      windDir: dirs[idx],
      isDay: h >= 6 && h < 19,
      weatherCode: 0,
      uvIndex: h >= 9 && h <= 16 ? 6 : 0,
      visibilityKm: 10,
    };
  });

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const fullDayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const startDay = now.getDay();

  const days: DailyForecast[] = Array.from({ length: 8 }, (_, dIdx) => {
    const dayIdx = (startDay + dIdx) % 7;
    const daySlots: HourlySlot[] = [1, 4, 7, 10, 13, 16, 19, 22].map((h, i) => ({
      isoTime: `d${dIdx}-${h}`,
      hour24: h,
      label: formatSlotHourLabel(h, use24Hour),
      tempC: temps[(i + dIdx) % temps.length],
      windKmh: winds[(i + dIdx) % winds.length],
      windDir: dirs[(i + dIdx) % dirs.length],
      isDay: h >= 6 && h < 19,
      weatherCode: 0,
      uvIndex: h >= 10 && h <= 16 ? 6 : 1,
      visibilityKm: 10,
    }));

    return {
      dateStr: `day-${dIdx}`,
      dayShort: dayNames[dayIdx],
      dayLong: fullDayNames[dayIdx],
      maxC: dIdx === 0 ? 33 : 32 + (dIdx % 2),
      minC: 24 - Math.floor(dIdx / 3),
      weatherCode: 0,
      sunriseIso: '2026-12-05T06:58',
      sunsetIso: '2026-12-05T18:01',
      uvMax: 6,
      windMaxKmh: 16,
      slots: dIdx === 0 ? todaySlots : daySlots,
    };
  });

  return {
    locationName: loc.name,
    timezone: loc.timezone,
    current: {
      tempC: 28,
      feelsLikeC: 29,
      humidity: 55,
      windKmh: 8,
      windDir: 185,
      pressureHpa: 1014,
      cloudCover: 8,
      visibilityKm: 10,
      uvIndex: isDayNow ? 5 : 0,
      isDay: isDayNow,
      weatherCode: 0,
      hour24: baseHour,
    },
    todaySlots,
    days,
  };
}

/**
 * Custom Celestial Icon:
 * - Moon: Gray with subtle light blue rim/tint and small lunar craters (NO blue circle behind it)
 * - Sun: Warm golden core with sculpted sun rays that grow bigger & smaller during morning
 */
function CelestialIcon({
  isDay,
  hour24,
  weatherCode,
  size = 68,
}: {
  isDay: boolean;
  hour24: number;
  weatherCode: number;
  size?: number;
}) {
  const uid = useId().replace(/:/g, '');
  const isMorning = isDay && hour24 >= 5 && hour24 < 12;
  const hasClouds = weatherCode >= 2;

  if (!isDay) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 80 80"
        fill="none"
        aria-hidden="true"
        className="weather-moon-float shrink-0 overflow-visible"
      >
        <defs>
          <radialGradient id={`moon-body-${uid}`} cx="38%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#d9e2ec" />
            <stop offset="48%" stopColor="#9aa7b8" />
            <stop offset="85%" stopColor="#77879c" />
            <stop offset="100%" stopColor="#93c5fd" stopOpacity="0.88" />
          </radialGradient>
          <linearGradient id={`moon-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.85" />
            <stop offset="60%" stopColor="#93c5fd" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.7" />
          </linearGradient>
          <clipPath id={`moon-clip-${uid}`}>
            <path d="M47 12C31.5 14 20 27.2 20 42.8C20 59.8 33.8 73.5 50.8 73.5C57.6 73.5 63.9 71.2 69 67.3C54.6 67.1 43 55.3 43 40.8C43 28.9 50.8 18.8 61.6 15.3C57.2 13.1 52.2 12 47 12Z" />
          </clipPath>
        </defs>

        {/* Moon body in lunar gray with subtle light-blue sheen and small craters (no backdrop circle) */}
        <g clipPath={`url(#moon-clip-${uid})`}>
          <rect x="14" y="8" width="60" height="68" fill={`url(#moon-body-${uid})`} />

          {/* Subtle light-blue crescent limb highlight */}
          <ellipse cx="26" cy="44" rx="16" ry="27" fill="#bae6fd" opacity="0.16" />

          {/* Small lunar craters */}
          <circle cx="31.5" cy="28" r="3.2" fill="#64748b" opacity="0.48" />
          <circle cx="31.9" cy="27.5" r="2.7" fill="none" stroke="#dbeafe" strokeWidth="0.6" opacity="0.45" />

          <circle cx="27" cy="43" r="4.1" fill="#5b6b80" opacity="0.42" />
          <circle cx="27.4" cy="42.5" r="3.6" fill="none" stroke="#bae6fd" strokeWidth="0.65" opacity="0.4" />

          <circle cx="36" cy="54.5" r="2.6" fill="#64748b" opacity="0.46" />
          <circle cx="36.3" cy="54.1" r="2.1" fill="none" stroke="#e0f2fe" strokeWidth="0.55" opacity="0.4" />

          <circle cx="39" cy="22" r="1.9" fill="#64748b" opacity="0.4" />
          <circle cx="48.5" cy="64" r="2.8" fill="#5b6b80" opacity="0.42" />
          <circle cx="34.5" cy="36.5" r="1.6" fill="#64748b" opacity="0.38" />
        </g>

        {/* Crisp subtle light-blue rim outline */}
        <path
          d="M47 12C31.5 14 20 27.2 20 42.8C20 59.8 33.8 73.5 50.8 73.5C57.6 73.5 63.9 71.2 69 67.3C54.6 67.1 43 55.3 43 40.8C43 28.9 50.8 18.8 61.6 15.3C57.2 13.1 52.2 12 47 12Z"
          stroke={`url(#moon-rim-${uid})`}
          strokeWidth="1.25"
        />

        {hasClouds && (
          <path
            d="M44 66h20a6 6 0 0 0 .5-12 8.5 8.5 0 0 0-16.3-2.1A5.5 5.5 0 0 0 44 66Z"
            fill="#cbd5e1"
            opacity="0.72"
          />
        )}
      </svg>
    );
  }

  const rayAngles = Array.from({ length: 12 }, (_, i) => i * 30);
  const sunCx = isMorning ? 33 : 40;
  const sunCy = isMorning ? 34 : 40;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      className="shrink-0 overflow-visible"
    >
      <defs>
        <radialGradient id={`sun-core-${uid}`} cx="38%" cy="35%" r="68%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#f59e0b" />
        </radialGradient>
        <radialGradient id={`sun-halo-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#facc15" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`morning-cloud-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
      </defs>

      <circle cx={sunCx} cy={sunCy} r="31" fill={`url(#sun-halo-${uid})`} />

      {/* Outer Sun Rays: spin on own axis & grow bigger/smaller during morning */}
      <g
        className={isMorning ? 'weather-sun-spin-axis' : 'weather-sun-corona-day'}
        style={{ transformOrigin: `${sunCx}px ${sunCy}px` }}
      >
        <g
          className={isMorning ? 'weather-sun-rays-morning' : ''}
          style={{ transformOrigin: `${sunCx}px ${sunCy}px` }}
        >
          {rayAngles.map((deg) => (
            <line
              key={deg}
              x1={sunCx}
              y1={sunCy - 27}
              x2={sunCx}
              y2={sunCy - 20.5}
              stroke="#fbbf24"
              strokeWidth={isMorning ? '3.3' : '2.7'}
              strokeLinecap="round"
              transform={`rotate(${deg} ${sunCx} ${sunCy})`}
            />
          ))}
        </g>
      </g>

      <circle cx={sunCx} cy={sunCy} r="18.5" fill="#f97316" opacity="0.22" />
      <circle cx={sunCx} cy={sunCy} r="16.5" fill={`url(#sun-core-${uid})`} />

      {/* Morning partial cloud hiding lower-right portion of the spinning sun */}
      {(isMorning || hasClouds) && (
        <path
          d="M32 63h32a8 8 0 0 0 .8-15.96A11.2 11.2 0 0 0 43.3 44.3a7.2 7.2 0 0 0-11.3 18.7Z"
          fill={`url(#morning-cloud-${uid})`}
          stroke="rgba(148, 163, 184, 0.35)"
          strokeWidth="1"
        />
      )}
    </svg>
  );
}

/**
 * Temperature Curve Chart:
 * Starts as a flat horizontal straight line and smoothly morphs into its curved wave position,
 * then settles steadily in place without oscillating.
 */
function TemperatureWaveChart({
  slots,
  unit,
  activeSlotIndex,
  onSelectSlot,
}: {
  slots: HourlySlot[];
  unit: TempUnit;
  activeSlotIndex: number | null;
  onSelectSlot: (idx: number) => void;
}) {
  const uid = useId().replace(/:/g, '');
  const strokePathRef = useRef<SVGPathElement | null>(null);
  const fillPathRef = useRef<SVGPathElement | null>(null);

  const displayTemps = useMemo(
    () => slots.map((s) => toDisplayTemp(s.tempC, unit)),
    [slots, unit]
  );

  const width = 800;
  const height = 112;
  const topPad = 24;
  const bottomPad = 14;
  const flatBaselineY = height - bottomPad;

  const baseCoords = useMemo(() => {
    const count = Math.max(2, displayTemps.length);
    const minT = Math.min(...displayTemps);
    const maxT = Math.max(...displayTemps);
    const span = Math.max(4, maxT - minT);
    const stepX = width / count;

    return displayTemps.map((temp, i) => {
      const x = stepX * (i + 0.5);
      const norm = (temp - minT) / span;
      const y = height - bottomPad - norm * (height - topPad - bottomPad);
      return { x, y, temp };
    });
  }, [displayTemps]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const buildPathsAtProgress = (progress: number) => {
      if (baseCoords.length === 0) return { stroke: '', fill: '' };

      const morphedPts = baseCoords.map((p) => ({
        x: p.x,
        y: flatBaselineY + (p.y - flatBaselineY) * progress,
      }));

      const pts = [
        { x: 0, y: morphedPts[0].y },
        ...morphedPts,
        { x: width, y: morphedPts[morphedPts.length - 1].y },
      ];

      const totalSamples = 84;
      const samples: { x: number; y: number }[] = [];

      const getSplineY = (targetX: number) => {
        let segIdx = 0;
        for (let i = 0; i < pts.length - 1; i++) {
          if (targetX >= pts[i].x && targetX <= pts[i + 1].x) {
            segIdx = i;
            break;
          }
        }
        const p0 = pts[Math.max(0, segIdx - 1)];
        const p1 = pts[segIdx];
        const p2 = pts[Math.min(pts.length - 1, segIdx + 1)];
        const p3 = pts[Math.min(pts.length - 1, segIdx + 2)];
        const span = Math.max(1, p2.x - p1.x);
        const t = Math.max(0, Math.min(1, (targetX - p1.x) / span));
        const t2 = t * t;
        const t3 = t2 * t;

        return (
          0.5 *
          (2 * p1.y +
            (-p0.y + p2.y) * t +
            (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
            (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
        );
      };

      for (let i = 0; i <= totalSamples; i++) {
        const x = (i / totalSamples) * width;
        const y = Math.max(8, Math.min(height - 6, getSplineY(x)));
        samples.push({ x, y });
      }

      const stroke = samples
        .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
        .join(' ');
      const fill = `${stroke} L ${width} ${height} L 0 ${height} Z`;

      return { stroke, fill };
    };

    const applyProgress = (p: number) => {
      const { stroke, fill } = buildPathsAtProgress(p);
      strokePathRef.current?.setAttribute('d', stroke);
      fillPathRef.current?.setAttribute('d', fill);
    };

    if (prefersReduced) {
      applyProgress(1);
      return;
    }

    // Start from a straight horizontal line (progress = 0), then smoothly settle into place (progress = 1)
    applyProgress(0);
    let rafId = 0;
    const durationMs = 760;
    const start = performance.now();

    const step = (now: number) => {
      const elapsed = now - start;
      const rawT = Math.min(1, elapsed / durationMs);
      // Smooth easeOutQuart settling curve
      const eased = 1 - Math.pow(1 - rawT, 4);
      applyProgress(eased);
      if (rawT < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [baseCoords, flatBaselineY]);

  return (
    <div className="space-y-2 select-none">
      {/* Temperatures above each column */}
      <div className="grid grid-cols-8 gap-1 text-center">
        {baseCoords.map((pt, idx) => {
          const isFocused = activeSlotIndex === idx || (activeSlotIndex === null && idx === 0);
          return (
            <button
              key={slots[idx].isoTime}
              type="button"
              onClick={(e) => {
                triggerInkRipple(e, 'surface');
                onSelectSlot(idx);
              }}
              className={`relative overflow-hidden rounded-[10px] py-1 text-xs sm:text-sm font-bold tabular-nums transition-colors cursor-pointer ${
                isFocused
                  ? 'text-[var(--text)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              {pt.temp}°
            </button>
          );
        })}
      </div>

      {/* Straight-line-to-Wave SVG */}
      <div className="relative h-[108px] w-full overflow-hidden rounded-[14px]">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`wave-fill-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#eab308" stopOpacity="0.34" />
              <stop offset="70%" stopColor="#facc15" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#facc15" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          <path ref={fillPathRef} fill={`url(#wave-fill-${uid})`} />
          <path
            ref={strokePathRef}
            fill="none"
            stroke="#eab308"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* Interactive Column Hit Areas */}
        <div className="absolute inset-0 grid grid-cols-8">
          {slots.map((slot, idx) => {
            const isSelected = activeSlotIndex === idx;
            return (
              <button
                key={slot.isoTime}
                type="button"
                aria-label={`${slot.label}: ${toDisplayTemp(slot.tempC, unit)} degrees`}
                onClick={() => onSelectSlot(idx)}
                className={`h-full w-full cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-[#facc15]/10 border-x border-[#facc15]/25'
                    : 'hover:bg-[var(--text)]/[0.03]'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Time Labels beneath */}
      <div className="grid grid-cols-8 gap-1 text-center">
        {slots.map((slot, idx) => {
          const isSelected = activeSlotIndex === idx;
          return (
            <button
              key={slot.isoTime}
              type="button"
              onClick={() => onSelectSlot(idx)}
              className={`text-[11px] sm:text-xs font-semibold tabular-nums whitespace-nowrap cursor-pointer transition-colors ${
                isSelected ? 'text-[#eab308] font-bold' : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              {slot.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Wind Vector Lane:
 * Arrows start pointing straight UP (0°) and smoothly rotate into their wind direction without jumping.
 */
function WindVectorChart({
  slots,
  activeSlotIndex,
  onSelectSlot,
}: {
  slots: HourlySlot[];
  activeSlotIndex: number | null;
  onSelectSlot: (idx: number) => void;
}) {
  const chartKey = useMemo(() => slots.map((s) => s.isoTime).join('|'), [slots]);

  return (
    <div className="relative overflow-hidden rounded-[16px] py-2 select-none">
      {/* Subtle drifting horizontal breeze streamlines in background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-35" aria-hidden="true">
        <div
          className="weather-wind-stream absolute top-[34%] left-0 h-[1.5px] w-28 rounded-full"
          style={{
            background: 'linear-gradient(90deg, transparent, var(--primary), transparent)',
            animationDelay: '0s',
          }}
        />
        <div
          className="weather-wind-stream absolute top-[62%] left-0 h-[1px] w-32 rounded-full"
          style={{
            background: 'linear-gradient(90deg, transparent, var(--text-muted), transparent)',
            animationDelay: '2.2s',
          }}
        />
      </div>

      <div key={chartKey} className="relative z-10 grid grid-cols-8 gap-1 items-center text-center">
        {slots.map((slot, idx) => {
          const speed = Math.round(slot.windKmh);
          const scale = Math.max(0.84, Math.min(1.25, 0.8 + speed / 34));
          // Meteorological wind direction indicates where wind blows FROM; +180° is flow vector relative to Up (0°)
          const flowRotation = (slot.windDir + 180) % 360;
          const isSelected = activeSlotIndex === idx;

          return (
            <button
              key={slot.isoTime}
              type="button"
              onClick={(e) => {
                triggerInkRipple(e, 'surface');
                onSelectSlot(idx);
              }}
              className={`relative overflow-hidden rounded-[14px] py-2.5 px-1 flex flex-col items-center justify-between gap-5 cursor-pointer transition-colors ${
                isSelected ? 'bg-[var(--surface-2)]/85' : 'hover:bg-[var(--surface-2)]/50'
              }`}
            >
              <span
                className={`text-[11px] sm:text-xs font-bold tabular-nums whitespace-nowrap ${
                  speed >= 14 ? 'text-[var(--text)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {speed} km/h
              </span>

              {/* Starts pointing straight UP (0°) then smoothly rotates to wind direction */}
              <motion.div
                initial={{ rotate: 0 }}
                animate={{ rotate: flowRotation }}
                transition={{
                  duration: 0.72,
                  delay: idx * 0.045,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex h-11 w-11 items-center justify-center"
                aria-hidden="true"
              >
                <svg
                  width={Math.round(22 * scale)}
                  height={Math.round(22 * scale)}
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  {/* Base arrow pointing UP at 0 degrees */}
                  <path
                    d="M12 19V5m0 0-5.5 5.5M12 5l5.5 5.5"
                    stroke="currentColor"
                    strokeWidth={speed >= 14 ? '2.8' : '2.15'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={speed >= 14 ? 'text-[var(--text)]' : 'text-[var(--text-muted)]'}
                  />
                </svg>
              </motion.div>

              <span
                className={`text-[11px] sm:text-xs font-semibold tabular-nums whitespace-nowrap ${
                  isSelected ? 'text-[#eab308] font-bold' : 'text-[var(--text-muted)]'
                }`}
              >
                {slot.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function WeatherView({ use24Hour }: WeatherViewProps) {
  const [selectedLoc, setSelectedLoc] = useState<WeatherLocation>(DEFAULT_LOCATION);
  const [unit, setUnit] = useState<TempUnit>(() => {
    const saved = localStorage.getItem('chronos17_weather_unit');
    return saved === 'F' ? 'F' : 'C';
  });
  const [activeTab, setActiveTab] = useState<WeatherTab>('temperature');
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(0);
  const [activeSlotIdx, setActiveSlotIdx] = useState<number | null>(null);
  const [weather, setWeather] = useState<WeatherPayload>(() =>
    buildFallbackPayload(DEFAULT_LOCATION, use24Hour)
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<GeoResult[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    localStorage.setItem('chronos17_weather_unit', unit);
  }, [unit]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const fetchWeatherForLocation = useCallback(
    async (loc: WeatherLocation) => {
      setIsLoading(true);
      setStatusError(null);
      try {
        const url =
          `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}` +
          `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl,cloud_cover` +
          `&hourly=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,is_day,uv_index,visibility` +
          `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,wind_speed_10m_max` +
          `&timezone=auto&forecast_days=8`;

        const res = await fetch(url);
        if (!res.ok) throw new Error(`Weather API error (${res.status})`);
        const data = await res.json();

        const tz: string = data.timezone || loc.timezone;
        const hourlyTimes: string[] = data.hourly?.time || [];
        const hourlyTemps: number[] = data.hourly?.temperature_2m || [];
        const hourlyWinds: number[] = data.hourly?.wind_speed_10m || [];
        const hourlyDirs: number[] = data.hourly?.wind_direction_10m || [];
        const hourlyCodes: number[] = data.hourly?.weather_code || [];
        const hourlyIsDay: number[] = data.hourly?.is_day || [];
        const hourlyUv: number[] = data.hourly?.uv_index || [];
        const hourlyVisMeters: number[] = data.hourly?.visibility || [];

        const currentTimeIso: string = data.current?.time || '';
        const currentHour = currentTimeIso ? parseIsoHour(currentTimeIso) : getHourInZone(new Date(), tz);

        let startHourlyIdx = hourlyTimes.findIndex((t) => t >= currentTimeIso);
        if (startHourlyIdx < 0) startHourlyIdx = 0;

        const todaySlots: HourlySlot[] = [];
        for (let k = 0; k < 8; k++) {
          const idx = Math.min(hourlyTimes.length - 1, startHourlyIdx + k * 3);
          const iso = hourlyTimes[idx] || '';
          const h24 = parseIsoHour(iso);
          todaySlots.push({
            isoTime: iso || `today-${k}`,
            hour24: h24,
            label: formatSlotHourLabel(h24, use24Hour),
            tempC: hourlyTemps[idx] ?? 26,
            windKmh: hourlyWinds[idx] ?? 8,
            windDir: hourlyDirs[idx] ?? 180,
            isDay: (hourlyIsDay[idx] ?? (h24 >= 6 && h24 < 19 ? 1 : 0)) === 1,
            weatherCode: hourlyCodes[idx] ?? 0,
            uvIndex: hourlyUv[idx] ?? 0,
            visibilityKm: (hourlyVisMeters[idx] ?? 10000) / 1000,
          });
        }

        const dailyDates: string[] = data.daily?.time || [];
        const dailyMax: number[] = data.daily?.temperature_2m_max || [];
        const dailyMin: number[] = data.daily?.temperature_2m_min || [];
        const dailyCodes: number[] = data.daily?.weather_code || [];
        const dailySunrise: string[] = data.daily?.sunrise || [];
        const dailySunset: string[] = data.daily?.sunset || [];
        const dailyUvMax: number[] = data.daily?.uv_index_max || [];
        const dailyWindMax: number[] = data.daily?.wind_speed_10m_max || [];

        const days: DailyForecast[] = dailyDates.slice(0, 8).map((dateStr, dIdx) => {
          const parsedDate = new Date(`${dateStr}T12:00:00`);
          const dayShort = parsedDate.toLocaleDateString('en-US', { weekday: 'short' });
          const dayLong = parsedDate.toLocaleDateString('en-US', { weekday: 'long' });

          let daySlots: HourlySlot[];
          if (dIdx === 0 && todaySlots.length === 8) {
            daySlots = todaySlots;
          } else {
            const baseIdx = dIdx * 24;
            daySlots = [1, 4, 7, 10, 13, 16, 19, 22].map((hr) => {
              const idx = Math.min(hourlyTimes.length - 1, baseIdx + hr);
              const iso = hourlyTimes[idx] || `${dateStr}T${String(hr).padStart(2, '0')}:00`;
              return {
                isoTime: iso,
                hour24: hr,
                label: formatSlotHourLabel(hr, use24Hour),
                tempC: hourlyTemps[idx] ?? 26,
                windKmh: hourlyWinds[idx] ?? 8,
                windDir: hourlyDirs[idx] ?? 180,
                isDay: (hourlyIsDay[idx] ?? (hr >= 6 && hr < 19 ? 1 : 0)) === 1,
                weatherCode: hourlyCodes[idx] ?? 0,
                uvIndex: hourlyUv[idx] ?? 0,
                visibilityKm: (hourlyVisMeters[idx] ?? 10000) / 1000,
              };
            });
          }

          return {
            dateStr,
            dayShort,
            dayLong,
            maxC: Math.round(dailyMax[dIdx] ?? 30),
            minC: Math.round(dailyMin[dIdx] ?? 22),
            weatherCode: dailyCodes[dIdx] ?? 0,
            sunriseIso: dailySunrise[dIdx] || `${dateStr}T06:55`,
            sunsetIso: dailySunset[dIdx] || `${dateStr}T18:05`,
            uvMax: Math.round(dailyUvMax[dIdx] ?? 5),
            windMaxKmh: Math.round(dailyWindMax[dIdx] ?? 14),
            slots: daySlots,
          };
        });

        setWeather({
          locationName: loc.name,
          timezone: tz,
          current: {
            tempC: data.current?.temperature_2m ?? 28,
            feelsLikeC: data.current?.apparent_temperature ?? data.current?.temperature_2m ?? 28,
            humidity: Math.round(data.current?.relative_humidity_2m ?? 55),
            windKmh: Math.round(data.current?.wind_speed_10m ?? 8),
            windDir: data.current?.wind_direction_10m ?? 180,
            pressureHpa: Math.round(data.current?.pressure_msl ?? 1014),
            cloudCover: Math.round(data.current?.cloud_cover ?? 10),
            visibilityKm: Number((((hourlyVisMeters[startHourlyIdx] ?? 10000) / 1000)).toFixed(1)),
            uvIndex: Math.round(hourlyUv[startHourlyIdx] ?? 0),
            isDay: (data.current?.is_day ?? 1) === 1,
            weatherCode: data.current?.weather_code ?? 0,
            hour24: currentHour,
          },
          todaySlots,
          days,
        });
      } catch {
        setWeather(buildFallbackPayload(loc, use24Hour));
        setStatusError('Live weather unreachable right now — showing estimated forecast.');
      } finally {
        setIsLoading(false);
      }
    },
    [use24Hour]
  );

  useEffect(() => {
    fetchWeatherForLocation(selectedLoc);
  }, [selectedLoc, fetchWeatherForLocation]);

  const formattedDays = useMemo(() => {
    return weather.days.map((day) => ({
      ...day,
      slots: day.slots.map((s) => ({
        ...s,
        label: formatSlotHourLabel(s.hour24, use24Hour),
      })),
    }));
  }, [weather.days, use24Hour]);

  const activeDay = formattedDays[selectedDayIdx] ?? formattedDays[0];
  const inspectedSlot =
    activeSlotIdx !== null && activeDay?.slots[activeSlotIdx]
      ? activeDay.slots[activeSlotIdx]
      : null;

  const heroTempC = inspectedSlot
    ? inspectedSlot.tempC
    : selectedDayIdx === 0
      ? weather.current.tempC
      : activeDay?.maxC ?? weather.current.tempC;

  const heroWindKmh = inspectedSlot
    ? inspectedSlot.windKmh
    : selectedDayIdx === 0
      ? weather.current.windKmh
      : Math.round(
          (activeDay?.slots.reduce((acc, s) => acc + s.windKmh, 0) ?? 8) /
            Math.max(1, activeDay?.slots.length ?? 1)
        );

  const heroWindDir = inspectedSlot
    ? inspectedSlot.windDir
    : weather.current.windDir;

  const heroIsDay = inspectedSlot
    ? inspectedSlot.isDay
    : selectedDayIdx === 0
      ? weather.current.isDay
      : true;

  const heroHour24 = inspectedSlot
    ? inspectedSlot.hour24
    : selectedDayIdx === 0
      ? weather.current.hour24
      : 9;

  const heroCode = inspectedSlot
    ? inspectedSlot.weatherCode
    : selectedDayIdx === 0
      ? weather.current.weatherCode
      : activeDay?.weatherCode ?? 0;

  const heroTimeLabel = inspectedSlot
    ? `${activeDay?.dayLong ?? 'Today'}, ${inspectedSlot.label}`
    : selectedDayIdx === 0
      ? formatTimeInZone(now, weather.timezone, use24Hour)
      : `${activeDay?.dayLong ?? ''}, Forecast`;

  const displayUv = inspectedSlot
    ? Math.round(inspectedSlot.uvIndex)
    : selectedDayIdx === 0
      ? weather.current.uvIndex
      : activeDay?.uvMax ?? 5;

  const displayVis = inspectedSlot
    ? inspectedSlot.visibilityKm.toFixed(1)
    : weather.current.visibilityKm.toFixed(1);

  const handleUsePreciseLocation = () => {
    if (!navigator.geolocation) {
      setStatusError('Geolocation is not supported in this browser.');
      return;
    }
    setIsLocating(true);
    setStatusError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        let cityName = 'Current Location';
        let subtitle = `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
        try {
          const geoRes = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`
          );
          if (geoRes.ok) {
            const geoJson = await geoRes.json();
            const locality = geoJson.locality || geoJson.city || geoJson.principalSubdivision;
            const country = geoJson.countryName;
            if (locality) cityName = locality;
            if (country) subtitle = country;
          }
        } catch {
          // Keep coordinate fallback label
        }

        setSelectedLoc({
          id: 'precise',
          name: cityName,
          subtitle,
          lat,
          lon,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        });
        setSelectedDayIdx(0);
        setActiveSlotIdx(null);
        setIsLocating(false);
        triggerHaptic(12);
      },
      () => {
        setIsLocating(false);
        setStatusError('Location permission denied — pick a city below instead.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const handleSearchCity = async (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setIsSearching(true);
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=en&format=json`
      );
      if (res.ok) {
        const json = await res.json();
        setSearchResults(Array.isArray(json.results) ? json.results : []);
      }
    } catch {
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const selectSearchCity = (item: GeoResult) => {
    setSelectedLoc({
      id: `geo-${item.id}`,
      name: item.name,
      subtitle: [item.admin1, item.country].filter(Boolean).join(', '),
      lat: item.latitude,
      lon: item.longitude,
      timezone: item.timezone || 'UTC',
    });
    setSearchResults([]);
    setSearchQuery('');
    setSelectedDayIdx(0);
    setActiveSlotIdx(null);
    playSoftTap();
  };

  return (
    <div className="space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 28 }}
        className="relative overflow-hidden rounded-[28px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/88 p-5 sm:p-8 space-y-6"
      >
        {/* Top Location Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--outline)]/35">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <MapPin className="h-4 w-4 shrink-0 text-[var(--primary)]" />
            <div className="min-w-0">
              <span className="text-sm sm:text-base font-bold text-[var(--text)]">
                {selectedLoc.name}
              </span>
              {selectedLoc.subtitle && (
                <span className="ml-2 text-xs font-medium text-[var(--text-muted)]">
                  · {selectedLoc.subtitle}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Choose preset city"
              value={AVAILABLE_WORLD_CITIES.some((c) => c.id === selectedLoc.id) ? selectedLoc.id : ''}
              onChange={(e) => {
                const found = AVAILABLE_WORLD_CITIES.find((c) => c.id === e.target.value);
                if (found) {
                  setSelectedLoc({
                    id: found.id,
                    name: found.city,
                    subtitle: found.country,
                    lat: found.lat,
                    lon: found.lon,
                    timezone: found.timezone,
                  });
                  setSelectedDayIdx(0);
                  setActiveSlotIdx(null);
                  playSoftTap();
                }
              }}
              className="min-h-[42px] rounded-full border border-[var(--outline)]/60 bg-[var(--surface-2)]/85 px-3.5 text-xs font-semibold text-[var(--text)] cursor-pointer"
            >
              {!AVAILABLE_WORLD_CITIES.some((c) => c.id === selectedLoc.id) && (
                <option value="">{selectedLoc.name}</option>
              )}
              {AVAILABLE_WORLD_CITIES.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.city}, {city.country}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={(e) => {
                triggerInkRipple(e, 'surface');
                handleUsePreciseLocation();
              }}
              disabled={isLocating}
              className="relative overflow-hidden min-h-[42px] rounded-full border border-[var(--outline)]/65 bg-[var(--surface-2)]/85 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--primary)]/60 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <LocateFixed className={`h-3.5 w-3.5 text-[var(--primary)] ${isLocating ? 'animate-spin' : ''}`} />
              <span>{isLocating ? 'Locating…' : 'Use precise location'}</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                triggerInkRipple(e, 'surface');
                fetchWeatherForLocation(selectedLoc);
              }}
              aria-label="Refresh weather"
              className="relative overflow-hidden min-h-[42px] min-w-[42px] rounded-full border border-[var(--outline)]/55 bg-[var(--surface-2)]/80 inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--primary)] cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* City Search Row */}
        <div className="relative">
          <form onSubmit={handleSearchCity} className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search any city worldwide..."
                aria-label="Search any city worldwide"
                className="w-full min-h-[42px] rounded-full border border-[var(--outline)]/55 bg-[var(--surface-2)]/75 pl-10 pr-4 text-xs sm:text-sm font-medium text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)]"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              onClick={(e) => triggerInkRipple(e, 'primary')}
              className="relative overflow-hidden min-h-[42px] rounded-full bg-[var(--primary)] px-4 text-xs font-bold text-[var(--on-primary)] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {isSearching ? 'Searching…' : 'Find'}
            </button>
          </form>

          {searchResults.length > 0 && (
            <div className="mt-2 rounded-[18px] border border-[var(--outline)]/60 bg-[var(--surface-2)] p-1.5 shadow-lg divide-y divide-[var(--outline)]/30">
              {searchResults.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={(e) => {
                    triggerInkRipple(e, 'surface');
                    selectSearchCity(item);
                  }}
                  className="relative overflow-hidden w-full min-h-[40px] rounded-[12px] px-3 py-2 flex items-center justify-between text-left text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-3)] cursor-pointer"
                >
                  <span>{item.name}</span>
                  <span className="text-[var(--text-muted)]">
                    {[item.admin1, item.country].filter(Boolean).join(', ')}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {statusError && (
          <p className="text-xs font-medium text-[var(--warning)]">{statusError}</p>
        )}

        {/* Weather Hero */}
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex flex-wrap items-center gap-4 sm:gap-5">
            <CelestialIcon isDay={heroIsDay} hour24={heroHour24} weatherCode={heroCode} size={72} />

            <div className="flex items-start gap-2">
              <span className="text-[3.25rem] sm:text-[3.85rem] font-extrabold tracking-tight leading-none tabular-nums text-[var(--text)]">
                {toDisplayTemp(heroTempC, unit)}
              </span>

              <div className="flex items-center gap-1 pt-1 text-sm font-bold">
                <button
                  type="button"
                  onClick={(e) => {
                    triggerInkRipple(e, 'surface');
                    setUnit('C');
                    playSoftTap();
                  }}
                  className={`relative overflow-hidden rounded-md px-1.5 py-0.5 cursor-pointer transition-colors ${
                    unit === 'C' ? 'text-[var(--text)]' : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  °C
                </button>
                <span className="text-[var(--outline)]" aria-hidden="true">|</span>
                <button
                  type="button"
                  onClick={(e) => {
                    triggerInkRipple(e, 'surface');
                    setUnit('F');
                    playSoftTap();
                  }}
                  className={`relative overflow-hidden rounded-md px-1.5 py-0.5 cursor-pointer transition-colors ${
                    unit === 'F' ? 'text-[var(--text)]' : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  °F
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-0.5 text-xs sm:text-sm font-medium text-[var(--text-muted)] pl-1">
              <span className="tabular-nums">
                Feels like: {toDisplayTemp(weather.current.feelsLikeC, unit)}°
              </span>
              <span className="tabular-nums">Humidity: {weather.current.humidity}%</span>
              <span className="tabular-nums">Wind: {Math.round(heroWindKmh)} km/h</span>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <div className="flex items-center sm:justify-end gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-[var(--text)]">Weather</h1>
              {(selectedDayIdx !== 0 || activeSlotIdx !== null) && (
                <button
                  type="button"
                  onClick={(e) => {
                    triggerInkRipple(e, 'surface');
                    setSelectedDayIdx(0);
                    setActiveSlotIdx(null);
                  }}
                  className="relative overflow-hidden rounded-full bg-[var(--primary-container)] px-2.5 py-1 text-[11px] font-bold text-[var(--on-primary-container)] cursor-pointer"
                >
                  Live
                </button>
              )}
            </div>
            <p className="mt-0.5 text-sm font-medium text-[var(--text-muted)]">{heroTimeLabel}</p>
            <p className="text-sm font-semibold text-[var(--text-muted)]">
              {describeWmoCode(heroCode, heroIsDay)}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center sm:justify-end gap-x-3 gap-y-1 text-xs font-medium text-[var(--text-muted)] tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Sunrise className="h-3.5 w-3.5 text-[#f59e0b]" />
                <span>Sunrise {formatClockIso(activeDay?.sunriseIso ?? '', use24Hour)}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Sunset className="h-3.5 w-3.5 text-[#f97316]" />
                <span>Sunset {formatClockIso(activeDay?.sunsetIso ?? '', use24Hour)}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Metric Switch Tabs: Temperature | Wind ONLY */}
        <div className="flex items-center gap-5 border-b border-[var(--outline)]/35" role="tablist" aria-label="Weather metrics">
          {(
            [
              { id: 'temperature', label: 'Temperature' },
              { id: 'wind', label: 'Wind' },
            ] as { id: WeatherTab; label: string }[]
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={(e) => {
                  triggerInkRipple(e, 'surface');
                  setActiveTab(tab.id);
                  playSoftTap();
                }}
                className={`relative overflow-hidden min-h-[42px] px-1.5 pb-2 text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active ? 'text-[var(--text)]' : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                <span>{tab.label}</span>
                {active && (
                  <motion.span
                    layoutId="weatherMetricUnderline"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    className="absolute bottom-0 inset-x-0 h-[3px] rounded-full bg-[#eab308]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Active Metric Chart Area */}
        <AnimatePresence mode="wait">
          {activeTab === 'temperature' ? (
            <motion.div
              key="weather-temp"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              <TemperatureWaveChart
                slots={activeDay?.slots ?? weather.todaySlots}
                unit={unit}
                activeSlotIndex={activeSlotIdx}
                onSelectSlot={(idx) =>
                  setActiveSlotIdx((prev) => (prev === idx ? null : idx))
                }
              />
            </motion.div>
          ) : (
            <motion.div
              key="weather-wind"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              <WindVectorChart
                slots={activeDay?.slots ?? weather.todaySlots}
                activeSlotIndex={activeSlotIdx}
                onSelectSlot={(idx) =>
                  setActiveSlotIdx((prev) => (prev === idx ? null : idx))
                }
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* 8-Day Forecast Strip */}
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 pt-2">
          {formattedDays.map((day, idx) => {
            const selected = idx === selectedDayIdx;
            const showNightMoon = idx === 0 && !weather.current.isDay;
            return (
              <button
                key={day.dateStr}
                type="button"
                onClick={(e) => {
                  triggerInkRipple(e, 'surface');
                  setSelectedDayIdx(idx);
                  setActiveSlotIdx(null);
                  playSoftTap();
                }}
                className={`relative overflow-hidden rounded-[16px] py-3 px-1.5 flex flex-col items-center justify-between gap-2 transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[var(--surface-2)] border border-[var(--outline)]/70'
                    : 'bg-transparent border border-transparent hover:bg-[var(--surface-2)]/60'
                }`}
              >
                <span className="text-xs font-bold text-[var(--text)]">{day.dayShort}</span>

                <CelestialIcon
                  isDay={!showNightMoon}
                  hour24={showNightMoon ? 21 : 9}
                  weatherCode={day.weatherCode}
                  size={34}
                />

                <div className="flex items-center gap-1.5 text-xs font-bold tabular-nums">
                  <span className="text-[var(--text)]">{toDisplayTemp(day.maxC, unit)}°</span>
                  <span className="text-[var(--text-muted)]">{toDisplayTemp(day.minC, unit)}°</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Additional Atmospheric & Daylight Details Below */}
        <div className="pt-4 border-t border-[var(--outline)]/35 space-y-3">
          <h2 className="text-sm font-bold text-[var(--text)]">Atmospheric &amp; Daylight Details</h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="rounded-[18px] border border-[var(--outline)]/40 bg-[var(--surface-2)]/65 p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                <Sunrise className="h-3.5 w-3.5 text-[#f59e0b]" />
                <span>Sunrise &amp; Sunset</span>
              </div>
              <div className="text-sm font-extrabold tabular-nums text-[var(--text)]">
                {formatClockIso(activeDay?.sunriseIso ?? '', use24Hour)} ·{' '}
                {formatClockIso(activeDay?.sunsetIso ?? '', use24Hour)}
              </div>
              <div className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
                <Sunset className="h-3 w-3 text-[#f97316]" />
                <span>
                  {getDaylightDurationLabel(activeDay?.sunriseIso ?? '', activeDay?.sunsetIso ?? '') ||
                    'Daily solar cycle'}
                </span>
              </div>
            </div>

            <div className="rounded-[18px] border border-[var(--outline)]/40 bg-[var(--surface-2)]/65 p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                <SunMedium className="h-3.5 w-3.5 text-[#eab308]" />
                <span>UV Index</span>
              </div>
              <div className="text-base font-extrabold tabular-nums text-[var(--text)]">
                {displayUv}
              </div>
              <div className="text-[11px] font-medium text-[var(--text-muted)]">
                {describeUvLevel(displayUv)} exposure
              </div>
            </div>

            <div className="rounded-[18px] border border-[var(--outline)]/40 bg-[var(--surface-2)]/65 p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                <Compass className="h-3.5 w-3.5 text-[var(--primary)]" />
                <span>Wind Flow</span>
              </div>
              <div className="text-base font-extrabold tabular-nums text-[var(--text)]">
                {Math.round(heroWindKmh)} km/h
              </div>
              <div className="text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
                From {describeCompassDirection(heroWindDir)} ({Math.round(heroWindDir)}°)
              </div>
            </div>

            <div className="rounded-[18px] border border-[var(--outline)]/40 bg-[var(--surface-2)]/65 p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                <Eye className="h-3.5 w-3.5 text-[var(--primary)]" />
                <span>Visibility</span>
              </div>
              <div className="text-base font-extrabold tabular-nums text-[var(--text)]">
                {displayVis} km
              </div>
              <div className="text-[11px] font-medium text-[var(--text-muted)]">
                {Number(displayVis) >= 8 ? 'Clear horizon' : 'Reduced visibility'}
              </div>
            </div>

            <div className="rounded-[18px] border border-[var(--outline)]/40 bg-[var(--surface-2)]/65 p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                <Gauge className="h-3.5 w-3.5 text-[var(--primary)]" />
                <span>Pressure</span>
              </div>
              <div className="text-base font-extrabold tabular-nums text-[var(--text)]">
                {weather.current.pressureHpa} hPa
              </div>
              <div className="text-[11px] font-medium text-[var(--text-muted)]">
                {weather.current.pressureHpa >= 1013 ? 'High / Steady' : 'Lower pressure'}
              </div>
            </div>

            <div className="rounded-[18px] border border-[var(--outline)]/40 bg-[var(--surface-2)]/65 p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                {weather.current.cloudCover > 35 ? (
                  <Cloud className="h-3.5 w-3.5 text-[var(--primary)]" />
                ) : (
                  <Thermometer className="h-3.5 w-3.5 text-[var(--primary)]" />
                )}
                <span>Day Range</span>
              </div>
              <div className="text-base font-extrabold tabular-nums text-[var(--text)]">
                {toDisplayTemp(activeDay?.maxC ?? 32, unit)}° / {toDisplayTemp(activeDay?.minC ?? 24, unit)}°
              </div>
              <div className="text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
                Cloud cover {weather.current.cloudCover}%
              </div>
            </div>
          </div>
        </div>
      </motion.section>
    </div>
  );
}
