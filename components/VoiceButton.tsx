'use client';

import { Square, Volume2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getLanguageMeta } from '@/i18n/config';
import type { SpeechSegment, UseSpeechResult } from '@/hooks/useSpeech';
import type { SupportedLanguage } from '@/types/medicine';
import SafetyNotice from './SafetyNotice';

interface FullVoiceControlProps {
  speech: UseSpeechResult;
  language: SupportedLanguage;
  segments: SpeechSegment[];
  englishFallbackSegments: SpeechSegment[];
}

export function FullVoiceControl({
  speech,
  language,
  segments,
  englishFallbackSegments,
}: FullVoiceControlProps) {
  const { t } = useTranslation();
  const isFullSpeaking = speech.activeMode === 'full';
  const isEnglishFallbackSpeaking = speech.activeMode === 'full-en';
  const langMeta = getLanguageMeta(language);

  if (!speech.isSupported) {
    return (
      <p className="clinic-muted text-[0.95rem]">{t('voice.unsupported')}</p>
    );
  }

  const missingLocaleVoice =
    speech.voicesLoaded && !speech.hasVoiceForLanguage && language !== 'en';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => {
            if (isFullSpeaking || isEnglishFallbackSpeaking) {
              speech.stop();
            } else {
              speech.speakSequence(segments);
            }
          }}
          aria-pressed={isFullSpeaking}
          className="btn-primary"
        >
          {isFullSpeaking || isEnglishFallbackSpeaking ? (
            <>
              <Square className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t('voice.stop')}</span>
            </>
          ) : (
            <>
              <Volume2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t('voice.listen')}</span>
            </>
          )}
        </button>

        {speech.isSpeaking && (
          <span
            role="status"
            aria-live="polite"
            className="text-[0.95rem] font-semibold text-[var(--primary)] inline-flex items-center gap-2"
          >
            <span className="loading-dot" aria-hidden="true" />
            <span>{t('voice.speakingNotice')}</span>
          </span>
        )}
      </div>

      {missingLocaleVoice && (
        <SafetyNotice variant="caution" role="status">
          <p className="mb-3">
            {t('voice.noVoiceForLanguage', { language: langMeta.nativeName })}
          </p>
          <button
            type="button"
            onClick={() => {
              if (isEnglishFallbackSpeaking) {
                speech.stop();
              } else {
                speech.speakSequence(englishFallbackSegments, {
                  forceEnglish: true,
                });
              }
            }}
            className="btn-secondary text-[0.95rem]"
          >
            {isEnglishFallbackSpeaking ? (
              <>
                <Square className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t('voice.stop')}</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t('voice.listenEnglishFallback')}</span>
              </>
            )}
          </button>
        </SafetyNotice>
      )}
    </div>
  );
}

interface SectionVoiceButtonProps {
  speech: UseSpeechResult;
  sectionId: string;
  sectionLabel: string;
  text: string;
}

export function SectionVoiceButton({
  speech,
  sectionId,
  sectionLabel,
  text,
}: SectionVoiceButtonProps) {
  const { t } = useTranslation();

  if (!speech.isSupported) return null;

  const isActive = speech.activeSectionId === sectionId;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        if (isActive) {
          speech.stop();
        } else {
          speech.speak(text, sectionId);
        }
      }}
      aria-pressed={isActive}
      aria-label={
        isActive
          ? t('voice.stopSection', { section: sectionLabel })
          : t('voice.listenSection', { section: sectionLabel })
      }
      className={`min-h-[48px] min-w-[48px] px-3.5 rounded-[var(--r-control)] border inline-flex items-center gap-2 text-[0.9rem] font-semibold cursor-pointer shrink-0 transition-colors ${
        isActive
          ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
          : 'bg-[var(--surface)] text-[var(--primary)] border-[var(--border-strong)] hover:bg-[var(--surface-tint)]'
      }`}
    >
      {isActive ? (
        <>
          <Square className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t('voice.stop')}</span>
        </>
      ) : (
        <>
          <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t('voice.listen')}</span>
        </>
      )}
    </button>
  );
}
