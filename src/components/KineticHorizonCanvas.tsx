import { useEffect, useState } from 'react';
import { computeSolarState, SolarState } from '../utils/solar';

interface KineticHorizonCanvasProps {
  variant?: 'backdrop' | 'card' | 'preview';
  overrideHourDecimal?: number | null;
  warmthPct?: number;
  drift?: 'calm' | 'breeze' | 'still';
  grain?: boolean;
  resolvedTheme?: 'dark' | 'light';
  solarStateOverride?: SolarState;
}

const STAR_COORDS = [
  { x: 11, y: 14, r: 1.2, delay: '0s' },
  { x: 24, y: 9, r: 1.5, delay: '0.7s' },
  { x: 37, y: 21, r: 1.0, delay: '1.3s' },
  { x: 48, y: 12, r: 1.4, delay: '0.4s' },
  { x: 63, y: 17, r: 1.1, delay: '1.8s' },
  { x: 76, y: 8, r: 1.6, delay: '0.9s' },
  { x: 88, y: 23, r: 1.2, delay: '1.5s' },
  { x: 18, y: 31, r: 1.0, delay: '2.1s' },
  { x: 56, y: 28, r: 1.2, delay: '1.1s' },
  { x: 83, y: 36, r: 1.1, delay: '0.2s' },
];

export function KineticHorizonCanvas({
  variant = 'card',
  overrideHourDecimal = null,
  warmthPct = 100,
  drift = 'calm',
  grain = true,
  resolvedTheme = 'dark',
  solarStateOverride,
}: KineticHorizonCanvasProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    if (solarStateOverride || variant === 'preview') return;
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, [solarStateOverride, variant]);

  const solar =
    solarStateOverride ??
    computeSolarState(now, {
      overrideHourDecimal: variant === 'preview' ? 6.45 : overrideHourDecimal,
      warmthPct,
      resolvedTheme,
    });

  const { palette, azimuthPct, altitudePct } = solar;
  const isPreview = variant === 'preview';
  const isCard = variant === 'card';
  const animateDrift = !isPreview && drift !== 'still';
  const driftSpeedClass = drift === 'breeze' ? 'kh-drift-breeze' : 'kh-drift-calm';

  // Position solar/lunar orb from sky top (0% top = 100% altitude)
  const orbTopPct = Math.max(8, Math.min(74, 100 - altitudePct));

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* 1. Primary Real-Time Solar Sky Gradient */}
      <div
        className="absolute inset-0 transition-colors duration-700"
        style={{
          background: `linear-gradient(180deg, ${palette.zenith} 0%, ${palette.midSky} 48%, ${palette.horizon} 100%)`,
        }}
      />

      {/* 2. Real-Time Solar / Lunar Glow Positioned by Actual Sun Azimuth & Altitude */}
      <div
        className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-700"
        style={{
          left: `${azimuthPct}%`,
          top: `${orbTopPct}%`,
          width: isPreview ? '78px' : isCard ? '340px' : '520px',
          height: isPreview ? '78px' : isCard ? '340px' : '520px',
          background: `radial-gradient(circle, ${palette.sunGlow} 0%, transparent 70%)`,
          filter: isPreview ? 'blur(6px)' : 'blur(24px)',
        }}
      />

      {/* Crisp Solar / Lunar Disc inside Local Clock card & preview */}
      {(isCard || isPreview) && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-700"
          style={{
            left: `${azimuthPct}%`,
            top: `${orbTopPct}%`,
            width: isPreview ? '14px' : '38px',
            height: isPreview ? '14px' : '38px',
            background: palette.sunCore,
            opacity: palette.isNightSky ? 0.72 : 0.85,
            boxShadow: `0 0 ${isPreview ? 12 : 34}px ${palette.sunGlow}`,
          }}
        />
      )}

      {/* 3. Subtle Starfield during Twilight / Deep Indigo Night */}
      {grain && palette.starOpacity > 0.04 && !isPreview && (
        <div
          className="absolute inset-0 transition-opacity duration-700"
          style={{ opacity: palette.starOpacity }}
        >
          {STAR_COORDS.map((star, idx) => (
            <span
              key={idx}
              className={animateDrift ? 'kh-star-twinkle absolute rounded-full bg-white' : 'absolute rounded-full bg-white'}
              style={{
                left: `${star.x}%`,
                top: `${star.y}%`,
                width: `${star.r * 2}px`,
                height: `${star.r * 2}px`,
                animationDelay: star.delay,
              }}
            />
          ))}
        </div>
      )}

      {/* 4. Kinetic Sand Dune Ridges Along Horizon */}
      <svg
        viewBox="0 0 1200 320"
        preserveAspectRatio="none"
        className={`absolute bottom-0 left-[-6%] w-[112%] ${
          isPreview ? 'h-[48%]' : isCard ? 'h-[44%]' : 'h-[36%]'
        } ${animateDrift ? driftSpeedClass : ''}`}
      >
        <path
          d="M 0 195 Q 240 125 520 182 T 1020 164 T 1200 190 L 1200 320 L 0 320 Z"
          fill={palette.duneBack}
          fillOpacity={variant === 'backdrop' ? 0.58 : 0.78}
        />
        <path
          d="M 0 232 Q 310 176 640 225 T 1200 206 L 1200 320 L 0 320 Z"
          fill={palette.duneFront}
          fillOpacity={variant === 'backdrop' ? 0.72 : 0.9}
        />
      </svg>

      {/* 5. Atmospheric Sand Grain Texture Overlay */}
      {grain && !isPreview && (
        <div
          className="absolute inset-0 opacity-[0.045] mix-blend-overlay"
          style={{
            backgroundImage:
              'radial-gradient(rgba(255,255,255,0.75) 0.6px, transparent 0.6px), radial-gradient(rgba(0,0,0,0.6) 0.6px, transparent 0.6px)',
            backgroundSize: '18px 18px',
            backgroundPosition: '0 0, 9px 9px',
          }}
        />
      )}

      {/* 6. Soft Readability Veil in Backdrop mode so secondary tabs remain legible */}
      {variant === 'backdrop' && (
        <div
          className="absolute inset-0 transition-colors duration-500"
          style={{
            background:
              resolvedTheme === 'dark'
                ? 'rgba(8, 11, 20, 0.34)'
                : 'rgba(255, 250, 242, 0.14)',
          }}
        />
      )}
    </div>
  );
}
