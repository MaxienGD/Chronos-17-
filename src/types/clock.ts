export type ThemeId = 'charcoal' | 'lilac' | 'coral' | 'mint' | 'periwinkle' | 'pink';

export type AppearanceMode = 'dark' | 'light' | 'system';

export type IconColorMode = 'google' | 'monochrome';

export type AlertSoundId = 'soft-chime' | 'zen-bell' | 'digital-pulse' | 'gentle-marimba';

export type ClockFaceStyle =
  | 'analog'
  | 'split-flap'
  | 'digital'
  | 'pixel-minimal'
  | 'chronograph';

export type TabId = 'local' | 'alarms' | 'timer' | 'stopwatch' | 'weather' | 'more';

export type TempUnit = 'C' | 'F' | 'K';

export type BackgroundId =
  | 'studio'
  | 'frosted-aura'
  | 'botanical-sage'
  | 'clay-silk'
  | 'twilight-bloom'
  | 'solstice-dune'
  | 'pebble-contours';

export interface BackgroundOption {
  id: BackgroundId;
  label: string;
  description: string;
}

export type WorldRegion =
  | 'All'
  | 'India & South Asia'
  | 'Americas'
  | 'Europe'
  | 'Asia-Pacific'
  | 'Middle East';

export interface WorldCity {
  id: string;
  city: string;
  country: string;
  timezone: string;
  region: Exclude<WorldRegion, 'All'>;
  lat: number;
  lon: number;
  isIndia?: boolean;
}

export interface AlarmItem {
  id: string;
  time: string; // HH:MM (24-hour)
  label: string;
  repeatDays: number[]; // 0 (Sun) - 6 (Sat); empty = one-time
  enabled: boolean;
  snoozedUntil?: number | null;
}

export interface LapRecord {
  id: string;
  lapNumber: number;
  lapMs: number;
  totalMs: number;
}

export interface ThemeOption {
  id: ThemeId;
  label: string;
  swatchHex: string;
  lightSwatchHex: string;
  ringHex: string;
}

export interface AlertSoundOption {
  id: AlertSoundId;
  label: string;
  description: string;
}
