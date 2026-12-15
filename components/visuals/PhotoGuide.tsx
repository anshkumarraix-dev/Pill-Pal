'use client';

import { useState } from 'react';
import { CheckCircle2, Square, Volume2, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSpeech } from '@/hooks/useSpeech';
import type { SupportedLanguage } from '@/types/medicine';
import PhotoGuideSvg, { type PhotoGuideTab } from './PhotoGuideSvg';

export type { PhotoGuideTab };

interface PhotoGuideProps {
  language: SupportedLanguage;
  defaultTab?: PhotoGuideTab;
  compact?: boolean;
}

const TABS: readonly PhotoGuideTab[] = ['good', 'glare', 'blurry', 'cutoff'];

export default function PhotoGuide({
  language,
  defaultTab = 'good',
  compact = false,
}: PhotoGuideProps) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<PhotoGuideTab>(defaultTab);
  const speech = useSpeech(language);

  const isGood = activeTab === 'good';
  const statusLabel = t(`visuals.photoGuide.${activeTab}.status`);
  const advice = t(`visuals.photoGuide.${activeTab}.advice`);
  const alt = t(`visuals.photoGuide.${activeTab}.alt`);
  const speechId = `photo-guide-${activeTab}`;
  const isSpeaking = speech.activeSectionId === speechId;

  return (
    <div
      className={
        compact
          ? 'mt-5 pt-5 border-t border-[var(--border)]'
          : 'mt-6 pt-6 border-t border-[var(--border)]'
      }
    >
      <h3 className="clinic-h3 mb-1">{t('visuals.photoGuide.heading')}</h3>
      <p className="text-[0.95rem] text-[var(--muted)] mb-4">
        {t('visuals.photoGuide.subtitle')}
      </p>

      <div
        role="tablist"
        aria-label={t('visuals.photoGuide.heading')}
        className="flex flex-wrap gap-2 mb-4"
      >
        {TABS.map((tab) => {
          const selected = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => {
                speech.stop();
                setActiveTab(tab);
              }}
              className={`min-h-[48px] px-4 rounded-[var(--r-control)] border text-[0.95rem] font-semibold transition-colors cursor-pointer ${
                selected
                  ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                  : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--surface-tint)]'
              }`}
            >
              {t(`visuals.photoGuide.${tab}.tab`)}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        className="grid grid-cols-1 sm:grid-cols-[minmax(0,280px)_minmax(0,1fr)] gap-5 items-center bg-[var(--surface-tint)] border border-[var(--border)] rounded-[var(--r-outer)] p-4"
      >
        <PhotoGuideSvg mode={activeTab} alt={alt} />

        <div className="min-w-0">
          <div
            className={`inline-flex items-center gap-2 font-bold text-[1rem] mb-2 ${
              isGood ? 'text-[var(--safe-ink)]' : 'text-[var(--danger-ink)]'
            }`}
          >
            {isGood ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            ) : (
              <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            )}
            <span>{statusLabel}</span>
          </div>

          <p className="clinic-body mb-3 break-words">{advice}</p>

          {speech.isSupported && (
            <button
              type="button"
              onClick={() =>
                isSpeaking
                  ? speech.stop()
                  : speech.speak(`${statusLabel}. ${advice}`, speechId)
              }
              className="btn-secondary min-h-[48px] text-[0.95rem]"
            >
              {isSpeaking ? (
                <Square className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{isSpeaking ? t('voice.stop') : t('voice.listen')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
