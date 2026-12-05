import { useEffect, useRef, useState } from 'react';
import { Lightbulb } from 'lucide-react';

interface DigitalLcdClockProps {
  hoursDisplay: string; // 2 chars e.g. "07"
  minutesDisplay: string; // 2 chars e.g. "42"
  secondsDisplay: string; // 2 chars e.g. "09"
  period: string; // "AM" | "PM"
  use24Hour: boolean;
  showSeconds: boolean;
  date: Date;
  hasActiveAlarm: boolean;
}

// 7-segment bitmask: [a, b, c, d, e, f, g]
const SEGMENT_MAP: Record<string, boolean[]> = {
  '0': [true, true, true, true, true, true, false],
  '1': [false, true, true, false, false, false, false],
  '2': [true, true, false, true, true, false, true],
  '3': [true, true, true, true, false, false, true],
  '4': [false, true, true, false, false, true, true],
  '5': [true, false, true, true, false, true, true],
  '6': [true, false, true, true, true, true, true],
  '7': [true, true, true, false, false, false, false],
  '8': [true, true, true, true, true, true, true],
  '9': [true, true, true, true, false, true, true],
  ' ': [false, false, false, false, false, false, false],
};

function randomTwoDigits(): string {
  const a = Math.floor(Math.random() * 10);
  const b = Math.floor(Math.random() * 10);
  return `${a}${b}`;
}

function SevenSegmentDigit({
  digit,
  sizeClass = 'w-8 h-14 sm:w-11 sm:h-20',
}: {
  digit: string;
  sizeClass?: string;
}) {
  const active = SEGMENT_MAP[digit] ?? SEGMENT_MAP[' '];

  const segClass = (on: boolean) =>
    on ? 'fill-[#121914] opacity-95' : 'fill-[#121914] opacity-[0.075]';

  return (
    <svg viewBox="0 0 36 62" className={`${sizeClass} shrink-0`} aria-hidden="true">
      <polygon points="6,2 30,2 26,7 10,7" className={segClass(active[0])} />
      <polygon points="31,3 34,7 32,28 28,25 27,8" className={segClass(active[1])} />
      <polygon points="32,33 34,54 30,59 26,53 27,36" className={segClass(active[2])} />
      <polygon points="10,55 26,55 29,60 5,60" className={segClass(active[3])} />
      <polygon points="4,33 9,36 8,53 4,58 2,54" className={segClass(active[4])} />
      <polygon points="5,3 10,8 9,25 4,28 2,7" className={segClass(active[5])} />
      <polygon points="6,30 10,27 26,27 30,30 26,34 10,34" className={segClass(active[6])} />
    </svg>
  );
}

export function DigitalLcdClock({
  hoursDisplay,
  minutesDisplay,
  secondsDisplay,
  period,
  use24Hour,
  showSeconds,
  date,
  hasActiveAlarm,
}: DigitalLcdClockProps) {
  const [backlightOn, setBacklightOn] = useState<boolean>(false);
  const timerRef = useRef<number | null>(null);

  // Random digit scramble on mount before settling on actual time
  const [introElapsed, setIntroElapsed] = useState<number>(0);
  const [randDigits, setRandDigits] = useState<{ h: string; m: string; s: string }>(() => ({
    h: randomTwoDigits(),
    m: randomTwoDigits(),
    s: randomTwoDigits(),
  }));
  const [isScrambling, setIsScrambling] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (!isScrambling) return;
    const start = Date.now();
    const id = window.setInterval(() => {
      const elapsed = Date.now() - start;
      setIntroElapsed(elapsed);
      setRandDigits({
        h: randomTwoDigits(),
        m: randomTwoDigits(),
        s: randomTwoDigits(),
      });
      if (elapsed >= 950) {
        window.clearInterval(id);
        setIsScrambling(false);
      }
    }, 55);

    return () => window.clearInterval(id);
  }, [isScrambling]);

  const shownHours = isScrambling && introElapsed < 540 ? randDigits.h : hoursDisplay;
  const shownMinutes = isScrambling && introElapsed < 740 ? randDigits.m : minutesDisplay;
  const shownSeconds = isScrambling && introElapsed < 940 ? randDigits.s : secondsDisplay;

  const triggerBacklight = () => {
    setBacklightOn(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setBacklightOn(false);
    }, 2600);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const dayAbbr = date
    .toLocaleDateString('en-US', { weekday: 'short' })
    .slice(0, 2)
    .toUpperCase();
  const dayNum = String(date.getDate()).padStart(2, '0');

  return (
    <div
      className="w-full max-w-[440px] mx-auto select-none"
      role="img"
      aria-label={`Digital LCD clock showing ${hoursDisplay}:${minutesDisplay}${showSeconds ? `:${secondsDisplay}` : ''} ${use24Hour ? '24-hour' : period}`}
    >
      {/* Octagonal Resin Watch Case */}
      <div
        className="relative rounded-[26px] p-4 sm:p-5 border border-white/10 shadow-[0_20px_44px_rgba(0,0,0,0.48)]"
        style={{
          background: 'linear-gradient(155deg, #252830 0%, #15171c 100%)',
        }}
      >
        {/* Top Watch Printing */}
        <div className="flex items-center justify-between px-2 pb-2.5 text-[10px] font-extrabold tracking-[0.18em] text-[#b4bac6]">
          <span>CHRONOS</span>
        </div>

        {/* Inner Metallic Bezel Frame */}
        <div className="rounded-[16px] border-2 border-[#393f4b] bg-[#101216] p-2">
          {/* LCD Screen */}
          <div
            className="relative overflow-hidden rounded-[10px] px-3.5 py-3 sm:px-5 sm:py-4 transition-all duration-300 shadow-[inset_0_3px_10px_rgba(0,0,0,0.32)]"
            style={{
              background: backlightOn
                ? 'linear-gradient(145deg, #5eead4 0%, #34d399 60%, #2dd4bf 100%)'
                : 'linear-gradient(155deg, #b3c2a3 0%, #9cae8b 55%, #8ea07d 100%)',
              boxShadow: backlightOn
                ? 'inset 0 2px 12px rgba(0,0,0,0.22), 0 0 28px rgba(94, 234, 212, 0.45)'
                : 'inset 0 3px 10px rgba(0,0,0,0.32)',
            }}
          >
            {/* Top LCD Status Bar */}
            <div className="flex items-center justify-between text-[#121914] font-mono-tabular mb-2.5">
              <div className="flex items-center gap-2 text-[10px] font-black tracking-wider">
                <span className={hasActiveAlarm ? 'opacity-95' : 'opacity-15'}>ALM</span>
                <span className={use24Hour ? 'opacity-95' : 'opacity-15'}>24H</span>
                {!use24Hour && (
                  <span className="opacity-95">{period}</span>
                )}
              </div>

              <div className="flex items-center gap-2 text-sm sm:text-base font-black tracking-widest">
                <span>{dayAbbr}</span>
                <span>{dayNum}</span>
              </div>
            </div>

            {/* 7-Segment Main Digits */}
            <div className="flex items-end justify-center gap-1 sm:gap-1.5 py-1">
              <SevenSegmentDigit digit={shownHours[0]} />
              <SevenSegmentDigit digit={shownHours[1]} />

              {/* Colon */}
              <div className="flex flex-col justify-center gap-2.5 px-0.5 pb-3 sm:pb-4" aria-hidden="true">
                <span className="h-2 w-2 rounded-[1px] bg-[#121914] opacity-90" />
                <span className="h-2 w-2 rounded-[1px] bg-[#121914] opacity-90" />
              </div>

              <SevenSegmentDigit digit={shownMinutes[0]} />
              <SevenSegmentDigit digit={shownMinutes[1]} />

              {showSeconds && (
                <div className="ml-1.5 flex items-center gap-0.5 pb-0.5">
                  <SevenSegmentDigit
                    digit={shownSeconds[0]}
                    sizeClass="w-5 h-9 sm:w-6 sm:h-11"
                  />
                  <SevenSegmentDigit
                    digit={shownSeconds[1]}
                    sizeClass="w-5 h-9 sm:w-6 sm:h-11"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Watch Controls */}
        <div className="mt-3 flex items-center justify-between gap-2 px-1">
          <button
            type="button"
            onClick={triggerBacklight}
            className="min-h-[38px] rounded-full border border-white/15 bg-white/5 px-3 inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#d4d8e3] hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Lightbulb className="h-3.5 w-3.5 text-[#5eead4]" />
            <span>LIGHT</span>
          </button>

          <span className="text-[10px] font-bold tracking-[0.16em] text-[#e06d53]">
            WATER RESIST
          </span>
        </div>
      </div>
    </div>
  );
}
