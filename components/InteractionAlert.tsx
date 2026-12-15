'use client';

import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  InteractionCheckResult,
  MedicineEntry,
  SupportedLanguage,
} from '@/types/medicine';
import { InteractionsSkeleton } from './ClinicSkeleton';
import SafetyNotice from './SafetyNotice';
import InteractionPair from './visuals/InteractionPair';

interface InteractionAlertProps {
  language: SupportedLanguage;
  medicinesCatalog: MedicineEntry[];
  interactions: InteractionCheckResult[];
  isChecking: boolean;
  checkFailed: boolean;
  uniqueMedicineCount: number;
}

export default function InteractionAlert({
  language,
  medicinesCatalog,
  interactions,
  isChecking,
  checkFailed,
  uniqueMedicineCount,
}: InteractionAlertProps) {
  const { t } = useTranslation();

  const innById = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of medicinesCatalog) {
      map.set(item.id, item.inn);
    }
    return map;
  }, [medicinesCatalog]);

  if (uniqueMedicineCount < 2) {
    return null;
  }

  const redAlerts = interactions.filter((item) => item.severity === 'red');
  const yellowAlerts = interactions.filter((item) => item.severity === 'yellow');

  return (
    <section
      aria-labelledby="interaction-alerts-heading"
      className="mb-8 space-y-4"
    >
      <h2 id="interaction-alerts-heading" className="clinic-label">
        {t('interactions.heading')}
      </h2>

      {isChecking && <InteractionsSkeleton />}

      {!isChecking && checkFailed && (
        <SafetyNotice variant="caution" role="status">
          <p>{t('interactions.checkFailed')}</p>
        </SafetyNotice>
      )}

      {!isChecking && !checkFailed && redAlerts.length > 0 && (
        <div className="space-y-4">
          {redAlerts.map((rule) => {
            const nameA = innById.get(rule.a) ?? rule.a;
            const nameB = innById.get(rule.b) ?? rule.b;
            const text = rule.message[language] || rule.message.en;

            return (
              <SafetyNotice
                key={`red-${rule.a}-${rule.b}`}
                variant="danger"
                title={t('interactions.redHeading')}
                role="alert"
              >
                <InteractionPair
                  medA={nameA}
                  medB={nameB}
                  severity={rule.severity}
                />
                <p className="mb-3">{text}</p>
                <p className="pt-2 border-t border-[var(--danger-ink)]/25 text-[0.9rem] font-medium">
                  {t('interactions.notice')}
                </p>
              </SafetyNotice>
            );
          })}
        </div>
      )}

      {!isChecking && !checkFailed && yellowAlerts.length > 0 && (
        <div className="space-y-4">
          {yellowAlerts.map((rule) => {
            const nameA = innById.get(rule.a) ?? rule.a;
            const nameB = innById.get(rule.b) ?? rule.b;
            const text = rule.message[language] || rule.message.en;

            return (
              <SafetyNotice
                key={`yellow-${rule.a}-${rule.b}`}
                variant="caution"
                title={t('interactions.yellowHeading')}
                role="alert"
              >
                <InteractionPair
                  medA={nameA}
                  medB={nameB}
                  severity={rule.severity}
                />
                <p className="mb-3">{text}</p>
                <p className="pt-2 border-t border-[var(--caution-ink)]/25 text-[0.9rem] font-medium">
                  {t('interactions.notice')}
                </p>
              </SafetyNotice>
            );
          })}
        </div>
      )}

      {!isChecking &&
        !checkFailed &&
        redAlerts.length === 0 &&
        yellowAlerts.length === 0 && (
          <SafetyNotice variant="safe" compact>
            {t('interactions.noneFound')}
          </SafetyNotice>
        )}
    </section>
  );
}
