'use client';

import { OctagonAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { parseExpiryDate } from '@/services/expiry';
import type { MedicineEntry, SavedMedicine } from '@/types/medicine';
import { DosageFormIcon } from './DosageFormIcon';

interface MedicineShelfProps {
  medicines: SavedMedicine[];
  catalogById: Map<string, MedicineEntry>;
  onSelectItem: (savedId: string) => void;
}

const MAX_SHELF_ITEMS = 8;

export default function MedicineShelf({
  medicines,
  catalogById,
  onSelectItem,
}: MedicineShelfProps) {
  const { t } = useTranslation();

  if (medicines.length === 0) return null;

  const visible = medicines.slice(0, MAX_SHELF_ITEMS);
  const overflowCount = Math.max(0, medicines.length - MAX_SHELF_ITEMS);

  return (
    <section
      aria-label={t('visuals.shelf.label')}
      className="no-print mb-6 p-4 rounded-[var(--r-card)] bg-[var(--surface)] border border-[var(--border)]"
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="text-[0.95rem] font-bold text-[var(--ink)]">
          {t('visuals.shelf.heading')}
        </h2>
        {overflowCount > 0 && (
          <span className="clinic-mono text-[0.82rem] font-semibold text-[var(--muted)]">
            {t('visuals.shelf.moreCount', { count: overflowCount })}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
        {visible.map((item) => {
          const catalogEntry = catalogById.get(item.medicineId);
          const form = catalogEntry?.forms?.[0] ?? 'tablet';
          const expiry = parseExpiryDate(item.expiryRaw ?? item.expiryISO);
          const isExpired = expiry.status === 'expired';

          return (
            <button
              key={item.savedId}
              type="button"
              onClick={() => onSelectItem(item.savedId)}
              title={item.inn}
              className="min-h-[88px] p-2.5 rounded-[var(--r-inner)] border border-[var(--border)] bg-[var(--surface-tint)]/45 hover:border-[var(--primary)] hover:bg-[var(--surface-tint)] flex flex-col items-center justify-start gap-1.5 text-center cursor-pointer transition-colors"
            >
              <DosageFormIcon form={form} size={36} decorative />
              <span className="w-full text-[0.8rem] font-semibold text-[var(--ink)] truncate">
                {item.inn}
              </span>
              {isExpired && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--danger-bg)] text-[var(--danger-ink)] text-[0.72rem] font-bold">
                  <OctagonAlert className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{t('visuals.shelf.expired')}</span>
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="h-2 mt-2 rounded-full bg-[var(--border)]/60" aria-hidden="true" />
    </section>
  );
}
