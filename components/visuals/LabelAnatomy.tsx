'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Square, Volume2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSpeech } from '@/hooks/useSpeech';
import type { SupportedLanguage } from '@/types/medicine';
import LabelAnatomySvg, { LABEL_HOTSPOTS } from './LabelAnatomySvg';

interface LabelAnatomyProps {
  language: SupportedLanguage;
  isRtl?: boolean;
  id?: string;
}

export default function LabelAnatomy({
  language,
  isRtl = false,
  id,
}: LabelAnatomyProps) {
  const { t } = useTranslation();
  const [activeIndex, setActiveIndex] = useState(0);
  const speech = useSpeech(language);

  const pfx = 'visuals.labelAnatomy';
  const active = LABEL_HOTSPOTS[activeIndex];
  const activeTitle = t(`${pfx}.parts.${active.key}.title`);
  const activeDesc = t(`${pfx}.parts.${active.key}.description`);
  const speechId = `label-anatomy-${active.key}`;
  const isSpeaking = speech.activeSectionId === speechId;
  const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;

  const selectIndex = (next: number) => {
    speech.stop();
    setActiveIndex((next + LABEL_HOTSPOTS.length) % LABEL_HOTSPOTS.length);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      selectIndex(isRtl ? activeIndex - 1 : activeIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      selectIndex(isRtl ? activeIndex + 1 : activeIndex - 1);
    }
  };

  return (
    <section
      id={id}
      aria-labelledby="label-anatomy-heading"
      onKeyDown={onKeyDown}
      className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--r-outer)] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
        <h2 id="label-anatomy-heading" className="clinic-h2">{t(`${pfx}.heading`)}</h2>
        <span className="clinic-label text-[0.78rem] px-2.5 py-1 rounded-[var(--r-inner)] bg-[var(--surface-tint)] border border-[var(--border)] text-[var(--primary)]">
          {t(`${pfx}.sampleBadge`)}
        </span>
      </div>
      <p className="clinic-muted mb-5">{t(`${pfx}.subtitle`)}</p>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] gap-6 items-start">
        <div className="relative w-full max-w-[460px] mx-auto lg:mx-0">
          <LabelAnatomySvg activeBox={active.box} />
          {LABEL_HOTSPOTS.map((spot, idx) => {
            const on = idx === activeIndex;
            return (
              <button
                key={spot.key}
                type="button"
                aria-label={t(`${pfx}.parts.${spot.key}.title`)}
                aria-pressed={on}
                onClick={() => selectIndex(idx)}
                style={{ left: `${spot.leftPct}%`, top: `${spot.topPct}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-[48px] h-[48px] inline-flex items-center justify-center cursor-pointer rounded-full focus-visible:outline-offset-0"
              >
                <span className={`w-8 h-8 rounded-full border-2 font-bold text-[0.9rem] inline-flex items-center justify-center transition-colors ${on ? 'bg-[var(--primary)] text-white border-[var(--primary)]' : 'bg-[var(--surface)] text-[var(--primary)] border-[var(--primary)] hover:bg-[var(--primary-soft)]'}`}>
                  {spot.num}
                </span>
              </button>
            );
          })}
        </div>

        <div aria-live="polite" className="rounded-[var(--r-outer)] bg-[var(--surface-tint)] border border-[var(--border)] p-5 min-w-0">
          <p className="clinic-label text-[0.8rem] text-[var(--primary)] mb-1">
            {t(`${pfx}.partCounter`, { current: activeIndex + 1, total: LABEL_HOTSPOTS.length })}
          </p>
          <h3 className="clinic-h3 mb-2 break-words">{activeTitle}</h3>
          <p className="clinic-body mb-4 break-words">{activeDesc}</p>

          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={() => selectIndex(activeIndex - 1)} className="btn-secondary min-h-[48px] px-3.5 text-[0.95rem]">
              <PrevIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t(`${pfx}.previous`)}</span>
            </button>
            <button type="button" onClick={() => selectIndex(activeIndex + 1)} className="btn-secondary min-h-[48px] px-3.5 text-[0.95rem]">
              <span>{t(`${pfx}.next`)}</span>
              <NextIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
            {speech.isSupported && (
              <button
                type="button"
                onClick={() => (isSpeaking ? speech.stop() : speech.speak(`${activeTitle}. ${activeDesc}`, speechId))}
                className="btn-primary min-h-[48px] px-4 text-[0.95rem]"
              >
                {isSpeaking ? <Square className="w-4 h-4 shrink-0" aria-hidden="true" /> : <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />}
                <span>{isSpeaking ? t('voice.stop') : t('voice.listen')}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="sr-only">
        <h3>{t(`${pfx}.srListHeading`)}</h3>
        <ol>
          {LABEL_HOTSPOTS.map((spot) => (
            <li key={spot.key}>
              <strong>{t(`${pfx}.parts.${spot.key}.title`)}</strong>: {t(`${pfx}.parts.${spot.key}.description`)}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
