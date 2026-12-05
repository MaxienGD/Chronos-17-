import { motion } from 'motion/react';
import {
  Check,
  Clock,
  Droplets,
  Image as ImageIcon,
  Keyboard,
  Layers,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
} from 'lucide-react';
import { BACKGROUND_OPTIONS, THEME_OPTIONS } from '../data/presets';
import {
  AlertSoundId,
  AppearanceMode,
  BackgroundId,
  ClockFaceStyle,
  IconColorMode,
  InterfaceSettings,
  TempUnit,
  ThemeId,
  UiStyle,
} from '../types/clock';
import { triggerInkRipple } from '../utils/ripple';
import { computeSolarState, formatHourDecimal } from '../utils/solar';
import { ALERT_SOUND_OPTIONS, playAlertSound } from '../utils/sound';
import { AmbientBackground } from './AmbientBackground';

interface MoreViewProps {
  appearanceMode: AppearanceMode;
  resolvedTheme: 'dark' | 'light';
  themeSeed: ThemeId;
  backgroundId: BackgroundId;
  uiStyle: UiStyle;
  interfaceSettings: InterfaceSettings;
  liquidGlassUnlocked: boolean;
  neumorphicUnlocked: boolean;
  iconColorMode: IconColorMode;
  alertSound: AlertSoundId;
  clockFaceStyle: ClockFaceStyle;
  use24Hour: boolean;
  tempUnit: TempUnit;
  onChangeAppearance: (mode: AppearanceMode) => void;
  onChangeThemeSeed: (seed: ThemeId) => void;
  onChangeBackground: (id: BackgroundId) => void;
  onChangeUiStyle: (style: UiStyle) => void;
  onUpdateInterfaceSettings: (patch: Partial<InterfaceSettings>) => void;
  onResetInterfaceSettings: (style: UiStyle) => void;
  onChangeIconColorMode: (mode: IconColorMode) => void;
  onChangeAlertSound: (sound: AlertSoundId) => void;
  onChangeClockFaceStyle: (style: ClockFaceStyle) => void;
  onChangeUse24Hour: (use24: boolean) => void;
  onChangeTempUnit: (unit: TempUnit) => void;
}

const CLOCK_FACE_OPTIONS: {
  id: ClockFaceStyle;
  label: string;
  description: string;
}[] = [
  {
    id: 'analog',
    label: 'Analog',
    description: 'Scalloped Material 3 dial with animated sweep or spring hands',
  },
  {
    id: 'split-flap',
    label: 'Station Board',
    description: 'Mechanical UK transport split-flap departure grid display',
  },
  {
    id: 'digital',
    label: 'Digital',
    description: 'Classic 7-segment LCD wristwatch display with backlight',
  },
  {
    id: 'pixel-minimal',
    label: 'Pixel Minimal',
    description: 'Oversized stacked typography inside a squircle or pill with ambient color shift',
  },
  {
    id: 'chronograph',
    label: 'Chronograph Radar',
    description: 'Futuristic concentric rings sweeping for seconds, minutes, and hours',
  },
];

const APPEARANCE_OPTIONS: { id: AppearanceMode; label: string; icon: typeof Moon }[] = [
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'system', label: 'System', icon: Monitor },
];

const ICON_COLOR_OPTIONS: {
  id: IconColorMode;
  label: string;
  description: string;
  swatches: string[];
}[] = [
  {
    id: 'google',
    label: 'Google Classic',
    description: 'Signature Blue, Red, Yellow, Green, and Purple tab accents',
    swatches: ['#4285f4', '#ea4335', '#f9ab00', '#34a853', '#a142f4'],
  },
  {
    id: 'monochrome',
    label: 'Monochrome',
    description: 'Clean high-contrast neutral ink across all menu icons',
    swatches: ['var(--text)', 'var(--text-muted)', 'var(--text)', 'var(--text-muted)'],
  },
];

const KEYBOARD_SHORTCUTS: { keys: string; action: string }[] = [
  { keys: '1 – 6', action: 'Switch between Local, Alarms, Timer, Stopwatch, Weather, and More' },
  { keys: '← / →', action: 'Step backward or forward across navigation tabs' },
  { keys: 'Space', action: 'Start or pause active Timer or Stopwatch' },
  { keys: 'R', action: 'Reset active Timer or Stopwatch' },
  { keys: 'L', action: 'Record split lap while in Stopwatch' },
  { keys: 'Esc', action: 'Exit Bedside full-screen mode' },
  { keys: '?', action: 'Open this More & Shortcuts reference screen' },
];

export function MoreView({
  appearanceMode,
  resolvedTheme,
  themeSeed,
  backgroundId,
  uiStyle,
  interfaceSettings,
  liquidGlassUnlocked,
  neumorphicUnlocked,
  iconColorMode,
  alertSound,
  clockFaceStyle,
  use24Hour,
  tempUnit,
  onChangeAppearance,
  onChangeThemeSeed,
  onChangeBackground,
  onChangeUiStyle,
  onUpdateInterfaceSettings,
  onResetInterfaceSettings,
  onChangeIconColorMode,
  onChangeAlertSound,
  onChangeClockFaceStyle,
  onChangeUse24Hour,
  onChangeTempUnit,
}: MoreViewProps) {
  const styleOptions: { id: UiStyle; label: string; description: string }[] = [
    {
      id: 'classic',
      label: 'Classic Matte',
      description: 'Crisp tonal surfaces with clean matte depth and borders',
    },
    {
      id: 'kinetic-horizon',
      label: 'Kinetic Sand',
      description:
        'Local Clock shifts gradient in real time with sun elevation from amber sunrise to deep indigo night',
    },
    ...(liquidGlassUnlocked
      ? [
          {
            id: 'liquid-glass' as UiStyle,
            label: 'Liquid Glass',
            description: 'Optical frosted refraction, specular bevels, caustics & droplet nav',
          },
        ]
      : []),
    ...(neumorphicUnlocked
      ? [
          {
            id: 'neumorphic' as UiStyle,
            label: 'Neumorphic Soft',
            description: 'Softly extruded tactile hardware with dual-tone shadows & squishy press',
          },
        ]
      : []),
  ];

  const activeStyleLabel =
    styleOptions.find((s) => s.id === uiStyle)?.label ?? 'Classic Matte';

  const previewSolar = computeSolarState(new Date(), {
    overrideHourDecimal:
      interfaceSettings.horizonTimeMode === 'custom'
        ? interfaceSettings.horizonCustomHour
        : null,
    warmthPct: interfaceSettings.horizonWarmth,
    resolvedTheme,
  });

  return (
    <div className="space-y-6">
      {/* Interface Style Selector (Secrets stay hidden until discovered) */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 26 }}
        className="rounded-[26px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/85 p-5 sm:p-7 space-y-4"
      >
        <div className="flex items-center gap-2">
          {uiStyle === 'neumorphic' ? (
            <Layers className="h-4 w-4 text-[var(--primary)]" />
          ) : uiStyle === 'kinetic-horizon' ? (
            <Sunrise className="h-4 w-4 text-[var(--primary)]" />
          ) : uiStyle === 'liquid-glass' ? (
            <Droplets className="h-4 w-4 text-[var(--primary)]" />
          ) : (
            <Sparkles className="h-4 w-4 text-[var(--primary)]" />
          )}
          <div>
            <h2 className="text-base font-bold text-[var(--text)]">Interface Style</h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Choose the visual atmosphere and surface behavior across your clock
            </p>
          </div>
        </div>

        <div
          className={`grid grid-cols-1 gap-3 ${
            styleOptions.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
          }`}
          role="group"
          aria-label="Interface style"
        >
          {styleOptions.map((opt) => {
            const active = uiStyle === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={(e) => {
                  triggerInkRipple(e, 'surface');
                  onChangeUiStyle(opt.id);
                }}
                className={`relative overflow-hidden rounded-[20px] border p-4 flex flex-col gap-3 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[var(--primary)] bg-[var(--primary-container)]/45 text-[var(--text)]'
                    : 'border-[var(--outline)]/50 bg-[var(--surface-2)]/75 text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--primary)]/50'
                }`}
              >
                <div className="relative h-16 w-full overflow-hidden rounded-[14px] border border-[var(--outline)]/45">
                  <AmbientBackground
                    backgroundId={backgroundId}
                    resolvedTheme={resolvedTheme}
                    uiStyle={opt.id}
                    interfaceSettings={interfaceSettings}
                    variant="preview"
                  />
                  <div className="absolute inset-0 flex items-center justify-center p-2">
                    {opt.id === 'liquid-glass' ? (
                      <div
                        className="h-9 w-3/4 rounded-xl border border-white/60 backdrop-blur-md flex items-center justify-between px-3"
                        style={{
                          background:
                            resolvedTheme === 'light'
                              ? 'linear-gradient(135deg, rgba(255,255,255,0.75), rgba(255,255,255,0.28))'
                              : 'linear-gradient(135deg, rgba(255,255,255,0.22), rgba(255,255,255,0.06))',
                          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.7)',
                        }}
                      >
                        <span className="h-2.5 w-2.5 rounded-full bg-white/80" />
                        <span className="h-1.5 w-10 rounded-full bg-white/55" />
                      </div>
                    ) : opt.id === 'neumorphic' ? (
                      <div
                        className="h-9 w-3/4 rounded-xl flex items-center justify-between px-3"
                        style={{
                          background: resolvedTheme === 'light' ? '#e5e9f2' : '#1e2330',
                          boxShadow:
                            resolvedTheme === 'light'
                              ? '4px 4px 8px rgba(163, 174, 194, 0.72), -4px -4px 8px rgba(255, 255, 255, 0.92), inset 0 1px 0 rgba(255,255,255,0.7)'
                              : '4px 4px 8px rgba(10, 12, 18, 0.78), -3px -3px 7px rgba(42, 49, 67, 0.65), inset 0 1px 0 rgba(255,255,255,0.06)',
                        }}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full"
                          style={{
                            background: resolvedTheme === 'light' ? '#dce1ec' : '#191d28',
                            boxShadow:
                              resolvedTheme === 'light'
                                ? 'inset 2px 2px 3px rgba(163, 174, 194, 0.75), inset -2px -2px 3px rgba(255, 255, 255, 0.9)'
                                : 'inset 2px 2px 3px rgba(10, 12, 18, 0.85), inset -2px -2px 3px rgba(42, 49, 67, 0.55)',
                          }}
                        />
                        <span
                          className="h-2 w-10 rounded-full"
                          style={{
                            background: 'var(--primary)',
                            boxShadow: '0 0 8px var(--glow)',
                          }}
                        />
                      </div>
                    ) : opt.id === 'kinetic-horizon' ? (
                      <div className="h-9 w-3/4 rounded-xl border border-white/40 bg-black/15 backdrop-blur-sm flex items-center justify-between px-3">
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.9)]" />
                        <span className="h-1.5 w-10 rounded-full bg-white/75" />
                      </div>
                    ) : (
                      <div className="h-9 w-3/4 rounded-xl border border-[var(--outline)]/60 bg-[var(--surface-1)] flex items-center justify-between px-3">
                        <span className="h-2.5 w-2.5 rounded-full bg-[var(--primary)]" />
                        <span className="h-1.5 w-10 rounded-full bg-[var(--outline)]" />
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[var(--text)]">{opt.label}</div>
                    <p className="text-xs text-[var(--text-muted)] leading-snug mt-0.5">
                      {opt.description}
                    </p>
                  </div>
                  {active && <Check className="h-4 w-4 shrink-0 mt-0.5 text-[var(--primary)]" />}
                </div>
              </button>
            );
          })}
        </div>
      </motion.section>

      {/* Adjust Selected Interface Settings */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.015, type: 'spring', stiffness: 300, damping: 26 }}
        className="rounded-[26px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/85 p-5 sm:p-7 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[var(--primary)]" />
            <div>
              <h2 className="text-base font-bold text-[var(--text)]">
                Customize {activeStyleLabel}
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Tune the look, motion, and depth of your active interface style
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              triggerInkRipple(e, 'surface');
              onResetInterfaceSettings(uiStyle);
            }}
            className="min-h-[40px] rounded-full border border-[var(--outline)]/55 bg-[var(--surface-2)]/80 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--primary)]/50 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>

        {/* Controls for Classic Matte */}
        {uiStyle === 'classic' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text)]">
                <span>Surface Depth</span>
                <span className="text-[var(--text-muted)] capitalize">
                  {interfaceSettings.classicContrast}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label="Surface contrast">
                {(
                  [
                    { id: 'soft', label: 'Soft' },
                    { id: 'balanced', label: 'Balanced' },
                    { id: 'crisp', label: 'Crisp' },
                  ] as const
                ).map((opt) => {
                  const active = interfaceSettings.classicContrast === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={(e) => {
                        triggerInkRipple(e, 'surface');
                        onUpdateInterfaceSettings({ classicContrast: opt.id });
                      }}
                      className={`min-h-[44px] rounded-[14px] border px-3 text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                          : 'border-[var(--outline)]/50 bg-[var(--surface-2)]/80 text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text)]">
                <span>Card Corner Shape</span>
                <span className="text-[var(--text-muted)] capitalize">
                  {interfaceSettings.classicCornerRadius}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label="Card corner radius">
                {(
                  [
                    { id: 'sharp', label: 'Compact' },
                    { id: 'rounded', label: 'Rounded' },
                    { id: 'pillow', label: 'Pillow' },
                  ] as const
                ).map((opt) => {
                  const active = interfaceSettings.classicCornerRadius === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={(e) => {
                        triggerInkRipple(e, 'surface');
                        onUpdateInterfaceSettings({ classicCornerRadius: opt.id });
                      }}
                      className={`min-h-[44px] rounded-[14px] border px-3 text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                          : 'border-[var(--outline)]/50 bg-[var(--surface-2)]/80 text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Controls for Kinetic Sand / Horizon */}
        {uiStyle === 'kinetic-horizon' && (
          <div className="space-y-5">
            {/* Live vs Preview Time Mode */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text)]">
                <span>Sun Position Source</span>
                <span className="text-[var(--primary)] tabular-nums">
                  {previewSolar.phaseLabel} ·{' '}
                  {formatHourDecimal(previewSolar.hourDecimal, use24Hour)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Sun position mode">
                <button
                  type="button"
                  aria-pressed={interfaceSettings.horizonTimeMode === 'live'}
                  onClick={(e) => {
                    triggerInkRipple(e, 'surface');
                    onUpdateInterfaceSettings({ horizonTimeMode: 'live' });
                  }}
                  className={`min-h-[44px] rounded-[14px] border px-3 text-xs font-bold transition-colors cursor-pointer ${
                    interfaceSettings.horizonTimeMode === 'live'
                      ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                      : 'border-[var(--outline)]/50 bg-[var(--surface-2)]/80 text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  Live Sun (Real Time)
                </button>
                <button
                  type="button"
                  aria-pressed={interfaceSettings.horizonTimeMode === 'custom'}
                  onClick={(e) => {
                    triggerInkRipple(e, 'surface');
                    onUpdateInterfaceSettings({ horizonTimeMode: 'custom' });
                  }}
                  className={`min-h-[44px] rounded-[14px] border px-3 text-xs font-bold transition-colors cursor-pointer ${
                    interfaceSettings.horizonTimeMode === 'custom'
                      ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                      : 'border-[var(--outline)]/50 bg-[var(--surface-2)]/80 text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  Manual Time Scrub
                </button>
              </div>
            </div>

            {/* Interactive Sun Time Slider + Quick Solar Phase Shortcuts */}
            <div className="rounded-[18px] border border-[var(--outline)]/45 bg-[var(--surface-2)]/65 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text)]">
                <span>Preview Solar Arc</span>
                <span className="font-mono-tabular text-[var(--primary)]">
                  {interfaceSettings.horizonTimeMode === 'live'
                    ? 'Synced to clock'
                    : formatHourDecimal(interfaceSettings.horizonCustomHour, use24Hour)}
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={23.75}
                step={0.25}
                aria-label="Preview time of day for solar horizon"
                value={
                  interfaceSettings.horizonTimeMode === 'custom'
                    ? interfaceSettings.horizonCustomHour
                    : previewSolar.hourDecimal
                }
                onChange={(e) =>
                  onUpdateInterfaceSettings({
                    horizonTimeMode: 'custom',
                    horizonCustomHour: parseFloat(e.target.value),
                  })
                }
                className="w-full accent-[var(--primary)] cursor-pointer h-2"
              />

              <div className="grid grid-cols-4 gap-2">
                {[
                  { label: 'Sunrise', hour: 6.25, icon: Sunrise },
                  { label: 'Noon', hour: 12.5, icon: Sun },
                  { label: 'Sunset', hour: 18.25, icon: Sunset },
                  { label: 'Night', hour: 23.0, icon: Moon },
                ].map((preset) => {
                  const Icon = preset.icon;
                  const active =
                    interfaceSettings.horizonTimeMode === 'custom' &&
                    Math.abs(interfaceSettings.horizonCustomHour - preset.hour) < 0.35;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={(e) => {
                        triggerInkRipple(e, 'surface');
                        onUpdateInterfaceSettings({
                          horizonTimeMode: 'custom',
                          horizonCustomHour: preset.hour,
                        });
                      }}
                      className={`min-h-[40px] rounded-[12px] border px-2 inline-flex items-center justify-center gap-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        active
                          ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                          : 'border-[var(--outline)]/45 bg-[var(--surface-1)]/60 text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Horizon Warmth Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text)]">
                <span>Horizon Color Richness</span>
                <span className="font-mono-tabular text-[var(--primary)]">
                  {interfaceSettings.horizonWarmth}%
                </span>
              </div>
              <input
                type="range"
                min={65}
                max={145}
                step={5}
                aria-label="Horizon color richness"
                value={interfaceSettings.horizonWarmth}
                onChange={(e) =>
                  onUpdateInterfaceSettings({ horizonWarmth: parseInt(e.target.value, 10) })
                }
                className="w-full accent-[var(--primary)] cursor-pointer h-2"
              />
            </div>

            {/* Dune Drift Motion & Grain Toggle */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[var(--text)]">
                  Dune Drift Motion
                </span>
                <div className="grid grid-cols-3 gap-2" role="group" aria-label="Dune drift motion">
                  {(
                    [
                      { id: 'still', label: 'Still' },
                      { id: 'calm', label: 'Calm' },
                      { id: 'breeze', label: 'Breeze' },
                    ] as const
                  ).map((opt) => {
                    const active = interfaceSettings.horizonDrift === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={(e) => {
                          triggerInkRipple(e, 'surface');
                          onUpdateInterfaceSettings({ horizonDrift: opt.id });
                        }}
                        className={`min-h-[42px] rounded-[12px] border px-2 text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                            : 'border-[var(--outline)]/50 bg-[var(--surface-2)]/80 text-[var(--text-muted)] hover:text-[var(--text)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[var(--text)]">
                  Sand Grain &amp; Night Stars
                </span>
                <button
                  type="button"
                  aria-pressed={interfaceSettings.horizonGrain}
                  onClick={(e) => {
                    triggerInkRipple(e, 'surface');
                    onUpdateInterfaceSettings({ horizonGrain: !interfaceSettings.horizonGrain });
                  }}
                  className={`w-full min-h-[42px] rounded-[12px] border px-4 flex items-center justify-between text-xs font-bold transition-colors cursor-pointer ${
                    interfaceSettings.horizonGrain
                      ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                      : 'border-[var(--outline)]/50 bg-[var(--surface-2)]/80 text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  <span>Texture &amp; Starlight</span>
                  <span>{interfaceSettings.horizonGrain ? 'On' : 'Off'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Controls for Liquid Glass (only visible while active) */}
        {uiStyle === 'liquid-glass' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text)]">
                <span>Frost Blur Intensity</span>
                <span className="font-mono-tabular text-[var(--primary)]">
                  {interfaceSettings.glassBlur}px
                </span>
              </div>
              <input
                type="range"
                min={12}
                max={38}
                step={2}
                aria-label="Frost blur intensity"
                value={interfaceSettings.glassBlur}
                onChange={(e) =>
                  onUpdateInterfaceSettings({ glassBlur: parseInt(e.target.value, 10) })
                }
                className="w-full accent-[var(--primary)] cursor-pointer h-2"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text)]">
                <span>Specular Bevel Sheen</span>
                <span className="font-mono-tabular text-[var(--primary)]">
                  {interfaceSettings.glassSheen}%
                </span>
              </div>
              <input
                type="range"
                min={40}
                max={140}
                step={5}
                aria-label="Specular bevel sheen"
                value={interfaceSettings.glassSheen}
                onChange={(e) =>
                  onUpdateInterfaceSettings({ glassSheen: parseInt(e.target.value, 10) })
                }
                className="w-full accent-[var(--primary)] cursor-pointer h-2"
              />
            </div>

            <button
              type="button"
              aria-pressed={interfaceSettings.glassCaustics}
              onClick={(e) => {
                triggerInkRipple(e, 'surface');
                onUpdateInterfaceSettings({ glassCaustics: !interfaceSettings.glassCaustics });
              }}
              className={`w-full min-h-[44px] rounded-[14px] border px-4 flex items-center justify-between text-xs font-bold transition-colors cursor-pointer ${
                interfaceSettings.glassCaustics
                  ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                  : 'border-[var(--outline)]/50 bg-[var(--surface-2)]/80 text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              <span>Ambient Light Caustics</span>
              <span>{interfaceSettings.glassCaustics ? 'On' : 'Off'}</span>
            </button>
          </div>
        )}

        {/* Controls for Neumorphic Soft (only visible while active) */}
        {uiStyle === 'neumorphic' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text)]">
                <span>Extrusion Depth</span>
                <span className="text-[var(--text-muted)] capitalize">
                  {interfaceSettings.neuDepth}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label="Extrusion depth">
                {(
                  [
                    { id: 'subtle', label: 'Subtle' },
                    { id: 'medium', label: 'Medium' },
                    { id: 'deep', label: 'Deep' },
                  ] as const
                ).map((opt) => {
                  const active = interfaceSettings.neuDepth === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={(e) => {
                        triggerInkRipple(e, 'surface');
                        onUpdateInterfaceSettings({ neuDepth: opt.id });
                      }}
                      className={`min-h-[44px] rounded-[14px] border px-3 text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                          : 'border-[var(--outline)]/50 bg-[var(--surface-2)]/80 text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[var(--text)]">
                  Tactile Press Squish
                </span>
                <div className="grid grid-cols-3 gap-2" role="group" aria-label="Press squish">
                  {(
                    [
                      { id: 'firm', label: 'Firm' },
                      { id: 'plush', label: 'Plush' },
                      { id: 'bouncy', label: 'Bouncy' },
                    ] as const
                  ).map((opt) => {
                    const active = interfaceSettings.neuSquish === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={(e) => {
                          triggerInkRipple(e, 'surface');
                          onUpdateInterfaceSettings({ neuSquish: opt.id });
                        }}
                        className={`min-h-[42px] rounded-[12px] border px-2 text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                            : 'border-[var(--outline)]/50 bg-[var(--surface-2)]/80 text-[var(--text-muted)] hover:text-[var(--text)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[var(--text)]">
                  Hardware Surface Tint
                </span>
                <div className="grid grid-cols-2 gap-2" role="group" aria-label="Surface tint">
                  {(
                    [
                      { id: 'neutral', label: 'Pure Matte' },
                      { id: 'accent', label: 'Accent Tint' },
                    ] as const
                  ).map((opt) => {
                    const active = interfaceSettings.neuTint === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={(e) => {
                          triggerInkRipple(e, 'surface');
                          onUpdateInterfaceSettings({ neuTint: opt.id });
                        }}
                        className={`min-h-[42px] rounded-[12px] border px-2 text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                            : 'border-[var(--outline)]/50 bg-[var(--surface-2)]/80 text-[var(--text-muted)] hover:text-[var(--text)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </motion.section>

      {/* Local Clock Face Style */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 26 }}
        className="rounded-[26px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/85 p-5 sm:p-7 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-[var(--primary)]" />
          <div>
            <h2 className="text-base font-bold text-[var(--text)]">Local Clock Style</h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Choose how time is displayed on the Local Clock screen
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3" role="group" aria-label="Local clock style">
          {CLOCK_FACE_OPTIONS.map((opt) => {
            const active = clockFaceStyle === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={(e) => {
                  triggerInkRipple(e, 'surface');
                  onChangeClockFaceStyle(opt.id);
                }}
                className={`relative overflow-hidden min-h-[76px] rounded-[20px] border p-4 flex flex-col justify-between gap-2 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[var(--primary)] bg-[var(--primary-container)]/45 text-[var(--text)]'
                    : 'border-[var(--outline)]/50 bg-[var(--surface-2)]/75 text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--primary)]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className="text-sm font-bold text-[var(--text)]">{opt.label}</span>
                  {active && <Check className="h-4 w-4 shrink-0 text-[var(--primary)]" />}
                </div>
                <p className="text-xs text-[var(--text-muted)] leading-snug">{opt.description}</p>
              </button>
            );
          })}
        </div>
      </motion.section>

      {/* Time Format (12h / 24h) */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.02, type: 'spring', stiffness: 300, damping: 26 }}
        className="rounded-[26px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/85 p-5 sm:p-7 space-y-4"
      >
        <div>
          <h2 className="text-base font-bold text-[var(--text)]">Time Format</h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Switch between 12-hour (AM / PM) and 24-hour clock format across all views
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Time format 12 or 24 hour">
          {[
            { value: false, label: '12-Hour (AM / PM)' },
            { value: true, label: '24-Hour' },
          ].map((opt) => {
            const active = use24Hour === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                aria-pressed={active}
                onClick={(e) => {
                  triggerInkRipple(e, 'surface');
                  onChangeUse24Hour(opt.value);
                }}
                className={`relative overflow-hidden min-h-[48px] rounded-[16px] px-4 inline-flex items-center justify-center text-sm font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'text-[var(--on-primary-container)]'
                    : 'bg-[var(--surface-2)]/85 text-[var(--text-muted)] hover:text-[var(--text)] border border-[var(--outline)]/50'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="timeFormatPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    className="absolute inset-0 rounded-[16px] bg-[var(--primary-container)]"
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </motion.section>

      {/* Temperature Unit (°C / °F / K) */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.03, type: 'spring', stiffness: 300, damping: 26 }}
        className="rounded-[26px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/85 p-5 sm:p-7 space-y-4"
      >
        <div>
          <h2 className="text-base font-bold text-[var(--text)]">Temperature Unit</h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Switch between Celsius (°C), Fahrenheit (°F), and Kelvin (K) for Weather forecasts
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5" role="group" aria-label="Temperature unit">
          {(
            [
              { value: 'C', label: 'Celsius (°C)' },
              { value: 'F', label: 'Fahrenheit (°F)' },
              { value: 'K', label: 'Kelvin (K)' },
            ] as { value: TempUnit; label: string }[]
          ).map((opt) => {
            const active = tempUnit === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={(e) => {
                  triggerInkRipple(e, 'surface');
                  onChangeTempUnit(opt.value);
                }}
                className={`relative overflow-hidden min-h-[48px] rounded-[16px] px-3 inline-flex items-center justify-center text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'text-[var(--on-primary-container)]'
                    : 'bg-[var(--surface-2)]/85 text-[var(--text-muted)] hover:text-[var(--text)] border border-[var(--outline)]/50'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="tempUnitPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    className="absolute inset-0 rounded-[16px] bg-[var(--primary-container)]"
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </motion.section>

      {/* Timer & Alarm Sound Picker */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 26 }}
        className="rounded-[26px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/85 p-5 sm:p-7 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-[var(--primary)]" />
            <div>
              <h2 className="text-base font-bold text-[var(--text)]">Timer &amp; Alarm Sound</h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Choose the synthesized chime played when timers or alarms ring
              </p>
            </div>
          </div>

          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.95 }}
            type="button"
            onClick={(e) => {
              triggerInkRipple(e, 'primary');
              playAlertSound(alertSound);
            }}
            className="relative overflow-hidden min-h-[44px] rounded-full bg-[var(--primary)] px-4 inline-flex items-center gap-2 text-xs font-bold text-[var(--on-primary)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Volume2 className="h-4 w-4" />
            <span>Test Sound</span>
          </motion.button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="group" aria-label="Alert sound tone">
          {ALERT_SOUND_OPTIONS.map((opt) => {
            const active = alertSound === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={(e) => {
                  triggerInkRipple(e, 'surface');
                  onChangeAlertSound(opt.id);
                  playAlertSound(opt.id);
                }}
                className={`relative overflow-hidden min-h-[68px] rounded-[18px] border p-4 flex items-center justify-between gap-3 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[var(--primary)] bg-[var(--primary-container)]/45 text-[var(--text)]'
                    : 'border-[var(--outline)]/50 bg-[var(--surface-2)]/75 text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--primary)]/50'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[var(--text)]">{opt.label}</div>
                  <div className="text-xs text-[var(--text-muted)] mt-0.5">{opt.description}</div>
                </div>
                {active && <Check className="h-4 w-4 shrink-0 text-[var(--primary)]" />}
              </button>
            );
          })}
        </div>
      </motion.section>

      {/* Appearance Mode (Light / Dark / System) */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.04, type: 'spring', stiffness: 300, damping: 26 }}
        className="rounded-[26px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/85 p-5 sm:p-7 space-y-4"
      >
        <div>
          <h2 className="text-base font-bold text-[var(--text)]">Appearance</h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Choose Dark, Light, or follow your device setting
            {appearanceMode === 'system' ? ` · Currently ${resolvedTheme}` : ''}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5" role="group" aria-label="Appearance mode">
          {APPEARANCE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = appearanceMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={(e) => {
                  triggerInkRipple(e, 'surface');
                  onChangeAppearance(opt.id);
                }}
                className={`relative overflow-hidden min-h-[48px] rounded-[16px] px-4 inline-flex items-center justify-center gap-2 text-sm font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'text-[var(--on-primary-container)]'
                    : 'bg-[var(--surface-2)]/85 text-[var(--text-muted)] hover:text-[var(--text)] border border-[var(--outline)]/50'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="appearanceModePill"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    className="absolute inset-0 rounded-[16px] bg-[var(--primary-container)]"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4 shrink-0" />
                <span className="relative z-10">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </motion.section>

      {/* Ambient Backgrounds (7 Expressive Presets) */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.06, type: 'spring', stiffness: 300, damping: 26 }}
        className="rounded-[26px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/82 backdrop-blur-md p-5 sm:p-7 space-y-4"
      >
        <div className="flex items-center gap-2">
          <ImageIcon className="h-4 w-4 text-[var(--primary)]" />
          <div>
            <h2 className="text-base font-bold text-[var(--text)]">Backgrounds</h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Choose from 7 tonal surfaces calibrated for Light and Dark modes
            </p>
          </div>
        </div>

        <div className="space-y-3" role="group" aria-label="App background">
          {BACKGROUND_OPTIONS.slice(0, 1).map((opt) => {
            const active = backgroundId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={(e) => {
                  triggerInkRipple(e, 'surface');
                  onChangeBackground(opt.id);
                }}
                className={`relative overflow-hidden w-full min-h-[68px] rounded-[20px] border p-3.5 flex items-center justify-between gap-4 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[var(--primary)] bg-[var(--primary-container)]/40 text-[var(--text)]'
                    : 'border-[var(--outline)]/50 bg-[var(--surface-2)]/75 text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--primary)]/50'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-12 w-20 shrink-0 overflow-hidden rounded-[12px] border border-[var(--outline)]/50">
                    <AmbientBackground
                      backgroundId={opt.id}
                      resolvedTheme={resolvedTheme}
                      variant="preview"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[var(--text)]">{opt.label}</div>
                    <p className="text-xs text-[var(--text-muted)] leading-snug mt-0.5">
                      {opt.description}
                    </p>
                  </div>
                </div>
                {active && <Check className="h-4 w-4 shrink-0 text-[var(--primary)]" />}
              </button>
            );
          })}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {BACKGROUND_OPTIONS.slice(1).map((opt) => {
              const active = backgroundId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={(e) => {
                    triggerInkRipple(e, 'surface');
                    onChangeBackground(opt.id);
                  }}
                  className={`relative overflow-hidden rounded-[20px] border p-3 flex flex-col gap-3 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-[var(--primary)] bg-[var(--primary-container)]/40 text-[var(--text)]'
                      : 'border-[var(--outline)]/50 bg-[var(--surface-2)]/75 text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--primary)]/50'
                  }`}
                >
                  <div className="relative h-20 w-full overflow-hidden rounded-[14px] border border-[var(--outline)]/40">
                    <AmbientBackground
                      backgroundId={opt.id}
                      resolvedTheme={resolvedTheme}
                      variant="preview"
                    />
                  </div>
                  <div className="flex items-start justify-between gap-2 px-0.5 pb-0.5">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[var(--text)]">{opt.label}</div>
                      <p className="text-xs text-[var(--text-muted)] leading-snug mt-0.5">
                        {opt.description}
                      </p>
                    </div>
                    {active && <Check className="h-4 w-4 shrink-0 mt-0.5 text-[var(--primary)]" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </motion.section>

      {/* Material You Theme Seeds */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08, type: 'spring', stiffness: 300, damping: 26 }}
        className="rounded-[26px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/85 p-5 sm:p-7 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-[var(--primary)]" />
          <h2 className="text-base font-bold text-[var(--text)]">Material You Seed</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" role="group" aria-label="Color theme seed">
          {THEME_OPTIONS.map((opt) => {
            const active = themeSeed === opt.id;
            const swatch = resolvedTheme === 'light' ? opt.lightSwatchHex : opt.swatchHex;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={(e) => {
                  triggerInkRipple(e, 'surface');
                  onChangeThemeSeed(opt.id);
                }}
                className={`relative overflow-hidden min-h-[56px] rounded-[18px] border px-4 py-3 flex items-center justify-between gap-3 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[var(--primary)] bg-[var(--primary-container)]/45 text-[var(--text)]'
                    : 'border-[var(--outline)]/50 bg-[var(--surface-2)]/75 text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--primary)]/50'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span
                    className="h-5 w-5 rounded-full shrink-0 border border-black/15"
                    style={{ backgroundColor: swatch }}
                  />
                  <span className="text-sm font-bold truncate">{opt.label}</span>
                </span>
                {active && <Check className="h-4 w-4 shrink-0 text-[var(--primary)]" />}
              </button>
            );
          })}
        </div>
      </motion.section>

      {/* Menu Icon Colors */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.12, type: 'spring', stiffness: 300, damping: 26 }}
        className="rounded-[26px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/85 p-5 sm:p-7 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--primary)]" />
          <h2 className="text-base font-bold text-[var(--text)]">Menu Icon Colors</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="group" aria-label="Menu icon color style">
          {ICON_COLOR_OPTIONS.map((opt) => {
            const active = iconColorMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={(e) => {
                  triggerInkRipple(e, 'surface');
                  onChangeIconColorMode(opt.id);
                }}
                className={`relative overflow-hidden min-h-[76px] rounded-[20px] border p-4 flex flex-col justify-between gap-2.5 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[var(--primary)] bg-[var(--primary-container)]/45'
                    : 'border-[var(--outline)]/50 bg-[var(--surface-2)]/75 hover:border-[var(--primary)]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className="text-sm font-bold text-[var(--text)]">{opt.label}</span>
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    {opt.swatches.map((hex, idx) => (
                      <span
                        key={idx}
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-xs text-[var(--text-muted)] leading-snug">{opt.description}</p>
              </button>
            );
          })}
        </div>
      </motion.section>

      {/* Keyboard Shortcuts Reference */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.16, type: 'spring', stiffness: 300, damping: 26 }}
        className="rounded-[26px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/85 p-5 sm:p-7 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Keyboard className="h-4 w-4 text-[var(--primary)]" />
          <h2 className="text-base font-bold text-[var(--text)]">Keyboard Shortcuts</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {KEYBOARD_SHORTCUTS.map((item) => (
            <div
              key={item.keys}
              className="flex items-center justify-between gap-4 rounded-[16px] border border-[var(--outline)]/40 bg-[var(--surface-2)]/60 px-4 py-3"
            >
              <span className="text-xs font-medium text-[var(--text-muted)]">{item.action}</span>
              <kbd className="font-mono-tabular text-xs font-bold text-[var(--primary)] whitespace-nowrap shrink-0">
                {item.keys}
              </kbd>
            </div>
          ))}
        </div>
      </motion.section>
    </div>
  );
}
