import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { IconColorMode, TabId, UiStyle } from '../types/clock';

interface FloatingNavProps {
  activeTab: TabId;
  iconColorMode: IconColorMode;
  uiStyle: UiStyle;
  alarmsEnabledCount: number;
  alarmRinging: boolean;
  timerLiveLabel: string | null;
  timerAlarmActive: boolean;
  stopwatchLiveLabel: string | null;
  onSelectTab: (tab: TabId, viaScrub?: boolean) => void;
  onLocalTabTap?: () => void;
}

const TABS: { id: TabId; label: string; shortcut: string }[] = [
  { id: 'local', label: 'Local', shortcut: '1' },
  { id: 'alarms', label: 'Alarms', shortcut: '2' },
  { id: 'timer', label: 'Timer', shortcut: '3' },
  { id: 'stopwatch', label: 'Stopwatch', shortcut: '4' },
  { id: 'weather', label: 'Weather', shortcut: '5' },
  { id: 'more', label: 'More', shortcut: '6' },
];

function getIconStrokeColor(
  tabId: TabId,
  isActive: boolean,
  mode: IconColorMode
): string {
  if (mode === 'monochrome') {
    return isActive ? 'var(--text)' : 'var(--text-muted)';
  }
  // Google Classic
  const googleMap: Record<TabId, string> = {
    local: '#4285f4',
    alarms: '#ea4335',
    timer: '#f9ab00',
    stopwatch: '#34a853',
    weather: '#0ea5e9',
    more: '#a142f4',
  };
  return googleMap[tabId];
}

function AnimatedTabIcon({
  tabId,
  isActive,
  color,
  pressCount,
  hour24,
}: {
  tabId: TabId;
  isActive: boolean;
  color: string;
  pressCount: number;
  hour24: number;
}) {
  if (tabId === 'local') {
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className={isActive ? 'nav-icon-globe-active' : ''}
        style={{ color }}
      >
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
        <ellipse cx="12" cy="12" rx="4.2" ry="9" stroke="currentColor" strokeWidth="1.75" />
        <path d="M3.5 9.5H20.5M3.5 14.5H20.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
      </svg>
    );
  }

  if (tabId === 'alarms') {
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className={isActive ? 'nav-icon-bell-active' : ''}
        style={{ color }}
      >
        <path
          d="M6.5 10.5a5.5 5.5 0 0 1 11 0c0 4.5 1.8 6 2.5 6.8H4c.7-.8 2.5-2.3 2.5-6.8Z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <g className={isActive ? 'nav-bell-clapper-active' : ''}>
          <motion.g
            key={pressCount}
            initial={false}
            animate={
              pressCount > 0
                ? {
                    rotate: [0, -30, 28, -20, 14, -6, 0],
                    x: [0, -1.8, 1.7, -1.2, 0.8, -0.3, 0],
                  }
                : undefined
            }
            transition={{ duration: 0.65, ease: 'easeOut' }}
            style={{ transformOrigin: '12px 13px', transformBox: 'view-box' }}
          >
            <path
              d="M10 19.3a2 2 0 0 0 4 0"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
          </motion.g>
        </g>
        <path d="M12 3v1.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (tabId === 'timer') {
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        style={{ color }}
      >
        <motion.g
          key={pressCount}
          initial={false}
          animate={pressCount > 0 ? { y: [0, 2.0, -0.35, 0] } : undefined}
          transition={{ duration: 0.28, ease: [0.34, 1.56, 0.64, 1] }}
        >
          <path d="M9.5 2.7H14.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 2.7V4.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        </motion.g>
        <circle cx="12" cy="12.5" r="8" stroke="currentColor" strokeWidth="2" />
        <g className={isActive ? 'nav-icon-timer-hand-active' : ''} style={{ transformOrigin: '12px 12.5px' }}>
          <line
            x1="12"
            y1="12.5"
            x2="12"
            y2="7.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </g>
        <circle cx="12" cy="12.5" r="1.35" fill="currentColor" />
      </svg>
    );
  }

  if (tabId === 'stopwatch') {
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        style={{ color }}
      >
        <motion.g
          key={pressCount}
          initial={false}
          animate={pressCount > 0 ? { y: [0, 2.1, -0.35, 0] } : undefined}
          transition={{ duration: 0.28, ease: [0.34, 1.56, 0.64, 1] }}
        >
          <path d="M10 2.5H14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 2.5V5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        </motion.g>
        <path d="M18.2 6.8L19.6 5.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="13" r="8" stroke="currentColor" strokeWidth="2" />
        <g className={isActive ? 'nav-icon-hand-active' : ''}>
          <line
            x1="12"
            y1="13"
            x2="15.8"
            y2="9.2"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </g>
        <circle cx="12" cy="13" r="1.35" fill="currentColor" />
      </svg>
    );
  }

  if (tabId === 'weather') {
    const isNight = hour24 >= 19 || hour24 < 5;
    const isMorning = hour24 >= 5 && hour24 < 12;

    if (isNight) {
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          style={{ color }}
        >
          <motion.g
            key={pressCount}
            initial={false}
            animate={pressCount > 0 ? { rotate: [0, -14, 10, 0], scale: [1, 1.12, 1] } : undefined}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            style={{ transformOrigin: '12px 12px' }}
          >
            <path
              d="M14.5 3.8A8.4 8.4 0 1 0 20.2 17a7.1 7.1 0 0 1-5.7-13.2Z"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinejoin="round"
              fill="currentColor"
              fillOpacity="0.16"
            />
            <circle cx="9.2" cy="10.2" r="0.9" fill="currentColor" opacity="0.65" />
            <circle cx="10.6" cy="14.8" r="1.1" fill="currentColor" opacity="0.6" />
          </motion.g>
        </svg>
      );
    }

    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        style={{ color }}
      >
        <motion.g
          key={pressCount}
          initial={false}
          animate={pressCount > 0 ? { scale: [1, 1.18, 0.95, 1] } : undefined}
          transition={{ duration: 0.36, ease: 'easeOut' }}
          style={{ transformOrigin: '9.5px 9.5px' }}
        >
          <g className={isMorning ? 'nav-weather-sun-spin' : isActive ? 'nav-icon-weather-rays-active' : ''}>
            <circle cx="9.5" cy="9.5" r="3.4" stroke="currentColor" strokeWidth="1.9" />
            <path
              d="M9.5 3.3v1.3M9.5 14.4v1.1M3.3 9.5h1.3M14.4 9.5h1.1M5.1 5.1l1 1M13 13l.7.7M13.9 5.1l-1 1M5.1 13.9l1-1"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </g>
        </motion.g>
        <path
          d="M8.5 19.5h8.2a3.3 3.3 0 0 0 .3-6.58 4.6 4.6 0 0 0-8.82-1.1A3.1 3.1 0 0 0 8.5 19.5Z"
          fill="var(--surface-1)"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // More (3 animated dots)
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ color }}>
      <circle
        cx="6"
        cy="12"
        r="2"
        fill="currentColor"
        className={isActive ? 'nav-dot-1' : ''}
      />
      <circle
        cx="12"
        cy="12"
        r="2"
        fill="currentColor"
        className={isActive ? 'nav-dot-2' : ''}
      />
      <circle
        cx="18"
        cy="12"
        r="2"
        fill="currentColor"
        className={isActive ? 'nav-dot-3' : ''}
      />
    </svg>
  );
}

export function FloatingNav({
  activeTab,
  iconColorMode,
  uiStyle,
  alarmsEnabledCount,
  alarmRinging,
  timerLiveLabel,
  timerAlarmActive,
  stopwatchLiveLabel,
  onSelectTab,
  onLocalTabTap,
}: FloatingNavProps) {
  const isLiquidGlass = uiStyle === 'liquid-glass';
  const isNeumorphic = uiStyle === 'neumorphic';
  const isKineticHorizon = uiStyle === 'kinetic-horizon';
  const navRef = useRef<HTMLElement | null>(null);
  const scrubbingRef = useRef<boolean>(false);
  const lastScrubTabRef = useRef<TabId>(activeTab);
  const [isScrubbing, setIsScrubbing] = useState<boolean>(false);
  const [currentHour, setCurrentHour] = useState<number>(() => new Date().getHours());
  const [pressCounts, setPressCounts] = useState<Record<TabId, number>>({
    local: 0,
    alarms: 0,
    timer: 0,
    stopwatch: 0,
    weather: 0,
    more: 0,
  });

  useEffect(() => {
    const id = window.setInterval(() => setCurrentHour(new Date().getHours()), 60000);
    return () => window.clearInterval(id);
  }, []);

  const bumpPress = (tabId: TabId) => {
    setPressCounts((prev) => ({ ...prev, [tabId]: prev[tabId] + 1 }));
  };

  const resolveTabFromClientX = (clientX: number): TabId => {
    const el = navRef.current;
    if (!el) return activeTab;
    const rect = el.getBoundingClientRect();
    const ratio = (clientX - rect.left) / Math.max(1, rect.width);
    const clampedIndex = Math.max(0, Math.min(TABS.length - 1, Math.floor(ratio * TABS.length)));
    return TABS[clampedIndex].id;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    scrubbingRef.current = true;
    setIsScrubbing(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    const targetTab = resolveTabFromClientX(e.clientX);
    lastScrubTabRef.current = targetTab;
    bumpPress(targetTab);
    if (targetTab === 'local') {
      onLocalTabTap?.();
    }
    if (targetTab !== activeTab) {
      onSelectTab(targetTab, true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!scrubbingRef.current) return;
    const targetTab = resolveTabFromClientX(e.clientX);
    if (targetTab !== lastScrubTabRef.current) {
      lastScrubTabRef.current = targetTab;
      bumpPress(targetTab);
      onSelectTab(targetTab, true);
    }
  };

  const endScrub = (e: React.PointerEvent<HTMLElement>) => {
    if (!scrubbingRef.current) return;
    scrubbingRef.current = false;
    setIsScrubbing(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <div className="pointer-events-none fixed bottom-4 sm:bottom-5 inset-x-0 z-50 flex justify-center px-2.5 sm:px-3">
      <nav
        ref={navRef}
        role="tablist"
        aria-label="Primary navigation"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endScrub}
        onPointerCancel={endScrub}
        className={`pointer-events-auto touch-none select-none grid grid-cols-6 items-center w-full max-w-[540px] rounded-full p-1.5 transition-transform duration-150 ${
          isNeumorphic
            ? ''
            : isLiquidGlass || isKineticHorizon
              ? 'backdrop-blur-2xl'
              : 'backdrop-blur-xl'
        } ${isScrubbing ? 'scale-[1.02]' : ''}`}
        style={{
          background: 'var(--nav-glass)',
          border: '1px solid var(--nav-border)',
          boxShadow: 'var(--nav-shadow)',
          ...(isLiquidGlass
            ? {
                backdropFilter: 'blur(28px) saturate(190%)',
                WebkitBackdropFilter: 'blur(28px) saturate(190%)',
              }
            : {}),
        }}
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const iconColor = getIconStrokeColor(tab.id, isActive, iconColorMode);
          const badge =
            tab.id === 'alarms'
              ? alarmRinging
                ? 'Ring'
                : alarmsEnabledCount > 0
                  ? String(alarmsEnabledCount)
                  : null
              : tab.id === 'timer'
                ? timerLiveLabel
                : tab.id === 'stopwatch'
                  ? stopwatchLiveLabel
                  : null;

          const isAlertBadge =
            (tab.id === 'timer' && timerAlarmActive) ||
            (tab.id === 'alarms' && alarmRinging);

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={`${tab.label} (Shortcut ${tab.shortcut})`}
              onClick={(e) => {
                if (e.detail === 0) {
                  bumpPress(tab.id);
                  if (tab.id === 'local') {
                    onLocalTabTap?.();
                  }
                }
                if (e.detail === 0 || tab.id !== activeTab) {
                  onSelectTab(tab.id, false);
                }
              }}
              className={`relative min-h-[50px] rounded-full flex flex-col items-center justify-center gap-0.5 px-1 cursor-pointer transition-all duration-150 ${
                isNeumorphic ? 'active:scale-[0.93]' : ''
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="bottomFloatingPillIndicator"
                  transition={{
                    type: 'spring',
                    stiffness: isNeumorphic ? 440 : isLiquidGlass ? 380 : 460,
                    damping: isNeumorphic ? 28 : isLiquidGlass ? 26 : 32,
                  }}
                  className={`absolute inset-0 rounded-full ${
                    isNeumorphic
                      ? 'neu-socket-lens'
                      : isLiquidGlass
                        ? 'lg-droplet-lens'
                        : 'bg-[var(--primary-container)]'
                  }`}
                >
                  {isNeumorphic && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-1 left-1/2 -translate-x-1/2 h-[3px] w-4 rounded-full bg-[var(--primary)]"
                      style={{ boxShadow: '0 0 8px var(--glow)' }}
                    />
                  )}
                </motion.span>
              )}

              <span className="relative z-10 flex items-center justify-center">
                <AnimatedTabIcon
                  tabId={tab.id}
                  isActive={isActive}
                  color={iconColor}
                  pressCount={pressCounts[tab.id]}
                  hour24={currentHour}
                />
                {badge && (
                  <span
                    className={`ml-1 font-mono-tabular text-[10px] font-bold leading-none ${
                      isAlertBadge
                        ? 'text-[var(--danger)]'
                        : isActive
                          ? isNeumorphic
                            ? 'text-[var(--primary)]'
                            : 'text-[var(--on-primary-container)]'
                          : 'text-[var(--primary)]'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </span>

              <span
                className={`relative z-10 text-[10px] sm:text-[11px] font-bold tracking-tight whitespace-nowrap shrink-0 leading-none ${
                  isActive
                    ? isNeumorphic
                      ? 'text-[var(--primary)]'
                      : 'text-[var(--on-primary-container)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
