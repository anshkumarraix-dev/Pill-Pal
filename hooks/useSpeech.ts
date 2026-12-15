'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getLanguageMeta } from '@/i18n/config';
import type { SupportedLanguage } from '@/types/medicine';

export function cancelAllSpeech(): void {
  if (typeof window === 'undefined') return;
  if ('speechSynthesis' in window && window.speechSynthesis) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore speech synthesis errors in restricted environments.
    }
  }
}

function normalizeLocaleTag(tag: string): string {
  return tag.trim().toLowerCase().replace(/_/g, '-');
}

function findBestVoice(
  voices: readonly SpeechSynthesisVoice[],
  targetLocale: string,
  targetLangPrefix: string
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;

  const normalizedLocale = normalizeLocaleTag(targetLocale);
  const normalizedPrefix = targetLangPrefix.toLowerCase();

  const exactMatches = voices.filter(
    (v) => normalizeLocaleTag(v.lang) === normalizedLocale
  );
  if (exactMatches.length > 0) {
    return exactMatches.find((v) => v.localService) ?? exactMatches[0];
  }

  const prefixMatches = voices.filter((v) => {
    const voiceLang = normalizeLocaleTag(v.lang);
    return (
      voiceLang === normalizedPrefix ||
      voiceLang.startsWith(`${normalizedPrefix}-`)
    );
  });
  if (prefixMatches.length > 0) {
    return prefixMatches.find((v) => v.localService) ?? prefixMatches[0];
  }

  return null;
}

export interface SpeechSegment {
  sectionId: string;
  text: string;
}

export interface UseSpeechResult {
  isSupported: boolean;
  voicesLoaded: boolean;
  hasVoiceForLanguage: boolean;
  hasEnglishVoice: boolean;
  isSpeaking: boolean;
  activeSectionId: string | null;
  activeMode: 'none' | 'full' | 'full-en' | 'section';
  speak: (
    text: string,
    sectionId: string,
    options?: { forceEnglish?: boolean }
  ) => void;
  speakSequence: (
    segments: SpeechSegment[],
    options?: { forceEnglish?: boolean }
  ) => void;
  stop: () => void;
}

export function useSpeech(language: SupportedLanguage): UseSpeechResult {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voicesLoaded, setVoicesLoaded] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [activeMode, setActiveMode] = useState<
    'none' | 'full' | 'full-en' | 'section'
  >('none');
  const speechTokenRef = useRef(0);

  const isSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  useEffect(() => {
    if (!isSupported) return;

    const synth = window.speechSynthesis;

    const refreshVoices = () => {
      const list = synth.getVoices();
      if (list.length > 0) {
        setVoices(list);
        setVoicesLoaded(true);
      }
    };

    refreshVoices();
    synth.addEventListener?.('voiceschanged', refreshVoices);

    const fallbackTimer = window.setTimeout(() => {
      const list = synth.getVoices();
      setVoices(list);
      setVoicesLoaded(true);
    }, 600);

    return () => {
      window.clearTimeout(fallbackTimer);
      synth.removeEventListener?.('voiceschanged', refreshVoices);
    };
  }, [isSupported]);

  const stop = useCallback(() => {
    speechTokenRef.current += 1;
    cancelAllSpeech();
    setActiveSectionId(null);
    setActiveMode('none');
  }, []);

  useEffect(() => {
    speechTokenRef.current += 1;
    cancelAllSpeech();
    const timer = window.setTimeout(() => {
      setActiveSectionId(null);
      setActiveMode('none');
    }, 0);
    return () => {
      window.clearTimeout(timer);
      speechTokenRef.current += 1;
      cancelAllSpeech();
    };
  }, [language]);

  const activeMeta = getLanguageMeta(language);

  const activeVoice = useMemo(
    () => findBestVoice(voices, activeMeta.speechLocale, activeMeta.code),
    [voices, activeMeta.speechLocale, activeMeta.code]
  );

  const englishVoice = useMemo(
    () => findBestVoice(voices, 'en-US', 'en'),
    [voices]
  );

  const resolveVoiceAndLocale = useCallback(
    (forceEnglish?: boolean) => {
      const synth = window.speechSynthesis;
      const targetLang: SupportedLanguage = forceEnglish ? 'en' : language;
      const targetMeta = getLanguageMeta(targetLang);
      const currentVoices = synth.getVoices();
      const chosenVoice =
        findBestVoice(
          currentVoices.length > 0 ? currentVoices : voices,
          targetMeta.speechLocale,
          targetMeta.code
        ) ?? (forceEnglish ? englishVoice : activeVoice);

      return {
        voice: chosenVoice,
        locale: chosenVoice?.lang || targetMeta.speechLocale,
      };
    },
    [language, voices, activeVoice, englishVoice]
  );

  const speak = useCallback(
    (
      text: string,
      sectionId: string,
      options?: { forceEnglish?: boolean }
    ) => {
      if (!isSupported) return;
      const trimmed = text.trim();
      if (!trimmed) return;

      const synth = window.speechSynthesis;
      speechTokenRef.current += 1;
      const myToken = speechTokenRef.current;

      try {
        synth.cancel();
      } catch {
        // Ignore cancel errors before speaking.
      }

      const { voice, locale } = resolveVoiceAndLocale(options?.forceEnglish);
      const utterance = new SpeechSynthesisUtterance(trimmed);
      utterance.lang = locale;
      if (voice) utterance.voice = voice;
      utterance.rate = 0.96;

      utterance.onend = () => {
        if (speechTokenRef.current === myToken) {
          setActiveSectionId(null);
          setActiveMode('none');
        }
      };

      utterance.onerror = () => {
        if (speechTokenRef.current === myToken) {
          setActiveSectionId(null);
          setActiveMode('none');
        }
      };

      setActiveSectionId(sectionId);
      setActiveMode('section');
      try {
        synth.speak(utterance);
      } catch {
        if (speechTokenRef.current === myToken) {
          setActiveSectionId(null);
          setActiveMode('none');
        }
      }
    },
    [isSupported, resolveVoiceAndLocale]
  );

  const speakSequence = useCallback(
    (segments: SpeechSegment[], options?: { forceEnglish?: boolean }) => {
      if (!isSupported || segments.length === 0) return;

      const synth = window.speechSynthesis;
      speechTokenRef.current += 1;
      const myToken = speechTokenRef.current;

      try {
        synth.cancel();
      } catch {
        // Ignore cancel errors.
      }

      const { voice, locale } = resolveVoiceAndLocale(options?.forceEnglish);
      setActiveMode(options?.forceEnglish ? 'full-en' : 'full');

      const speakAt = (idx: number) => {
        if (speechTokenRef.current !== myToken) return;
        if (idx >= segments.length) {
          setActiveSectionId(null);
          setActiveMode('none');
          return;
        }
        const seg = segments[idx];
        const trimmed = seg.text.trim();
        if (!trimmed) {
          speakAt(idx + 1);
          return;
        }

        setActiveSectionId(seg.sectionId);
        const utterance = new SpeechSynthesisUtterance(trimmed);
        utterance.lang = locale;
        if (voice) utterance.voice = voice;
        utterance.rate = 0.96;

        utterance.onend = () => {
          if (speechTokenRef.current === myToken) {
            speakAt(idx + 1);
          }
        };

        utterance.onerror = () => {
          if (speechTokenRef.current === myToken) {
            setActiveSectionId(null);
            setActiveMode('none');
          }
        };

        try {
          synth.speak(utterance);
        } catch {
          if (speechTokenRef.current === myToken) {
            setActiveSectionId(null);
            setActiveMode('none');
          }
        }
      };

      speakAt(0);
    },
    [isSupported, resolveVoiceAndLocale]
  );

  return {
    isSupported,
    voicesLoaded,
    hasVoiceForLanguage: Boolean(activeVoice),
    hasEnglishVoice: Boolean(englishVoice),
    isSpeaking: activeSectionId !== null,
    activeSectionId,
    activeMode,
    speak,
    speakSequence,
    stop,
  };
}
