export interface SolarColorPalette {
  zenith: string;
  midSky: string;
  horizon: string;
  duneBack: string;
  duneFront: string;
  sunGlow: string;
  sunCore: string;
  cardSurface: string;
  cardBorder: string;
  inkPrimary: string;
  inkMuted: string;
  isNightSky: boolean;
  starOpacity: number;
}

export interface SolarState {
  elevationDeg: number; // -90 to +90
  azimuthPct: number; // 0 (east/left) to 100 (west/right) during day, or night progression
  altitudePct: number; // 0 (horizon) to 100 (zenith)
  phaseLabel: string;
  hourDecimal: number;
  palette: SolarColorPalette;
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): Rgb {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex({ r, g, b }: Rgb): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpHex(hexA: string, hexB: string, t: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex({
    r: lerp(a.r, b.r, t),
    g: lerp(a.g, b.g, t),
    b: lerp(a.b, b.b, t),
  });
}

function adjustSaturationHex(hex: string, factor: number): string {
  if (Math.abs(factor - 1) < 0.01) return hex;
  const { r, g, b } = hexToRgb(hex);
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  return rgbToHex({
    r: luma + (r - luma) * factor,
    g: luma + (g - luma) * factor,
    b: luma + (b - luma) * factor,
  });
}

interface SolarKeyframe {
  elevation: number;
  zenith: string;
  midSky: string;
  horizon: string;
  duneBack: string;
  duneFront: string;
  sunCore: string;
  sunGlowRgb: [number, number, number];
  sunGlowAlpha: number;
  starOpacity: number;
}

const SOLAR_KEYFRAMES: SolarKeyframe[] = [
  {
    // Deep Night Indigo
    elevation: -26,
    zenith: '#060918',
    midSky: '#0e1634',
    horizon: '#1a2552',
    duneBack: '#0e142d',
    duneFront: '#080c1c',
    sunCore: '#e2e8ff',
    sunGlowRgb: [129, 156, 245],
    sunGlowAlpha: 0.24,
    starOpacity: 0.9,
  },
  {
    // Nautical Twilight
    elevation: -10,
    zenith: '#0f1636',
    midSky: '#25285a',
    horizon: '#553f75',
    duneBack: '#1c1b3a',
    duneFront: '#111026',
    sunCore: '#f4d9c6',
    sunGlowRgb: [176, 132, 214],
    sunGlowAlpha: 0.34,
    starOpacity: 0.52,
  },
  {
    // Dawn / Dusk Horizon
    elevation: -2,
    zenith: '#232c59',
    midSky: '#7c4c6b',
    horizon: '#e27d4e',
    duneBack: '#462c3b',
    duneFront: '#281924',
    sunCore: '#ffd28a',
    sunGlowRgb: [248, 148, 86],
    sunGlowAlpha: 0.58,
    starOpacity: 0.14,
  },
  {
    // Sunrise / Sunset Warm Amber
    elevation: 4,
    zenith: '#335380',
    midSky: '#d98348',
    horizon: '#fbbf24',
    duneBack: '#9e5c34',
    duneFront: '#633720',
    sunCore: '#fff1b8',
    sunGlowRgb: [251, 191, 36],
    sunGlowAlpha: 0.72,
    starOpacity: 0,
  },
  {
    // Golden Morning / Late Afternoon
    elevation: 16,
    zenith: '#2171b5',
    midSky: '#70bbe4',
    horizon: '#f7d188',
    duneBack: '#c89b62',
    duneFront: '#9c7140',
    sunCore: '#fff8d6',
    sunGlowRgb: [253, 214, 120],
    sunGlowAlpha: 0.56,
    starOpacity: 0,
  },
  {
    // Bright Midday Sky
    elevation: 38,
    zenith: '#166ec7',
    midSky: '#56b5f5',
    horizon: '#cdeaff',
    duneBack: '#d9c29c',
    duneFront: '#b89a6e',
    sunCore: '#ffffff',
    sunGlowRgb: [255, 244, 196],
    sunGlowAlpha: 0.52,
    starOpacity: 0,
  },
  {
    // High Solar Noon
    elevation: 70,
    zenith: '#0f62bd',
    midSky: '#44b0f6',
    horizon: '#ddf1ff',
    duneBack: '#e2cba5',
    duneFront: '#c3a476',
    sunCore: '#ffffff',
    sunGlowRgb: [255, 248, 214],
    sunGlowAlpha: 0.56,
    starOpacity: 0,
  },
];

function getDayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  return Math.floor(diff / 86400000);
}

export function computeSolarState(
  date: Date,
  options?: {
    latitudeDeg?: number;
    overrideHourDecimal?: number | null;
    warmthPct?: number;
    resolvedTheme?: 'dark' | 'light';
  }
): SolarState {
  const latDeg = options?.latitudeDeg ?? 36;
  const warmthFactor = Math.max(0.55, Math.min(1.6, (options?.warmthPct ?? 100) / 100));

  const naturalHour =
    date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
  const hourDecimal =
    options?.overrideHourDecimal !== undefined && options?.overrideHourDecimal !== null
      ? ((options.overrideHourDecimal % 24) + 24) % 24
      : naturalHour;

  // Astronomical solar declination & elevation
  const dayOfYear = getDayOfYear(date);
  const rad = Math.PI / 180;
  const declinationDeg = 23.44 * Math.sin(((360 / 365) * (dayOfYear - 81)) * rad);
  const hourAngleDeg = 15 * (hourDecimal - 12);

  const sinAlt =
    Math.sin(latDeg * rad) * Math.sin(declinationDeg * rad) +
    Math.cos(latDeg * rad) * Math.cos(declinationDeg * rad) * Math.cos(hourAngleDeg * rad);

  const elevationDeg = Math.asin(Math.max(-1, Math.min(1, sinAlt))) / rad;

  // Interpolate solar palette across elevation keyframes
  const clampedElev = Math.max(
    SOLAR_KEYFRAMES[0].elevation,
    Math.min(SOLAR_KEYFRAMES[SOLAR_KEYFRAMES.length - 1].elevation, elevationDeg)
  );

  let lower = SOLAR_KEYFRAMES[0];
  let upper = SOLAR_KEYFRAMES[SOLAR_KEYFRAMES.length - 1];
  for (let i = 0; i < SOLAR_KEYFRAMES.length - 1; i++) {
    const a = SOLAR_KEYFRAMES[i];
    const b = SOLAR_KEYFRAMES[i + 1];
    if (clampedElev >= a.elevation && clampedElev <= b.elevation) {
      lower = a;
      upper = b;
      break;
    }
  }

  const span = Math.max(0.001, upper.elevation - lower.elevation);
  const t = Math.max(0, Math.min(1, (clampedElev - lower.elevation) / span));

  const zenith = adjustSaturationHex(lerpHex(lower.zenith, upper.zenith, t), warmthFactor);
  const midSky = adjustSaturationHex(lerpHex(lower.midSky, upper.midSky, t), warmthFactor);
  const horizon = adjustSaturationHex(lerpHex(lower.horizon, upper.horizon, t), warmthFactor);
  const duneBack = adjustSaturationHex(lerpHex(lower.duneBack, upper.duneBack, t), warmthFactor);
  const duneFront = adjustSaturationHex(lerpHex(lower.duneFront, upper.duneFront, t), warmthFactor);
  const sunCore = lerpHex(lower.sunCore, upper.sunCore, t);

  const glowR = Math.round(lerp(lower.sunGlowRgb[0], upper.sunGlowRgb[0], t));
  const glowG = Math.round(lerp(lower.sunGlowRgb[1], upper.sunGlowRgb[1], t));
  const glowB = Math.round(lerp(lower.sunGlowRgb[2], upper.sunGlowRgb[2], t));
  const glowA = lerp(lower.sunGlowAlpha, upper.sunGlowAlpha, t);
  const sunGlow = `rgba(${glowR}, ${glowG}, ${glowB}, ${glowA.toFixed(2)})`;
  const starOpacity = lerp(lower.starOpacity, upper.starOpacity, t);

  // Determine phase label from elevation + morning/afternoon split
  const isMorning = hourDecimal < 12;
  let phaseLabel = 'Night Sky';
  if (elevationDeg >= 36) {
    phaseLabel = 'High Noon Sky';
  } else if (elevationDeg >= 14) {
    phaseLabel = isMorning ? 'Morning Sky' : 'Afternoon Sun';
  } else if (elevationDeg >= 1) {
    phaseLabel = isMorning ? 'Sunrise Amber' : 'Golden Sunset';
  } else if (elevationDeg >= -7) {
    phaseLabel = isMorning ? 'First Dawn' : 'Twilight Dusk';
  } else if (elevationDeg >= -16) {
    phaseLabel = 'Deep Twilight';
  } else {
    phaseLabel = 'Deep Indigo Night';
  }

  // Sun horizontal track (6:00 -> 18:00 mapped cleanly left to right) & vertical altitude
  const daySpanFraction = Math.max(0, Math.min(1, (hourDecimal - 5.5) / 13));
  const azimuthPct =
    elevationDeg >= -6 ? 8 + daySpanFraction * 84 : 50 + Math.sin((hourDecimal / 24) * Math.PI * 2) * 32;
  const altitudePct = Math.max(8, Math.min(86, ((elevationDeg + 12) / 82) * 78 + 8));

  const isNightSky = elevationDeg < 1.5;
  const inkPrimary = isNightSky ? '#f5f7ff' : '#0f172a';
  const inkMuted = isNightSky ? 'rgba(226, 232, 252, 0.78)' : 'rgba(15, 23, 42, 0.72)';

  const cardSurface = isNightSky
    ? 'rgba(10, 15, 36, 0.34)'
    : 'rgba(255, 252, 245, 0.28)';
  const cardBorder = isNightSky
    ? 'rgba(186, 206, 255, 0.24)'
    : 'rgba(255, 255, 255, 0.56)';

  return {
    elevationDeg,
    azimuthPct,
    altitudePct,
    phaseLabel,
    hourDecimal,
    palette: {
      zenith,
      midSky,
      horizon,
      duneBack,
      duneFront,
      sunGlow,
      sunCore,
      cardSurface,
      cardBorder,
      inkPrimary,
      inkMuted,
      isNightSky,
      starOpacity,
    },
  };
}

export function formatHourDecimal(hourDecimal: number, use24Hour: boolean): string {
  const normalized = ((hourDecimal % 24) + 24) % 24;
  const h24 = Math.floor(normalized);
  const m = Math.round((normalized - h24) * 60) % 60;
  if (use24Hour) {
    return `${String(h24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}
