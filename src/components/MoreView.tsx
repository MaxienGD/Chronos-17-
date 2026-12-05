import { motion } from 'motion/react';
import {
  Check,
  Clock,
  Image as ImageIcon,
  Keyboard,
  Monitor,
  Moon,
  Palette,
  Sparkles,
  Sun,
  Volume2,
} from 'lucide-react';
import { BACKGROUND_OPTIONS, THEME_OPTIONS } from '../data/presets';
import {
  AlertSoundId,
  AppearanceMode,
  BackgroundId,
  ClockFaceStyle,
  IconColorMode,
  TempUnit,
  ThemeId,
} from '../types/clock';
import { triggerInkRipple } from '../utils/ripple';
import { ALERT_SOUND_OPTIONS, playAlertSound } from '../utils/sound';
import { AmbientBackground } from './AmbientBackground';

interface MoreViewProps {
  appearanceMode: AppearanceMode;
  resolvedTheme: 'dark' | 'light';
  themeSeed: ThemeId;
  backgroundId: BackgroundId;
  iconColorMode: IconColorMode;
  alertSound: AlertSoundId;
  clockFaceStyle: ClockFaceStyle;
  use24Hour: boolean;
  tempUnit: TempUnit;
  onChangeAppearance: (mode: AppearanceMode) => void;
  onChangeThemeSeed: (seed: ThemeId) => void;
  onChangeBackground: (id: BackgroundId) => void;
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
  iconColorMode,
  alertSound,
  clockFaceStyle,
  use24Hour,
  tempUnit,
  onChangeAppearance,
  onChangeThemeSeed,
  onChangeBackground,
  onChangeIconColorMode,
  onChangeAlertSound,
  onChangeClockFaceStyle,
  onChangeUse24Hour,
  onChangeTempUnit,
}: MoreViewProps) {
  return (
    <div className="space-y-6">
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
