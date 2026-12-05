import { memo, useEffect, useMemo, useState } from 'react';

interface SplitFlapBoardClockProps {
  timeString: string;
  period: string;
  use24Hour: boolean;
  date: Date;
  timeZoneName: string;
  utcOffset: string;
}

const BOARD_COLS = 22;
const FLAP_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function padCenter(text: string, width: number): string {
  const clean = text.toUpperCase().slice(0, width);
  const totalPad = Math.max(0, width - clean.length);
  const left = Math.floor(totalPad / 2);
  const right = totalPad - left;
  return `${' '.repeat(left)}${clean}${' '.repeat(right)}`;
}

function padEnds(leftText: string, rightText: string, width: number): string {
  const right = rightText.toUpperCase().slice(0, width);
  const maxLeft = Math.max(0, width - right.length - 1);
  const left = leftText.toUpperCase().slice(0, maxLeft);
  const gap = Math.max(1, width - left.length - right.length);
  return `${left}${' '.repeat(gap)}${right}`.slice(0, width);
}

function randomFlapChar(): string {
  return FLAP_ALPHABET[Math.floor(Math.random() * FLAP_ALPHABET.length)];
}

const SplitFlapCell = memo(function SplitFlapCell({
  char,
  isPrimaryRow,
  animateFlip,
}: {
  char: string;
  isPrimaryRow?: boolean;
  animateFlip: boolean;
}) {
  const displayChar = char === ' ' ? '' : char;

  return (
    <div
      className="relative aspect-[3/4.3] w-full rounded-[3px] sm:rounded-[4px] overflow-hidden select-none border border-black/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
      style={{ backgroundColor: '#1f2126' }}
      aria-hidden="true"
    >
      {/* Top half plate */}
      <div
        className="absolute inset-x-0 top-0 h-1/2 border-b border-black/80"
        style={{
          background: 'linear-gradient(180deg, #272a30 0%, #1f2126 100%)',
        }}
      />
      {/* Bottom half plate */}
      <div
        className="absolute inset-x-0 bottom-0 h-1/2"
        style={{
          background: 'linear-gradient(180deg, #1b1d22 0%, #23262c 100%)',
        }}
      />

      {/* Mechanical center split hinge notches */}
      <span className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 h-[3px] w-[2px] bg-black/90 z-20" />
      <span className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 h-[3px] w-[2px] bg-black/90 z-20" />

      {/* Lightweight single-node glyph (no AnimatePresence popLayout thrashing) */}
      <span
        key={animateFlip ? char : 'scramble'}
        className={`relative z-10 flex h-full w-full items-center justify-center font-mono-tabular font-bold leading-none ${
          animateFlip ? 'animate-split-flap' : ''
        } ${
          isPrimaryRow
            ? 'text-[clamp(0.78rem,2.4vw,1.45rem)] text-[#f7f7f2]'
            : 'text-[clamp(0.6rem,1.85vw,1.08rem)] text-[#deded6]'
        }`}
      >
        {displayChar}
      </span>

      {/* Hairline center split seam over character */}
      <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1.5px] bg-[#0b0c0e]/90 z-20" />
    </div>
  );
});

export function SplitFlapBoardClock({
  timeString,
  period,
  use24Hour,
  date,
  timeZoneName,
  utcOffset,
}: SplitFlapBoardClockProps) {
  const rows = useMemo(() => {
    const weekday = date
      .toLocaleDateString('en-US', { weekday: 'short' })
      .toUpperCase();
    const dayNum = String(date.getDate()).padStart(2, '0');
    const month = date
      .toLocaleDateString('en-US', { month: 'short' })
      .toUpperCase();
    const year = date.getFullYear();

    const cityPart = (timeZoneName.split('/').pop() || 'LOCAL')
      .replace(/_/g, ' ')
      .toUpperCase();
    const gmtOffset = utcOffset.replace(/^UTC/, 'GMT');

    const row1 = padCenter('LOCAL CLOCK', BOARD_COLS);
    const timeDisplay = use24Hour ? timeString : `${timeString} ${period}`;
    const row2 = padCenter(timeDisplay, BOARD_COLS);
    const row3 = padCenter(`${weekday} ${dayNum} ${month} ${year}`, BOARD_COLS);
    const row4 = padEnds(cityPart, gmtOffset, BOARD_COLS);

    return [
      { text: row1, primary: false },
      { text: row2, primary: true },
      { text: row3, primary: false },
      { text: row4, primary: false },
    ];
  }, [date, period, timeString, timeZoneName, use24Hour, utcOffset]);

  // Random mechanical flap cascade on mount (fast, deterministic settle)
  const [scrambleFrame, setScrambleFrame] = useState<{ tick: number; elapsed: number }>(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    return { tick: 0, elapsed: reduced ? 9999 : 0 };
  });
  const [isIntroActive, setIsIntroActive] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (!isIntroActive) return;
    const startTime = Date.now();
    const timerId = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      if (elapsed >= 920) {
        window.clearInterval(timerId);
        setIsIntroActive(false);
        return;
      }
      setScrambleFrame((prev) => ({ tick: prev.tick + 1, elapsed }));
    }, 65);

    return () => window.clearInterval(timerId);
  }, [isIntroActive]);

  const renderedRows = useMemo(() => {
    if (!isIntroActive) {
      return rows.map((row) => ({
        ...row,
        cells: row.text.split('').map((ch) => ({ char: ch, settled: true })),
      }));
    }

    return rows.map((row, rIdx) => {
      const cells = row.text.split('').map((targetChar, cIdx) => {
        const settleTime =
          targetChar === ' '
            ? 200 + ((cIdx * 23 + rIdx * 17) % 6) * 45
            : 320 + rIdx * 85 + ((cIdx * 31 + rIdx * 19) % 8) * 38;
        if (scrambleFrame.elapsed < settleTime) {
          return {
            char: scrambleFrame.tick >= 0 ? randomFlapChar() : targetChar,
            settled: false,
          };
        }
        return { char: targetChar, settled: true };
      });
      return { ...row, cells };
    });
  }, [isIntroActive, rows, scrambleFrame]);

  return (
    <div
      className="w-full max-w-[680px] mx-auto rounded-[16px] p-3 sm:p-4 border border-white/10 shadow-[0_18px_40px_rgba(0,0,0,0.45)]"
      style={{
        background: 'linear-gradient(180deg, #1b1c20 0%, #121316 100%)',
      }}
      role="img"
      aria-label={`UK station split-flap departure board clock showing ${timeString}${use24Hour ? '' : ` ${period}`}`}
    >
      <div className="space-y-1.5 sm:space-y-2 rounded-[10px] bg-[#0d0e11] p-2 sm:p-2.5 border border-black/80">
        {renderedRows.map((row, rowIdx) => (
          <div
            key={rowIdx}
            className="grid gap-[2.5px] sm:gap-[4px]"
            style={{ gridTemplateColumns: `repeat(${BOARD_COLS}, minmax(0, 1fr))` }}
          >
            {row.cells.map((cell, colIdx) => (
              <SplitFlapCell
                key={`${rowIdx}-${colIdx}`}
                char={cell.char}
                isPrimaryRow={row.primary}
                animateFlip={cell.settled}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
