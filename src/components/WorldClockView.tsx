import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Clock, Moon, Plus, RotateCcw, Sparkles, Sun, Trash2 } from 'lucide-react';
import { AVAILABLE_WORLD_CITIES, WORLD_REGIONS } from '../data/presets';
import { WorldCity, WorldRegion } from '../types/clock';
import { triggerHaptic } from '../utils/haptics';
import { playSoftTap } from '../utils/sound';
import { RollingTime } from './RollingTime';

interface WorldClockViewProps {
  selectedCityIds: string[];
  use24Hour: boolean;
  onAddCity: (cityId: string) => void;
  onRemoveCity: (cityId: string) => void;
}

type AwakeTier = 'awake' | 'edge' | 'sleeping';

interface AwakeInfo {
  tier: AwakeTier;
  label: string;
  dotClass: string;
  textClass: string;
}

function getDeltaFromLocal(date: Date, timezone: string): string {
  try {
    const localTime = new Date(date.toLocaleString('en-US'));
    const cityTime = new Date(date.toLocaleString('en-US', { timeZone: timezone }));
    const diffMin = Math.round((cityTime.getTime() - localTime.getTime()) / 60000);
    if (diffMin === 0) return 'Same as local';
    const sign = diffMin > 0 ? '+' : '-';
    const abs = Math.abs(diffMin);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return m > 0 ? `${sign}${h}h ${m}m` : `${sign}${h}h`;
  } catch {
    return '';
  }
}

function getHourInZone(date: Date, timezone: string): number {
  try {
    const formatted = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: 'numeric',
      hourCycle: 'h23',
    }).format(date);
    const hr = parseInt(formatted, 10);
    return Number.isNaN(hr) ? 12 : hr % 24;
  } catch {
    return 12;
  }
}

function isDaytimeInZone(date: Date, timezone: string): boolean {
  const hr = getHourInZone(date, timezone);
  return hr >= 6 && hr < 19;
}

function getAwakeInfo(date: Date, timezone: string): AwakeInfo {
  const hr = getHourInZone(date, timezone);
  if (hr >= 8 && hr < 21) {
    return {
      tier: 'awake',
      label: 'Awake',
      dotClass: 'bg-emerald-400',
      textClass: 'text-emerald-700 dark:text-emerald-300',
    };
  }
  if ((hr >= 6 && hr < 8) || (hr >= 21 && hr < 23)) {
    return {
      tier: 'edge',
      label: 'Early / Late',
      dotClass: 'bg-amber-400',
      textClass: 'text-amber-700 dark:text-amber-300',
    };
  }
  return {
    tier: 'sleeping',
    label: 'Sleeping',
    dotClass: 'bg-rose-400',
    textClass: 'text-rose-700 dark:text-rose-300',
  };
}

function formatOffsetLabel(offsetHours: number): string {
  if (offsetHours === 0) return 'Live Now';
  const sign = offsetHours > 0 ? '+' : '-';
  const abs = Math.abs(offsetHours);
  const whole = Math.floor(abs);
  const hasHalf = Math.abs(abs - whole - 0.5) < 0.01;
  if (whole === 0 && hasHalf) return `${sign}30m`;
  return hasHalf ? `${sign}${whole}h 30m` : `${sign}${whole}h`;
}

export function WorldClockView({
  selectedCityIds,
  use24Hour,
  onAddCity,
  onRemoveCity,
}: WorldClockViewProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [regionFilter, setRegionFilter] = useState<WorldRegion>('All');
  const [cityToAdd, setCityToAdd] = useState<string>('');
  const [offsetHours, setOffsetHours] = useState<number>(0);
  const lastWholeHourRef = useRef<number>(0);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const targetDate = useMemo(
    () => new Date(now.getTime() + offsetHours * 3600000),
    [now, offsetHours]
  );

  const availableToAdd = useMemo(
    () => AVAILABLE_WORLD_CITIES.filter((c) => !selectedCityIds.includes(c.id)),
    [selectedCityIds]
  );

  useEffect(() => {
    if (availableToAdd.length > 0 && !availableToAdd.some((c) => c.id === cityToAdd)) {
      setCityToAdd(availableToAdd[0].id);
    } else if (availableToAdd.length === 0) {
      setCityToAdd('');
    }
  }, [availableToAdd, cityToAdd]);

  const activeCities = useMemo(() => {
    const mapped = selectedCityIds
      .map((id) => AVAILABLE_WORLD_CITIES.find((c) => c.id === id))
      .filter((c): c is WorldCity => Boolean(c));
    if (regionFilter === 'All') return mapped;
    return mapped.filter((c) => c.region === regionFilter);
  }, [selectedCityIds, regionFilter]);

  const overlapSummary = useMemo(() => {
    if (activeCities.length === 0) {
      return {
        label: 'No cities in view',
        detail: 'Add or select a region',
        dotClass: 'bg-[var(--text-muted)]',
        textClass: 'text-[var(--text-muted)]',
      };
    }

    let awakeCount = 0;
    let edgeCount = 0;
    let sleepingCount = 0;

    for (const city of activeCities) {
      const info = getAwakeInfo(targetDate, city.timezone);
      if (info.tier === 'awake') awakeCount += 1;
      else if (info.tier === 'edge') edgeCount += 1;
      else sleepingCount += 1;
    }

    const total = activeCities.length;
    if (sleepingCount > 0) {
      return {
        label: 'Someone sleeping',
        detail: `${awakeCount}/${total} awake`,
        dotClass: 'bg-rose-400',
        textClass: 'text-rose-700 dark:text-rose-300',
      };
    }
    if (edgeCount > 0) {
      return {
        label: 'Borderline hours',
        detail: `${awakeCount}/${total} awake`,
        dotClass: 'bg-amber-400',
        textClass: 'text-amber-700 dark:text-amber-300',
      };
    }
    return {
      label: 'All awake',
      detail: `${total}/${total} awake`,
      dotClass: 'bg-emerald-400',
      textClass: 'text-emerald-700 dark:text-emerald-300',
    };
  }, [activeCities, targetDate]);

  const handleFindBestOverlap = () => {
    if (activeCities.length === 0) return;
    let bestOffset = 0;
    let bestScore = -Infinity;

    for (let step = 0; step < 48; step += 1) {
      const candidateOffset = step * 0.5;
      const candidateDate = new Date(now.getTime() + candidateOffset * 3600000);
      let score = 0;
      for (const city of activeCities) {
        const tier = getAwakeInfo(candidateDate, city.timezone).tier;
        if (tier === 'awake') score += 3;
        else if (tier === 'edge') score += 1;
        else score -= 5;
      }
      if (score > bestScore) {
        bestScore = score;
        bestOffset = candidateOffset;
      }
    }

    setOffsetHours(bestOffset);
    lastWholeHourRef.current = Math.trunc(bestOffset);
    playSoftTap();
    triggerHaptic(14);
  };

  const handleSliderChange = (nextValue: number) => {
    setOffsetHours(nextValue);
    const whole = Math.trunc(nextValue);
    if (whole !== lastWholeHourRef.current) {
      lastWholeHourRef.current = whole;
      triggerHaptic(6);
    }
  };

  const localZone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone.replace(/_/g, ' ');
    } catch {
      return 'Local Time';
    }
  }, []);

  const localTimeStr = targetDate.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: offsetHours === 0 ? '2-digit' : undefined,
    hour12: !use24Hour,
  });

  const localDateStr = targetDate.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const istTimeStr = targetDate.toLocaleTimeString('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: !use24Hour,
  });

  const offsetLabel = formatOffsetLabel(offsetHours);

  return (
    <div className="space-y-6">
      {/* Regional Hub Header & Local / IST Reference */}
      <section className="rounded-[24px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/85 p-5 sm:px-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--primary)]">
            <span>Regional Hub</span>
            {offsetHours !== 0 && (
              <span className="text-[var(--text-muted)]">· Previewing {offsetLabel}</span>
            )}
          </div>
          <div className="mt-0.5 text-base font-bold text-[var(--text)]">{localZone}</div>
          <div className="mt-0.5 text-xs text-[var(--text-muted)]">
            {localDateStr} · India IST {istTimeStr}
          </div>
        </div>
        <RollingTime
          value={localTimeStr}
          className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text)]"
        />
      </section>

      {/* Time Travel / Smart Meeting Overlap Slider */}
      <section
        aria-label="Time Travel Meeting Overlap"
        className="rounded-[26px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/85 p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-[12px] bg-[var(--primary-container)]/75 text-[var(--on-primary-container)] inline-flex items-center justify-center shrink-0">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[var(--text)]">Time Travel</h2>
                <span className="text-xs font-extrabold tabular-nums text-[var(--primary)]">
                  {offsetLabel}
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Drag hours to preview global overlap &amp; awake windows
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex items-center gap-2 text-xs font-bold mr-1"
              aria-live="polite"
            >
              <span className={`h-2.5 w-2.5 rounded-full ${overlapSummary.dotClass}`} />
              <span className={overlapSummary.textClass}>{overlapSummary.label}</span>
              <span className="text-[var(--text-muted)] font-semibold tabular-nums">
                · {overlapSummary.detail}
              </span>
            </div>

            <motion.button
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={handleFindBestOverlap}
              className="min-h-[40px] rounded-full bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--outline)]/55 px-3.5 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text)] cursor-pointer transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
              <span>Best Overlap</span>
            </motion.button>

            {offsetHours !== 0 && (
              <motion.button
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                whileTap={{ scale: 0.95 }}
                type="button"
                onClick={() => {
                  setOffsetHours(0);
                  lastWholeHourRef.current = 0;
                  playSoftTap();
                }}
                className="min-h-[40px] rounded-full bg-[var(--primary-container)] text-[var(--on-primary-container)] px-3.5 inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Now</span>
              </motion.button>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <input
            type="range"
            min={-12}
            max={24}
            step={0.5}
            value={offsetHours}
            aria-label="Time travel hours offset"
            onChange={(e) => handleSliderChange(parseFloat(e.target.value))}
            className="w-full min-h-[44px] cursor-pointer accent-[var(--primary)]"
          />
          <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums text-[var(--text-muted)] px-0.5">
            <span>-12h</span>
            <span>-6h</span>
            <button
              type="button"
              onClick={() => {
                setOffsetHours(0);
                lastWholeHourRef.current = 0;
                playSoftTap();
              }}
              className={`cursor-pointer transition-colors ${
                offsetHours === 0 ? 'text-[var(--primary)] font-bold' : 'hover:text-[var(--text)]'
              }`}
            >
              Now (0h)
            </button>
            <span>+6h</span>
            <span>+12h</span>
            <span>+18h</span>
            <span>+24h</span>
          </div>
        </div>
      </section>

      {/* Regional Filter & City Selector */}
      <section className="rounded-[26px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/85 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[var(--text)]">World Clocks</h2>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by region">
            {WORLD_REGIONS.map((region) => {
              const active = regionFilter === region;
              return (
                <button
                  key={region}
                  type="button"
                  onClick={() => setRegionFilter(region)}
                  className={`relative min-h-[40px] rounded-full px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'text-[var(--on-primary-container)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)] bg-[var(--surface-2)]/80'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="worldRegionPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-[var(--primary-container)]"
                    />
                  )}
                  <span className="relative z-10">{region}</span>
                </button>
              );
            })}
          </div>
        </div>

        {availableToAdd.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <select
              aria-label="Choose city to add"
              value={cityToAdd}
              onChange={(e) => setCityToAdd(e.target.value)}
              className="flex-1 min-w-[220px] min-h-[44px] rounded-[14px] border border-[var(--outline)]/65 bg-[var(--surface-2)]/85 px-3.5 text-sm font-semibold text-[var(--text)]"
            >
              {availableToAdd.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.city}, {city.country} ({city.region})
                </option>
              ))}
            </select>
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={() => cityToAdd && onAddCity(cityToAdd)}
              className="min-h-[44px] rounded-full bg-[var(--primary)] px-5 inline-flex items-center gap-2 text-xs font-bold text-[var(--on-primary)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add City</span>
            </motion.button>
          </div>
        )}
      </section>

      {/* City Cards Grid */}
      {activeCities.length === 0 ? (
        <div className="rounded-[24px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/85 p-8 text-center text-sm text-[var(--text-muted)]">
          No cities saved in {regionFilter} yet. Switch to All or add a city above.
        </div>
      ) : (
        <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence mode="popLayout">
            {activeCities.map((city) => {
              const cityTime = targetDate.toLocaleTimeString('en-US', {
                timeZone: city.timezone,
                hour: '2-digit',
                minute: '2-digit',
                second: offsetHours === 0 ? '2-digit' : undefined,
                hour12: !use24Hour,
              });
              const cityDate = targetDate.toLocaleDateString('en-US', {
                timeZone: city.timezone,
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              });
              const delta = getDeltaFromLocal(targetDate, city.timezone);
              const daytime = isDaytimeInZone(targetDate, city.timezone);
              const awakeInfo = getAwakeInfo(targetDate, city.timezone);

              return (
                <motion.article
                  key={city.id}
                  layout
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 8 }}
                  transition={{ type: 'spring', stiffness: 340, damping: 26 }}
                  whileHover={{ y: -2 }}
                  className="rounded-[24px] border border-[var(--outline)]/45 bg-[var(--surface-1)]/80 p-5 flex flex-col justify-between gap-4 hover:border-[var(--primary)]/55 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-extrabold text-[var(--text)]">{city.city}</h3>
                        {daytime ? (
                          <Sun className="h-4 w-4 text-[var(--warning)]" aria-label="Daytime" />
                        ) : (
                          <Moon className="h-4 w-4 text-[var(--primary)]" aria-label="Nighttime" />
                        )}
                      </div>
                      <p className="text-xs font-medium text-[var(--text-muted)] mt-0.5">
                        {city.country} · {city.isIndia ? 'IST (UTC+05:30)' : city.region}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveCity(city.id)}
                      aria-label={`Remove ${city.city}`}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div>
                    <div className="text-[1.85rem] font-extrabold tabular-nums tracking-tight text-[var(--text)]">
                      {cityTime}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                      <span className="text-[var(--text-muted)]">{cityDate}</span>
                      <div className="flex items-center gap-2 tabular-nums">
                        <span className={`inline-flex items-center gap-1.5 font-bold ${awakeInfo.textClass}`}>
                          <span className={`h-2 w-2 rounded-full ${awakeInfo.dotClass}`} />
                          <span>{awakeInfo.label}</span>
                        </span>
                        <span className="text-[var(--text-muted)]">·</span>
                        <span className="font-bold text-[var(--primary)]">{delta}</span>
                      </div>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
