'use client';

import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import type { ScheduleSlot } from '@/types/medicine';
import TimeOfDayScene from './TimeOfDayScene';

interface DayArcProps {
  slotStats: Record<ScheduleSlot, { total: number; done: number }>;
}

function getMinuteProgress(): number {
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const start = 6 * 60;
  const end = 22 * 60;
  if (minutes <= start) return 0;
  if (minutes >= end) return 1;
  return (minutes - start) / (end - start);
}

export default function DayArc({ slotStats }: DayArcProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const [timeProgress, setTimeProgress] = useState(0.4);

  useEffect(() => {
    const syncTimer = window.setTimeout(() => {
      setTimeProgress(getMinuteProgress());
    }, 0);
    const interval = window.setInterval(() => {
      setTimeProgress(getMinuteProgress());
    }, 60_000);
    return () => {
      window.clearTimeout(syncTimer);
      window.clearInterval(interval);
    };
  }, []);

  const totalDoses =
    slotStats.morning.total + slotStats.afternoon.total + slotStats.night.total;
  const doneDoses =
    slotStats.morning.done + slotStats.afternoon.done + slotStats.night.done;
  const ratio = totalDoses > 0 ? Math.min(1, doneDoses / totalDoses) : 0;

  const arcLength = 251.3;
  const dashOffset = arcLength * (1 - ratio);

  // Semicircle center (110, 96), radius 80
  const angle = Math.PI * (1 - timeProgress);
  const markerX = 110 + 80 * Math.cos(angle);
  const markerY = 96 - 80 * Math.sin(angle);

  const slots: { id: ScheduleSlot; labelKey: string }[] = [
    { id: 'morning', labelKey: 'schedule.morning' },
    { id: 'afternoon', labelKey: 'schedule.afternoon' },
    { id: 'night', labelKey: 'schedule.night' },
  ];

  return (
    <section
      aria-label={t('visuals.dayArc.label')}
      className="mb-8 p-4 sm:p-5 rounded-[var(--r-card)] bg-[var(--surface)] border border-[var(--border)]"
    >
      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
        <svg
          viewBox="0 0 220 112"
          fill="none"
          role="img"
          aria-label={t('visuals.dayArc.progressAlt', {
            done: doneDoses,
            total: totalDoses,
          })}
          className="w-full max-w-[240px] h-[112px] shrink-0"
        >
          <path
            d="M30 96 A80 80 0 0 1 190 96"
            stroke="#CFEFEA"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d="M30 96 A80 80 0 0 1 190 96"
            stroke="#0B6E6E"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={arcLength}
            strokeDashoffset={dashOffset}
            style={{
              transition: prefersReducedMotion
                ? 'none'
                : 'stroke-dashoffset 300ms ease-in-out',
            }}
          />
          <circle
            cx={markerX}
            cy={markerY}
            r="6"
            fill="#F2B84B"
            stroke="#1F3A5F"
            strokeWidth="2"
          />
        </svg>

        <div className="flex-1 w-full grid grid-cols-3 gap-2.5">
          {slots.map(({ id, labelKey }) => {
            const stat = slotStats[id];
            const complete = stat.total > 0 && stat.done >= stat.total;
            return (
              <div
                key={id}
                className={`p-3 rounded-[var(--r-inner)] border flex flex-col items-center text-center gap-1.5 ${
                  complete
                    ? 'border-[var(--primary)] bg-[var(--safe-bg)]'
                    : 'border-[var(--border)] bg-[var(--surface-tint)]/35'
                }`}
              >
                <TimeOfDayScene slot={id} className="w-10 h-10" />
                <span className="text-[0.88rem] font-bold text-[var(--ink)]">
                  {t(labelKey)}
                </span>
                {complete ? (
                  <span className="inline-flex items-center gap-1 text-[0.78rem] font-bold text-[var(--safe-ink)]">
                    <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{t('visuals.dayArc.taken')}</span>
                  </span>
                ) : (
                  <span className="clinic-mono text-[0.78rem] text-[var(--muted)]">
                    {stat.done}/{stat.total}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
