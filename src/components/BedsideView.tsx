import {
  FormEvent,
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlarmClock, Check, ChevronDown, ChevronUp, Minimize2, SunDim, X } from 'lucide-react';
import { AlarmItem } from '../types/clock';
import { triggerHaptic } from '../utils/haptics';
import { triggerInkRipple } from '../utils/ripple';
import { playSoftTap } from '../utils/sound';
import { formatAlarmDisplayTime } from './AlarmsView';

interface BedsideViewProps {
  use24Hour: boolean;
  showSeconds: boolean;
  nextEnabledAlarm: AlarmItem | null;
  onAddQuickAlarm: (alarm: Omit<AlarmItem, 'id'>) => void;
  onExit: () => void;
}

const DIM_LEVELS: { label: string; opacity: number }[] = [
  { label: '25%', opacity: 0.25 },
  { label: '50%', opacity: 0.5 },
  { label: '80%', opacity: 0.8 },
];

const MORNING_PRESETS_24H = ['06:00', '06:30', '07:00', '07:30', '08:00', '08:30'];
const LONG_PRESS_DURATION_MS = 500;

function formatTimeUntil(now: Date, time24: string): { countdown: string; dayContext: string } {
  const [hStr, mStr] = time24.split(':');
  const h = parseInt(hStr || '0', 10);
  const m = parseInt(mStr || '0', 10);

  const target = new Date(now);
  target.setHours(h, m, 0, 0);
  const isTomorrow = target.getTime() <= now.getTime();
  if (isTomorrow) {
    target.setDate(target.getDate() + 1);
  }

  const diffMin = Math.max(1, Math.round((target.getTime() - now.getTime()) / 60000));
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;

  let countdown = '';
  if (hrs > 0 && mins > 0) {
    countdown = `${hrs}h ${mins}m`;
  } else if (hrs > 0) {
    countdown = `${hrs}h`;
  } else {
    countdown = `${mins}m`;
  }

  return {
    countdown,
    dayContext: isTomorrow ? 'Tomorrow' : 'Today',
  };
}

export function BedsideView({
  use24Hour,
  showSeconds,
  nextEnabledAlarm,
  onAddQuickAlarm,
  onExit,
}: BedsideViewProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [dimOpacity, setDimOpacity] = useState<number>(0.5);
  const [controlsVisible, setControlsVisible] = useState<boolean>(true);
  const idleTimerRef = useRef<number | null>(null);

  // Quick Morning Alarm modal state
  const [quickAlarmOpen, setQuickAlarmOpen] = useState<boolean>(false);
  const [quickTime24, setQuickTime24] = useState<string>('07:00');
  const [quickLabel, setQuickLabel] = useState<string>('Morning Alarm');
  const [confirmationText, setConfirmationText] = useState<string | null>(null);

  // Long-press state on the clock display
  const [isHoldingClock, setIsHoldingClock] = useState<boolean>(false);
  const holdTimerRef = useRef<number | null>(null);
  const pointerOriginRef = useRef<{ x: number; y: number } | null>(null);
  const confirmTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const resetIdle = () => {
      setControlsVisible(true);
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
      idleTimerRef.current = window.setTimeout(() => {
        setControlsVisible(false);
      }, 3600);
    };

    resetIdle();
    window.addEventListener('pointermove', resetIdle);
    window.addEventListener('pointerdown', resetIdle);
    window.addEventListener('keydown', resetIdle);

    return () => {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
      window.removeEventListener('pointermove', resetIdle);
      window.removeEventListener('pointerdown', resetIdle);
      window.removeEventListener('keydown', resetIdle);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
      }
      if (confirmTimerRef.current !== null) {
        window.clearTimeout(confirmTimerRef.current);
      }
    };
  }, []);

  // Close Quick Alarm modal on Escape without leaving Bedside fullscreen
  useEffect(() => {
    if (!quickAlarmOpen) return;
    const onKeyCapture = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setQuickAlarmOpen(false);
        playSoftTap();
      }
    };
    window.addEventListener('keydown', onKeyCapture, true);
    return () => window.removeEventListener('keydown', onKeyCapture, true);
  }, [quickAlarmOpen]);

  const openQuickAlarmModal = useCallback(() => {
    setQuickLabel('Morning Alarm');
    setQuickAlarmOpen(true);
    playSoftTap();
    triggerHaptic(20);
  }, []);

  const cancelLongPress = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    pointerOriginRef.current = null;
    setIsHoldingClock(false);
  }, []);

  const handleClockPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (quickAlarmOpen) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    cancelLongPress();
    pointerOriginRef.current = { x: e.clientX, y: e.clientY };
    setIsHoldingClock(true);

    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      pointerOriginRef.current = null;
      setIsHoldingClock(false);
      openQuickAlarmModal();
    }, LONG_PRESS_DURATION_MS);
  };

  const handleClockPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointerOriginRef.current) return;
    const dx = e.clientX - pointerOriginRef.current.x;
    const dy = e.clientY - pointerOriginRef.current.y;
    if (Math.hypot(dx, dy) > 14) {
      cancelLongPress();
    }
  };

  const handleClockKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (quickAlarmOpen) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openQuickAlarmModal();
    }
  };

  const [quickHour24, quickMinute] = useMemo(() => {
    const [hStr, mStr] = quickTime24.split(':');
    return [parseInt(hStr || '7', 10), parseInt(mStr || '0', 10)];
  }, [quickTime24]);

  const setQuickHourMinute = (h24: number, m: number) => {
    const wrappedH = ((h24 % 24) + 24) % 24;
    const wrappedM = ((m % 60) + 60) % 60;
    setQuickTime24(
      `${String(wrappedH).padStart(2, '0')}:${String(wrappedM).padStart(2, '0')}`
    );
  };

  const stepQuickHour = (delta: number) => {
    playSoftTap();
    setQuickHourMinute(quickHour24 + delta, quickMinute);
  };

  const stepQuickMinute = (delta: number) => {
    playSoftTap();
    let nextM = quickMinute + delta;
    let nextH = quickHour24;
    if (nextM >= 60) {
      nextM -= 60;
      nextH += 1;
    } else if (nextM < 0) {
      nextM += 60;
      nextH -= 1;
    }
    setQuickHourMinute(nextH, nextM);
  };

  const handleToggleQuickPeriod = () => {
    playSoftTap();
    const nextH = quickHour24 >= 12 ? quickHour24 - 12 : quickHour24 + 12;
    setQuickHourMinute(nextH, quickMinute);
  };

  const handleConfirmQuickAlarm = (e: FormEvent) => {
    e.preventDefault();
    const label = quickLabel.trim() || 'Morning Alarm';
    onAddQuickAlarm({
      time: quickTime24,
      label,
      repeatDays: [],
      enabled: true,
      snoozedUntil: null,
    });
    setQuickAlarmOpen(false);

    const formatted = formatAlarmDisplayTime(quickTime24, use24Hour);
    const fullTime = `${formatted.main}${formatted.period ? ` ${formatted.period}` : ''}`;
    setConfirmationText(`One-time alarm set for ${fullTime}`);
    if (confirmTimerRef.current !== null) {
      window.clearTimeout(confirmTimerRef.current);
    }
    confirmTimerRef.current = window.setTimeout(() => {
      setConfirmationText(null);
    }, 3400);
  };

  const hours24 = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const displayHour = use24Hour ? hours24 : hours24 % 12 || 12;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const pad = (n: number) => String(n).padStart(2, '0');
  const timeStr = showSeconds
    ? `${pad(displayHour)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(displayHour)}:${pad(minutes)}`;

  const dateStr = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const alarmDisplay = nextEnabledAlarm
    ? formatAlarmDisplayTime(nextEnabledAlarm.time, use24Hour)
    : null;

  const quickDisplay = formatAlarmDisplayTime(quickTime24, use24Hour);
  const quickTimeMeta = useMemo(() => formatTimeUntil(now, quickTime24), [now, quickTime24]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-50 bg-[#030407] text-[#eef0f8] flex flex-col items-center justify-center p-6 select-none"
    >
      {/* Top-right auto-fading controls */}
      <div
        className={`fixed top-5 right-5 flex flex-wrap items-center gap-2 transition-opacity duration-500 ${
          controlsVisible && !quickAlarmOpen ? 'opacity-100' : 'opacity-20 hover:opacity-100'
        }`}
      >
        <div
          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 p-1"
          role="group"
          aria-label="Screen dim level"
        >
          <SunDim className="ml-2 mr-1 h-4 w-4 text-white/70" aria-hidden="true" />
          {DIM_LEVELS.map((lvl) => {
            const active = dimOpacity === lvl.opacity;
            return (
              <button
                key={lvl.label}
                type="button"
                aria-pressed={active}
                onClick={() => setDimOpacity(lvl.opacity)}
                className={`min-h-[36px] rounded-full px-3 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                {lvl.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onExit}
          aria-label="Exit bedside mode"
          className="min-h-[44px] rounded-full border border-white/15 bg-white/10 px-4 inline-flex items-center gap-2 text-xs font-bold text-white hover:bg-white/20 transition-colors cursor-pointer"
        >
          <Minimize2 className="h-4 w-4" />
          <span>Exit Bedside</span>
        </button>
      </div>

      {/* Dimmed Always-On Nightstand Clock (Long-press to set Quick Morning Alarm) */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Clock display. Press and hold to set a quick one-time morning alarm"
        onPointerDown={handleClockPointerDown}
        onPointerMove={handleClockPointerMove}
        onPointerUp={cancelLongPress}
        onPointerLeave={cancelLongPress}
        onPointerCancel={cancelLongPress}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={handleClockKeyDown}
        className={`relative flex flex-col items-center text-center rounded-3xl px-6 py-5 transition-transform duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] touch-none ${
          isHoldingClock ? 'scale-[0.97]' : 'scale-100'
        }`}
        style={{ opacity: dimOpacity }}
      >
        <div className="flex items-baseline justify-center gap-4 flex-wrap">
          <span className="font-mono-tabular text-[clamp(4.2rem,17vw,11.5rem)] font-bold tracking-[-0.04em] leading-none text-white">
            {timeStr}
          </span>
          {!use24Hour && (
            <span className="text-[clamp(1.4rem,3.5vw,2.6rem)] font-bold text-[var(--primary)]">
              {period}
            </span>
          )}
        </div>

        {/* Hold Progress Indicator */}
        <div
          aria-hidden="true"
          className={`mt-4 h-1 w-44 sm:w-56 overflow-hidden rounded-full bg-white/10 transition-opacity duration-150 ${
            isHoldingClock ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div
            className="h-full w-full origin-left rounded-full bg-[var(--primary)]"
            style={{
              transform: isHoldingClock ? 'scaleX(1)' : 'scaleX(0)',
              transition: isHoldingClock
                ? `transform ${LONG_PRESS_DURATION_MS}ms linear`
                : 'transform 120ms ease-out',
            }}
          />
        </div>

        <p className="mt-3 text-lg sm:text-2xl font-medium tracking-wide text-white/80">
          {dateStr}
        </p>

        {nextEnabledAlarm && alarmDisplay && (
          <div className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-white/70 tabular-nums">
            <AlarmClock className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
            <span>
              Next alarm {alarmDisplay.main}
              {alarmDisplay.period ? ` ${alarmDisplay.period}` : ''} ·{' '}
              {nextEnabledAlarm.label || 'Alarm'}
            </span>
          </div>
        )}

        <p
          className={`mt-4 text-xs font-medium tracking-wide text-white/45 transition-opacity duration-500 ${
            isHoldingClock
              ? 'opacity-100 text-[var(--primary)]'
              : controlsVisible
              ? 'opacity-100'
              : 'opacity-0'
          }`}
        >
          {isHoldingClock
            ? 'Keep holding for Quick Alarm…'
            : 'Hold clock to set a morning alarm'}
        </p>
      </div>

      {/* Confirmation Banner after Setting Quick Alarm */}
      <AnimatePresence>
        {confirmationText && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
            role="status"
            aria-live="polite"
            className="fixed bottom-7 left-1/2 -translate-x-1/2 z-[55] flex items-center gap-2.5 rounded-2xl border border-white/15 bg-[#121622]/95 px-4 py-3 text-sm font-semibold text-white shadow-2xl backdrop-blur-md whitespace-nowrap"
          >
            <Check className="h-4 w-4 text-[var(--success)] shrink-0" aria-hidden="true" />
            <span>{confirmationText}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick One-Time Morning Alarm Sheet (Full-Screen Overlay) */}
      <AnimatePresence>
        {quickAlarmOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
            onClick={() => {
              setQuickAlarmOpen(false);
              playSoftTap();
            }}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleConfirmQuickAlarm}
              role="dialog"
              aria-modal="true"
              aria-labelledby="quick-alarm-title"
              className="w-full max-w-md rounded-3xl border border-white/15 bg-[#0e121c] p-6 text-[#eef0f8] shadow-2xl"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 id="quick-alarm-title" className="text-lg font-bold text-white">
                    Quick Morning Alarm
                  </h2>
                  <p className="mt-1 text-xs text-white/60">
                    One-time alarm · Stays in bedside mode
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setQuickAlarmOpen(false);
                    playSoftTap();
                  }}
                  aria-label="Close quick alarm"
                  className="min-h-[44px] min-w-[44px] -mt-1 -mr-1 inline-flex items-center justify-center rounded-full text-white/65 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Interactive Time Adjuster */}
              <div className="mt-6 flex items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-4">
                {/* Hour Column */}
                <div className="flex flex-col items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      triggerInkRipple(e, 'surface');
                      stepQuickHour(1);
                    }}
                    aria-label="Increase hour"
                    className="relative overflow-hidden min-h-[44px] min-w-[52px] inline-flex items-center justify-center rounded-xl text-white/75 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                  >
                    <ChevronUp className="h-5 w-5" />
                  </button>
                  <span className="font-mono-tabular text-4xl sm:text-5xl font-bold tracking-tight text-white">
                    {quickDisplay.main.split(':')[0]}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      triggerInkRipple(e, 'surface');
                      stepQuickHour(-1);
                    }}
                    aria-label="Decrease hour"
                    className="relative overflow-hidden min-h-[44px] min-w-[52px] inline-flex items-center justify-center rounded-xl text-white/75 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                  >
                    <ChevronDown className="h-5 w-5" />
                  </button>
                </div>

                <span className="font-mono-tabular text-4xl sm:text-5xl font-bold text-white/45 pb-1">
                  :
                </span>

                {/* Minute Column */}
                <div className="flex flex-col items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      triggerInkRipple(e, 'surface');
                      stepQuickMinute(1);
                    }}
                    aria-label="Increase minute"
                    className="relative overflow-hidden min-h-[44px] min-w-[52px] inline-flex items-center justify-center rounded-xl text-white/75 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                  >
                    <ChevronUp className="h-5 w-5" />
                  </button>
                  <span className="font-mono-tabular text-4xl sm:text-5xl font-bold tracking-tight text-white">
                    {quickDisplay.main.split(':')[1]}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      triggerInkRipple(e, 'surface');
                      stepQuickMinute(-1);
                    }}
                    aria-label="Decrease minute"
                    className="relative overflow-hidden min-h-[44px] min-w-[52px] inline-flex items-center justify-center rounded-xl text-white/75 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                  >
                    <ChevronDown className="h-5 w-5" />
                  </button>
                </div>

                {/* AM / PM Toggle when 12-hour format */}
                {!use24Hour && (
                  <button
                    type="button"
                    onClick={(e) => {
                      triggerInkRipple(e, 'surface');
                      handleToggleQuickPeriod();
                    }}
                    aria-label="Toggle AM or PM"
                    className="relative overflow-hidden ml-2 min-h-[48px] min-w-[56px] rounded-xl border border-white/15 bg-white/10 px-3 text-base font-bold text-[var(--primary)] hover:bg-white/15 transition-colors cursor-pointer"
                  >
                    {quickDisplay.period}
                  </button>
                )}
              </div>

              <p className="mt-3 text-center text-xs font-medium text-white/60 tabular-nums">
                Rings in {quickTimeMeta.countdown} · {quickTimeMeta.dayContext}
              </p>

              {/* Morning Quick-Pick Presets */}
              <div className="mt-5">
                <span className="block text-xs font-medium text-white/60 mb-2">
                  Morning quick picks
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {MORNING_PRESETS_24H.map((preset) => {
                    const active = quickTime24 === preset;
                    const formatted = formatAlarmDisplayTime(preset, use24Hour);
                    return (
                      <button
                        key={preset}
                        type="button"
                        aria-pressed={active}
                        onClick={(e) => {
                          triggerInkRipple(e, 'surface');
                          playSoftTap();
                          setQuickTime24(preset);
                        }}
                        className={`relative overflow-hidden min-h-[44px] rounded-xl border px-2 text-xs font-bold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                            : 'border-white/10 bg-white/[0.04] text-white/80 hover:bg-white/10'
                        }`}
                      >
                        {formatted.main}
                        {formatted.period ? ` ${formatted.period}` : ''}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Label */}
              <div className="mt-4">
                <label
                  htmlFor="quick-alarm-label"
                  className="block text-xs font-medium text-white/60 mb-1.5"
                >
                  Label
                </label>
                <input
                  id="quick-alarm-label"
                  type="text"
                  maxLength={32}
                  value={quickLabel}
                  onChange={(e) => setQuickLabel(e.target.value)}
                  placeholder="Morning Alarm"
                  className="w-full min-h-[44px] rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--primary)]"
                />
              </div>

              {/* Actions */}
              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setQuickAlarmOpen(false);
                    playSoftTap();
                  }}
                  className="min-h-[44px] rounded-xl px-4 text-sm font-semibold text-white/70 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  onClick={(e) => triggerInkRipple(e, 'primary')}
                  className="relative overflow-hidden min-h-[48px] rounded-xl bg-[var(--primary)] px-5 inline-flex items-center gap-2 text-sm font-bold text-[var(--on-primary)] hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap"
                >
                  <AlarmClock className="h-4 w-4" aria-hidden="true" />
                  <span>Set Alarm</span>
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
