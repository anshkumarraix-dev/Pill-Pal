'use client';

import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  HelpCircle,
  OctagonAlert,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { isDuplicateMedicine } from '@/lib/storage';
import type {
  AppTab,
  MedicineEntry,
  MultiScanApiResponse,
  MultiScanItemResult,
  SavedMedicine,
  ScheduleSlot,
  SupportedLanguage,
} from '@/types/medicine';
import SafetyNotice from './SafetyNotice';
import type { SaveMedicineInput } from './SaveMedicineForm';
import InteractionPair from './visuals/InteractionPair';

interface MultiScanResultViewProps {
  language: SupportedLanguage;
  isRtl: boolean;
  response: MultiScanApiResponse;
  medicinesCatalog: MedicineEntry[];
  savedMedicines: SavedMedicine[];
  storageBlocked: boolean;
  onSaveMedicine: (input: SaveMedicineInput) => void;
  onOpenMedicine: (entry: MedicineEntry, item: MultiScanItemResult) => void;
  onJumpToManualSearch: () => void;
  onResetScan: () => void;
  onNavigateTab: (tab: AppTab) => void;
  scanSizeKb?: number | null;
}

const SLOTS: readonly { id: ScheduleSlot; key: string }[] = [
  { id: 'morning', key: 'schedule.morning' },
  { id: 'afternoon', key: 'schedule.afternoon' },
  { id: 'night', key: 'schedule.night' },
];

export default function MultiScanResultView({
  language,
  isRtl,
  response,
  medicinesCatalog,
  savedMedicines,
  storageBlocked,
  onSaveMedicine,
  onOpenMedicine,
  onJumpToManualSearch,
  onResetScan,
  onNavigateTab,
  scanSizeKb = null,
}: MultiScanResultViewProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const DirArrow = isRtl ? ArrowLeft : ArrowRight;

  const matchedItems = useMemo(
    () => response.items.filter((i) => i.status === 'matched' && i.entry),
    [response.items]
  );

  const [selectedIndices, setSelectedIndices] = useState<number[]>(() =>
    matchedItems.map((i) => i.index)
  );
  const [selectedSlots, setSelectedSlots] = useState<ScheduleSlot[]>(['morning']);
  const [savedNoticeCount, setSavedNoticeCount] = useState<number | null>(null);

  const catalogById = useMemo(() => {
    const map = new Map<string, MedicineEntry>();
    for (const m of medicinesCatalog) {
      map.set(m.id, m);
    }
    return map;
  }, [medicinesCatalog]);

  function toggleIndex(idx: number) {
    setSelectedIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  }

  function toggleSlot(slot: ScheduleSlot) {
    setSelectedSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  }

  function handleSaveSelected() {
    let savedCount = 0;
    for (const item of matchedItems) {
      if (!selectedIndices.includes(item.index) || !item.entry) continue;
      const strength =
        item.matches.find((m) => m.strength)?.strength ??
        item.extracted.strengthRaw ??
        null;
      if (isDuplicateMedicine(savedMedicines, item.entry.id, strength)) {
        continue;
      }
      onSaveMedicine({
        medicineId: item.entry.id,
        inn: item.entry.inn,
        brandLabel: item.extracted.brandName,
        strength,
        expiryRaw: item.expiry.raw,
        expiryISO: item.expiry.iso,
        slots: selectedSlots,
      });
      savedCount += 1;
    }
    setSavedNoticeCount(savedCount);
  }

  const hasAlerts =
    response.interactions.length > 0 || response.duplicates.length > 0;

  return (
    <article className="max-w-4xl space-y-6">
      <header className="space-y-1">
        <p className="clinic-label text-[var(--primary)]">
          {t('multiScan.resultLabel')}
        </p>
        <h1 className="clinic-h1-inner">
          {t('multiScan.foundHeading', { count: matchedItems.length })}
        </h1>
        {response.unchecked > 0 && (
          <p className="clinic-muted">
            {t('multiScan.notRecognisedSub', { count: response.unchecked })}
          </p>
        )}
        {scanSizeKb !== null && (
          <p className="clinic-mono text-[0.86rem] text-[var(--muted)]">
            {t('lowData.dataUsed', { kb: scanSizeKb })}
          </p>
        )}
      </header>

      {/* Combined alerts first */}
      <section aria-label={t('multiScan.alertsHeading')} className="space-y-4">
        {response.interactions.map((rule) => {
          const medA = catalogById.get(rule.a);
          const medB = catalogById.get(rule.b);
          const nameA = medA?.inn ?? rule.a;
          const nameB = medB?.inn ?? rule.b;
          return (
            <SafetyNotice
              key={`${rule.a}-${rule.b}`}
              variant={rule.severity === 'red' ? 'danger' : 'caution'}
              title={`${nameA} + ${nameB}`}
              role="alert"
            >
              <div className="space-y-3">
                <InteractionPair
                  medA={nameA}
                  medB={nameB}
                  severity={rule.severity}
                />
                <p className="font-medium leading-relaxed">
                  {rule.message[language]}
                </p>
                <p className="text-[0.86rem] opacity-90">
                  {t('interactions.needsVerification')}
                </p>
              </div>
            </SafetyNotice>
          );
        })}

        {response.duplicates.map((dup, idx) => (
          <SafetyNotice
            key={`${dup.type}-${idx}`}
            variant="caution"
            title={dup.inns.join(' · ')}
            role="status"
          >
            <p className="font-medium leading-relaxed">
              {t('multiScan.duplicateGroupCaution')}
            </p>
          </SafetyNotice>
        ))}

        {!hasAlerts && matchedItems.length > 0 && (
          <SafetyNotice variant="info" role="note">
            <p className="font-medium leading-relaxed">
              {t('multiScan.noKnownInteractionNotice')}
            </p>
          </SafetyNotice>
        )}

        {response.unchecked > 0 && (
          <SafetyNotice variant="caution" role="status">
            <p className="font-medium leading-relaxed">
              {t('multiScan.uncheckedNotice', { count: response.unchecked })}
            </p>
          </SafetyNotice>
        )}
      </section>

      {/* Per-item compact rows */}
      <section aria-label={t('multiScan.itemsHeading')} className="space-y-3">
        {response.items.length === 0 ? (
          <SafetyNotice variant="caution" role="status">
            <p>{t('multiScan.noItemsDetected')}</p>
          </SafetyNotice>
        ) : (
          response.items.map((item, idx) => {
            const isMatched = item.status === 'matched' && item.entry !== null;
            const checked = selectedIndices.includes(item.index);
            const strength =
              item.matches.find((m) => m.strength)?.strength ??
              item.extracted.strengthRaw ??
              null;
            const delayMs = prefersReducedMotion
              ? 0
              : Math.min(250, idx * 40);

            return (
              <motion.div
                key={item.index}
                initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: prefersReducedMotion ? 0.08 : 0.2,
                  delay: delayMs / 1000,
                }}
                className="clinic-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {isMatched && (
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleIndex(item.index)}
                      aria-label={item.entry!.inn}
                      className="mt-1.5 w-6 h-6 accent-[var(--primary)] cursor-pointer shrink-0"
                    />
                  )}

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[1.05rem] text-[var(--ink)]">
                        {isMatched
                          ? item.entry!.inn
                          : t('multiScan.notRecognised')}
                      </span>
                      {strength && (
                        <span className="clinic-mono text-[0.88rem] text-[var(--muted)]">
                          {strength}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[0.86rem]">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold ${
                          isMatched
                            ? 'bg-[var(--safe-bg)] text-[var(--safe-ink)]'
                            : 'bg-[var(--caution-bg)] text-[var(--caution-ink)]'
                        }`}
                      >
                        {isMatched ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>
                          {isMatched
                            ? t('multiScan.statusMatched')
                            : t('multiScan.statusUnchecked')}
                        </span>
                      </span>

                      {item.expiry.status === 'expired' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--danger-bg)] text-[var(--danger-ink)] font-semibold">
                          <OctagonAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{t('visuals.shelf.expired')}</span>
                        </span>
                      )}

                      {item.expiry.status === 'expiring-soon' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--caution-bg)] text-[var(--caution-ink)] font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{item.expiry.raw ?? item.expiry.iso}</span>
                        </span>
                      )}
                    </div>

                    {!isMatched && (
                      <p className="text-[0.88rem] text-[var(--muted)]">
                        {item.status === 'partial-combo'
                          ? t('result.partialComboBody')
                          : t('result.unknownBody')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="shrink-0">
                  {isMatched && item.entry ? (
                    <button
                      type="button"
                      onClick={() => onOpenMedicine(item.entry!, item)}
                      className="btn-secondary min-h-[48px] px-4 text-[0.9rem]"
                    >
                      <span>{t('multiScan.openLeaflet')}</span>
                      <DirArrow className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onJumpToManualSearch}
                      className="btn-secondary min-h-[48px] px-4 text-[0.9rem]"
                    >
                      <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t('home.searchByName')}</span>
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })
        )}
      </section>

      {/* Save selected to My Medicines */}
      {matchedItems.length > 0 && (
        <section
          aria-label={t('multiScan.saveSelected')}
          className="clinic-card p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center gap-2">
            {SLOTS.map(({ id, key }) => {
              const active = selectedSlots.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleSlot(id)}
                  aria-pressed={active}
                  className={`min-h-[48px] px-4 rounded-[var(--r-control)] border text-[0.9rem] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                    active
                      ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                      : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--border-strong)]'
                  }`}
                >
                  {active && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                  <span>{t(key)}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={selectedIndices.length === 0 || storageBlocked}
              onClick={handleSaveSelected}
              className="btn-primary min-h-[48px] disabled:opacity-50"
            >
              <span>
                {t('multiScan.saveSelectedCount', {
                  count: selectedIndices.length,
                })}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('medicines')}
              className="btn-secondary min-h-[48px]"
            >
              <span>{t('nav.medicines')}</span>
            </button>
          </div>

          {savedNoticeCount !== null && (
            <SafetyNotice variant="safe" compact role="status">
              <p>
                {t('multiScan.savedConfirmation', { count: savedNoticeCount })}
              </p>
            </SafetyNotice>
          )}
        </section>
      )}

      <div>
        <button
          type="button"
          onClick={onResetScan}
          className="btn-secondary min-h-[48px]"
        >
          <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t('multiScan.scanAgain')}</span>
        </button>
      </div>
    </article>
  );
}
