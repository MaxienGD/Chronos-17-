import { BackgroundId, InterfaceSettings, UiStyle } from '../types/clock';
import { KineticHorizonCanvas } from './KineticHorizonCanvas';

interface AmbientBackgroundProps {
  backgroundId: BackgroundId;
  resolvedTheme: 'dark' | 'light';
  uiStyle?: UiStyle;
  interfaceSettings?: InterfaceSettings;
  variant?: 'full' | 'preview';
}

function LiquidCausticLayer({
  resolvedTheme,
  isPreview,
}: {
  resolvedTheme: 'dark' | 'light';
  isPreview: boolean;
}) {
  const isLight = resolvedTheme === 'light';

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Primary refractive liquid orb */}
      <div
        className={`absolute -top-[14%] -left-[8%] h-[64%] w-[64%] rounded-full ${
          isPreview ? '' : 'lg-caustic-a'
        }`}
        style={{
          background: isLight
            ? 'radial-gradient(circle, rgba(112, 186, 255, 0.36) 0%, rgba(168, 218, 255, 0.14) 45%, transparent 72%)'
            : 'radial-gradient(circle, rgba(110, 194, 255, 0.24) 0%, rgba(110, 194, 255, 0.08) 45%, transparent 72%)',
          filter: isPreview ? 'blur(14px)' : 'blur(52px)',
        }}
      />

      {/* Secondary prismatic iris/cyan caustic */}
      <div
        className={`absolute -bottom-[18%] -right-[8%] h-[68%] w-[68%] rounded-full ${
          isPreview ? '' : 'lg-caustic-b'
        }`}
        style={{
          background: isLight
            ? 'radial-gradient(circle, rgba(180, 152, 255, 0.32) 0%, rgba(142, 224, 212, 0.16) 46%, transparent 74%)'
            : 'radial-gradient(circle, rgba(164, 134, 255, 0.22) 0%, rgba(92, 216, 204, 0.12) 46%, transparent 74%)',
          filter: isPreview ? 'blur(14px)' : 'blur(58px)',
        }}
      />

      {/* Diagonal optical glass light ribbon */}
      <div
        className={`absolute top-[22%] left-[-15%] h-[34%] w-[130%] rounded-full ${
          isPreview ? '' : 'lg-caustic-ribbon'
        }`}
        style={{
          background: isLight
            ? 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.56) 35%, rgba(176, 224, 255, 0.34) 65%, transparent 100%)'
            : 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.08) 35%, rgba(145, 210, 255, 0.12) 65%, transparent 100%)',
          filter: isPreview ? 'blur(10px)' : 'blur(38px)',
        }}
      />
    </div>
  );
}

function BackgroundArtwork({
  backgroundId,
  resolvedTheme,
  isPreview,
}: {
  backgroundId: BackgroundId;
  resolvedTheme: 'dark' | 'light';
  isPreview: boolean;
}) {
  const isLight = resolvedTheme === 'light';

  if (backgroundId === 'studio') {
    return (
      <div
        className="absolute inset-0"
        style={{
          background: isLight
            ? 'radial-gradient(120% 80% at 50% 0%, rgba(255,255,255,0.85) 0%, #f5f6fa 68%, #eceef5 100%)'
            : 'radial-gradient(120% 80% at 50% 0%, #141720 0%, #0c0d12 68%, #08090d 100%)',
        }}
      />
    );
  }

  if (backgroundId === 'frosted-aura') {
    return (
      <div
        className="absolute inset-0"
        style={{
          background: isLight
            ? 'linear-gradient(145deg, #edf2f9 0%, #f4f6fb 48%, #eaeff8 100%)'
            : 'linear-gradient(145deg, #0b1019 0%, #0d121c 50%, #090d14 100%)',
        }}
      >
        <div
          className="absolute -top-[18%] -left-[10%] h-[62%] w-[62%] rounded-full"
          style={{
            background: isLight
              ? 'radial-gradient(circle, rgba(136, 174, 232, 0.42) 0%, rgba(136, 174, 232, 0) 70%)'
              : 'radial-gradient(circle, rgba(102, 152, 224, 0.24) 0%, rgba(102, 152, 224, 0) 70%)',
            filter: isPreview ? 'blur(14px)' : 'blur(48px)',
          }}
        />
        <div
          className="absolute -bottom-[20%] -right-[8%] h-[64%] w-[64%] rounded-full"
          style={{
            background: isLight
              ? 'radial-gradient(circle, rgba(169, 159, 232, 0.36) 0%, rgba(169, 159, 232, 0) 72%)'
              : 'radial-gradient(circle, rgba(145, 134, 218, 0.2) 0%, rgba(145, 134, 218, 0) 72%)',
            filter: isPreview ? 'blur(16px)' : 'blur(56px)',
          }}
        />
        <div
          className="absolute top-[28%] right-[16%] h-[42%] w-[42%] rounded-full"
          style={{
            background: isLight
              ? 'radial-gradient(circle, rgba(176, 224, 230, 0.34) 0%, rgba(176, 224, 230, 0) 70%)'
              : 'radial-gradient(circle, rgba(114, 194, 208, 0.14) 0%, rgba(114, 194, 208, 0) 70%)',
            filter: isPreview ? 'blur(12px)' : 'blur(44px)',
          }}
        />
      </div>
    );
  }

  if (backgroundId === 'botanical-sage') {
    const stroke = isLight ? 'rgba(34, 88, 62, 0.13)' : 'rgba(138, 218, 178, 0.13)';
    return (
      <div
        className="absolute inset-0"
        style={{
          background: isLight
            ? 'linear-gradient(150deg, #edf4ef 0%, #f3f7f4 55%, #e6efe9 100%)'
            : 'linear-gradient(150deg, #09120e 0%, #0b1410 55%, #070e0b 100%)',
        }}
      >
        <div
          className="absolute -top-[16%] right-[4%] h-[58%] w-[58%] rounded-full"
          style={{
            background: isLight
              ? 'radial-gradient(circle, rgba(116, 186, 148, 0.36) 0%, rgba(116, 186, 148, 0) 70%)'
              : 'radial-gradient(circle, rgba(78, 168, 124, 0.2) 0%, rgba(78, 168, 124, 0) 70%)',
            filter: isPreview ? 'blur(14px)' : 'blur(50px)',
          }}
        />
        <div
          className="absolute -bottom-[18%] -left-[8%] h-[54%] w-[54%] rounded-full"
          style={{
            background: isLight
              ? 'radial-gradient(circle, rgba(172, 204, 166, 0.34) 0%, rgba(172, 204, 166, 0) 70%)'
              : 'radial-gradient(circle, rgba(124, 178, 134, 0.14) 0%, rgba(124, 178, 134, 0) 70%)',
            filter: isPreview ? 'blur(14px)' : 'blur(48px)',
          }}
        />
        <svg
          viewBox="0 0 800 600"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <path
            d="M 520 -40 C 620 80, 680 220, 560 340 C 440 460, 220 420, 120 560"
            fill="none"
            stroke={stroke}
            strokeWidth={isPreview ? 3 : 1.5}
          />
          <path
            d="M 590 -30 C 700 110, 740 270, 610 400 C 480 530, 260 490, 170 620"
            fill="none"
            stroke={stroke}
            strokeWidth={isPreview ? 2.5 : 1.2}
          />
          <circle
            cx="640"
            cy="140"
            r="150"
            fill="none"
            stroke={stroke}
            strokeWidth={isPreview ? 2.5 : 1.2}
          />
        </svg>
      </div>
    );
  }

  if (backgroundId === 'clay-silk') {
    const stroke = isLight ? 'rgba(156, 74, 52, 0.12)' : 'rgba(244, 166, 142, 0.12)';
    return (
      <div
        className="absolute inset-0"
        style={{
          background: isLight
            ? 'linear-gradient(140deg, #faf1ec 0%, #f6ece6 52%, #f1e4dc 100%)'
            : 'linear-gradient(140deg, #160e0d 0%, #120c0c 52%, #0e0a0b 100%)',
        }}
      >
        <div
          className="absolute -top-[14%] -left-[12%] h-[60%] w-[60%] rounded-full"
          style={{
            background: isLight
              ? 'radial-gradient(circle, rgba(232, 158, 134, 0.4) 0%, rgba(232, 158, 134, 0) 70%)'
              : 'radial-gradient(circle, rgba(212, 118, 96, 0.22) 0%, rgba(212, 118, 96, 0) 70%)',
            filter: isPreview ? 'blur(14px)' : 'blur(54px)',
          }}
        />
        <div
          className="absolute bottom-[-16%] right-[-6%] h-[58%] w-[58%] rounded-full"
          style={{
            background: isLight
              ? 'radial-gradient(circle, rgba(228, 186, 154, 0.38) 0%, rgba(228, 186, 154, 0) 72%)'
              : 'radial-gradient(circle, rgba(196, 142, 108, 0.17) 0%, rgba(196, 142, 108, 0) 72%)',
            filter: isPreview ? 'blur(14px)' : 'blur(52px)',
          }}
        />
        <svg
          viewBox="0 0 800 600"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <path
            d="M -60 440 C 160 320, 380 490, 860 220"
            fill="none"
            stroke={stroke}
            strokeWidth={isPreview ? 3 : 1.5}
          />
          <path
            d="M -40 490 C 190 365, 420 535, 860 275"
            fill="none"
            stroke={stroke}
            strokeWidth={isPreview ? 2.5 : 1.2}
          />
        </svg>
      </div>
    );
  }

  if (backgroundId === 'twilight-bloom') {
    return (
      <div
        className="absolute inset-0"
        style={{
          background: isLight
            ? 'linear-gradient(155deg, #eeeef9 0%, #f3f1fb 50%, #e9eaf8 100%)'
            : 'linear-gradient(155deg, #0b0c18 0%, #0d0e1a 52%, #080912 100%)',
        }}
      >
        <div
          className="absolute top-[-16%] left-[18%] h-[62%] w-[62%] rounded-full"
          style={{
            background: isLight
              ? 'radial-gradient(circle, rgba(132, 146, 232, 0.36) 0%, rgba(132, 146, 232, 0) 70%)'
              : 'radial-gradient(circle, rgba(96, 114, 218, 0.24) 0%, rgba(96, 114, 218, 0) 70%)',
            filter: isPreview ? 'blur(15px)' : 'blur(54px)',
          }}
        />
        <div
          className="absolute bottom-[-18%] left-[-10%] h-[56%] w-[56%] rounded-full"
          style={{
            background: isLight
              ? 'radial-gradient(circle, rgba(178, 144, 224, 0.34) 0%, rgba(178, 144, 224, 0) 70%)'
              : 'radial-gradient(circle, rgba(150, 112, 206, 0.2) 0%, rgba(150, 112, 206, 0) 70%)',
            filter: isPreview ? 'blur(14px)' : 'blur(50px)',
          }}
        />
      </div>
    );
  }

  if (backgroundId === 'solstice-dune') {
    const arcStroke = isLight ? 'rgba(182, 120, 38, 0.14)' : 'rgba(246, 192, 110, 0.14)';
    return (
      <div
        className="absolute inset-0"
        style={{
          background: isLight
            ? 'linear-gradient(180deg, #faf5eb 0%, #f5efe3 58%, #eee6d6 100%)'
            : 'linear-gradient(180deg, #110f0b 0%, #12100d 58%, #0b0a09 100%)',
        }}
      >
        <div
          className="absolute -top-[22%] left-1/2 -translate-x-1/2 h-[64%] w-[78%] rounded-full"
          style={{
            background: isLight
              ? 'radial-gradient(circle, rgba(242, 188, 102, 0.36) 0%, rgba(242, 188, 102, 0) 72%)'
              : 'radial-gradient(circle, rgba(228, 162, 72, 0.2) 0%, rgba(228, 162, 72, 0) 72%)',
            filter: isPreview ? 'blur(14px)' : 'blur(56px)',
          }}
        />
        <svg
          viewBox="0 0 800 600"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <path
            d="M -40 410 Q 400 280 840 430"
            fill="none"
            stroke={arcStroke}
            strokeWidth={isPreview ? 3 : 1.5}
          />
          <circle
            cx="400"
            cy="120"
            r="210"
            fill="none"
            stroke={arcStroke}
            strokeWidth={isPreview ? 2.5 : 1.2}
          />
        </svg>
      </div>
    );
  }

  // pebble-contours
  const ringStroke = isLight ? 'rgba(48, 72, 98, 0.12)' : 'rgba(176, 204, 232, 0.11)';
  return (
    <div
      className="absolute inset-0"
      style={{
        background: isLight
          ? 'linear-gradient(145deg, #eef2f5 0%, #f4f6f8 50%, #e7edf2 100%)'
          : 'linear-gradient(145deg, #0b0f14 0%, #0d1218 52%, #080b0f 100%)',
      }}
    >
      <div
        className="absolute top-[12%] left-[8%] h-[48%] w-[48%] rounded-full"
        style={{
          background: isLight
            ? 'radial-gradient(circle, rgba(132, 168, 198, 0.28) 0%, rgba(132, 168, 198, 0) 70%)'
            : 'radial-gradient(circle, rgba(102, 144, 182, 0.16) 0%, rgba(102, 144, 182, 0) 70%)',
          filter: isPreview ? 'blur(12px)' : 'blur(48px)',
        }}
      />
      <svg
        viewBox="0 0 800 600"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        {[85, 138, 195, 258, 326].map((r, idx) => (
          <rect
            key={r}
            x={540 - r}
            y={220 - r * 0.78}
            width={r * 2}
            height={r * 1.56}
            rx={r * (0.58 - idx * 0.03)}
            fill="none"
            stroke={ringStroke}
            strokeWidth={isPreview ? 2.6 : 1.25}
            transform={`rotate(${-14 + idx * 3} 540 220)`}
          />
        ))}
        {[70, 120, 175].map((r, idx) => (
          <circle
            key={r}
            cx="150"
            cy="490"
            r={r + idx * 4}
            fill="none"
            stroke={ringStroke}
            strokeWidth={isPreview ? 2.4 : 1.15}
          />
        ))}
      </svg>
    </div>
  );
}

export function AmbientBackground({
  backgroundId,
  resolvedTheme,
  uiStyle = 'classic',
  interfaceSettings,
  variant = 'full',
}: AmbientBackgroundProps) {
  const isLiquidGlass = uiStyle === 'liquid-glass';
  const isNeumorphic = uiStyle === 'neumorphic';
  const isKineticHorizon = uiStyle === 'kinetic-horizon';
  const isLight = resolvedTheme === 'light';
  const showCaustics = isLiquidGlass && (interfaceSettings?.glassCaustics ?? true);

  const neuSurface = (
    <div
      className="absolute inset-0"
      style={{
        background: isLight
          ? 'radial-gradient(120% 90% at 20% 10%, #ebeff7 0%, #e5e9f2 62%, #dfe4ee 100%)'
          : 'radial-gradient(120% 90% at 20% 10%, #222837 0%, #1e2330 62%, #191e29 100%)',
      }}
    />
  );

  const horizonOverrideHour =
    interfaceSettings?.horizonTimeMode === 'custom'
      ? interfaceSettings.horizonCustomHour
      : null;

  if (variant === 'preview') {
    return (
      <div className="relative h-full w-full overflow-hidden">
        {isKineticHorizon ? (
          <KineticHorizonCanvas
            variant="preview"
            warmthPct={interfaceSettings?.horizonWarmth ?? 100}
            resolvedTheme={resolvedTheme}
          />
        ) : isNeumorphic ? (
          neuSurface
        ) : (
          <BackgroundArtwork
            backgroundId={backgroundId}
            resolvedTheme={resolvedTheme}
            isPreview
          />
        )}
        {showCaustics && <LiquidCausticLayer resolvedTheme={resolvedTheme} isPreview />}
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden transition-opacity duration-500"
    >
      {isKineticHorizon ? (
        <KineticHorizonCanvas
          variant="backdrop"
          overrideHourDecimal={horizonOverrideHour}
          warmthPct={interfaceSettings?.horizonWarmth ?? 100}
          drift={interfaceSettings?.horizonDrift ?? 'calm'}
          grain={interfaceSettings?.horizonGrain ?? true}
          resolvedTheme={resolvedTheme}
        />
      ) : isNeumorphic ? (
        neuSurface
      ) : (
        <BackgroundArtwork
          backgroundId={backgroundId}
          resolvedTheme={resolvedTheme}
          isPreview={false}
        />
      )}
      {showCaustics && <LiquidCausticLayer resolvedTheme={resolvedTheme} isPreview={false} />}
    </div>
  );
}
