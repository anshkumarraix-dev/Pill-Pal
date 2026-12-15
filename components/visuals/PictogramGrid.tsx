'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Square, Volume2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SafetyNotice from '@/components/SafetyNotice';
import type { UseSpeechResult } from '@/hooks/useSpeech';
import type { InstructionPictogramId } from '@/types/medicine';
import InstructionPictogram from './InstructionPictogram';

interface PictogramGridProps {
  icons?: InstructionPictogramId[];
  visualsReviewed?: boolean;
  speech: UseSpeechResult;
}

export default function PictogramGrid({
  icons,
  visualsReviewed,
  speech,
}: PictogramGridProps) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const [selectedId, setSelectedId] = useState<InstructionPictogramId | null>(null);

  useEffect(() => {
    if (!selectedId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedId(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [selectedId]);

  if (!icons || icons.length === 0) return null;

  const speechId = selectedId ? `pictogram-${selectedId}` : '';
  const isSpeaking = Boolean(selectedId && speech.activeSectionId === speechId);

  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <h3 className="clinic-h3">{t('visuals.pictograms.heading')}</h3>
        <span className="text-[0.9rem] text-[var(--muted)]">
          {t('visuals.pictograms.tapToRead')}
        </span>
      </div>

      <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {icons.map((id) => {
          const isOpen = selectedId === id;
          return (
            <li key={id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => {
                  speech.stop();
                  setSelectedId(isOpen ? null : id);
                }}
                className={`w-full min-h-[144px] p-3 rounded-[var(--r-control)] border flex flex-col items-center justify-center gap-2.5 text-center transition-colors cursor-pointer ${
                  isOpen
                    ? 'bg-[var(--primary-soft)] border-[var(--primary)] text-[var(--ink)]'
                    : 'bg-[var(--surface)] border-[var(--border)] hover:bg-[var(--surface-tint)] text-[var(--ink)]'
                }`}
              >
                <InstructionPictogram id={id} size={96} decorative />
                <span className="text-[0.95rem] font-semibold leading-snug break-words">
                  {t(`visuals.pictograms.items.${id}.label`)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <AnimatePresence initial={false}>
        {selectedId && (
          <motion.div
            key={selectedId}
            initial={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: reduced ? 0.14 : 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-4 rounded-[var(--r-outer)] bg-[var(--surface)] border-2 border-[var(--primary)] p-5 flex flex-col sm:flex-row items-center sm:items-start gap-5">
              <InstructionPictogram id={selectedId} size={160} animateOnMount />
              <div className="flex-1 min-w-0 text-center sm:text-start">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h4 className="clinic-h3 break-words">
                    {t(`visuals.pictograms.items.${selectedId}.label`)}
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      speech.stop();
                      setSelectedId(null);
                    }}
                    aria-label={t('visuals.pictograms.close')}
                    className="min-w-[48px] min-h-[48px] -mt-2 -me-2 rounded-[var(--r-control)] hover:bg-[var(--surface-tint)] text-[var(--ink)] inline-flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
                <p className="clinic-body mb-4 break-words">
                  {t(`visuals.pictograms.items.${selectedId}.sentence`)}
                </p>
                {speech.isSupported && (
                  <button
                    type="button"
                    onClick={() =>
                      isSpeaking
                        ? speech.stop()
                        : speech.speak(
                            `${t(`visuals.pictograms.items.${selectedId}.label`)}. ${t(`visuals.pictograms.items.${selectedId}.sentence`)}`,
                            speechId
                          )
                    }
                    className="btn-primary min-h-[48px] text-[0.95rem]"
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
          </motion.div>
        )}
      </AnimatePresence>

      <p className="mt-3 text-[0.9rem] font-medium text-[var(--muted)]">
        {t('visuals.pictograms.disclaimer')}
      </p>

      {visualsReviewed !== true && (
        <div className="mt-3">
          <SafetyNotice variant="caution" compact>
            {t('visuals.pictograms.unreviewedNotice')}
          </SafetyNotice>
        </div>
      )}
    </div>
  );
}
