import { FormEvent, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlarmClock, BellRing, Plus, Trash2, Volume2 } from 'lucide-react';
import { AlarmItem } from '../types/clock';
import { triggerInkRipple } from '../utils/ripple';

interface AlarmsViewProps {
  alarms: AlarmItem[];
  use24Hour: boolean;
  onAddAlarm: (alarm: Omit<AlarmItem, 'id'>) => void;
  onToggleAlarm: (id: string) => void;
  onToggleRepeatDay: (id: string, day: number) => void;
  onCancelSnooze: (id: string) => void;
  onDeleteAlarm: (id: string) => void;
}

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_FULL_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function formatAlarmDisplayTime(time24: string, use24Hour: boolean): { main: string; period: string | null } {
  const [hStr, mStr] = time24.split(':');
  const h24 = parseInt(hStr || '0', 10);
  const m = parseInt(mStr || '0', 10);
  const pad = (n: number) => String(n).padStart(2, '0');
  if (use24Hour) {
    return { main: `${pad(h24)}:${pad(m)}`, period: null };
  }
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return { main: `${pad(h12)}:${pad(m)}`, period };
}

function describeRepeatDays(days: number[]): string {
  if (days.length === 0) return 'One-time alarm';
  if (days.length === 7) return 'Every day';
  const sorted = [...days].sort((a, b) => a - b);
  if (sorted.join(',') === '1,2,3,4,5') return 'Weekdays';
  if (sorted.join(',') === '0,6') return 'Weekends';
  return sorted.map((d) => DAY_FULL_NAMES[d].slice(0, 3)).join(', ');
}

export function AlarmsView({
  alarms,
  use24Hour,
  onAddAlarm,
  onToggleAlarm,
  onToggleRepeatDay,
  onCancelSnooze,
  onDeleteAlarm,
}: AlarmsViewProps) {
  const [newTime, setNewTime] = useState<string>('07:30');
  const [newLabel, setNewLabel] = useState<string>('');
  const [newRepeatDays, setNewRepeatDays] = useState<number[]>([1, 2, 3, 4, 5]);

  const toggleNewDay = (day: number) => {
    setNewRepeatDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newTime) return;
    onAddAlarm({
      time: newTime,
      label: newLabel.trim() || 'Alarm',
      repeatDays: newRepeatDays,
      enabled: true,
      snoozedUntil: null,
    });
    setNewLabel('');
  };

  const sortedAlarms = useMemo(
    () => [...alarms].sort((a, b) => a.time.localeCompare(b.time)),
    [alarms]
  );

  return (
    <div className="space-y-6">
      {/* Create Alarm Card */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 26 }}
        className="rounded-[26px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/85 p-5 sm:p-7 space-y-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlarmClock className="h-4 w-4 text-[var(--primary)]" />
            <h2 className="text-base font-bold text-[var(--text)]">New Alarm</h2>
          </div>
          <span className="text-xs font-medium text-[var(--text-muted)]">
            {describeRepeatDays(newRepeatDays)}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-[170px_1fr_auto] gap-3 items-end">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="alarm-time" className="text-xs font-semibold text-[var(--text-muted)]">
                Time
              </label>
              <input
                id="alarm-time"
                type="time"
                required
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="min-h-[48px] rounded-[14px] border border-[var(--outline)] bg-[var(--surface-2)] px-3.5 text-base font-bold tabular-nums text-[var(--text)]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="alarm-label" className="text-xs font-semibold text-[var(--text-muted)]">
                Label
              </label>
              <input
                id="alarm-label"
                type="text"
                maxLength={40}
                placeholder="e.g. Morning Standup"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                className="min-h-[48px] rounded-[14px] border border-[var(--outline)] bg-[var(--surface-2)] px-3.5 text-sm font-semibold text-[var(--text)]"
              />
            </div>

            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.95 }}
              type="submit"
              onClick={(e) => triggerInkRipple(e, 'primary')}
              className="relative overflow-hidden min-h-[48px] rounded-full bg-[var(--primary)] px-6 inline-flex items-center justify-center gap-2 text-sm font-bold text-[var(--on-primary)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Alarm</span>
            </motion.button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Repeat days for new alarm">
              {DAY_LABELS.map((letter, dayIdx) => {
                const selected = newRepeatDays.includes(dayIdx);
                return (
                  <button
                    key={dayIdx}
                    type="button"
                    aria-label={DAY_FULL_NAMES[dayIdx]}
                    aria-pressed={selected}
                    onClick={() => toggleNewDay(dayIdx)}
                    className={`min-h-[40px] min-w-[40px] rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                        : 'bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)] border border-[var(--outline)]/50'
                    }`}
                  >
                    {letter}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setNewRepeatDays([1, 2, 3, 4, 5])}
                className="min-h-[36px] px-2.5 rounded-full text-[var(--text-muted)] hover:text-[var(--primary)] cursor-pointer"
              >
                Weekdays
              </button>
              <button
                type="button"
                onClick={() => setNewRepeatDays([0, 1, 2, 3, 4, 5, 6])}
                className="min-h-[36px] px-2.5 rounded-full text-[var(--text-muted)] hover:text-[var(--primary)] cursor-pointer"
              >
                Every day
              </button>
              <button
                type="button"
                onClick={() => setNewRepeatDays([])}
                className="min-h-[36px] px-2.5 rounded-full text-[var(--text-muted)] hover:text-[var(--primary)] cursor-pointer"
              >
                Once
              </button>
            </div>
          </div>
        </form>
      </motion.section>

      {/* Alarms Grid */}
      {sortedAlarms.length === 0 ? (
        <div className="rounded-[24px] border border-[var(--outline)]/50 bg-[var(--surface-1)]/85 p-10 text-center text-sm text-[var(--text-muted)]">
          No alarms configured yet. Add one above to get started.
        </div>
      ) : (
        <motion.div layout className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <AnimatePresence mode="popLayout">
            {sortedAlarms.map((alarm) => {
              const formatted = formatAlarmDisplayTime(alarm.time, use24Hour);
              const isSnoozed = Boolean(alarm.snoozedUntil && alarm.snoozedUntil > Date.now());
              const snoozeTimeStr = isSnoozed && alarm.snoozedUntil
                ? new Date(alarm.snoozedUntil).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: !use24Hour,
                  })
                : null;

              return (
                <motion.article
                  key={alarm.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 8 }}
                  transition={{ type: 'spring', stiffness: 340, damping: 26 }}
                  className={`rounded-[24px] border p-5 sm:p-6 flex flex-col justify-between gap-4 transition-colors ${
                    alarm.enabled
                      ? 'border-[var(--primary)]/45 bg-[var(--surface-1)]/90'
                      : 'border-[var(--outline)]/45 bg-[var(--surface-1)]/60 opacity-80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono-tabular text-[2.2rem] font-extrabold tracking-tight leading-none text-[var(--text)]">
                          {formatted.main}
                        </span>
                        {formatted.period && (
                          <span className="text-sm font-bold text-[var(--primary)]">
                            {formatted.period}
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 text-sm font-bold text-[var(--text)] truncate">
                        {alarm.label || 'Alarm'}
                      </div>

                      <div className="mt-0.5 text-xs text-[var(--text-muted)]">
                        {describeRepeatDays(alarm.repeatDays)}
                        {isSnoozed && snoozeTimeStr ? ` · Snoozed until ${snoozeTimeStr}` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {/* Material 3 Expressive Switch */}
                      <button
                        type="button"
                        role="switch"
                        aria-checked={alarm.enabled}
                        aria-label={`Toggle ${alarm.label || 'Alarm'} at ${alarm.time}`}
                        onClick={() => onToggleAlarm(alarm.id)}
                        className={`relative h-[32px] w-[54px] rounded-full border transition-colors cursor-pointer p-1 flex items-center ${
                          alarm.enabled
                            ? 'border-[var(--primary)] bg-[var(--primary)] justify-end'
                            : 'border-[var(--outline)] bg-[var(--surface-3)] justify-start'
                        }`}
                      >
                        <motion.span
                          layout
                          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                          className={`h-[22px] w-[22px] rounded-full ${
                            alarm.enabled ? 'bg-[var(--on-primary)]' : 'bg-[var(--text-muted)]'
                          }`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteAlarm(alarm.id)}
                        aria-label={`Delete alarm ${alarm.label || alarm.time}`}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Inline Repeat Days + Snooze Cancel */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--outline)]/35">
                    <div className="flex items-center gap-1" role="group" aria-label={`Repeat days for ${alarm.label}`}>
                      {DAY_LABELS.map((letter, dayIdx) => {
                        const active = alarm.repeatDays.includes(dayIdx);
                        return (
                          <button
                            key={dayIdx}
                            type="button"
                            aria-label={`${DAY_FULL_NAMES[dayIdx]} for ${alarm.label}`}
                            aria-pressed={active}
                            onClick={() => onToggleRepeatDay(alarm.id, dayIdx)}
                            className={`h-8 w-8 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                              active
                                ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                                : 'bg-[var(--surface-2)]/75 text-[var(--text-muted)] hover:text-[var(--text)]'
                            }`}
                          >
                            {letter}
                          </button>
                        );
                      })}
                    </div>

                    {isSnoozed && (
                      <button
                        type="button"
                        onClick={() => onCancelSnooze(alarm.id)}
                        className="min-h-[36px] rounded-full border border-[var(--outline)] px-3 text-xs font-semibold text-[var(--primary)] hover:bg-[var(--surface-2)] cursor-pointer"
                      >
                        Cancel Snooze
                      </button>
                    )}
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

interface AlarmRingingBannerProps {
  alarm: AlarmItem;
  use24Hour: boolean;
  onSnooze: () => void;
  onDismiss: () => void;
}

export function AlarmRingingBanner({
  alarm,
  use24Hour,
  onSnooze,
  onDismiss,
}: AlarmRingingBannerProps) {
  const formatted = formatAlarmDisplayTime(alarm.time, use24Hour);

  return (
    <motion.div
      initial={{ opacity: 0, y: -20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -20, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 360, damping: 26 }}
      role="alertdialog"
      aria-label="Alarm ringing"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-[70] w-[calc(100%-1.5rem)] max-w-lg rounded-[24px] border border-[var(--danger)]/55 bg-[var(--surface-1)]/95 backdrop-blur-xl p-4 sm:p-5 shadow-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <motion.div
            animate={{ rotate: [-14, 14, -14] }}
            transition={{ repeat: Infinity, duration: 0.4 }}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--danger)]/20 text-[var(--danger)]"
          >
            <BellRing className="h-5 w-5" />
          </motion.div>
          <div className="min-w-0">
            <div className="font-mono-tabular text-lg font-extrabold text-[var(--text)]">
              {formatted.main}
              {formatted.period ? ` ${formatted.period}` : ''}
            </div>
            <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5 truncate">
              <Volume2 className="h-3.5 w-3.5 shrink-0 text-[var(--primary)]" />
              <span className="truncate">{alarm.label || 'Alarm'}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              triggerInkRipple(e, 'surface');
              onSnooze();
            }}
            className="relative overflow-hidden min-h-[44px] rounded-full border border-[var(--outline)] bg-[var(--surface-2)] px-4 text-xs font-bold text-[var(--text)] hover:border-[var(--primary)] whitespace-nowrap cursor-pointer"
          >
            Snooze 5m
          </button>
          <button
            type="button"
            onClick={(e) => {
              triggerInkRipple(e, 'primary');
              onDismiss();
            }}
            className="relative overflow-hidden min-h-[44px] rounded-full bg-[var(--danger)] px-4 text-xs font-bold text-[var(--on-primary)] whitespace-nowrap cursor-pointer hover:brightness-105"
          >
            Dismiss
          </button>
        </div>
      </div>
    </motion.div>
  );
}
