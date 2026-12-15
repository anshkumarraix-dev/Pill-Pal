'use client';

import { Camera, FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SafetyNotice from '@/components/SafetyNotice';
import type { ExtractedLabel } from '@/types/medicine';

interface ScanReadbackProps {
  extracted: ExtractedLabel;
  source: 'scan' | 'demo' | 'manual';
  previewUrl?: string | null;
  onRescan: () => void;
}

/**
 * Displays what PillPal read from the medicine label beside the ephemeral
 * in-memory captured thumbnail (when from camera/upload) so the user can
 * verify accuracy against the physical box in their hand.
 */
export default function ScanReadback({
  extracted,
  source,
  previewUrl,
  onRescan,
}: ScanReadbackProps) {
  const { t } = useTranslation();

  const hasBrand = Boolean(extracted.brandName?.trim());
  const hasIngredients = extracted.ingredients.length > 0;
  const hasStrength = Boolean(extracted.strengthRaw?.trim());
  const hasExpiry = Boolean(extracted.expiryRaw?.trim());
  const allMainRead =
    (hasBrand || hasIngredients) && hasStrength && hasExpiry;

  const ingredientsText = hasIngredients
    ? extracted.ingredients
        .map((ing) => (ing.strength ? `${ing.name} (${ing.strength})` : ing.name))
        .join(', ')
    : t('visuals.scanReadback.notFound');

  return (
    <section
      aria-labelledby="scan-readback-heading"
      className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--r-outer)] p-5 mb-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 id="scan-readback-heading" className="clinic-h3">
          {t('visuals.scanReadback.heading')}
        </h2>

        <button
          type="button"
          onClick={onRescan}
          className="btn-secondary min-h-[48px] text-[0.95rem]"
        >
          <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t('visuals.scanReadback.rescan')}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,180px)_minmax(0,1fr)] gap-5 items-start">
        {/* Left: In-memory captured thumbnail OR calm text placeholder */}
        <div className="w-full max-w-[200px]">
          {previewUrl ? (
            <div className="clinic-card-settle rounded-[var(--r-inner)] overflow-hidden border border-[var(--border-strong)] bg-[var(--surface-tint)] aspect-[4/3]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt={t('visuals.scanReadback.capturedAlt')}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="rounded-[var(--r-inner)] border border-[var(--border)] bg-[var(--surface-tint)] p-4 flex flex-col items-start gap-2">
              <FileText
                className="w-6 h-6 text-[var(--primary)]"
                aria-hidden="true"
              />
              <p className="text-[0.88rem] text-[var(--muted)] leading-snug">
                {source === 'demo'
                  ? t('visuals.scanReadback.demoNote')
                  : t('visuals.scanReadback.manualNote')}
              </p>
            </div>
          )}
        </div>

        {/* Right: Verbatim monospace readback */}
        <div className="min-w-0">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <div className="rounded-[var(--r-inner)] bg-[var(--surface-tint)] border border-[var(--border)] px-3.5 py-2.5">
              <dt className="clinic-label text-[0.76rem] mb-0.5">
                {t('result.printedBrand')}
              </dt>
              <dd className="clinic-mono text-[0.95rem] font-semibold text-[var(--ink)] break-words">
                {extracted.brandName || t('visuals.scanReadback.notFound')}
              </dd>
            </div>

            <div className="rounded-[var(--r-inner)] bg-[var(--surface-tint)] border border-[var(--border)] px-3.5 py-2.5">
              <dt className="clinic-label text-[0.76rem] mb-0.5">
                {t('result.activeIngredient')}
              </dt>
              <dd className="clinic-mono text-[0.95rem] font-semibold text-[var(--ink)] break-words">
                {ingredientsText}
              </dd>
            </div>

            <div className="rounded-[var(--r-inner)] bg-[var(--surface-tint)] border border-[var(--border)] px-3.5 py-2.5">
              <dt className="clinic-label text-[0.76rem] mb-0.5">
                {t('result.strength')}
              </dt>
              <dd className="clinic-mono text-[0.95rem] font-semibold text-[var(--ink)] break-words">
                {extracted.strengthRaw || t('visuals.scanReadback.notFound')}
              </dd>
            </div>

            <div className="rounded-[var(--r-inner)] bg-[var(--surface-tint)] border border-[var(--border)] px-3.5 py-2.5">
              <dt className="clinic-label text-[0.76rem] mb-0.5">
                {t('result.expiryLabel')}
              </dt>
              <dd className="clinic-mono text-[0.95rem] font-semibold text-[var(--ink)] break-words">
                {extracted.expiryRaw || t('visuals.scanReadback.notFound')}
              </dd>
            </div>
          </dl>

          {allMainRead ? (
            <SafetyNotice variant="safe" compact>
              {t('visuals.scanReadback.allFieldsRead')}
            </SafetyNotice>
          ) : (
            <SafetyNotice variant="caution" compact>
              {t('visuals.scanReadback.missingFields')}
            </SafetyNotice>
          )}
        </div>
      </div>
    </section>
  );
}
