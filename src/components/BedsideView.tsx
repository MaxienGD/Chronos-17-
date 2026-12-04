import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { AlarmClock, Minimize2, SunDim } from 'lucide-react';
import { AlarmItem } from '../types/clock';
import { formatAlarmDisplayTime } from './AlarmsView';

interface BedsideViewProps {
  use24Hour: boolean;
  showSeconds: boolean;
  nextEnabledAlarm: AlarmItem | null;
  onExit: () => void;
}

const DIM_LEVELS: { label: string; opacity: number }[] = [
  { label: '25%', opacity: 0.25 },
  { label: '50%', opacity: 0.5 },
  { label: '80%', opacity: 0.8 },
];

export function BedsideView({
  use24Hour,
  showSeconds,
  nextEnabledAlarm,
  onExit,
}: BedsideViewProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [dimOpacity, setDimOpacity] = useState<number>(0.5);
  const [controlsVisible, setControlsVisible] = useState<boolean>(true);
  const idleTimerRef = useRef<number | null>(null);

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
          controlsVisible ? 'opacity-100' : 'opacity-20 hover:opacity-100'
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

      {/* Dimmed Always-On Nightstand Clock */}
      <div
        className="flex flex-col items-center text-center transition-opacity duration-300"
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

        <p className="mt-5 text-lg sm:text-2xl font-medium tracking-wide text-white/80">
          {dateStr}
        </p>

        {nextEnabledAlarm && alarmDisplay && (
          <div className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-white/65">
            <AlarmClock className="h-4 w-4 text-[var(--primary)]" />
            <span>
              Next alarm {alarmDisplay.main}
              {alarmDisplay.period ? ` ${alarmDisplay.period}` : ''} · {nextEnabledAlarm.label || 'Alarm'}
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
}
