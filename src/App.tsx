import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import {
  AVAILABLE_WORLD_CITIES,
  BACKGROUND_OPTIONS,
  DEFAULT_WORLD_CITY_IDS,
  THEME_OPTIONS,
} from './data/presets';
import {
  AlarmItem,
  AlertSoundId,
  AppearanceMode,
  BackgroundId,
  ClockFaceStyle,
  IconColorMode,
  InterfaceSettings,
  LapRecord,
  TabId,
  TempUnit,
  ThemeId,
  UiStyle,
} from './types/clock';
import { triggerHaptic } from './utils/haptics';
import {
  ALERT_SOUND_OPTIONS,
  playChime,
  playLiquidGlassUnlockSound,
  playNeumorphicUnlockSound,
  playSoftTap,
  playSoftThock,
} from './utils/sound';
import { Droplets, Layers } from 'lucide-react';
import { AmbientBackground } from './components/AmbientBackground';
import { FloatingNav } from './components/FloatingNav';
import { LocalTimeView } from './components/LocalTimeView';
import { AlarmRingingBanner, AlarmsView } from './components/AlarmsView';
import { BedsideView } from './components/BedsideView';
import { TimerView } from './components/TimerView';
import { formatStopwatchMs, StopwatchView } from './components/StopwatchView';
import { WeatherView } from './components/WeatherView';
import { MoreView } from './components/MoreView';

const STORAGE_KEYS = {
  theme: 'chronos17_theme',
  appearance: 'chronos17_appearance',
  iconColors: 'chronos17_icon_colors',
  alertSound: 'chronos17_alert_sound',
  cities: 'chronos17_world_cities',
  alarms: 'chronos17_alarms',
  use24h: 'chronos17_use24h',
  showSec: 'chronos17_show_sec',
  clockFace: 'chronos17_clock_face',
  tempUnit: 'chronos17_weather_unit',
  background: 'chronos17_background',
  liquidGlassUnlocked: 'chronos17_liquid_glass_unlocked',
  neumorphicUnlocked: 'chronos17_neumorphic_unlocked',
  uiStyle: 'chronos17_ui_style',
  interfaceSettings: 'chronos17_interface_settings',
  defaultsVersion: 'chronos17_defaults_v2',
};

const DEFAULT_INTERFACE_SETTINGS: InterfaceSettings = {
  classicContrast: 'balanced',
  classicCornerRadius: 'rounded',
  horizonTimeMode: 'live',
  horizonCustomHour: 6.25,
  horizonWarmth: 100,
  horizonDrift: 'calm',
  horizonGrain: true,
  glassBlur: 28,
  glassSheen: 100,
  glassCaustics: true,
  neuDepth: 'medium',
  neuSquish: 'plush',
  neuTint: 'neutral',
};

function ensureInitialDefaults(): void {
  try {
    if (localStorage.getItem(STORAGE_KEYS.defaultsVersion) !== '2') {
      localStorage.setItem(STORAGE_KEYS.defaultsVersion, '2');
      localStorage.setItem(STORAGE_KEYS.appearance, 'light');
      localStorage.setItem(STORAGE_KEYS.theme, 'charcoal');
    }
  } catch {
    // Ignore storage restrictions
  }
}

ensureInitialDefaults();

const TAB_ORDER: TabId[] = ['local', 'alarms', 'timer', 'stopwatch', 'weather', 'more'];

const DEFAULT_ALARMS: AlarmItem[] = [
  {
    id: 'starter-morning',
    time: '07:00',
    label: 'Morning Wake-up',
    repeatDays: [1, 2, 3, 4, 5],
    enabled: false,
    snoozedUntil: null,
  },
];

interface Particle {
  id: number;
  tx: number;
  ty: number;
  color: string;
  size: number;
}

function buildParticles(): Particle[] {
  const palette = ['var(--primary)', 'var(--tertiary)', 'var(--success)', '#ffffff'];
  return Array.from({ length: 22 }, (_, i) => {
    const angle = (i / 22) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
    const distance = 90 + Math.random() * 120;
    return {
      id: i,
      tx: Math.cos(angle) * distance,
      ty: Math.sin(angle) * distance,
      color: palette[i % palette.length],
      size: 6 + Math.random() * 5,
    };
  });
}

export default function App() {
  // Appearance & Theme state (Default: Light mode + Charcoal Material seed + Google Classic icon colors)
  const [appearanceMode, setAppearanceMode] = useState<AppearanceMode>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.appearance) as AppearanceMode | null;
    return saved === 'dark' || saved === 'light' || saved === 'system' ? saved : 'light';
  });

  const [osPrefersDark, setOsPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setOsPrefersDark(e.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme: 'dark' | 'light' =
    appearanceMode === 'system' ? (osPrefersDark ? 'dark' : 'light') : appearanceMode;

  useEffect(() => {
    document.documentElement.setAttribute('data-color-mode', resolvedTheme);
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
    localStorage.setItem(STORAGE_KEYS.appearance, appearanceMode);
  }, [appearanceMode, resolvedTheme]);

  const [themeSeed, setThemeSeed] = useState<ThemeId>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.theme) as ThemeId | null;
    return saved && THEME_OPTIONS.some((t) => t.id === saved) ? saved : 'charcoal';
  });

  useEffect(() => {
    if (themeSeed === 'lilac') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', themeSeed);
    }
    localStorage.setItem(STORAGE_KEYS.theme, themeSeed);
  }, [themeSeed]);

  const [iconColorMode, setIconColorMode] = useState<IconColorMode>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.iconColors) as IconColorMode | null;
    return saved === 'google' || saved === 'monochrome' ? saved : 'google';
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.iconColors, iconColorMode);
  }, [iconColorMode]);

  const [alertSound, setAlertSound] = useState<AlertSoundId>(() => {
    const raw = localStorage.getItem(STORAGE_KEYS.alertSound);
    const saved = (raw === 'digital-beep' ? 'digital-pulse' : raw) as AlertSoundId | null;
    return saved && ALERT_SOUND_OPTIONS.some((o) => o.id === saved) ? saved : 'soft-chime';
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.alertSound, alertSound);
  }, [alertSound]);

  // Clock Display Format Preferences
  const [use24Hour, setUse24Hour] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_KEYS.use24h) === 'true';
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.use24h, String(use24Hour));
  }, [use24Hour]);

  const [showSeconds, setShowSeconds] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.showSec);
    return saved === null ? true : saved === 'true';
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.showSec, String(showSeconds));
  }, [showSeconds]);

  const [tempUnit, setTempUnit] = useState<TempUnit>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.tempUnit);
    return saved === 'F' || saved === 'K' ? saved : 'C';
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.tempUnit, tempUnit);
  }, [tempUnit]);

  const [backgroundId, setBackgroundId] = useState<BackgroundId>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.background) as BackgroundId | null;
    return saved && BACKGROUND_OPTIONS.some((b) => b.id === saved) ? saved : 'studio';
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.background, backgroundId);
  }, [backgroundId]);

  const [liquidGlassUnlocked, setLiquidGlassUnlocked] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_KEYS.liquidGlassUnlocked) === 'true';
  });

  const [neumorphicUnlocked, setNeumorphicUnlocked] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_KEYS.neumorphicUnlocked) === 'true';
  });

  const [uiStyle, setUiStyle] = useState<UiStyle>(() => {
    const lgUnlocked = localStorage.getItem(STORAGE_KEYS.liquidGlassUnlocked) === 'true';
    const neuUnlocked = localStorage.getItem(STORAGE_KEYS.neumorphicUnlocked) === 'true';
    const saved = localStorage.getItem(STORAGE_KEYS.uiStyle);
    if (saved === 'kinetic-horizon') return 'kinetic-horizon';
    if (lgUnlocked && saved === 'liquid-glass') return 'liquid-glass';
    if (neuUnlocked && saved === 'neumorphic') return 'neumorphic';
    return 'classic';
  });

  const [interfaceSettings, setInterfaceSettings] = useState<InterfaceSettings>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.interfaceSettings);
      if (raw) {
        return { ...DEFAULT_INTERFACE_SETTINGS, ...JSON.parse(raw) };
      }
    } catch {
      // Ignore storage parsing issues
    }
    return DEFAULT_INTERFACE_SETTINGS;
  });

  const [showLiquidGlassReveal, setShowLiquidGlassReveal] = useState<boolean>(false);
  const [showNeumorphicReveal, setShowNeumorphicReveal] = useState<boolean>(false);
  const [styleToast, setStyleToast] = useState<string | null>(null);
  const styleToastTimerRef = useRef<number | null>(null);
  const localTabTapCountRef = useRef<number>(0);
  const localTabTapTimerRef = useRef<number | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.liquidGlassUnlocked, String(liquidGlassUnlocked));
  }, [liquidGlassUnlocked]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.neumorphicUnlocked, String(neumorphicUnlocked));
  }, [neumorphicUnlocked]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.interfaceSettings, JSON.stringify(interfaceSettings));
  }, [interfaceSettings]);

  useEffect(() => {
    if (uiStyle === 'kinetic-horizon') {
      document.documentElement.setAttribute('data-ui-style', 'kinetic-horizon');
      localStorage.setItem(STORAGE_KEYS.uiStyle, 'kinetic-horizon');
    } else if (uiStyle === 'liquid-glass' && liquidGlassUnlocked) {
      document.documentElement.setAttribute('data-ui-style', 'liquid-glass');
      localStorage.setItem(STORAGE_KEYS.uiStyle, 'liquid-glass');
    } else if (uiStyle === 'neumorphic' && neumorphicUnlocked) {
      document.documentElement.setAttribute('data-ui-style', 'neumorphic');
      localStorage.setItem(STORAGE_KEYS.uiStyle, 'neumorphic');
    } else {
      document.documentElement.removeAttribute('data-ui-style');
      localStorage.setItem(STORAGE_KEYS.uiStyle, 'classic');
    }
  }, [uiStyle, liquidGlassUnlocked, neumorphicUnlocked]);

  // Sync fine-tuned per-interface CSS custom properties
  useEffect(() => {
    const root = document.documentElement;
    const radiusMap: Record<InterfaceSettings['classicCornerRadius'], string> = {
      sharp: '18px',
      rounded: '26px',
      pillow: '34px',
    };
    const shadowMap: Record<InterfaceSettings['classicContrast'], string> = {
      soft: 'none',
      balanced:
        resolvedTheme === 'light'
          ? '0 10px 26px rgba(17, 19, 26, 0.06)'
          : '0 12px 30px rgba(0, 0, 0, 0.24)',
      crisp:
        resolvedTheme === 'light'
          ? '0 18px 42px rgba(17, 19, 26, 0.13)'
          : '0 20px 48px rgba(0, 0, 0, 0.48)',
    };
    const squishMap: Record<InterfaceSettings['neuSquish'], string> = {
      firm: '0.975',
      plush: '0.955',
      bouncy: '0.925',
    };

    root.style.setProperty('--classic-radius-card', radiusMap[interfaceSettings.classicCornerRadius]);
    root.style.setProperty('--classic-card-shadow', shadowMap[interfaceSettings.classicContrast]);
    root.style.setProperty('--lg-blur', `${interfaceSettings.glassBlur}px`);
    root.style.setProperty('--lg-sheen', (interfaceSettings.glassSheen / 100).toFixed(2));
    root.style.setProperty('--neu-press-scale', squishMap[interfaceSettings.neuSquish]);
    root.setAttribute('data-neu-depth', interfaceSettings.neuDepth);
    root.setAttribute('data-neu-tint', interfaceSettings.neuTint);
  }, [interfaceSettings, resolvedTheme]);

  const handleUpdateInterfaceSettings = useCallback((patch: Partial<InterfaceSettings>) => {
    setInterfaceSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetInterfaceSettings = useCallback((style: UiStyle) => {
    setInterfaceSettings((prev) => {
      if (style === 'classic') {
        return {
          ...prev,
          classicContrast: DEFAULT_INTERFACE_SETTINGS.classicContrast,
          classicCornerRadius: DEFAULT_INTERFACE_SETTINGS.classicCornerRadius,
        };
      }
      if (style === 'kinetic-horizon') {
        return {
          ...prev,
          horizonTimeMode: DEFAULT_INTERFACE_SETTINGS.horizonTimeMode,
          horizonCustomHour: DEFAULT_INTERFACE_SETTINGS.horizonCustomHour,
          horizonWarmth: DEFAULT_INTERFACE_SETTINGS.horizonWarmth,
          horizonDrift: DEFAULT_INTERFACE_SETTINGS.horizonDrift,
          horizonGrain: DEFAULT_INTERFACE_SETTINGS.horizonGrain,
        };
      }
      if (style === 'liquid-glass') {
        return {
          ...prev,
          glassBlur: DEFAULT_INTERFACE_SETTINGS.glassBlur,
          glassSheen: DEFAULT_INTERFACE_SETTINGS.glassSheen,
          glassCaustics: DEFAULT_INTERFACE_SETTINGS.glassCaustics,
        };
      }
      return {
        ...prev,
        neuDepth: DEFAULT_INTERFACE_SETTINGS.neuDepth,
        neuSquish: DEFAULT_INTERFACE_SETTINGS.neuSquish,
        neuTint: DEFAULT_INTERFACE_SETTINGS.neuTint,
      };
    });
    playSoftTap();
    triggerHaptic(12);
  }, []);

  const showQuickStyleToast = useCallback((text: string) => {
    setStyleToast(text);
    if (styleToastTimerRef.current !== null) {
      window.clearTimeout(styleToastTimerRef.current);
    }
    styleToastTimerRef.current = window.setTimeout(() => {
      setStyleToast(null);
    }, 2600);
  }, []);

  const handleUnlockLiquidGlass = useCallback(() => {
    setLiquidGlassUnlocked(true);
    setUiStyle('liquid-glass');
    setShowLiquidGlassReveal(true);
    playLiquidGlassUnlockSound();
    triggerHaptic([16, 45, 22, 55, 36]);
  }, []);

  const handleToggleLiquidGlass = useCallback(() => {
    if (!liquidGlassUnlocked) return;
    setUiStyle((prev) => {
      const next: UiStyle = prev === 'liquid-glass' ? 'classic' : 'liquid-glass';
      showQuickStyleToast(
        next === 'liquid-glass' ? 'Liquid Glass active' : 'Classic Matte active'
      );
      return next;
    });
    triggerHaptic(16);
  }, [liquidGlassUnlocked, showQuickStyleToast]);

  const handleUnlockNeumorphic = useCallback(() => {
    setNeumorphicUnlocked(true);
    setUiStyle('neumorphic');
    setShowNeumorphicReveal(true);
    playNeumorphicUnlockSound();
    triggerHaptic([18, 40, 24, 48, 36]);
  }, []);

  const handleToggleNeumorphic = useCallback(() => {
    if (!neumorphicUnlocked) return;
    setUiStyle((prev) => {
      const next: UiStyle = prev === 'neumorphic' ? 'classic' : 'neumorphic';
      showQuickStyleToast(
        next === 'neumorphic' ? 'Neumorphic Soft active' : 'Classic Matte active'
      );
      return next;
    });
    triggerHaptic(18);
  }, [neumorphicUnlocked, showQuickStyleToast]);

  const handleLocalTabTap = useCallback(() => {
    if (localTabTapTimerRef.current !== null) {
      window.clearTimeout(localTabTapTimerRef.current);
    }
    const nextCount = localTabTapCountRef.current + 1;
    localTabTapCountRef.current = nextCount;

    if (nextCount === 1 || nextCount === 2) {
      playSoftThock(nextCount);
      triggerHaptic(nextCount === 1 ? 10 : 14);
      localTabTapTimerRef.current = window.setTimeout(() => {
        localTabTapCountRef.current = 0;
      }, 2200);
      return;
    }

    localTabTapCountRef.current = 0;
    localTabTapTimerRef.current = null;
    if (!neumorphicUnlocked) {
      handleUnlockNeumorphic();
    } else {
      playSoftThock(3);
      handleToggleNeumorphic();
    }
  }, [neumorphicUnlocked, handleUnlockNeumorphic, handleToggleNeumorphic]);

  useEffect(() => {
    return () => {
      if (styleToastTimerRef.current !== null) {
        window.clearTimeout(styleToastTimerRef.current);
      }
      if (localTabTapTimerRef.current !== null) {
        window.clearTimeout(localTabTapTimerRef.current);
      }
    };
  }, []);

  const [clockFaceStyle, setClockFaceStyle] = useState<ClockFaceStyle>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.clockFace);
    if (saved === 'casio' || saved === 'digital') return 'digital';
    if (
      saved === 'split-flap' ||
      saved === 'analog' ||
      saved === 'pixel-minimal' ||
      saved === 'chronograph'
    ) {
      return saved;
    }
    return 'analog';
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.clockFace, clockFaceStyle);
  }, [clockFaceStyle]);

  // Active tab & Bedside mode
  const [activeTab, setActiveTab] = useState<TabId>('local');
  const [bedsideMode, setBedsideMode] = useState<boolean>(false);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const enteredNativeFullscreenRef = useRef<boolean>(false);

  const enterBedsideMode = useCallback(() => {
    setBedsideMode(true);
    playSoftTap();
    try {
      const req = document.documentElement.requestFullscreen?.();
      if (req && typeof req.then === 'function') {
        req
          .then(() => {
            enteredNativeFullscreenRef.current = true;
          })
          .catch(() => {
            enteredNativeFullscreenRef.current = false;
          });
      }
    } catch {
      enteredNativeFullscreenRef.current = false;
    }
    try {
      const navWithWakeLock = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      navWithWakeLock.wakeLock
        ?.request('screen')
        .then((sentinel) => {
          wakeLockRef.current = sentinel;
        })
        .catch(() => {});
    } catch {
      // Wake Lock optional
    }
  }, []);

  const exitBedsideMode = useCallback(() => {
    setBedsideMode(false);
    enteredNativeFullscreenRef.current = false;
    playSoftTap();
    try {
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    } catch {
      // Ignore fullscreen exit errors
    }
    try {
      wakeLockRef.current?.release().catch(() => {});
      wakeLockRef.current = null;
    } catch {
      // Ignore wake lock release errors
    }
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && enteredNativeFullscreenRef.current) {
        enteredNativeFullscreenRef.current = false;
        setBedsideMode(false);
        try {
          wakeLockRef.current?.release().catch(() => {});
          wakeLockRef.current = null;
        } catch {
          // Ignore
        }
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // World Clock saved city IDs
  const [selectedCityIds, setSelectedCityIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.cities);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const valid = parsed.filter((id: string) =>
            AVAILABLE_WORLD_CITIES.some((c) => c.id === id)
          );
          if (valid.length > 0) return valid;
        }
      }
    } catch {
      // Ignore invalid local storage
    }
    return DEFAULT_WORLD_CITY_IDS;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.cities, JSON.stringify(selectedCityIds));
  }, [selectedCityIds]);

  // =========================================================================
  // Alarms State & Scheduler
  // =========================================================================
  const [alarms, setAlarms] = useState<AlarmItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.alarms);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore
    }
    return DEFAULT_ALARMS;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.alarms, JSON.stringify(alarms));
  }, [alarms]);

  const [ringingAlarmId, setRingingAlarmId] = useState<string | null>(null);
  const lastFiredMinuteRef = useRef<Record<string, string>>({});
  const alarmBellLoopRef = useRef<number | null>(null);

  const ringingAlarm = useMemo(
    () => alarms.find((a) => a.id === ringingAlarmId) ?? null,
    [alarms, ringingAlarmId]
  );

  const stopAlarmRingLoop = useCallback(() => {
    if (alarmBellLoopRef.current !== null) {
      window.clearInterval(alarmBellLoopRef.current);
      alarmBellLoopRef.current = null;
    }
  }, []);

  const triggerRingingAlarm = useCallback(
    (alarmId: string) => {
      setRingingAlarmId(alarmId);
      playChime(alertSound);
      triggerHaptic([180, 90, 180, 90, 240]);
    },
    [alertSound]
  );

  useEffect(() => {
    if (!ringingAlarmId) return;
    stopAlarmRingLoop();
    alarmBellLoopRef.current = window.setInterval(() => {
      playChime(alertSound);
      triggerHaptic([110, 70, 110]);
    }, 2400);
    return () => stopAlarmRingLoop();
  }, [alertSound, ringingAlarmId, stopAlarmRingLoop]);

  const [minuteTick, setMinuteTick] = useState<number>(() => Math.floor(Date.now() / 60000));

  useEffect(() => {
    const checkAlarms = () => {
      const now = new Date();
      const nowMs = Date.now();
      const currentMin = Math.floor(nowMs / 60000);
      setMinuteTick((prev) => (prev === currentMin ? prev : currentMin));

      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const hhmm = `${hh}:${mm}`;
      const day = now.getDay();
      const minuteStamp = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${hhmm}`;

      for (const alarm of alarms) {
        if (!alarm.enabled) continue;

        // Check snoozed trigger first
        if (alarm.snoozedUntil && nowMs >= alarm.snoozedUntil) {
          setAlarms((prev) =>
            prev.map((item) =>
              item.id === alarm.id ? { ...item, snoozedUntil: null } : item
            )
          );
          triggerRingingAlarm(alarm.id);
          return;
        }

        // Check scheduled trigger once per minute
        const dayMatches =
          alarm.repeatDays.length === 0 || alarm.repeatDays.includes(day);
        if (
          dayMatches &&
          alarm.time === hhmm &&
          lastFiredMinuteRef.current[alarm.id] !== minuteStamp
        ) {
          lastFiredMinuteRef.current[alarm.id] = minuteStamp;
          triggerRingingAlarm(alarm.id);
          return;
        }
      }
    };

    const intervalId = window.setInterval(checkAlarms, 1000);
    return () => window.clearInterval(intervalId);
  }, [alarms, triggerRingingAlarm]);

  const handleSnoozeRingingAlarm = useCallback(() => {
    if (!ringingAlarmId) return;
    const snoozeTarget = Date.now() + 5 * 60 * 1000;
    setAlarms((prev) =>
      prev.map((a) =>
        a.id === ringingAlarmId ? { ...a, enabled: true, snoozedUntil: snoozeTarget } : a
      )
    );
    stopAlarmRingLoop();
    setRingingAlarmId(null);
    playSoftTap();
  }, [ringingAlarmId, stopAlarmRingLoop]);

  const handleDismissRingingAlarm = useCallback(() => {
    if (!ringingAlarmId) return;
    setAlarms((prev) =>
      prev.map((a) => {
        if (a.id !== ringingAlarmId) return a;
        return {
          ...a,
          snoozedUntil: null,
          enabled: a.repeatDays.length === 0 ? false : a.enabled,
        };
      })
    );
    stopAlarmRingLoop();
    setRingingAlarmId(null);
    playSoftTap();
  }, [ringingAlarmId, stopAlarmRingLoop]);

  const nextEnabledAlarm = useMemo(() => {
    const enabled = alarms.filter((a) => a.enabled);
    if (enabled.length === 0) return null;

    const nowMs = Date.now();
    const nowDate = new Date(nowMs);
    let soonestAlarm: AlarmItem | null = null;
    let soonestMs = Number.POSITIVE_INFINITY;

    for (const alarm of enabled) {
      let nextMs = Number.POSITIVE_INFINITY;
      if (alarm.snoozedUntil && alarm.snoozedUntil > nowMs) {
        nextMs = alarm.snoozedUntil;
      } else {
        const [hStr, mStr] = alarm.time.split(':');
        const h = parseInt(hStr || '0', 10);
        const m = parseInt(mStr || '0', 10);

        if (alarm.repeatDays.length === 0) {
          const candidate = new Date(nowDate);
          candidate.setHours(h, m, 0, 0);
          if (candidate.getTime() <= nowMs) {
            candidate.setDate(candidate.getDate() + 1);
          }
          nextMs = candidate.getTime();
        } else {
          for (let offset = 0; offset <= 7; offset++) {
            const candidate = new Date(nowDate);
            candidate.setDate(candidate.getDate() + offset);
            candidate.setHours(h, m, 0, 0);
            if (
              alarm.repeatDays.includes(candidate.getDay()) &&
              candidate.getTime() > nowMs
            ) {
              nextMs = candidate.getTime();
              break;
            }
          }
        }
      }

      if (nextMs < soonestMs) {
        soonestMs = nextMs;
        soonestAlarm = alarm;
      }
    }

    return soonestAlarm ?? enabled[0];
  }, [alarms, minuteTick]);

  const handleAddQuickAlarm = useCallback((alarm: Omit<AlarmItem, 'id'>) => {
    setAlarms((prev) => [
      { ...alarm, id: `alarm-${Date.now()}` },
      ...prev,
    ]);
    playSoftTap();
    triggerHaptic([14, 45, 22]);
  }, []);

  const alarmsEnabledCount = useMemo(
    () => alarms.filter((a) => a.enabled).length,
    [alarms]
  );

  // =========================================================================
  // Drift-Free Date.now() Timer Engine
  // =========================================================================
  const [timerHours, setTimerHours] = useState<number>(0);
  const [timerMinutes, setTimerMinutes] = useState<number>(5);
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [timerTotalMs, setTimerTotalMs] = useState<number>(5 * 60 * 1000);
  const [timerRemainingMs, setTimerRemainingMs] = useState<number>(5 * 60 * 1000);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [isTimerAlarmActive, setIsTimerAlarmActive] = useState<boolean>(false);
  const [celebrationKey, setCelebrationKey] = useState<number>(0);
  const [particles, setParticles] = useState<Particle[]>([]);

  const timerEndEpochRef = useRef<number>(0);
  const timerAlarmIntervalRef = useRef<number | null>(null);

  const stopTimerAlarmLoop = useCallback(() => {
    if (timerAlarmIntervalRef.current !== null) {
      window.clearInterval(timerAlarmIntervalRef.current);
      timerAlarmIntervalRef.current = null;
    }
    setIsTimerAlarmActive(false);
  }, []);

  const triggerTimerComplete = useCallback(() => {
    setTimerRunning(false);
    setTimerRemainingMs(0);
    setIsTimerAlarmActive(true);
    setParticles(buildParticles());
    setCelebrationKey((k) => k + 1);
    playChime(alertSound);
    triggerHaptic([180, 90, 180, 90, 240]);
  }, [alertSound]);

  useEffect(() => {
    if (!isTimerAlarmActive) return;
    if (timerAlarmIntervalRef.current !== null) {
      window.clearInterval(timerAlarmIntervalRef.current);
    }
    timerAlarmIntervalRef.current = window.setInterval(() => {
      playChime(alertSound);
      triggerHaptic([110, 70, 110]);
    }, 2400);
    return () => {
      if (timerAlarmIntervalRef.current !== null) {
        window.clearInterval(timerAlarmIntervalRef.current);
        timerAlarmIntervalRef.current = null;
      }
    };
  }, [alertSound, isTimerAlarmActive]);

  useEffect(() => {
    if (!timerRunning) return;
    let rafId: number;
    const tick = () => {
      const left = timerEndEpochRef.current - Date.now();
      if (left <= 0) {
        triggerTimerComplete();
        return;
      }
      setTimerRemainingMs(left);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [timerRunning, triggerTimerComplete]);

  useEffect(() => {
    return () => {
      if (timerAlarmIntervalRef.current !== null) {
        window.clearInterval(timerAlarmIntervalRef.current);
      }
      if (alarmBellLoopRef.current !== null) {
        window.clearInterval(alarmBellLoopRef.current);
      }
    };
  }, []);

  const handleSetTimerDuration = useCallback(
    (h: number, m: number, s: number) => {
      stopTimerAlarmLoop();
      setTimerRunning(false);
      setTimerHours(h);
      setTimerMinutes(m);
      setTimerSeconds(s);
      const ms = (h * 3600 + m * 60 + s) * 1000;
      setTimerTotalMs(ms);
      setTimerRemainingMs(ms);
    },
    [stopTimerAlarmLoop]
  );

  const handleToggleTimer = useCallback(() => {
    if (isTimerAlarmActive) {
      stopTimerAlarmLoop();
      triggerHaptic(10);
      return;
    }
    if (timerRunning) {
      setTimerRemainingMs(Math.max(0, timerEndEpochRef.current - Date.now()));
      setTimerRunning(false);
      playSoftTap();
      triggerHaptic(14);
    } else {
      const startFrom = timerRemainingMs > 0 ? timerRemainingMs : timerTotalMs;
      if (startFrom <= 0) return;
      timerEndEpochRef.current = Date.now() + startFrom;
      setTimerRemainingMs(startFrom);
      setTimerRunning(true);
      playSoftTap();
      triggerHaptic(14);
    }
  }, [isTimerAlarmActive, stopTimerAlarmLoop, timerRunning, timerRemainingMs, timerTotalMs]);

  const handleAddTimerSeconds = useCallback(
    (deltaSec: number) => {
      stopTimerAlarmLoop();
      const deltaMs = deltaSec * 1000;
      if (timerRunning) {
        timerEndEpochRef.current += deltaMs;
        setTimerTotalMs((prev) => prev + deltaMs);
        setTimerRemainingMs((prev) => prev + deltaMs);
      } else {
        const nextRemaining = Math.max(0, timerRemainingMs + deltaMs);
        const nextTotal = Math.max(timerTotalMs + deltaMs, nextRemaining);
        setTimerTotalMs(nextTotal);
        setTimerRemainingMs(nextRemaining);
        const totalSec = Math.round(nextRemaining / 1000);
        setTimerHours(Math.floor(totalSec / 3600));
        setTimerMinutes(Math.floor((totalSec % 3600) / 60));
        setTimerSeconds(totalSec % 60);
      }
      playSoftTap();
    },
    [stopTimerAlarmLoop, timerRunning, timerRemainingMs, timerTotalMs]
  );

  const handleResetTimer = useCallback(() => {
    stopTimerAlarmLoop();
    setTimerRunning(false);
    const ms = (timerHours * 3600 + timerMinutes * 60 + timerSeconds) * 1000;
    setTimerTotalMs(ms);
    setTimerRemainingMs(ms);
    playSoftTap();
  }, [stopTimerAlarmLoop, timerHours, timerMinutes, timerSeconds]);

  // =========================================================================
  // Drift-Free Date.now() Stopwatch Engine
  // =========================================================================
  const [swElapsedMs, setSwElapsedMs] = useState<number>(0);
  const [swRunning, setSwRunning] = useState<boolean>(false);
  const [swLaps, setSwLaps] = useState<LapRecord[]>([]);
  const swStartEpochRef = useRef<number>(0);
  const swBaseElapsedRef = useRef<number>(0);

  useEffect(() => {
    if (!swRunning) return;
    let rafId: number;
    const tick = () => {
      setSwElapsedMs(swBaseElapsedRef.current + (Date.now() - swStartEpochRef.current));
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [swRunning]);

  const handleToggleStopwatch = useCallback(() => {
    if (swRunning) {
      const current = swBaseElapsedRef.current + (Date.now() - swStartEpochRef.current);
      swBaseElapsedRef.current = current;
      setSwElapsedMs(current);
      setSwRunning(false);
    } else {
      swStartEpochRef.current = Date.now();
      setSwRunning(true);
    }
    playSoftTap();
  }, [swRunning]);

  const handleLapStopwatch = useCallback(() => {
    const currentTotal = swRunning
      ? swBaseElapsedRef.current + (Date.now() - swStartEpochRef.current)
      : swElapsedMs;
    if (currentTotal <= 0) return;
    setSwLaps((prev) => {
      const prevTotal = prev.length > 0 ? prev[0].totalMs : 0;
      const lapMs = Math.max(0, currentTotal - prevTotal);
      const next: LapRecord = {
        id: `${Date.now()}-${prev.length + 1}`,
        lapNumber: prev.length + 1,
        lapMs,
        totalMs: currentTotal,
      };
      return [next, ...prev];
    });
    playSoftTap();
    triggerHaptic(16);
  }, [swRunning, swElapsedMs]);

  const handleResetStopwatch = useCallback(() => {
    setSwRunning(false);
    swBaseElapsedRef.current = 0;
    setSwElapsedMs(0);
    setSwLaps([]);
    playSoftTap();
  }, []);

  const handleSelectTab = useCallback((tab: TabId, viaScrub = false) => {
    setActiveTab(tab);
    playSoftTap();
    if (viaScrub) {
      triggerHaptic(12);
    }
  }, []);

  // =========================================================================
  // Keyboard Shortcuts (1–5, ←/→, Space, R, L, ?, Esc)
  // =========================================================================
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showNeumorphicReveal) {
        e.preventDefault();
        setShowNeumorphicReveal(false);
        return;
      }
      if (e.key === 'Escape' && showLiquidGlassReveal) {
        e.preventDefault();
        setShowLiquidGlassReveal(false);
        return;
      }
      if (e.key === 'Escape' && bedsideMode) {
        e.preventDefault();
        exitBedsideMode();
        return;
      }

      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        handleSelectTab('more');
        return;
      }
      if (e.key === '1') {
        handleSelectTab('local');
        return;
      }
      if (e.key === '2') {
        handleSelectTab('alarms');
        return;
      }
      if (e.key === '3') {
        handleSelectTab('timer');
        return;
      }
      if (e.key === '4') {
        handleSelectTab('stopwatch');
        return;
      }
      if (e.key === '5') {
        handleSelectTab('weather');
        return;
      }
      if (e.key === '6') {
        handleSelectTab('more');
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        const idx = TAB_ORDER.indexOf(activeTab);
        handleSelectTab(TAB_ORDER[(idx + 1) % TAB_ORDER.length]);
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const idx = TAB_ORDER.indexOf(activeTab);
        handleSelectTab(TAB_ORDER[(idx - 1 + TAB_ORDER.length) % TAB_ORDER.length]);
        return;
      }

      if (e.code === 'Space') {
        if (activeTab === 'timer') {
          e.preventDefault();
          handleToggleTimer();
        } else if (activeTab === 'stopwatch') {
          e.preventDefault();
          handleToggleStopwatch();
        }
      }
      if (e.key.toLowerCase() === 'r') {
        if (activeTab === 'timer') handleResetTimer();
        if (activeTab === 'stopwatch') handleResetStopwatch();
      }
      if (e.key.toLowerCase() === 'l' && activeTab === 'stopwatch') {
        handleLapStopwatch();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTab,
    bedsideMode,
    showLiquidGlassReveal,
    showNeumorphicReveal,
    exitBedsideMode,
    handleSelectTab,
    handleToggleTimer,
    handleResetTimer,
    handleToggleStopwatch,
    handleResetStopwatch,
    handleLapStopwatch,
  ]);

  const timerLiveLabel = useMemo(() => {
    if (!timerRunning && !isTimerAlarmActive) return null;
    if (isTimerAlarmActive) return 'Done';
    const sec = Math.ceil(Math.max(0, timerRemainingMs) / 1000);
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }, [timerRunning, isTimerAlarmActive, timerRemainingMs]);

  const stopwatchLiveLabel = useMemo(() => {
    if (!swRunning) return null;
    return formatStopwatchMs(swElapsedMs).slice(0, 5);
  }, [swRunning, swElapsedMs]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen text-[var(--text)]">
        <AmbientBackground
          backgroundId={backgroundId}
          resolvedTheme={resolvedTheme}
          uiStyle={uiStyle}
          interfaceSettings={interfaceSettings}
        />

        {/* Global Ringing Alarm Banner (Visible over all tabs & Bedside mode) */}
        <AnimatePresence>
          {ringingAlarm && (
            <AlarmRingingBanner
              alarm={ringingAlarm}
              use24Hour={use24Hour}
              onSnooze={handleSnoozeRingingAlarm}
              onDismiss={handleDismissRingingAlarm}
            />
          )}
        </AnimatePresence>

        {/* Bedside / Full-Screen Nightstand Mode */}
        <AnimatePresence>
          {bedsideMode && (
            <BedsideView
              use24Hour={use24Hour}
              showSeconds={showSeconds}
              nextEnabledAlarm={nextEnabledAlarm}
              onAddQuickAlarm={handleAddQuickAlarm}
              onExit={exitBedsideMode}
            />
          )}
        </AnimatePresence>

        <main className="relative z-10 mx-auto w-full max-w-5xl px-4 sm:px-8 pt-4 sm:pt-8 pb-28">
          <AnimatePresence mode="wait">
            {activeTab === 'local' && (
              <motion.div
                key="view-local"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                <LocalTimeView
                  selectedCityIds={selectedCityIds}
                  use24Hour={use24Hour}
                  showSeconds={showSeconds}
                  clockFaceStyle={clockFaceStyle}
                  uiStyle={uiStyle}
                  interfaceSettings={interfaceSettings}
                  resolvedTheme={resolvedTheme}
                  liquidGlassUnlocked={liquidGlassUnlocked}
                  hasActiveAlarm={alarmsEnabledCount > 0}
                  onToggleShowSeconds={() => setShowSeconds((s) => !s)}
                  onEnterBedside={enterBedsideMode}
                  onUnlockLiquidGlass={handleUnlockLiquidGlass}
                  onToggleLiquidGlass={handleToggleLiquidGlass}
                  onAddCity={(cityId) =>
                    setSelectedCityIds((prev) =>
                      prev.includes(cityId) ? prev : [...prev, cityId]
                    )
                  }
                  onRemoveCity={(cityId) =>
                    setSelectedCityIds((prev) => prev.filter((id) => id !== cityId))
                  }
                />
              </motion.div>
            )}

            {activeTab === 'alarms' && (
              <motion.div
                key="view-alarms"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                <AlarmsView
                  alarms={alarms}
                  use24Hour={use24Hour}
                  onAddAlarm={(alarm) => {
                    setAlarms((prev) => [
                      ...prev,
                      { ...alarm, id: `alarm-${Date.now()}` },
                    ]);
                    playSoftTap();
                  }}
                  onToggleAlarm={(id) => {
                    setAlarms((prev) =>
                      prev.map((a) =>
                        a.id === id
                          ? { ...a, enabled: !a.enabled, snoozedUntil: null }
                          : a
                      )
                    );
                    playSoftTap();
                  }}
                  onToggleRepeatDay={(id, day) => {
                    setAlarms((prev) =>
                      prev.map((a) => {
                        if (a.id !== id) return a;
                        const exists = a.repeatDays.includes(day);
                        const repeatDays = exists
                          ? a.repeatDays.filter((d) => d !== day)
                          : [...a.repeatDays, day].sort((x, y) => x - y);
                        return { ...a, repeatDays };
                      })
                    );
                    playSoftTap();
                  }}
                  onCancelSnooze={(id) => {
                    setAlarms((prev) =>
                      prev.map((a) =>
                        a.id === id ? { ...a, snoozedUntil: null } : a
                      )
                    );
                    playSoftTap();
                  }}
                  onDeleteAlarm={(id) => {
                    if (ringingAlarmId === id) {
                      stopAlarmRingLoop();
                      setRingingAlarmId(null);
                    }
                    setAlarms((prev) => prev.filter((a) => a.id !== id));
                    playSoftTap();
                  }}
                />
              </motion.div>
            )}

            {activeTab === 'timer' && (
              <motion.div
                key="view-timer"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                <TimerView
                  hours={timerHours}
                  minutes={timerMinutes}
                  seconds={timerSeconds}
                  totalMs={timerTotalMs}
                  remainingMs={timerRemainingMs}
                  isRunning={timerRunning}
                  isAlarmActive={isTimerAlarmActive}
                  celebrationKey={celebrationKey}
                  particles={particles}
                  onSetDuration={handleSetTimerDuration}
                  onAddSeconds={handleAddTimerSeconds}
                  onToggleRun={handleToggleTimer}
                  onReset={handleResetTimer}
                  onDismissAlarm={stopTimerAlarmLoop}
                />
              </motion.div>
            )}

            {activeTab === 'stopwatch' && (
              <motion.div
                key="view-stopwatch"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                <StopwatchView
                  elapsedMs={swElapsedMs}
                  isRunning={swRunning}
                  laps={swLaps}
                  onToggleRun={handleToggleStopwatch}
                  onLap={handleLapStopwatch}
                  onReset={handleResetStopwatch}
                />
              </motion.div>
            )}

            {activeTab === 'weather' && (
              <motion.div
                key="view-weather"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                <WeatherView
                  use24Hour={use24Hour}
                  unit={tempUnit}
                />
              </motion.div>
            )}

            {activeTab === 'more' && (
              <motion.div
                key="view-more"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                <MoreView
                  appearanceMode={appearanceMode}
                  resolvedTheme={resolvedTheme}
                  themeSeed={themeSeed}
                  backgroundId={backgroundId}
                  uiStyle={uiStyle}
                  interfaceSettings={interfaceSettings}
                  liquidGlassUnlocked={liquidGlassUnlocked}
                  neumorphicUnlocked={neumorphicUnlocked}
                  iconColorMode={iconColorMode}
                  alertSound={alertSound}
                  clockFaceStyle={clockFaceStyle}
                  use24Hour={use24Hour}
                  tempUnit={tempUnit}
                  onChangeAppearance={setAppearanceMode}
                  onChangeThemeSeed={setThemeSeed}
                  onChangeBackground={(nextBg) => {
                    setBackgroundId(nextBg);
                    playSoftTap();
                    triggerHaptic(10);
                  }}
                  onChangeUiStyle={(nextStyle) => {
                    setUiStyle(nextStyle);
                    playSoftTap();
                    triggerHaptic(12);
                  }}
                  onUpdateInterfaceSettings={handleUpdateInterfaceSettings}
                  onResetInterfaceSettings={handleResetInterfaceSettings}
                  onChangeIconColorMode={setIconColorMode}
                  onChangeAlertSound={setAlertSound}
                  onChangeClockFaceStyle={(style) => {
                    setClockFaceStyle(style);
                    playSoftTap();
                    triggerHaptic(10);
                  }}
                  onChangeUse24Hour={(use24) => {
                    setUse24Hour(use24);
                    playSoftTap();
                    triggerHaptic(10);
                  }}
                  onChangeTempUnit={(nextUnit) => {
                    setTempUnit(nextUnit);
                    playSoftTap();
                    triggerHaptic(10);
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Quick Style Toggle Toast */}
        <AnimatePresence>
          {styleToast && (
              <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              role="status"
              aria-live="polite"
              className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[65] inline-flex items-center gap-2 rounded-full border border-[var(--outline)]/50 bg-[var(--surface-1)]/92 px-4 py-2 text-xs font-bold text-[var(--text)] shadow-xl backdrop-blur-xl whitespace-nowrap"
            >
              {styleToast.includes('Neumorphic') ? (
                <Layers className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
              ) : (
                <Droplets className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
              )}
              <span>{styleToast}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Ceremonial Liquid Glass Permanent Unlock Reveal */}
        <AnimatePresence>
          {showLiquidGlassReveal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28 }}
              onClick={() => setShowLiquidGlassReveal(false)}
              className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4 backdrop-blur-md"
            >
              {/* Expanding Iridescent Shockwaves */}
              {[0, 1].map((idx) => (
                <motion.div
                  key={idx}
                  initial={{ scale: 0.35, opacity: 0.65 }}
                  animate={{ scale: 2.8, opacity: 0 }}
                  transition={{ duration: 1.4, delay: idx * 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none absolute h-64 w-64 rounded-full border-2 border-[var(--primary)]/70"
                />
              ))}

              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 18 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 10 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="liquid-glass-unlock-title"
                className="relative w-full max-w-md overflow-hidden rounded-[30px] border border-white/45 p-7 text-center text-[var(--text)] shadow-2xl"
                style={{
                  background:
                    resolvedTheme === 'light'
                      ? 'linear-gradient(145deg, rgba(255,255,255,0.88) 0%, rgba(235,245,255,0.68) 100%)'
                      : 'linear-gradient(145deg, rgba(32,42,68,0.72) 0%, rgba(16,22,38,0.62) 100%)',
                  backdropFilter: 'blur(32px) saturate(200%)',
                  WebkitBackdropFilter: 'blur(32px) saturate(200%)',
                  boxShadow:
                    '0 30px 70px rgba(0, 0, 0, 0.48), inset 0 1.5px 0 rgba(255, 255, 255, 0.65)',
                }}
              >
                <div
                  className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/60 shadow-lg"
                  style={{
                    background:
                      'radial-gradient(circle at 30% 25%, rgba(255,255,255,0.85) 0%, var(--primary-container) 62%, var(--primary) 100%)',
                    boxShadow: '0 12px 30px var(--glow), inset 0 1.5px 0 rgba(255,255,255,0.9)',
                  }}
                >
                  <Droplets className="h-7 w-7 text-[var(--on-primary-container)]" />
                </div>

                <h2
                  id="liquid-glass-unlock-title"
                  className="text-2xl font-extrabold tracking-tight text-[var(--text)]"
                >
                  Liquid Glass Unlocked
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-muted)]">
                  Refractive optical surfaces, living light caustics, crystal watch dials, and
                  droplet navigation are now permanently unlocked.
                </p>
                <p className="mt-2 text-xs font-medium text-[var(--text-muted)]">
                  Switch anytime in More or tap the analog clock center 3 times.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    setShowLiquidGlassReveal(false);
                  }}
                  className="mt-6 min-h-[48px] w-full rounded-2xl bg-[var(--primary)] px-5 text-sm font-bold text-[var(--on-primary)] shadow-lg transition-transform active:scale-[0.98] cursor-pointer"
                >
                  Experience Liquid Glass
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Ceremonial Neumorphic Soft (Tactile) Permanent Unlock Reveal */}
        <AnimatePresence>
          {showNeumorphicReveal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28 }}
              onClick={() => setShowNeumorphicReveal(false)}
              className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 18 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 10 }}
                transition={{ type: 'spring', stiffness: 300, damping: 24 }}
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="neumorphic-unlock-title"
                className="relative w-full max-w-md rounded-[32px] p-7 text-center text-[var(--text)]"
                style={{
                  background: resolvedTheme === 'light' ? '#e5e9f2' : '#1e2330',
                  boxShadow:
                    resolvedTheme === 'light'
                      ? '16px 16px 36px rgba(140, 152, 175, 0.72), -14px -14px 32px rgba(255, 255, 255, 0.92), inset 0 1px 0 rgba(255, 255, 255, 0.75)'
                      : '18px 18px 40px rgba(8, 10, 16, 0.85), -12px -12px 28px rgba(45, 52, 72, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
                }}
              >
                {/* Recessed Well Holding Extruded Tactile Key */}
                <div
                  className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-[24px]"
                  style={{
                    background: resolvedTheme === 'light' ? '#dce1ec' : '#191d28',
                    boxShadow:
                      resolvedTheme === 'light'
                        ? 'inset 6px 6px 12px rgba(163, 174, 194, 0.78), inset -6px -6px 12px rgba(255, 255, 255, 0.94)'
                        : 'inset 6px 6px 14px rgba(9, 11, 17, 0.88), inset -5px -5px 12px rgba(42, 49, 67, 0.58)',
                  }}
                >
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-[16px]"
                    style={{
                      background: resolvedTheme === 'light' ? '#e9edf5' : '#232939',
                      boxShadow:
                        resolvedTheme === 'light'
                          ? '5px 5px 10px rgba(163, 174, 194, 0.75), -5px -5px 10px rgba(255, 255, 255, 0.95)'
                          : '5px 5px 12px rgba(8, 10, 16, 0.85), -4px -4px 10px rgba(46, 54, 74, 0.62)',
                    }}
                  >
                    <Layers className="h-6 w-6 text-[var(--primary)]" />
                  </div>
                </div>

                <h2
                  id="neumorphic-unlock-title"
                  className="text-2xl font-extrabold tracking-tight text-[var(--text)]"
                >
                  Neumorphic Soft Unlocked
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-muted)]">
                  Dual-tone extruded hardware slabs, recessed concave wells, sculpted dials, and
                  squishy physical press physics are now permanently unlocked.
                </p>
                <p className="mt-2 text-xs font-medium text-[var(--text-muted)]">
                  Switch anytime in More or press the Local tab 3 times.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    playSoftThock(3);
                    setShowNeumorphicReveal(false);
                  }}
                  className="mt-6 min-h-[50px] w-full rounded-2xl bg-[var(--primary)] px-5 text-sm font-bold text-[var(--on-primary)] transition-transform active:scale-[0.96] cursor-pointer"
                  style={{
                    boxShadow:
                      resolvedTheme === 'light'
                        ? '6px 6px 14px rgba(155, 166, 188, 0.72), -4px -4px 10px rgba(255, 255, 255, 0.9), inset 0 1px 0 rgba(255, 255, 255, 0.35)'
                        : '6px 6px 16px rgba(8, 10, 16, 0.85), -4px -4px 12px rgba(46, 54, 74, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
                  }}
                >
                  Feel Tactile Hardware
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {!bedsideMode && (
          <FloatingNav
            activeTab={activeTab}
            iconColorMode={iconColorMode}
            uiStyle={uiStyle}
            alarmsEnabledCount={alarmsEnabledCount}
            alarmRinging={Boolean(ringingAlarm)}
            timerLiveLabel={timerLiveLabel}
            timerAlarmActive={isTimerAlarmActive}
            stopwatchLiveLabel={stopwatchLiveLabel}
            onSelectTab={handleSelectTab}
            onLocalTabTap={handleLocalTabTap}
          />
        )}
      </div>
    </MotionConfig>
  );
}
