'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Circle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getLanguageMeta } from '@/i18n/config';
import { getLocalDateKey } from '@/lib/storage';
import { parseExpiryDate } from '@/services/expiry';
import type {
  AppTab,
  SavedMedicine,
  ScheduleSlot,
  SupportedLanguage,
} from '@/types/medicine';
import AnimatedPageIllustration from './AnimatedPageIllustration';
import AppFooter from './AppFooter';
import { CalendarIllustration } from './EmptyIllustrations';
import SafetyNotice from './SafetyNotice';
import { CaregiverHelping } from './visuals/PeopleIllustrations';
import DayArc from './visuals/DayArc';
import TimeOfDayScene from './visuals/TimeOfDayScene';

interface ScheduleViewProps {
  language: SupportedLanguage;
  isRtl: boolean;
  savedMedicines: SavedMedicine[];
  onToggleTaken: (savedId: string, dateKey: string, slot: ScheduleSlot) => void;
  onNavigateTab: (tab: AppTab) => void;
}

const SLOTS_CONFIG: readonly {
  slot: ScheduleSlot;
  titleKey: string;
}[] = [
  { slot: 'morning', titleKey: 'schedule.morning' },
  { slot: 'afternoon', titleKey: 'schedule.afternoon' },
  { slot: 'night', titleKey: 'schedule.night' },
];

export default function ScheduleView({
  language,
  isRtl,
  savedMedicines,
  onToggleTaken,
  onNavigateTab,
}: ScheduleViewProps) {
  const { t } = useTranslation();
  const DirArrow = isRtl ? ArrowLeft : ArrowRight;

  const [todayKey, setTodayKey] = useState<string>(() => getLocalDateKey());
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    const interval = window.setInterval(() => {
      const nextKey = getLocalDateKey();
      setTodayKey((prev) => (prev === nextKey ? prev : nextKey));
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const formattedToday = useMemo(() => {
    const meta = getLanguageMeta(language);
    try {
      return new Intl.DateTimeFormat(meta.speechLocale, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(new Date(`${todayKey}T12:00:00`));
    } catch {
      return todayKey;
    }
  }, [language, todayKey]);

  const expiryAlerts = useMemo(() => {
    const expired: { item: SavedMedicine; iso: string | null }[] = [];
    const expiringSoon: { item: SavedMedicine; iso: string | null }[] = [];

    for (const item of savedMedicines) {
      const parsed = parseExpiryDate(item.expiryRaw ?? item.expiryISO);
      if (parsed.status === 'expired') {
        expired.push({ item, iso: parsed.iso });
      } else if (parsed.status === 'expiring-soon') {
        expiringSoon.push({ item, iso: parsed.iso });
      }
    }
    return { expired, expiringSoon };
  }, [savedMedicines]);

  const scheduledCount = useMemo(
    () => savedMedicines.filter((item) => item.slots.length > 0).length,
    [savedMedicines]
  );

  function handleToggle(
    item: SavedMedicine,
    slot: ScheduleSlot,
    currentlyTaken: boolean
  ) {
    if (!currentlyTaken && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(10);
      } catch {
        // Ignore vibrate failures on unsupported devices.
      }
    }
    onToggleTaken(item.savedId, todayKey, slot);
    const slotLabel = t(`schedule.${slot}`);
    setAnnouncement(
      currentlyTaken
        ? t('schedule.untakenAnnouncement', { name: item.inn, slot: slotLabel })
        : t('schedule.takenAnnouncement', { name: item.inn, slot: slotLabel })
    );
  }

  return (
    <div className="clinic-container pt-8 md:pt-12 pb-6">
      <header className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="min-w-0 max-w-2xl">
          <p className="clinic-label text-[var(--primary)] mb-2">
            {t('schedule.label')}
          </p>
          <h1 className="clinic-h1-inner mb-3 break-words">
            {t('schedule.headline')}
          </h1>
          <p className="clinic-muted">
            <span>{t('schedule.todayLabel')}: </span>
            <span className="font-semibold text-[var(--ink)]">
              {formattedToday}
            </span>
          </p>
        </div>
        <AnimatedPageIllustration
          variant="schedule"
          size="banner"
          className="mx-auto md:mx-0"
        />
      </header>

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      {/* Top expiry warning banners across all saved medicines */}
      {(expiryAlerts.expired.length > 0 ||
        expiryAlerts.expiringSoon.length > 0) && (
        <div className="mb-8 space-y-4 max-w-3xl">
          {expiryAlerts.expired.length > 0 && (
            <SafetyNotice
              variant="danger"
              title={t('schedule.expiredBannerTitle')}
              role="alert"
            >
              <ul className="space-y-1.5">
                {expiryAlerts.expired.map(({ item, iso }) => (
                  <li key={`exp-${item.savedId}`}>
                    <strong className="font-bold">{item.inn}</strong>
                    {item.strength ? ` (${item.strength})` : ''} —{' '}
                    <span className="clinic-mono">
                      {item.expiryRaw ?? iso}
                      {item.expiryRaw && iso ? ` (${iso})` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </SafetyNotice>
          )}

          {expiryAlerts.expiringSoon.length > 0 && (
            <SafetyNotice
              variant="caution"
              title={t('schedule.expiringSoonBannerTitle')}
              role="status"
            >
              <ul className="space-y-1.5">
                {expiryAlerts.expiringSoon.map(({ item, iso }) => (
                  <li key={`soon-${item.savedId}`}>
                    <strong className="font-bold">{item.inn}</strong>
                    {item.strength ? ` (${item.strength})` : ''} —{' '}
                    <span className="clinic-mono">
                      {item.expiryRaw ?? iso}
                      {item.expiryRaw && iso ? ` (${iso})` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </SafetyNotice>
          )}
        </div>
      )}

      {scheduledCount === 0 ? (
        <section className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--r-outer)] p-6 sm:p-8 max-w-3xl">
          <div className="flex flex-wrap items-center gap-6 mb-5">
            <CalendarIllustration />
            <CaregiverHelping className="hidden sm:block w-[200px]" />
          </div>
          <p className="clinic-body mb-6 max-w-xl">{t('schedule.emptyState')}</p>
          <button
            type="button"
            onClick={() => onNavigateTab('scan')}
            className="btn-primary"
          >
            <span>{t('schedule.emptyAction')}</span>
            <DirArrow className="w-5 h-5 shrink-0" aria-hidden="true" />
          </button>
        </section>
      ) : (
        <div className="space-y-6">
          <DayArc
            slotStats={{
              morning: {
                total: savedMedicines.filter((m) => m.slots.includes('morning'))
                  .length,
                done: savedMedicines.filter(
                  (m) =>
                    m.slots.includes('morning') &&
                    (m.takenDates[todayKey] ?? []).includes('morning')
                ).length,
              },
              afternoon: {
                total: savedMedicines.filter((m) =>
                  m.slots.includes('afternoon')
                ).length,
                done: savedMedicines.filter(
                  (m) =>
                    m.slots.includes('afternoon') &&
                    (m.takenDates[todayKey] ?? []).includes('afternoon')
                ).length,
              },
              night: {
                total: savedMedicines.filter((m) => m.slots.includes('night'))
                  .length,
                done: savedMedicines.filter(
                  (m) =>
                    m.slots.includes('night') &&
                    (m.takenDates[todayKey] ?? []).includes('night')
                ).length,
              },
            }}
          />
          {SLOTS_CONFIG.map(({ slot, titleKey }) => {
            const slotTitle = t(titleKey);
            const items = savedMedicines.filter((m) => m.slots.includes(slot));

            return (
              <section
                key={slot}
                aria-labelledby={`schedule-slot-${slot}`}
                className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--r-outer)] p-5 sm:p-6"
              >
                <div className="flex items-center gap-4 mb-5">
                  <TimeOfDayScene slot={slot} />
                  <h2 id={`schedule-slot-${slot}`} className="clinic-h2">
                    {slotTitle}
                  </h2>
                </div>

                {items.length === 0 ? (
                  <p className="clinic-muted">{t('schedule.noMedicinesInSlot')}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="clinic-table">
                      <caption className="sr-only">
                        {t('schedule.tableCaption', { slot: slotTitle })}
                      </caption>
                      <thead>
                        <tr>
                          <th scope="col" className="clinic-label">
                            {t('schedule.colMedicine')}
                          </th>
                          <th scope="col" className="clinic-label">
                            {t('schedule.colStrength')}
                          </th>
                          <th scope="col" className="clinic-label">
                            {t('schedule.colStatus')}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item) => {
                          const takenSlotsToday = item.takenDates[todayKey] ?? [];
                          const isTaken = takenSlotsToday.includes(slot);

                          return (
                            <tr key={`${slot}-${item.savedId}`}>
                              <td>
                                <div className="font-semibold text-[var(--ink)] break-words">
                                  {item.inn}
                                </div>
                                {item.brandLabel && (
                                  <div className="text-[0.9rem] text-[var(--muted)] break-words">
                                    {item.brandLabel}
                                  </div>
                                )}
                              </td>
                              <td className="clinic-mono text-[0.95rem] whitespace-nowrap">
                                {item.strength ?? t('medicines.noStrength')}
                              </td>
                              <td>
                                <button
                                  type="button"
                                  aria-pressed={isTaken}
                                  onClick={() =>
                                    handleToggle(item, slot, isTaken)
                                  }
                                  className={`min-h-[48px] px-4 py-2 rounded-[var(--r-control)] inline-flex items-center gap-2 font-semibold cursor-pointer transition-colors ${
                                    isTaken
                                      ? 'clinic-safe clinic-check-done'
                                      : 'border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-tint)]'
                                  }`}
                                >
                                  {isTaken ? (
                                    <>
                                      <Check
                                        className="w-5 h-5 shrink-0"
                                        aria-hidden="true"
                                      />
                                      <span>{t('schedule.taken')}</span>
                                    </>
                                  ) : (
                                    <>
                                      <Circle
                                        className="w-5 h-5 shrink-0 text-[var(--muted)]"
                                        aria-hidden="true"
                                      />
                                      <span>{t('schedule.markTaken')}</span>
                                    </>
                                  )}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <AppFooter isRtl={isRtl} onNavigateTab={onNavigateTab} />
    </div>
  );
}
