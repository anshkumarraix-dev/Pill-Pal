'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  Check,
  Moon,
  Sun,
  Sunrise,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { isDuplicateMedicine } from '@/lib/storage';
import type {
  AppTab,
  MedicineEntry,
  SavedMedicine,
  ScheduleSlot,
} from '@/types/medicine';
import SafetyNotice from './SafetyNotice';

export interface SaveMedicineInput {
  medicineId: string;
  inn: string;
  brandLabel: string | null;
  strength: string | null;
  expiryRaw: string | null;
  expiryISO: string | null;
  slots: ScheduleSlot[];
}

interface SaveMedicineFormProps {
  entry: MedicineEntry;
  brandLabel: string | null;
  strength: string | null;
  expiryRaw: string | null;
  expiryISO: string | null;
  savedMedicines: SavedMedicine[];
  storageBlocked: boolean;
  isRtl: boolean;
  onSaveMedicine: (input: SaveMedicineInput) => void;
  onNavigateTab: (tab: AppTab) => void;
}

const SLOT_OPTIONS: readonly {
  slot: ScheduleSlot;
  labelKey: string;
  Icon: typeof Sunrise;
}[] = [
  { slot: 'morning', labelKey: 'save.slotMorning', Icon: Sunrise },
  { slot: 'afternoon', labelKey: 'save.slotAfternoon', Icon: Sun },
  { slot: 'night', labelKey: 'save.slotNight', Icon: Moon },
];

export default function SaveMedicineForm({
  entry,
  brandLabel,
  strength,
  expiryRaw,
  expiryISO,
  savedMedicines,
  storageBlocked,
  isRtl,
  onSaveMedicine,
  onNavigateTab,
}: SaveMedicineFormProps) {
  const { t } = useTranslation();
  const [selectedSlots, setSelectedSlots] = useState<ScheduleSlot[]>([]);
  const [justSaved, setJustSaved] = useState(false);

  const DirArrow = isRtl ? ArrowLeft : ArrowRight;
  const duplicateFound = isDuplicateMedicine(savedMedicines, entry.id, strength);

  function toggleSlot(slot: ScheduleSlot) {
    setJustSaved(false);
    setSelectedSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    onSaveMedicine({
      medicineId: entry.id,
      inn: entry.inn,
      brandLabel,
      strength,
      expiryRaw,
      expiryISO,
      slots: selectedSlots,
    });
    setJustSaved(true);
  }

  return (
    <section
      aria-labelledby="save-medicine-heading"
      className="mt-8 bg-[var(--surface)] border border-[var(--border)] rounded-[var(--r-outer)] p-5 sm:p-6"
    >
      <div className="flex items-center gap-3 mb-4">
        <BookmarkPlus
          className="w-6 h-6 shrink-0 text-[var(--primary)]"
          aria-hidden="true"
        />
        <h2 id="save-medicine-heading" className="clinic-h2">
          {t('save.heading')}
        </h2>
      </div>

      {storageBlocked && (
        <div className="mb-4">
          <SafetyNotice variant="caution" role="status">
            {t('save.storageBlockedNotice')}
          </SafetyNotice>
        </div>
      )}

      {duplicateFound && !justSaved && (
        <div className="mb-4">
          <SafetyNotice variant="caution" role="status">
            {strength
              ? t('save.duplicateWarning', { name: entry.inn, strength })
              : t('save.duplicateWarningNoStrength', { name: entry.inn })}
          </SafetyNotice>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        <fieldset>
          <legend className="clinic-label mb-3">{t('save.slotsLegend')}</legend>
          <div className="flex flex-wrap gap-3">
            {SLOT_OPTIONS.map(({ slot, labelKey, Icon }) => {
              const checked = selectedSlots.includes(slot);
              return (
                <label
                  key={slot}
                  className={`min-h-[48px] px-4 py-2 rounded-[var(--r-control)] border inline-flex items-center gap-2.5 cursor-pointer select-none transition-colors ${
                    checked
                      ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                      : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-tint)]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSlot(slot)}
                    className="sr-only"
                  />
                  <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span className="font-semibold text-[0.98rem]">
                    {t(labelKey)}
                  </span>
                  {checked && (
                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn-primary">
            <BookmarkPlus className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>
              {duplicateFound ? t('save.saveAnywayCta') : t('save.saveCta')}
            </span>
          </button>

          {justSaved && (
            <button
              type="button"
              onClick={() => onNavigateTab('medicines')}
              className="btn-secondary"
            >
              <span>{t('save.viewMyMedicines')}</span>
              <DirArrow className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>

        <div aria-live="polite" className="min-h-[24px]">
          {justSaved && (
            <SafetyNotice variant="safe" compact>
              {t('save.savedConfirmation', { name: entry.inn })}
            </SafetyNotice>
          )}
        </div>
      </form>
    </section>
  );
}
